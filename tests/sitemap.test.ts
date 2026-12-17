import { beforeEach, describe, expect, it, vi } from 'vitest';
import { editorialRecipeFingerprint } from '@/features/recipes/mappers/recipeEditorialGuidance';

type SitemapDbRow = {
  id?: string;
  slug: string;
  name?: string;
  method?: string | null;
  base_servings?: number | null;
  meal_role?: string | null;
  is_complete_meal?: boolean;
  primary_protein?: string | null;
  diet?: string[] | null;
  updated_at: string | null;
  source_data?: unknown;
};

const db = vi.hoisted(() => ({
  rows: [] as SitemapDbRow[],
  ranges: [] as Array<[number, number]>,
  failFrom: -1,
  failChildTable: null as 'recipe_ingredients' | 'recipe_steps' | null,
  throws: false,
  missing: false,
  staleIds: new Set<string>(),
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: (table: string) => {
      if (table === 'recipes') {
        const query = {
          select: () => query,
          eq: () => query,
          order: () => query,
          range: async (from: number, to: number) => {
            db.ranges.push([from, to]);
            if (from === db.failFrom) {
              if (db.throws) throw new Error('network failure');
              return { data: null, error: db.missing ? null : { code: '57014' } };
            }
            return { data: db.rows.slice(from, to + 1), error: null };
          },
        };
        return query;
      }
      let filterIds: string[] = [];
      const childQuery = {
        select: () => childQuery,
        in: (_col: string, ids: string[]) => { filterIds = ids; return childQuery; },
        order: () => childQuery,
        range: async (from: number, to: number) => {
          if (table === db.failChildTable) {
            return { data: null, error: { code: '57014' }, count: null };
          }
          const matching = db.rows.filter(r => r.id && filterIds.includes(r.id));
          if (table === 'recipe_ingredients') {
            const all = matching.map((r, i) => ({
              id: `ri-${r.id}-${i}`,
              recipe_id: r.id!,
              quantity: db.staleIds.has(r.id!) ? 999 : 140,
              is_optional: false,
              prep_note: null,
              unit: { code: 'g', name: '克' },
              ingredients: { id: 'ing-1', name: '豬肉碎' },
            }));
            return { data: all.slice(from, to + 1), error: null, count: all.length };
          }
          if (table === 'recipe_steps') {
            const all = matching.map((r, i) => ({
              id: `rs-${r.id}-${i}`,
              recipe_id: r.id!,
              step_no: 1,
              text: '拌勻材料烹煮。',
            }));
            return { data: all.slice(from, to + 1), error: null, count: all.length };
          }
          return { data: [], error: null, count: 0 };
        },
      };
      return childQuery;
    },
  }),
}));

import { getServerSideProps, toLastmod } from '@/pages/sitemap.xml';

function makeDeepenedRow(
  slug: string,
  updated_at: string | null,
  { reviewedOn = '2026-12-16', staleFingerprint = false } = {},
): SitemapDbRow {
  const id = `id-${slug}`;
  const base = {
    id,
    slug,
    name: `菜-${slug}`,
    image_url: null,
    cuisine: null,
    difficulty: null,
    method: 'steamed',
    total_time_minutes: 20,
    cook_time_minutes: 10,
    prep_time_minutes: 10,
    calories_per_serving: null,
    protein_g: null,
    carbs_g: null,
    fat_g: null,
    meal_role: 'protein_main',
    primary_protein: 'pork',
    dish_type: 'main',
    diet: null,
    is_complete_meal: false,
    created_at: '2026-01-01T00:00:00Z',
    base_servings: 1,
    ingredients: [
      {
        id: 'ing-1',
        name: '豬肉碎',
        slug: 'minced-pork',
        shopping_category: null,
        quantity: 140,
        is_optional: false,
        prep_note: null,
        unit: { code: 'g', name: '克' },
      },
    ],
    steps: [{ step_no: 1, text: '拌勻材料烹煮。', time_seconds: null }],
  };
  if (staleFingerprint) db.staleIds.add(id);
  const fp = editorialRecipeFingerprint(base);
  return {
    id,
    slug,
    name: base.name,
    method: base.method,
    base_servings: base.base_servings,
    meal_role: base.meal_role,
    is_complete_meal: base.is_complete_meal,
    primary_protein: base.primary_protein,
    diet: base.diet,
    updated_at,
    source_data: {
      editorial_guidance: {
        version: 1,
        reviewed_on: reviewedOn,
        source_fingerprint: fp,
        cooking_tips: ['備料', '火候', '失手補救', '配搭次序'],
        pairing_suggestions: ['可配清炒時蔬。'],
      },
    },
  };
}

async function render() {
  const res = { statusCode: 0, headers: {} as Record<string, string>, body: '',
    setHeader(name: string, value: string) { this.headers[name] = value; },
    end(body: string) { this.body = body; } };
  await getServerSideProps({ res } as never);
  return res;
}

beforeEach(() => {
  db.rows = [];
  db.ranges = [];
  db.failFrom = -1;
  db.failChildTable = null;
  db.throws = false;
  db.missing = false;
  db.staleIds.clear();
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'synthetic-service';
});

describe('sitemap.xml', () => {
  it('adds lastmod from updated_at to indexable recipe URLs', async () => {
    db.rows = [makeDeepenedRow('steamed-pork-patty', '2026-12-15T07:42:28.123+00:00', { reviewedOn: '2026-12-15' })];
    const res = await render();
    expect(res.body).toContain('<loc>https://eatwhathk.com/recipes/steamed-pork-patty</loc>\n    <lastmod>2026-12-15</lastmod>');
  });

  it('omits lastmod when the date is unknown, and on static pages', async () => {
    db.rows = [makeDeepenedRow('no-date', null)];
    const res = await render();
    expect(res.body).not.toContain('<lastmod>');
    expect(res.body).toContain('<loc>https://eatwhathk.com/recipes/no-date</loc>');
  });

  it('excludes un-deepened, prepmeal-*, -xhs, consolidation-duplicate, and stale-fingerprint recipes from the sitemap', async () => {
    db.rows = [
      makeDeepenedRow('steamed-pork-patty', '2026-12-15T00:00:00Z', { reviewedOn: '2026-12-15' }),
      makeDeepenedRow('legacy-dish', '2026-11-13T00:00:00Z', { reviewedOn: '2026-11-13' }),
      makeDeepenedRow('prepmeal-batch2-01', '2026-12-16T00:00:00Z'),
      makeDeepenedRow('garlic-napa-xhs', '2026-12-16T00:00:00Z'),
      makeDeepenedRow('egg-fried-rice', '2026-12-16T00:00:00Z'),
      makeDeepenedRow('stale-fingerprint-dish', '2026-12-16T00:00:00Z', { staleFingerprint: true }),
      { id: 'id-no-guidance', slug: 'no-guidance', name: '無指引', updated_at: '2026-12-16T00:00:00Z', source_data: null },
    ];
    const res = await render();
    expect(res.body).toContain('/recipes/steamed-pork-patty</loc>');
    expect(res.body).not.toContain('/recipes/legacy-dish');
    expect(res.body).not.toContain('/recipes/prepmeal-batch2-01');
    expect(res.body).not.toContain('/recipes/garlic-napa-xhs');
    expect(res.body).not.toContain('/recipes/egg-fried-rice');
    expect(res.body).not.toContain('/recipes/stale-fingerprint-dish');
    expect(res.body).not.toContain('/recipes/no-guidance');
  });

  it('pages through all public recipes past offset 1000 so deepened recipes on later pages are included', async () => {
    db.rows = Array.from({ length: 1001 }, (_, i) =>
      i === 1000 || i < 5
        ? makeDeepenedRow(`r-${i}`, '2026-12-16T00:00:00Z')
        : { id: `id-r-${i}`, slug: `r-${i}`, name: `菜${i}`, updated_at: '2026-12-16T00:00:00Z', source_data: null },
    );
    const res = await render();
    expect(res.body.match(/\/recipes\/r-\d+</g)).toHaveLength(6);
    expect(res.body).toContain('/recipes/r-1000</loc>');
    expect(db.ranges).toEqual([[0, 999], [1000, 1999]]);
  });

  it('turns invalid timestamps into no lastmod', () => {
    expect(toLastmod('not a date')).toBe('');
    expect(toLastmod(undefined)).toBe('');
  });
});

describe('sitemap failure responses', () => {
  it.each([0, 1000])('never caches partial output after a failure at offset %i', async from => {
    db.rows = Array.from({ length: 1001 }, (_, i) => makeDeepenedRow(`r-${i}`, null));
    db.failFrom = from;
    const res = await render();
    expect(res.statusCode).toBe(503);
    expect(res.headers['Cache-Control']).toBe('no-store');
    expect(res.body).not.toContain('<urlset');
    expect(res.body).not.toContain('/recipes/');
  });
  it.each(['recipe_ingredients', 'recipe_steps'] as const)('returns 503 no-store when %s verification query fails', async childTable => {
    db.rows = [makeDeepenedRow('steamed-pork-patty', '2026-12-16T00:00:00Z')];
    db.failChildTable = childTable;
    const res = await render();
    expect(res.statusCode).toBe(503);
    expect(res.headers['Cache-Control']).toBe('no-store');
    expect(res.body).not.toContain('<urlset');
  });
  it.each(['exception', 'missing-data', 'missing-key'])('does not publish a success after %s', async mode => {
    db.failFrom = 0; db.throws = mode === 'exception'; db.missing = mode === 'missing-data';
    if (mode === 'missing-key') delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const res = await render();
    expect(res.statusCode).toBe(503);
    expect(res.headers['Cache-Control']).toBe('no-store');
  });
  it('retains a cacheable static sitemap for a successful empty public catalogue', async () => {
    const res = await render();
    expect(res.statusCode).toBe(200);
    expect(res.body.match(/<loc>/g)).toHaveLength(21);
    for (const slug of [
      '/hk-single-burner-cooking-order',
      '/frozen-meat-and-fish-defrosting-guide',
      '/hong-kong-leafy-greens-storage-and-stir-fry',
      '/hk-home-cooking-pantry-basics',
      '/workweek-lunchbox-prep-guide',
      '/steamed-dishes-temperature-and-timing-guide',
    ]) {
      expect(res.body).toContain(`<loc>https://eatwhathk.com${slug}</loc>`);
    }
    expect(res.headers['Cache-Control']).toContain('s-maxage=86400');
  });
});
