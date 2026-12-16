import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { XHS_SLUG_RENAMES } from '@/constants/recipeSlugRenames';

const sql = readFileSync('docs/qa/slug-rename-xhs-20261216/rename.sql', 'utf8');
const verifySql = readFileSync('docs/qa/slug-rename-xhs-20261216/verify.sql', 'utf8');
const report = JSON.parse(readFileSync('docs/qa/slug-rename-xhs-20261216/preflight.json', 'utf8'));
type Row = { id: string; name: string; old_slug: string; new_slug: string };
const rows: Row[] = [...report.rows].sort((a: Row, b: Row) => a.old_slug.localeCompare(b.old_slug));

let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`CREATE TABLE recipes(id uuid PRIMARY KEY, name text NOT NULL, slug text UNIQUE, is_public boolean NOT NULL,
    updated_at timestamptz NOT NULL, times_shown integer NOT NULL, source_data jsonb NOT NULL);
    CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN NEW.updated_at=now(); RETURN NEW; END$$;
    CREATE TRIGGER trg_recipes_updated_at BEFORE UPDATE ON recipes FOR EACH ROW EXECUTE FUNCTION set_updated_at();`);
  for (const r of rows) {
    await db.query(
      'INSERT INTO recipes VALUES ($1,$2,$3,true,$4,5,$5)',
      [r.id, r.name, r.old_slug, '2026-01-01Z', JSON.stringify({ editorial_guidance: { version: 1, reviewed_on: '2026-12-16' } })],
    );
  }
  await db.exec(
    `INSERT INTO recipes VALUES ('00000000-0000-4000-8000-000000000001','unrelated','unrelated',false,'2026-01-01Z',0,'{"internal":true}')`,
  );
}, 30000);

afterEach(async () => {
  await db?.close();
});

type FixtureRow = {
  id: string;
  name: string;
  slug: string;
  is_public: boolean;
  updated_at: Date;
  times_shown: number;
  source_data: Record<string, unknown>;
};

const state = async () => (await db.query<FixtureRow>('SELECT * FROM recipes ORDER BY id')).rows;

async function rejectsUnchanged(pattern: RegExp) {
  const before = await state();
  await expect(db.exec(sql)).rejects.toThrow(pattern);
  await db.exec('ROLLBACK');
  expect(await state()).toEqual(before);
}

it('uses the exact 28 xhs mappings and IDs, renames atomically, preserves source_data/times_shown and safely reruns', async () => {
  expect(Object.fromEntries(rows.map(r => [r.old_slug, r.new_slug]))).toEqual(XHS_SLUG_RENAMES);
  expect(new Set(rows.map(r => r.id)).size).toBe(28);
  const before = await state();
  const preflight = (await db.query<{ rename_state: Record<string, number> }>(verifySql)).rows[0].rename_state;
  expect(preflight).toMatchObject({
    old_rows: 28,
    new_rows: 0,
    missing_ids: 0,
    identity_or_visibility_mismatch: 0,
    collisions: 0,
  });

  await db.exec(sql);
  const postflight = (await db.query<{ rename_state: Record<string, number> }>(verifySql)).rows[0].rename_state;
  expect(postflight).toMatchObject({
    old_rows: 0,
    new_rows: 28,
    missing_ids: 0,
    identity_or_visibility_mismatch: 0,
    collisions: 0,
  });

  const after = await state();
  expect(after).toHaveLength(29);
  for (const row of after) {
    const old = before.find(r => r.id === row.id)!;
    const expected = rows.find(r => r.id === row.id);
    expect(row).toEqual(expected ? { ...old, slug: expected.new_slug, updated_at: row.updated_at } : old);
    if (expected) expect(row.updated_at).not.toEqual(old.updated_at);
  }

  await db.exec(sql);
  expect(await state()).toEqual(after);
});

it('rejects a target occupied by a private recipe without changing any row', async () => {
  await db.query(`UPDATE recipes SET slug=$1 WHERE slug='unrelated'`, [rows[0].new_slug]);
  await rejectsUnchanged(/Target occupied/);
});

it('rejects changed recipe name', async () => {
  await db.query(`UPDATE recipes SET name='changed' WHERE id=$1`, [rows[0].id]);
  await rejectsUnchanged(/identity or visibility/);
});

it('rejects changed public visibility', async () => {
  await db.query('UPDATE recipes SET is_public=false WHERE id=$1', [rows[0].id]);
  await rejectsUnchanged(/identity or visibility/);
});

it('rejects a missing recipe ID', async () => {
  await db.query('DELETE FROM recipes WHERE id=$1', [rows[0].id]);
  await rejectsUnchanged(/identity or visibility/);
});

it('rejects a partial rename instead of continuing silently', async () => {
  await db.query('UPDATE recipes SET slug=$1 WHERE id=$2', [rows[0].new_slug, rows[0].id]);
  await rejectsUnchanged(/partial rename state/);
});

it('rolls back all slugs when a BEFORE UPDATE trigger mutates unrelated columns', async () => {
  await db.exec(`CREATE FUNCTION damage_source() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN NEW.times_shown=0; RETURN NEW; END$$;
    CREATE TRIGGER unexpected_change BEFORE UPDATE ON recipes FOR EACH ROW EXECUTE FUNCTION damage_source();`);
  await rejectsUnchanged(/Post-update validation failed/);
});

it.each(['row', 'statement'])('rolls back all changes when an AFTER UPDATE %s trigger deletes target recipes', async mode => {
  const body = mode === 'row'
    ? 'DELETE FROM recipes WHERE id=NEW.id; RETURN NEW;'
    : "DELETE FROM recipes WHERE slug<>'unrelated'; RETURN NULL;";
  const trigger = mode === 'row'
    ? `FOR EACH ROW WHEN (NEW.id='${rows[0].id}'::uuid)`
    : 'FOR EACH STATEMENT';
  await db.exec(`CREATE FUNCTION remove_targets() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN ${body} END$$;
    CREATE TRIGGER unexpected_delete AFTER UPDATE ON recipes ${trigger} EXECUTE FUNCTION remove_targets();`);
  await rejectsUnchanged(/Post-update validation failed/);
});
