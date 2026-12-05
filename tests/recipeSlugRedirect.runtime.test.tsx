import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getRedirectStatus } from 'next/dist/lib/redirect-status';
import { LEGACY_RECIPE_REDIRECTS } from '@/constants/legacyRecipeRedirects';
import { RECIPE_SLUG_RENAMES } from '@/constants/recipeSlugRenames';

const loadRecipeDetailMock = vi.hoisted(() => vi.fn());
vi.mock('next/head', () => ({ default: () => null }));
vi.mock('next/router', () => ({ useRouter: () => ({ pathname: '/recipes/[id]', asPath: '/recipes/a', isFallback: false, events: { on() {}, off() {} } }) }));
vi.mock('@/features/layout/hooks/useHeaderController', () => ({
  useHeaderController: () => ({ isAuthenticated: false, loading: false, loggingOut: false,
    navLinks: [], trustLinks: [], isActiveRoute: () => false, handleLogout() {}, onFavoritesIntent() {} }),
}));
vi.mock('@/lib/recipeStructuredData.tsx', () => ({ RecipeStructuredData: () => null }));
vi.mock('@/features/recipes', () => ({ loadRecipeDetail: loadRecipeDetailMock }));
vi.mock('@/lib/recipesServer', () => ({ fetchRecipeLinkCatalog: vi.fn().mockResolvedValue(null) }));
vi.mock('@/utils/perf', () => ({ measurePageLoadMetrics: () => () => {} }));

import { getStaticProps } from '@/pages/recipes/[id]';
const missing = { recipe: null, error: 'Recipe not found' };
const notFound = { notFound: true, revalidate: 300 };
const oldSlug = 'prepmeal-25-01-nikujaga';
const target = { recipe: { id: 'r', slug: 'nikujaga' }, error: null };

describe('recipe page for an old slug', () => {
  beforeEach(() => loadRecipeDetailMock.mockReset());

  it('redirects all 100 old slugs with Next HTTP 308 only after confirming their exact public target', async () => {
    for (const [from, to] of Object.entries(RECIPE_SLUG_RENAMES)) {
      loadRecipeDetailMock.mockReset().mockResolvedValueOnce(missing)
        .mockResolvedValueOnce({ recipe: { id: 'r', slug: to }, error: null });
      const result = await getStaticProps({ params: { id: from } });
      expect(result).toEqual({ redirect: { destination: `/recipes/${encodeURIComponent(to)}`, permanent: true }, revalidate: 300 });
      expect(getRedirectStatus(result.redirect!)).toBe(308);
      expect(loadRecipeDetailMock.mock.calls.map(([slug]) => slug)).toEqual([from, to]);
    }
  });

  it('redirects all 11 retired recipe URLs via the guarded public target lookup', async () => {
    for (const [from,to] of Object.entries(LEGACY_RECIPE_REDIRECTS)) {
      loadRecipeDetailMock.mockReset().mockResolvedValueOnce(missing)
        .mockResolvedValueOnce({recipe:{id:'r',slug:to},error:null});
      const result=await getStaticProps({params:{id:from}});
      expect(result).toEqual({redirect:{destination:`/recipes/${encodeURIComponent(to)}`,permanent:true},revalidate:300});
      expect(getRedirectStatus(result.redirect!)).toBe(308);
      expect(loadRecipeDetailMock.mock.calls.map(([slug])=>slug)).toEqual([from,to]);
    }
  });
  it('does not override a currently public retired-source slug or redirect to a missing target', async () => {
    loadRecipeDetailMock.mockResolvedValueOnce({recipe:{id:'r',slug:'wood-ear-salad'},error:null});
    expect(await getStaticProps({params:{id:'wood-ear-salad'}})).toMatchObject({props:{recipe:{slug:'wood-ear-salad'}}});
    expect(loadRecipeDetailMock).toHaveBeenCalledTimes(1);
    loadRecipeDetailMock.mockReset().mockResolvedValueOnce(missing).mockResolvedValueOnce(missing);
    expect(await getStaticProps({params:{id:'wood-ear-salad'}})).toEqual(notFound);
    loadRecipeDetailMock.mockReset().mockResolvedValueOnce(missing);
    expect(await getStaticProps({params:{id:'baby-bok-choy-soup'}})).toEqual(notFound);
    expect(loadRecipeDetailMock).toHaveBeenCalledTimes(1);
  });

  it('serves the old slug unchanged before the database rename, without a target query', async () => {
    loadRecipeDetailMock.mockResolvedValue({ recipe: { id: 'r', slug: oldSlug }, error: null });
    const result = await getStaticProps({ params: { id: oldSlug } });
    expect(result).toMatchObject({ props: { recipe: { id: 'r', slug: oldSlug } } });
    expect(loadRecipeDetailMock).toHaveBeenCalledTimes(1);
  });

  it.each(['no-such-recipe', 'constructor', 'toString', '__proto__', '../nikujaga', '%2Fnikujaga'])('does not redirect unknown or unsafe key %s', async id => {
    loadRecipeDetailMock.mockResolvedValue(missing);
    expect(await getStaticProps({ params: { id } })).toEqual(notFound);
    expect(loadRecipeDetailMock).toHaveBeenCalledTimes(1);
  });

  it.each(['Recipe fetch failed', 'Supabase is not configured', null])('fails regeneration when the source lookup is inconclusive: %s', async error => {
    loadRecipeDetailMock.mockResolvedValueOnce({ recipe: null, error });
    await expect(getStaticProps({ params: { id: oldSlug } })).rejects.toThrow('Recipe fetch failed');
    expect(loadRecipeDetailMock).toHaveBeenCalledTimes(1);
  });

  it.each([null, target.recipe])('fails regeneration when the redirect target lookup fails', async recipe => {
    loadRecipeDetailMock.mockResolvedValueOnce(missing).mockResolvedValueOnce({ recipe, error: 'Recipe fetch failed' });
    await expect(getStaticProps({ params: { id: oldSlug } })).rejects.toThrow('Recipe fetch failed');
    expect(loadRecipeDetailMock).toHaveBeenCalledTimes(2);
  });

  it.each([missing, { recipe: { id: 'r', slug: 'wrong-target' }, error: null }])('never redirects to a missing, private or mismatched target', async result => {
    loadRecipeDetailMock.mockResolvedValueOnce(missing).mockResolvedValueOnce(result);
    expect(await getStaticProps({ params: { id: oldSlug } })).toEqual(notFound);
    expect(loadRecipeDetailMock).toHaveBeenCalledTimes(2);
  });
});
