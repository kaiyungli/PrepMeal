import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CONSOLIDATION_NOINDEX_SLUGS,
  hasDeepenedEditorialGuidance,
  isDiagnosticsPageEnabled,
  isIndexableRecipeDetail,
  isIndexableRecipeRow,
  isNoIndexRoute,
} from '@/lib/seoIndexing';
import {
  evaluateCuratedRecipeIndexability,
  isVerifiedIndexableRecipe,
} from '@/features/recipes/mappers/curatedRecipeIndexing.server';
import { editorialRecipeFingerprint } from '@/features/recipes/mappers/recipeEditorialGuidance';
import type { RecipeDetailRow } from '@/features/recipes/services/getRecipeDetail';

const VALID_FP = 'a'.repeat(64);

const deepenedSourceData = (reviewedOn = '2026-12-15', tipsCount = 4, fingerprint = VALID_FP) => ({
  editorial_guidance: {
    version: 1,
    reviewed_on: reviewedOn,
    source_fingerprint: fingerprint,
    cooking_tips: Array.from({ length: tipsCount }, (_, i) => `貼士 ${i + 1}`),
    pairing_suggestions: ['可配蒜蓉菜心及白飯。'],
  },
});

function buildDetailedRecipe(slug = 'steamed-pork-patty', overrideQty = 140): RecipeDetailRow {
  const base: RecipeDetailRow = {
    id: '374129b7-f1a7-46c7-8d6a-3b549be55348',
    slug,
    name: '蒸肉餅',
    image_url: 'https://images.unsplash.com/photo-test',
    cuisine: 'chinese',
    difficulty: 'easy',
    method: 'steamed',
    total_time_minutes: 22,
    cook_time_minutes: 12,
    prep_time_minutes: 10,
    calories_per_serving: 350,
    protein_g: 24,
    carbs_g: 8,
    fat_g: 22,
    meal_role: 'protein_main',
    primary_protein: 'pork',
    dish_type: 'main',
    diet: null,
    is_complete_meal: false,
    created_at: '2026-01-01T00:00:00Z',
    base_servings: 1,
    ingredients: [
      {
        id: 'ing-pork',
        name: '豬肉碎',
        slug: 'minced-pork',
        shopping_category: 'meat',
        quantity: 140,
        is_optional: false,
        prep_note: null,
        unit: { code: 'g', name: '克' },
      },
    ],
    steps: [{ step_no: 1, text: '拌勻肉餅材料蒸熟。', time_seconds: null }],
    source_data: null,
  };
  const fp = editorialRecipeFingerprint(base);
  const mutated: RecipeDetailRow = {
    ...base,
    ingredients: [{ ...base.ingredients[0], quantity: overrideQty }],
    source_data: deepenedSourceData('2026-12-16', 4, fp),
  };
  return mutated;
}

describe('isNoIndexRoute', () => {
  it('marks account, admin and diagnostics routes as noindex', () => {
    for (const route of ['/account-help', '/login', '/profile', '/favorites', '/my-plans', '/my-plans/[id]', '/auth/callback',
      '/favorites-performance', '/admin', '/admin/login', '/admin/recipes', '/admin/ingredients']) {
      expect(isNoIndexRoute(route), route).toBe(true);
    }
  });

  it('keeps public content routes indexable', () => {
    for (const route of ['/', '/recipes', '/recipes/[id]', '/generate', '/about', '/privacy', '/terms', '/contact',
      '/faq', '/meal-plan-example', '/7-day-dinner-plan', '/administration-guide', undefined, null, '']) {
      expect(isNoIndexRoute(route as string), String(route)).toBe(false);
    }
  });
});

describe('curated recipe indexability', () => {
  it('accepts deepened recipes reviewed from 2026-12-15 onward with clean slugs, fingerprint, pairings, and >= 3 tips', () => {
    for (const reviewedOn of ['2026-12-15', '2026-12-16']) {
      const source_data = deepenedSourceData(reviewedOn, 4);
      expect(hasDeepenedEditorialGuidance(source_data)).toBe(true);
      expect(isIndexableRecipeRow({ slug: 'steamed-pork-patty', source_data })).toBe(true);
      expect(isIndexableRecipeDetail({ slug: 'steamed-pork-patty', is_indexable: true })).toBe(true);
    }
    expect(hasDeepenedEditorialGuidance(deepenedSourceData('2026-12-15', 3))).toBe(true);
  });

  it('rejects un-deepened legacy dates, fewer than 3 tips, missing fingerprint/pairings, or malformed source_data', () => {
    for (const reviewedOn of ['2026-11-13', '2026-11-15', '2026-12-14', 'not-a-date', undefined]) {
      expect(isIndexableRecipeRow({
        slug: 'steamed-pork-patty',
        source_data: reviewedOn === undefined ? null : deepenedSourceData(reviewedOn, 4),
      })).toBe(false);
    }
    expect(isIndexableRecipeRow({ slug: 'steamed-pork-patty', source_data: deepenedSourceData('2026-12-16', 2) })).toBe(false);
    expect(isIndexableRecipeRow({ slug: 'steamed-pork-patty', source_data: deepenedSourceData('2026-12-16', 4, '  ') })).toBe(false);
    expect(isIndexableRecipeRow({ slug: 'steamed-pork-patty', source_data: { editorial_guidance: { version: 2, reviewed_on: '2026-12-16', source_fingerprint: VALID_FP, cooking_tips: ['a', 'b', 'c'], pairing_suggestions: ['配菜'] } } })).toBe(false);
    expect(isIndexableRecipeRow({ slug: 'steamed-pork-patty', source_data: { editorial_guidance: { version: 1, reviewed_on: '2026-12-16', source_fingerprint: VALID_FP, cooking_tips: ['a', '  ', 'c'], pairing_suggestions: ['配菜'] } } })).toBe(false);
    expect(isIndexableRecipeRow({ slug: 'steamed-pork-patty', source_data: { editorial_guidance: { version: 1, reviewed_on: '2026-12-16', source_fingerprint: VALID_FP, cooking_tips: ['a', 'b', 'c'], pairing_suggestions: [] } } })).toBe(false);
  });

  it('excludes prepmeal-*, -xhs, and all consolidation near-duplicate slugs even if deepened', () => {
    const source_data = deepenedSourceData('2026-12-16', 4);
    for (const slug of [
      'prepmeal-25-01-nikujaga',
      'prepmeal-batch2-04',
      'cold-tomato-xhs',
      'garlic-napa-xhs',
      'kelp-tofu-soup-xhs',
      'spinach-tofu-soup-xhs',
      'stir-fried-gai-lan-xhs',
      '',
      null,
      'bad slug',
      ...CONSOLIDATION_NOINDEX_SLUGS,
    ]) {
      expect(isIndexableRecipeRow({ slug: slug as string, source_data }), String(slug)).toBe(false);
      expect(isIndexableRecipeDetail({ slug: slug as string, is_indexable: true }), String(slug)).toBe(false);
    }

    for (const cleanSlug of ['garlic-napa', 'stir-fried-gai-lan']) {
      expect(isIndexableRecipeRow({ slug: cleanSlug, source_data }), cleanSlug).toBe(true);
      expect(isIndexableRecipeDetail({ slug: cleanSlug, is_indexable: true }), cleanSlug).toBe(true);
    }
  });

  it('requires verified is_indexable=true on normalized detail', () => {
    expect(isIndexableRecipeDetail({ slug: 'steamed-pork-patty', is_indexable: false })).toBe(false);
    expect(isIndexableRecipeDetail({ slug: 'steamed-pork-patty' })).toBe(false);
    expect(isIndexableRecipeDetail({ slug: 'steamed-pork-patty', is_indexable: true })).toBe(true);
  });

  it('evaluates source_fingerprint strictly in evaluateCuratedRecipeIndexability', () => {
    const fresh = buildDetailedRecipe('steamed-pork-patty', 140);
    expect(evaluateCuratedRecipeIndexability(fresh).indexable).toBe(true);
    expect(isVerifiedIndexableRecipe(fresh)).toBe(true);

    // Mutate ingredient quantity without updating source_fingerprint (valid date & 4 tips kept).
    const stale = buildDetailedRecipe('steamed-pork-patty', 180);
    expect(hasDeepenedEditorialGuidance(stale.source_data)).toBe(true);
    expect(evaluateCuratedRecipeIndexability(stale)).toEqual({ indexable: false, editorial: {} });
    expect(isVerifiedIndexableRecipe(stale)).toBe(false);
  });
});

describe('unified 3-entrypoint indexability consistency (detail, sitemap, curated directory)', () => {
  afterEach(() => {
    vi.doUnmock('@supabase/supabase-js');
    vi.doUnmock('@/lib/supabaseServer');
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('keeps detail page, sitemap.xml, and /recipes curated directory consistent when fingerprint expires', async () => {
    const dbState = {
      recipe: buildDetailedRecipe('steamed-pork-patty', 140),
    };

    const mockSupabaseClient = {
      from: (table: string) => {
        if (table === 'recipes') {
          const rQuery = {
            select: () => rQuery,
            eq: () => rQuery,
            not: () => rQuery,
            order: () => rQuery,
            range: async (from: number) => ({
              data: from === 0 ? [{ ...dbState.recipe, updated_at: '2026-12-16T00:00:00Z' }] : [],
              error: null,
              count: 1,
            }),
          };
          return rQuery;
        }
        if (table === 'recipe_ingredients') {
          const iQuery = {
            select: () => iQuery,
            in: () => iQuery,
            order: () => iQuery,
            range: async (from: number) => {
              const rows = from === 0
                ? dbState.recipe.ingredients.map((ing, idx) => ({
                  id: `ri-${idx}`,
                  recipe_id: dbState.recipe.id,
                  quantity: ing.quantity,
                  is_optional: ing.is_optional ?? false,
                  prep_note: ing.prep_note ?? null,
                  unit: ing.unit ? { code: ing.unit.code, name: ing.unit.name } : null,
                  ingredients: { id: ing.id, name: ing.name },
                }))
                : [];
              return { data: rows, error: null, count: dbState.recipe.ingredients.length };
            },
          };
          return iQuery;
        }
        if (table === 'recipe_steps') {
          const sQuery = {
            select: () => sQuery,
            in: () => sQuery,
            order: () => sQuery,
            range: async (from: number) => {
              const rows = from === 0
                ? dbState.recipe.steps.map((s, idx) => ({
                  id: `rs-${idx}`,
                  recipe_id: dbState.recipe.id,
                  step_no: s.step_no,
                  text: s.text,
                }))
                : [];
              return { data: rows, error: null, count: dbState.recipe.steps.length };
            },
          };
          return sQuery;
        }
        throw new Error(`Unexpected table ${table}`);
      },
    };

    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'synthetic-service');
    vi.doMock('@supabase/supabase-js', () => ({ createClient: () => mockSupabaseClient }));
    vi.doMock('@/lib/supabaseServer', () => ({ supabaseServer: mockSupabaseClient }));

    const { normalizeRecipeDetail } = await import('@/features/recipes/mappers/normalizeRecipeDetail');
    const { getServerSideProps: getSitemapProps } = await import('@/pages/sitemap.xml');
    const { fetchCuratedRecipeIndexCatalog } = await import('@/lib/recipesServer');

    const renderSitemap = async () => {
      const res = { statusCode: 0, headers: {} as Record<string, string>, body: '',
        setHeader(n: string, v: string) { this.headers[n] = v; },
        end(b: string) { this.body = b; } };
      await getSitemapProps({ res } as never);
      return res;
    };

    // 1. Fresh deepened recipe with matching fingerprint: indexable across all 3 entrypoints.
    const freshDetail = normalizeRecipeDetail(dbState.recipe);
    expect(freshDetail.is_indexable).toBe(true);
    expect(isIndexableRecipeDetail(freshDetail)).toBe(true);
    expect(JSON.stringify(freshDetail)).not.toMatch(/source_data|source_fingerprint|reviewed_on/);
    expect((await renderSitemap()).body).toContain('/recipes/steamed-pork-patty</loc>');
    const freshCurated = await fetchCuratedRecipeIndexCatalog();
    expect(freshCurated?.map(r => r.slug)).toEqual(['steamed-pork-patty']);
    expect(JSON.stringify(freshCurated)).not.toMatch(/source_data|source_fingerprint|reviewed_on/);

    // 2. Ingredient mutated while reviewed_on='2026-12-16' and 4 cooking_tips remain valid:
    // stale source_fingerprint must exclude the recipe across ALL 3 entrypoints consistently.
    dbState.recipe = {
      ...dbState.recipe,
      ingredients: [{ ...dbState.recipe.ingredients[0], quantity: 200 }],
    };

    const staleDetail = normalizeRecipeDetail(dbState.recipe);
    expect(staleDetail.name).toBe('蒸肉餅');
    expect(staleDetail.ingredients[0].quantity).toBe(200);
    expect(staleDetail.is_indexable).toBe(false);
    expect(isIndexableRecipeDetail(staleDetail)).toBe(false);
    expect(JSON.stringify(staleDetail)).not.toMatch(/source_data|source_fingerprint|reviewed_on/);

    const staleSitemap = await renderSitemap();
    expect(staleSitemap.statusCode).toBe(200);
    expect(staleSitemap.body).not.toContain('/recipes/steamed-pork-patty');

    const staleCurated = await fetchCuratedRecipeIndexCatalog();
    expect(staleCurated).toEqual([]);
  });
});

describe('favorites diagnostics page', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

  it('is disabled only on the production deployment', () => {
    expect(isDiagnosticsPageEnabled('production')).toBe(false);
    expect(isDiagnosticsPageEnabled('preview')).toBe(true);
    expect(isDiagnosticsPageEnabled('development')).toBe(true);
    expect(isDiagnosticsPageEnabled(undefined)).toBe(true);
  });

  it('returns notFound from getStaticProps in production and renders on preview', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'synthetic');
    vi.stubEnv('VERCEL_ENV', 'production');
    const prod = await import('@/pages/favorites-performance');
    expect(prod.getStaticProps()).toEqual({ notFound: true });
    vi.stubEnv('VERCEL_ENV', 'preview');
    expect(prod.getStaticProps()).toEqual({ props: {} });
  });
});
