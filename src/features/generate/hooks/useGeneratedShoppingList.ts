import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchGeneratedPlanShoppingList } from '../services/fetchGeneratedPlanShoppingList';
import type { ShoppingListViewModel } from '@/features/shopping-list/types';
import { perfLog } from '@/utils/perf';
import { useOptionalSelections, selectionKey, scopeSelections } from '@/features/shopping-list/optionalSelections';

interface Options {
  planBlocked?: boolean;
  excludeBeef?: boolean;
  weeklyPlan: Record<string, Array<{ id?: string | number | null } | null>>;
  pantryIngredients: string[];
  servings: number;
  isAuthenticated: boolean;
  userId: string | null;
  getAccessToken: () => Promise<string | null>;
  traceId?: string;
}
interface ListState {
  key: string;
  view: ShoppingListViewModel | null;
  error: string | null;
  loading: boolean;
}

export const SESSION_EXPIRED_MESSAGE = '登入已失效，請重新登入';
export const SHOPPING_LIST_LOAD_FAILED_MESSAGE = '暫時未能整理購物清單，請稍後再試。';

// The service error carries the HTTP status and raw response body for logs;
// people only see a fixed message (the session one tells them what to do).
export function shoppingListErrorMessage(error: unknown): string {
  return error instanceof Error && error.message === SESSION_EXPIRED_MESSAGE
    ? SESSION_EXPIRED_MESSAGE
    : SHOPPING_LIST_LOAD_FAILED_MESSAGE;
}
export function useGeneratedShoppingList({ planBlocked = false, excludeBeef = false, weeklyPlan, pantryIngredients, servings,
  isAuthenticated, userId, getAccessToken, traceId }: Options) {
  // Preserve repeated recipes: each occurrence contributes to shopping quantities.
  const { selections: allSelections } = useOptionalSelections(userId);
  const recipeIds = Object.values(weeklyPlan || {}).flat().flatMap(recipe => recipe?.id ? [String(recipe.id)] : []).sort();
  const selections = scopeSelections(allSelections, recipeIds);
  const optionalKey = JSON.stringify([excludeBeef, selectionKey(selections)]);
  const previousSelection = useRef({ userId, optionalKey });
  const key = JSON.stringify([planBlocked, userId, isAuthenticated, recipeIds, servings, pantryIngredients.slice().sort(), optionalKey]);
  const [state, setState] = useState<ListState | null>(null);
  const [showShoppingList, setShowShoppingList] = useState(false);
  const requestRef = useRef<{ active: boolean } | null>(null);
  const invalidate = useCallback(() => {
    if (requestRef.current) requestRef.current.active = false;
    requestRef.current = null;
  }, []);
  // A plan/account transition or unmount invalidates even an unresolved token lookup.
  useEffect(() => invalidate, [key, invalidate]);
  const current = state?.key === key ? state : null;
  const shoppingListView = current?.view ?? null;
  const shoppingListError = current?.error ?? null;
  const isShoppingListLoading = current?.loading ?? false;

  const load = useCallback(async (preload: boolean) => {
    if (planBlocked) return;
    const log = (stage: string, duration = 0, meta = {}) => perfLog({ event: 'shopping_list',
      stage, label: `shopping_list.${stage}`, duration, meta });
    if (!preload) log('open_click', 0, { selectedRecipeCount: recipeIds.length });
    if (!preload) setShowShoppingList(true);
    if (shoppingListView) {
      if (!preload) log('memory_hit', 0, { hasView: true, hasError: false });
      return;
    }
    if (preload && (isShoppingListLoading || recipeIds.length === 0)) return;
    invalidate();
    const request = { active: true };
    requestRef.current = request;
    setState({ key, view: null, error: null, loading: true });
    if (preload) log('preload_start');
    try {
      const token = isAuthenticated && userId ? await getAccessToken() : null;
      if (!request.active) return;
      if (isAuthenticated && !token) throw new Error(SESSION_EXPIRED_MESSAGE);
      const started = Date.now();
      const view = await fetchGeneratedPlanShoppingList(weeklyPlan, pantryIngredients, servings,
        { traceId, token, excludeBeef, cacheScope: userId || 'guest-preview', optionalSelections: selections });
      if (!request.active) return;
      setState({ key, view, error: null, loading: false });
      log(preload ? 'preload_ready' : 'ready', Date.now() - started, view.summary);
    } catch (error) {
      if (!request.active) return;
      setState({ key, view: null, error: preload ? null : shoppingListErrorMessage(error), loading: false });
      log(preload ? 'preload_error' : 'error', 0, { message: (error as Error).message });
    } finally {
      if (requestRef.current === request) requestRef.current = null;
    }
  }, [key, shoppingListView, isShoppingListLoading, recipeIds.length, isAuthenticated, userId,
    planBlocked, getAccessToken, weeklyPlan, pantryIngredients, servings, traceId, invalidate, selections, excludeBeef]);

  useEffect(() => {
    const previous = previousSelection.current;
    previousSelection.current = { userId, optionalKey };
    if (previous.userId === userId && previous.optionalKey !== optionalKey && showShoppingList && isAuthenticated) void load(false);
  }, [optionalKey, userId, isAuthenticated, showShoppingList, load]);

  const handleOpenShoppingList = useCallback(() => load(false), [load]);
  const preloadShoppingList = useCallback(() => load(true), [load]);
  const handleCloseShoppingList = useCallback(() => {
    invalidate();
    setShowShoppingList(false);
    setState(previous => previous ? { ...previous, loading: false } : null);
  }, [invalidate]);
  const clearShoppingList = useCallback(() => {
    invalidate();
    setState(null);
    setShowShoppingList(false);
  }, [invalidate]);

  // Discard the old loading flag too, even if unblocking restores identical IDs.
  useEffect(() => {
    if (planBlocked) clearShoppingList();
  }, [planBlocked, clearShoppingList]);

  return { shoppingListView, shoppingListError, isShoppingListLoading, showShoppingList: !planBlocked && showShoppingList,
    handleOpenShoppingList, handleCloseShoppingList, preloadShoppingList, clearShoppingList };
}
