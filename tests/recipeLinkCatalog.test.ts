import { beforeEach, describe, expect, it, vi } from 'vitest';
const { range, visibility, slugFilter, selection } = vi.hoisted(() => ({ range: vi.fn(), visibility: vi.fn(), slugFilter: vi.fn(), selection: vi.fn() }));
vi.mock('@/lib/supabaseServer', () => ({ supabaseServer: {
  from: () => ({ select: (fields: string, options: unknown) => { selection(fields, options); return ({ eq: (column: string, value: boolean) => {
    visibility(column, value);
    return { not: (column: string, operator: string, value: null) => {
      slugFilter(column, operator, value);
      return { order: () => ({ range }) };
    } };
  } }); } }),
} }));
import { fetchCuratedRecipeIndexCatalog, fetchRecipeLinkCatalog } from '@/lib/recipesServer';
beforeEach(() => { range.mockReset(); visibility.mockReset(); slugFilter.mockReset(); selection.mockReset(); });
const page = (n: number, count: number) => ({ data: Array.from({ length: n }, (_, i) => ({ slug: `recipe-${i}` })), error: null, count });
const deepenedSource = {
  editorial_guidance: {
    version: 1,
    reviewed_on: '2026-12-16',
    cooking_tips: ['備料', '火候', '補救', '配搭'],
  },
};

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
  it('filters to indexable deepened recipes, strips source_data, and pages completely', async () => {
    const firstPage = Array.from({ length: 1000 }, (_, i) => ({
      id: `id-${i}`,
      slug:
        i === 0
          ? 'steamed-pork-patty'
          : i === 1
            ? 'prepmeal-batch2-01'
            : i === 2
              ? 'egg-fried-rice'
              : i === 3
                ? 'garlic-napa-xhs'
                : `thin-${i}`,
      name: `菜${i}`,
      meal_role: 'protein_main',
      is_complete_meal: false,
      source_data: i <= 3 ? deepenedSource : null,
    }));
    const secondPage = [{
      id: 'id-1000',
      slug: 'mapo-tofu',
      name: '麻婆豆腐',
      meal_role: 'protein_main',
      is_complete_meal: false,
      source_data: deepenedSource,
    }];
    range.mockResolvedValueOnce({ data: firstPage, error: null, count: 1001 })
      .mockResolvedValueOnce({ data: secondPage, error: null, count: 1001 });

    const curated = await fetchCuratedRecipeIndexCatalog();
    expect(selection).toHaveBeenCalledWith('id, slug, name, meal_role, is_complete_meal, source_data', { count: 'exact' });
    expect(range.mock.calls).toEqual([[0, 999], [1000, 1999]]);
    expect(curated).toEqual([
      { id: 'id-0', slug: 'steamed-pork-patty', name: '菜0', meal_role: 'protein_main', is_complete_meal: false },
      { id: 'id-1000', slug: 'mapo-tofu', name: '麻婆豆腐', meal_role: 'protein_main', is_complete_meal: false },
    ]);
    expect(curated?.[0]).not.toHaveProperty('source_data');
  });

  it('returns null when count mismatches or fetch fails', async () => {
    range.mockResolvedValueOnce({ data: [{ id: '1', slug: 'a', name: 'A', source_data: deepenedSource }], error: null, count: 5 });
    expect(await fetchCuratedRecipeIndexCatalog()).toBeNull();
  });
});
