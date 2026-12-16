import { beforeEach, describe, expect, it, vi } from 'vitest';

type SitemapDbRow = { slug: string; updated_at: string | null; source_data?: unknown };

const db = vi.hoisted(() => ({ rows: [] as SitemapDbRow[], ranges: [] as Array<[number, number]>, failFrom: -1, throws: false, missing: false }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: () => {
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
    },
  }),
}));

import { getServerSideProps, toLastmod } from '@/pages/sitemap.xml';

const deepened = (reviewedOn = '2026-12-16') => ({
  editorial_guidance: {
    version: 1,
    reviewed_on: reviewedOn,
    cooking_tips: ['備料', '火候', '失手補救', '配搭次序'],
    pairing_suggestions: ['可配清炒時蔬。'],
  },
});

async function render() {
  const res = { statusCode: 0, headers: {} as Record<string, string>, body: '',
    setHeader(name: string, value: string) { this.headers[name] = value; },
    end(body: string) { this.body = body; } };
  await getServerSideProps({ res } as never);
  return res;
}

beforeEach(() => {
  db.rows = []; db.ranges = []; db.failFrom = -1; db.throws = false; db.missing = false;
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'synthetic-service';
});

describe('sitemap.xml', () => {
  it('adds lastmod from updated_at to indexable recipe URLs', async () => {
    db.rows = [{ slug: 'steamed-pork-patty', updated_at: '2026-12-15T07:42:28.123+00:00', source_data: deepened('2026-12-15') }];
    const res = await render();
    expect(res.body).toContain('<loc>https://eatwhathk.com/recipes/steamed-pork-patty</loc>\n    <lastmod>2026-12-15</lastmod>');
  });

  it('omits lastmod when the date is unknown, and on static pages', async () => {
    db.rows = [{ slug: 'no-date', updated_at: null, source_data: deepened() }];
    const res = await render();
    expect(res.body).not.toContain('<lastmod>');
    expect(res.body).toContain('<loc>https://eatwhathk.com/recipes/no-date</loc>');
  });

  it('excludes un-deepened, prepmeal-*, -xhs, and consolidation-duplicate recipes from the sitemap', async () => {
    db.rows = [
      { slug: 'steamed-pork-patty', updated_at: '2026-12-15T00:00:00Z', source_data: deepened('2026-12-15') },
      { slug: 'legacy-dish', updated_at: '2026-11-13T00:00:00Z', source_data: deepened('2026-11-13') },
      { slug: 'prepmeal-batch2-01', updated_at: '2026-12-16T00:00:00Z', source_data: deepened('2026-12-16') },
      { slug: 'garlic-napa-xhs', updated_at: '2026-12-16T00:00:00Z', source_data: deepened('2026-12-16') },
      { slug: 'egg-fried-rice', updated_at: '2026-12-16T00:00:00Z', source_data: deepened('2026-12-16') },
      { slug: 'no-guidance', updated_at: '2026-12-16T00:00:00Z', source_data: null },
    ];
    const res = await render();
    expect(res.body).toContain('/recipes/steamed-pork-patty</loc>');
    expect(res.body).not.toContain('/recipes/legacy-dish');
    expect(res.body).not.toContain('/recipes/prepmeal-batch2-01');
    expect(res.body).not.toContain('/recipes/garlic-napa-xhs');
    expect(res.body).not.toContain('/recipes/egg-fried-rice');
    expect(res.body).not.toContain('/recipes/no-guidance');
  });

  it('pages through all public recipes past offset 1000 so deepened recipes on later pages are included', async () => {
    db.rows = Array.from({ length: 1001 }, (_, i) => ({
      slug: `r-${i}`,
      updated_at: '2026-12-16T00:00:00Z',
      source_data: i === 1000 || i < 5 ? deepened() : null,
    }));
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
    db.rows = Array.from({ length: 1001 }, (_, i) => ({ slug: `r-${i}`, updated_at: null, source_data: deepened() }));
    db.failFrom = from;
    const res = await render();
    expect(res.statusCode).toBe(503);
    expect(res.headers['Cache-Control']).toBe('no-store');
    expect(res.body).not.toContain('<urlset');
    expect(res.body).not.toContain('/recipes/');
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
    expect(res.body.match(/<loc>/g)).toHaveLength(15);
    expect(res.headers['Cache-Control']).toContain('s-maxage=86400');
  });
});
