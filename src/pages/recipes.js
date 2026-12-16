'use client';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import SEO from '@/components/seo/SEO';
import { Layout } from '@/components';
import RecipeList from '@/components/RecipeList';
import RecipeFilters from '@/components/recipes/RecipeFilters';
import { RecipeIndex } from '@/components/recipes/RecipeLinkSections';
import { useRecipeFilters } from '@/hooks/useRecipeFilters';
import { useUserState } from '@/hooks/useUserState';
import Toast, { useToast } from '@/components/ui/Toast';
import { useFilteredRecipes } from '@/features/recipes/hooks/useFilteredRecipes';
import { parseRecipesQuery, serializeRecipesQuery } from '@/features/recipes/recipesUrlState';
import { perfNow, perfLog, measurePageLoadMetrics } from '@/utils/perf';
import { useNavigationDataReady } from '@/features/performance/useNavigationDataReady';

/**
 * @param {{
 *   initialRecipes: import('react').ComponentProps<typeof RecipeList>['recipes'],
 *   initialTotalCount: number,
 *   recipeIndex?: import('@/features/recipes/recipeLinks').RecipeIndexGroup[] | null
 * }} props
 */
export default function RecipesPage({ initialRecipes, initialTotalCount, recipeIndex = null }) {
  const firstLoadStartRef = useRef(perfNow());
  const dataReadyLogged = useRef(false);
  const listEndRef = useRef(null);
  const router = useRouter();
  const [initialUrlState] = useState(() =>
    typeof window !== 'undefined' && router?.isReady ? parseRecipesQuery(router.query) : null
  );
  const initialUrlKey = initialUrlState ? JSON.stringify(serializeRecipesQuery(initialUrlState)) : null;
  const prevRouterKeyRef = useRef(initialUrlKey);
  const lastSyncedKeyRef = useRef(initialUrlKey);
  const pendingUrlSyncRef = useRef(null);
  const inFlightWritesRef = useRef(new Map());
  const committedEchoesRef = useRef(new Map());
  const writeSeqRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  
  const { 
    isAuthenticated,
    isFavorite,
    toggleFavorite,
    favoritesLoading,
    favoritesError,
    favoritesMutationError,
    isPending,
  } = useUserState();
  
  const { toast, showToast } = useToast();
  useEffect(() => {
    if (favoritesMutationError) showToast(favoritesMutationError, 'error');
  }, [favoritesMutationError, showToast]);
  const handleFavoriteToggle = useCallback((recipeId) => {
    if (!isAuthenticated) {
      showToast('請先登入以收藏食譜', 'info');
      return Promise.resolve(false);
    }
    if (favoritesLoading) {
      showToast('收藏仍在載入，請稍後再試', 'info');
      return Promise.resolve(false);
    }
    return toggleFavorite(recipeId);
  }, [isAuthenticated, favoritesLoading, toggleFavorite, showToast]);

  const {
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    showFilters,
    setShowFilters,
    recipeFilterSections,
    hasFilters,
    activeFilterCount,
    clearFilters,
    filters,
    setFilters,
  } = useRecipeFilters(
    initialUrlState
      ? {
          initialFilters: initialUrlState.filters,
          initialSearchQuery: initialUrlState.searchQuery,
          initialSortBy: initialUrlState.sortBy,
        }
      : { initialSortBy: 'recommended' }
  );

  const routerReady = Boolean(router?.isReady);
  const routerKey = routerReady ? JSON.stringify(serializeRecipesQuery(parseRecipesQuery(router.query))) : null;
  const stateKey = JSON.stringify(serializeRecipesQuery({ searchQuery, sortBy, filters }));

  useEffect(() => {
    if (!routerReady || routerKey === null) return;
    if (routerKey === prevRouterKeyRef.current) return;
    prevRouterKeyRef.current = routerKey;

    let matchedSeq = null;
    for (const [seq, key] of inFlightWritesRef.current.entries()) {
      if (key === routerKey && (matchedSeq === null || seq > matchedSeq)) {
        matchedSeq = seq;
      }
    }
    const committedSeq = committedEchoesRef.current.get(routerKey);
    if (committedSeq !== undefined && (matchedSeq === null || committedSeq > matchedSeq)) {
      matchedSeq = committedSeq;
    }

    if (matchedSeq !== null) {
      for (const [key, seq] of committedEchoesRef.current.entries()) {
        if (seq <= matchedSeq) committedEchoesRef.current.delete(key);
      }
      if (routerKey === stateKey) {
        committedEchoesRef.current.clear();
      }
      return;
    }

    committedEchoesRef.current.clear();
    if (routerKey === lastSyncedKeyRef.current) return;
    lastSyncedKeyRef.current = routerKey;
    if (routerKey !== stateKey) {
      const parsed = parseRecipesQuery(JSON.parse(routerKey));
      pendingUrlSyncRef.current = routerKey;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Sync filter/search/sort state from router query once static router readies or on history navigation.
      setSearchQuery(parsed.searchQuery);
      setSortBy(parsed.sortBy);
      setFilters(parsed.filters);
    }
  }, [routerReady, routerKey, stateKey, setSearchQuery, setSortBy, setFilters]);

  useEffect(() => {
    if (!routerReady || lastSyncedKeyRef.current === null) return;
    if (pendingUrlSyncRef.current !== null) {
      if (stateKey === pendingUrlSyncRef.current) {
        pendingUrlSyncRef.current = null;
      } else {
        return;
      }
    }
    if (stateKey === lastSyncedKeyRef.current) return;
    lastSyncedKeyRef.current = stateKey;

    const seq = ++writeSeqRef.current;
    const targetKey = stateKey;
    inFlightWritesRef.current.set(seq, targetKey);

    const finishWrite = (succeeded) => {
      inFlightWritesRef.current.delete(seq);
      if (!mountedRef.current) return;
      if (succeeded) {
        if (prevRouterKeyRef.current !== targetKey) {
          committedEchoesRef.current.set(targetKey, seq);
        }
      } else if (lastSyncedKeyRef.current === targetKey && inFlightWritesRef.current.size === 0) {
        lastSyncedKeyRef.current = prevRouterKeyRef.current;
      }
    };

    try {
      const result = router?.replace?.(
        { pathname: '/recipes', query: JSON.parse(targetKey) },
        undefined,
        { shallow: true, scroll: false }
      );
      if (result && typeof result.then === 'function') {
        result.then(
          (ok) => finishWrite(ok !== false),
          () => finishWrite(false)
        );
      } else {
        finishWrite(result !== false);
      }
    } catch {
      finishWrite(false);
    }
  }, [router, routerReady, stateKey]);

  const { recipes, totalCount, loading, fetchError, loadMore, hasMore, loadingMore, isListSettled } = useFilteredRecipes(
    initialRecipes || [],
    { filters, searchQuery, sortBy, initialSortBy: 'recommended', limit: 100, initialTotalCount }
  );
  useNavigationDataReady('recipes', () => !loading && !favoritesLoading && isListSettled(), Boolean(fetchError || favoritesError));
  
  // Log page ready
  useEffect(() => {
    perfLog({
      event: 'page_load',
      stage: 'recipes_ready',
      label: 'recipes.first_load.ready',
      start: firstLoadStartRef.current,
      end: perfNow(),
    });
    return measurePageLoadMetrics();
  }, []);
  
  // Log data ready
  useEffect(() => {
    if (recipes.length > 0 && !dataReadyLogged.current) {
      dataReadyLogged.current = true;
      perfLog({
        event: 'page_load',
        stage: 'recipes_data_ready',
        label: 'recipes.first_load.data_ready',
        start: firstLoadStartRef.current,
        end: perfNow(),
        meta: {
          count: recipes.length,
          totalCount,
          hasFilters,
          search: Boolean(searchQuery?.trim()),
          sortBy
        }
      });
    }
  }, [recipes.length, totalCount, hasFilters, searchQuery, sortBy]);
  
  // Load relative to the card list, independently of the full index below it.
  useEffect(() => {
    const handleScroll = () => {
      if (!hasMore || loadingMore || loading || fetchError || !listEndRef.current) return;
      const distanceFromListEnd = listEndRef.current.getBoundingClientRect().top - window.innerHeight;
      if (distanceFromListEnd <= 1000) loadMore();
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [hasMore, loadingMore, loading, fetchError, loadMore]);

  const showErrorState = !loading && fetchError;
  const showEmptyState = !loading && !fetchError && recipes.length === 0;
  const showResults = !loading && !fetchError && recipes.length > 0;

  return (
    <Layout>
      <SEO
        title="食譜"
        description="香港家常食譜：按菜系、主要蛋白、烹調方式同所需時間篩選，每個食譜都有 1 人份材料同步驟。"
        canonical="https://eatwhathk.com/recipes"
      />

      <div className="min-h-screen bg-[#F8F3E8] py-8">
        <div className="max-w-[1100px] mx-auto px-6 md:px-8 lg:px-10 w-full">
          <h1 className="text-2xl font-bold text-[#3A2010] mb-6">食譜</h1>
          <div className="w-full">
            <RecipeFilters
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            sortBy={sortBy}
            setSortBy={setSortBy}
            showFilters={showFilters}
            setShowFilters={setShowFilters}
            recipeFilterSections={recipeFilterSections || []}
            hasFilters={hasFilters}
            activeFilterCount={activeFilterCount}
            clearFilters={clearFilters}
          />
          </div>

          {loading && (
            <div className="text-center py-16">
              <div className="text-xl text-[#9B6035]">載入中...</div>
            </div>
          )}

          {showErrorState && (
            <div className="text-center py-16">
              <div className="text-6xl mb-2">⚠️</div>
              <h3 className="text-xl font-bold text-[#3A2010] mb-2">載入食譜失敗</h3>
              <p className="text-sm text-[#C0A080] mb-6">{fetchError}</p>
              <button onClick={clearFilters} className="px-6 py-3 rounded-full bg-[#9B6035] text-white font-medium hover:opacity-95">清除篩選</button>
            </div>
          )}

          {showEmptyState && (
            <div className="text-center py-16">
              <div className="text-6xl mb-2">😕</div>
              <h3 className="text-xl font-bold text-[#3A2010] mb-2">暫時冇符合條件嘅食譜</h3>
              <p className="text-sm text-[#C0A080] mb-6">試下修改搜尋字詞或調整篩選條件</p>
              <button onClick={clearFilters} className="px-6 py-3 rounded-full bg-[#9B6035] text-white font-medium hover:opacity-95">清除篩選</button>
            </div>
          )}

          {showResults && (
            <div className="mt-6">
              <div className="mb-4 text-sm text-[#7A7A7A]">
                共 {totalCount} 個食譜
              </div>
              <RecipeList
                recipes={recipes}
                isFavorite={isFavorite}
                isPending={isPending}
                onFavoriteClick={handleFavoriteToggle}
              />
              <div ref={listEndRef} data-recipe-list-end aria-hidden="true" className="h-px" />
              {loadingMore && (
                <div className="text-center py-6 text-[#AA7A50]">
                  載入更多...
                </div>
              )}
              {!hasMore && recipes.length > 0 && (
                <div className="text-center py-6 text-[#AA7A50]">
                  已顯示全部食譜
                </div>
              )}
            </div>
          )}

          <RecipeIndex groups={recipeIndex} curated />
        </div>
      </div>

      {toast && <Toast toast={toast} />}
    </Layout>
  );
}

export async function getStaticProps() {
  const _start = Date.now();
  console.log('[recipes-page] getStaticProps_start');
  const { fetchRecommendedRecipesForServerWithTotal, fetchCuratedRecipeIndexCatalog } = await import('@/lib/recipesServer');
  const { groupRecipeIndex } = await import('@/features/recipes/recipeLinks');
  try {
    const [{ recipes: initialRecipes, total: initialTotalCount }, curatedCatalogue] = await Promise.all([
      fetchRecommendedRecipesForServerWithTotal(24),
      fetchCuratedRecipeIndexCatalog(),
    ]);
    const recipeIndex = curatedCatalogue ? groupRecipeIndex(curatedCatalogue) : null;
    const duration_ms = Date.now() - _start;
    console.log('[recipes-page] getStaticProps_done', {
      duration_ms,
      count: initialRecipes?.length || 0,
      total: initialTotalCount
    });
    return {
      props: { initialRecipes, initialTotalCount, recipeIndex },
      revalidate: 60
    };
  } catch (err) {
    const duration_ms = Date.now() - _start;
    console.error('[recipes-page] getStaticProps_failed', {
      duration_ms,
      error: String(err)
    });
    // Preserve the previous complete page on an ISR regeneration failure.
    throw err;
  }
}
