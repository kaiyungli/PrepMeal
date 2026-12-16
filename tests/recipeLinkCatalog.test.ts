import { beforeEach, describe, expect, it, vi } from 'vitest';
import { editorialRecipeFingerprint } from '@/features/recipes/mappers/recipeEditorialGuidance';

const {
  range,
  visibility,
  slugFilter,
  selection,
  childState,
} = vi.hoisted(() => ({
  range: vi.fn(),
  visibility: vi.fn(),
  slugFilter: vi.fn(),
  selection: vi.fn(),
  childState: {
    staleIds: new Set<string>(),
    verifiedIds: new Set<string>(),
    failTable: null as 'recipe_ingredients' | 'recipe_steps' | null,
  },
}));

vi.mock('@/lib/supabaseServer', () => ({
  supabaseServer: {
    from: (table: string) => {
      if (table === 'recipes') {
        return {
          select: (fields: string, options: unknown) => {
            selection(fields, options);
            return {
              eq: (column: string, value: boolean) => {
                visibility(column, value);
                return {
                  not: (notCol: string, operator: string, notVal: null) => {
                    slugFilter(notCol, operator, notVal);
                    return { order: () => ({ range }) };
                  },
                };
              },
            };
          },
        };
      }
      let filterIds: string[] = [];
      const childQuery = {
        select: () => childQuery,
        in: (_col: string, ids: string[]) => { filterIds = ids; return childQuery; },
        order: () => childQuery,
        range: async (from: number, to: number) => {
          if (table === childState.failTable) {
            return { data: null, error: { message: 'child fetch failed' }, count: null };
          }
          const matching = filterIds.filter(id => childState.verifiedIds.has(id));
          if (table === 'recipe_ingredients') {
            const rows = matching.map((id, idx) => ({
              id: `ri-${id}-${idx}`,
              recipe_id: id,
              quantity: childState.staleIds.has(id) ? 999 : 140,
              is_optional: false,
              prep_note: null,
              unit: { code: 'g', name: '克' },
              ingredients: { id: 'ing-1', name: '豬肉碎' },
            }));
            return { data: rows.slice(from, to + 1), error: null, count: rows.length };
          }
          if (table === 'recipe_steps') {
            const rows = matching.map((id, idx) => ({
              id: `rs-${id}-${idx}`,
              recipe_id: id,
              step_no: 1,
              text: '拌勻材料烹煮。',
            }));
            return { data: rows.slice(from, to + 1), error: null, count: rows.length };
          }
          return { data: [], error: null, count: 0 };
        },
      };
      return childQuery;
    },
  },
}));

import { fetchCuratedRecipeIndexCatalog, fetchRecipeLinkCatalog } from '@/lib/recipesServer';

function makeCandidateRow(
  id: string,
  slug: string,
  name: string,
  { deepened = true, staleFingerprint = false } = {},
) {
  childState.verifiedIds.add(id);
  if (staleFingerprint) childState.staleIds.add(id);
  const base = {
    id,
    slug,
    name,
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
  const fp = editorialRecipeFingerprint(base);
  return {
    id,
    slug,
    name,
    method: base.method,
    base_servings: base.base_servings,
    meal_role: base.meal_role,
    is_complete_meal: base.is_complete_meal,
    primary_protein: base.primary_protein,
    diet: base.diet,
    source_data: deepened
      ? {
          editorial_guidance: {
            version: 1,
            reviewed_on: '2026-12-16',
            source_fingerprint: fp,
            cooking_tips: ['備料', '火候', '補救', '配搭'],
            pairing_suggestions: ['可配清炒菜心。'],
          },
        }
      : null,
  };
}

beforeEach(() => {
  range.mockReset();
  visibility.mockReset();
  slugFilter.mockReset();
  selection.mockReset();
  childState.staleIds.clear();
  childState.verifiedIds.clear();
  childState.failTable = null;
});

const page = (n: number, count: number) => ({ data: Array.from({ length: n }, (_, i) => ({ slug: `recipe-${i}` })), error: null, count });

describe('public recipe link catalogue completeness', () => {
  it('returns a complete catalogue and a genuinely empty catalogue', async () => {
    range.mockResolvedValueOnce(page(3, 3)).mockResolvedValueOnce(page(0, 0));
    expect(await fetchRecipeLinkCatalog()).toHaveLength(3);
    expect(selection).toHaveBeenCalledWith('id, slug, name, meal_role, is_complete_meal, primary_protein, cuisine, method, flavor', { count: 'exact' });
    expect(await fetchRecipeLinkCatalog()).toEqual([]);
    expect(visibility.mock.calls).toEqual([['is_public', true], ['is_public', true]]);
    expect(slugFilter.mock.calls).toEqual([['slug', 'is', null], ['slug', 'is', null]]);
  });
  it('fetches all pages rather than returning the first thousand', async () => {
    range.mockResolvedValueOnce(page(1000, 1002)).mockResolvedValueOnce(page(2, 1002));
    expect(await fetchRecipeLinkCatalog()).toHaveLength(1002);
    expect(range.mock.calls).toEqual([[0, 999], [1000, 1999]]);
  });
  it('rejects a truncated result and a missing exact count', async () => {
    range.mockResolvedValueOnce(page(1, 3)).mockResolvedValueOnce({ ...page(1, 1), count: null });
    expect(await fetchRecipeLinkCatalog()).toBeNull();
    expect(await fetchRecipeLinkCatalog()).toBeNull();
  });
  it('discards partial pages on errors or a catalogue count change', async () => {
    range.mockResolvedValueOnce(page(1000, 1002)).mockResolvedValueOnce({ data: null, error: { message: 'failed' }, count: null });
    expect(await fetchRecipeLinkCatalog()).toBeNull();
    range.mockResolvedValueOnce(page(1000, 1002)).mockResolvedValueOnce(page(3, 1003));
    expect(await fetchRecipeLinkCatalog()).toBeNull();
    range.mockRejectedValueOnce(new Error('unreachable'));
    expect(await fetchRecipeLinkCatalog()).toBeNull();
  });
});

describe('curated recipe index catalogue', () => {
  it('filters to fingerprint-verified deepened recipes, excludes stale fingerprints, strips internal fields, and pages completely', async () => {
    const firstPage = Array.from({ length: 1000 }, (_, i) => {
      if (i === 0) return makeCandidateRow(`id-${i}`, 'steamed-pork-patty', `菜${i}`);
      if (i === 1) return makeCandidateRow(`id-${i}`, 'prepmeal-batch2-01', `菜${i}`);
      if (i === 2) return makeCandidateRow(`id-${i}`, 'egg-fried-rice', `菜${i}`);
      if (i === 3) return makeCandidateRow(`id-${i}`, 'garlic-napa-xhs', `菜${i}`);
      if (i === 4) return makeCandidateRow(`id-${i}`, 'stale-fingerprint-recipe', `菜${i}`, { staleFingerprint: true });
      return makeCandidateRow(`id-${i}`, `thin-${i}`, `菜${i}`, { deepened: false });
    });
    const secondPage = [makeCandidateRow('id-1000', 'mapo-tofu', '麻婆豆腐')];
    range.mockResolvedValueOnce({ data: firstPage, error: null, count: 1001 })
      .mockResolvedValueOnce({ data: secondPage, error: null, count: 1001 });

    const curated = await fetchCuratedRecipeIndexCatalog();
    expect(selection).toHaveBeenCalledWith(
      'id, slug, name, method, base_servings, meal_role, is_complete_meal, primary_protein, diet, source_data',
      { count: 'exact' },
    );
    expect(range.mock.calls).toEqual([[0, 999], [1000, 1999]]);
    expect(curated).toEqual([
      { id: 'id-0', slug: 'steamed-pork-patty', name: '菜0', meal_role: 'protein_main', is_complete_meal: false },
      { id: 'id-1000', slug: 'mapo-tofu', name: '麻婆豆腐', meal_role: 'protein_main', is_complete_meal: false },
    ]);
    expect(curated?.[0]).not.toHaveProperty('source_data');
    expect(curated?.[0]).not.toHaveProperty('ingredients');
    expect(curated?.[0]).not.toHaveProperty('steps');
  });

  it('returns null when count mismatches or child verification fails', async () => {
    const valid = makeCandidateRow('1', 'steamed-pork-patty', '蒸肉餅');
    range.mockResolvedValueOnce({ data: [valid], error: null, count: 5 });
    expect(await fetchCuratedRecipeIndexCatalog()).toBeNull();

    childState.failTable = 'recipe_ingredients';
    range.mockResolvedValueOnce({ data: [valid], error: null, count: 1 });
    expect(await fetchCuratedRecipeIndexCatalog()).toBeNull();
  });
});
