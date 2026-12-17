// Canonical Recipe Sorting Contract coverage for the /api/recipes route.
//
// Asserts on the actual Supabase REST `order` query param the handler
// builds (same technique as tests/recipesDietFilterApi.test.ts /
// tests/recipesFilterContractApi.test.ts), so a regression here -
// reintroducing PostgreSQL's direction-dependent default null ordering for
// newest/oldest - fails a real request built by the handler, not a
// hand-extracted predicate.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));

vi.mock('@/lib/supabaseServer', async () => {
  const { createClient } = await import('@supabase/supabase-js');
  return {
    supabaseServer: createClient('https://example.supabase.co', 'anon-key', {
      global: { fetch: mocks.fetch },
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  };
});

import handler from '@/pages/api/recipes/index';

function response() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) { this.statusCode = code; return this; },
    json(body: unknown) { this.body = body; return this; },
  };
}

function requestedOrder() {
  expect(mocks.fetch).toHaveBeenCalledOnce();
  const input = mocks.fetch.mock.calls[0][0] as string | Request;
  const url = new URL(typeof input === 'string' ? input : input.url);
  return url.searchParams.get('order');
}

beforeEach(() => {
  mocks.fetch.mockReset();
  mocks.fetch.mockResolvedValue(new Response(JSON.stringify([{ id: 'matching-recipe' }]), {
    status: 200,
    headers: { 'content-type': 'application/json', 'content-range': '0-0/1' },
  }));
});

describe('GET /api/recipes sorting - explicit NULL LAST, no reliance on PostgreSQL defaults', () => {
  it('newest: created_at desc nullslast, then id desc', async () => {
    const res = response();
    await handler({ method: 'GET', query: { sort: 'newest' } } as never, res as never);
    expect(requestedOrder()).toBe('created_at.desc.nullslast,id.desc');
  });

  it('defaults to newest (desc nullslast, id desc) when sort is omitted', async () => {
    const res = response();
    await handler({ method: 'GET', query: {} } as never, res as never);
    expect(requestedOrder()).toBe('created_at.desc.nullslast,id.desc');
  });

  it('oldest: created_at asc nullslast, then id asc', async () => {
    const res = response();
    await handler({ method: 'GET', query: { sort: 'oldest' } } as never, res as never);
    expect(requestedOrder()).toBe('created_at.asc.nullslast,id.asc');
  });

  it('popular remains times_shown desc nullslast, then id desc (unchanged baseline)', async () => {
    const res = response();
    await handler({ method: 'GET', query: { sort: 'popular' } } as never, res as never);
    expect(requestedOrder()).toBe('times_shown.desc.nullslast,id.desc');
  });

  it('time_short remains total_time_minutes asc nullslast, then id desc (unchanged baseline)', async () => {
    const res = response();
    await handler({ method: 'GET', query: { sort: 'time_short' } } as never, res as never);
    expect(requestedOrder()).toBe('total_time_minutes.asc.nullslast,id.desc');
  });

  it('calories_low remains calories_per_serving asc nullslast, then id desc (unchanged baseline)', async () => {
    const res = response();
    await handler({ method: 'GET', query: { sort: 'calories_low' } } as never, res as never);
    expect(requestedOrder()).toBe('calories_per_serving.asc.nullslast,id.desc');
  });

  it('protein_high remains protein_g desc nullslast, then id desc (unchanged baseline)', async () => {
    const res = response();
    await handler({ method: 'GET', query: { sort: 'protein_high' } } as never, res as never);
    expect(requestedOrder()).toBe('protein_g.desc.nullslast,id.desc');
  });
});

import { editorialRecipeFingerprint } from '@/features/recipes/mappers/recipeEditorialGuidance';

describe('GET /api/recipes sort=recommended - verified curated recipes first without leaking metadata', () => {
  it('ranks verified clean curated recipes ahead of un-deepened, batch, and stale-fingerprint recipes and strips internal fields', async () => {
    const curatedBase = {
      id: 'r-curated',
      slug: 'steamed-pork-patty',
      name: '蒸肉餅',
      method: 'steamed',
      base_servings: 1,
      meal_role: 'protein_main',
      is_complete_meal: false,
      primary_protein: 'pork',
      diet: null,
      created_at: '2026-10-01T00:00:00Z',
    };
    const fp = editorialRecipeFingerprint({
      ...curatedBase,
      image_url: null, cuisine: null, difficulty: null, total_time_minutes: null, cook_time_minutes: null,
      prep_time_minutes: null, calories_per_serving: null, protein_g: null, carbs_g: null, fat_g: null,
      dish_type: null, source_data: {},
      ingredients: [{ id: 'i-1', name: '豬肉碎', slug: '', shopping_category: null, quantity: 140, is_optional: false, prep_note: null, unit: { code: 'g', name: '克' } }],
      steps: [{ step_no: 1, text: '蒸12分鐘', time_seconds: null }],
    });
    const guidance = (sourceFingerprint: string) => ({
      editorial_guidance: {
        version: 1,
        reviewed_on: '2026-12-16',
        source_fingerprint: sourceFingerprint,
        cooking_tips: ['貼士一', '貼士二', '貼士三'],
        pairing_suggestions: ['配菜一'],
      },
    });
    const rows = [
      { id: 'r-unverified-new', slug: 'quick-egg', name: '快手蛋', method: 'stir_fry', base_servings: 1, meal_role: 'veg_side', is_complete_meal: false, primary_protein: 'egg', diet: null, created_at: '2026-12-16T00:00:00Z', source_data: null },
      { id: 'r-batch', slug: 'prepmeal-batch2-04', name: '批次菜', method: 'braised', base_servings: 1, meal_role: 'complete_meal', is_complete_meal: true, primary_protein: 'beef', diet: null, created_at: '2026-12-15T00:00:00Z', source_data: guidance('batch-fp') },
      { id: 'r-stale', slug: 'stale-dish', name: '過期指紋菜', method: 'steamed', base_servings: 1, meal_role: 'protein_main', is_complete_meal: false, primary_protein: 'fish', diet: null, created_at: '2026-12-14T00:00:00Z', source_data: guidance('wrong-fingerprint') },
      { ...curatedBase, source_data: guidance(fp) },
    ];

    mocks.fetch.mockImplementation(async (input: string | Request) => {
      const url = new URL(typeof input === 'string' ? input : input.url);
      if (url.pathname.endsWith('/rest/v1/recipes')) {
        return new Response(JSON.stringify(rows), {
          status: 200,
          headers: { 'content-type': 'application/json', 'content-range': `0-${rows.length - 1}/${rows.length}` },
        });
      }
      if (url.pathname.endsWith('/rest/v1/recipe_ingredients')) {
        const ingRows = [{
          id: 'ri-1', recipe_id: 'r-curated', quantity: 140, is_optional: false, prep_note: null,
          unit: { code: 'g', name: '克' }, ingredients: { id: 'i-1', name: '豬肉碎' },
        }];
        return new Response(JSON.stringify(ingRows), {
          status: 200,
          headers: { 'content-type': 'application/json', 'content-range': '0-0/1' },
        });
      }
      if (url.pathname.endsWith('/rest/v1/recipe_steps')) {
        const stepRows = [{ id: 'rs-1', recipe_id: 'r-curated', step_no: 1, text: '蒸12分鐘' }];
        return new Response(JSON.stringify(stepRows), {
          status: 200,
          headers: { 'content-type': 'application/json', 'content-range': '0-0/1' },
        });
      }
      throw new Error(`Unexpected fetch URL: ${url.toString()}`);
    });

    const res = response();
    await handler({ method: 'GET', query: { sort: 'recommended', limit: '24', page: '1' } } as never, res as never);
    expect(res.statusCode).toBe(200);
    const body = res.body as { recipes: Array<Record<string, unknown>>; total: number; hasMore: boolean };
    expect(body.total).toBe(4);
    expect(body.hasMore).toBe(false);
    expect(body.recipes.map(r => r.slug)).toEqual([
      'steamed-pork-patty',
      'quick-egg',
      'prepmeal-batch2-04',
      'stale-dish',
    ]);
    expect(JSON.stringify(body.recipes)).not.toMatch(/source_data|source_fingerprint|base_servings|meal_role/);
  });
});
