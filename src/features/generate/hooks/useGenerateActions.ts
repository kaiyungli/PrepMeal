import { excludeOptionalIngredient } from '@/constants/optionalDiet';
import type { RecipeDetailContentProps } from '@/components/RecipeDetailContent';
type DetailRecipe = NonNullable<RecipeDetailContentProps['recipe']>;
import { useState, useRef, useCallback, useEffect } from 'react';
import { useGeneratedShoppingList } from './useGeneratedShoppingList';
import { normalizePlanForSave, saveGeneratedPlan } from '../index';
import { resolvePlanName } from '../mappers/normalizePlanForSave';
import { formatShoppingListCopyText } from '@/features/shopping-list/mappers';

import type { ShoppingProgress } from '@/features/shopping-list/progress/model';

interface UseGenerateActionsOptions {
  planBlocked?: boolean;
  excludeBeef?: boolean;
  vegetarian?: boolean;
  shoppingProgress?: ShoppingProgress;
  loginRedirect?: () => string;
  weeklyPlan: Record<string, ({ id: string | number } | null)[]>;
  pantryIngredients: string[];
  servings: number;
  daysPerWeek: number;
  isAuthenticated: boolean;
  userId: string | null;
  getAccessToken: () => Promise<string | null>;
  traceId?: string;
}

export function useGenerateActions({
  planBlocked = false,
  excludeBeef = false,
  vegetarian = false,
  shoppingProgress,
  loginRedirect,
  weeklyPlan,
  pantryIngredients,
  servings,
  daysPerWeek,
  isAuthenticated,
  userId,
  getAccessToken,
  traceId,
}: UseGenerateActionsOptions) {
  // Modal State
  const [selectedRecipe, setSelectedRecipe] = useState<DetailRecipe | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const recipeCache = useRef(new Map());
  const clickStartRef = useRef<number>(0);
  const recipeRequestRef = useRef<AbortController | null>(null);
  const recipeRequestVersion = useRef(0);
  const cancelRecipeRequest = useCallback(() => {
    recipeRequestVersion.current += 1;
    recipeRequestRef.current?.abort();
    recipeRequestRef.current = null;
  }, []);
  useEffect(() => cancelRecipeRequest, [cancelRecipeRequest]);

  const { shoppingListView, showShoppingList, isShoppingListLoading, shoppingListError,
    preloadShoppingList, handleOpenShoppingList, handleCloseShoppingList, clearShoppingList,
  } = useGeneratedShoppingList({ planBlocked, excludeBeef, weeklyPlan, pantryIngredients, servings, isAuthenticated, userId, getAccessToken, traceId });

  // Save State
  const [saveNotice, setSaveNotice] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const saveInFlightRef = useRef(false);

  // Recipe click handler
  const handleRecipeClick = useCallback(async (recipe: { id: string | number }) => {
    cancelRecipeRequest();
    const version = recipeRequestVersion.current;
    clickStartRef.current = performance.now();
    
    if (recipeCache.current.has(recipe.id)) {
      const cached = recipeCache.current.get(recipe.id);
      setSelectedRecipe(cached);
      setModalLoading(false);
      return;
    }
    
    const controller = new AbortController();
    recipeRequestRef.current = controller;
    const isCurrent = () => recipeRequestVersion.current === version && !controller.signal.aborted;
    setModalLoading(true);
    
    try {
      const res = await fetch('/api/recipes/' + recipe.id, {
        signal: controller.signal,
        headers: traceId ? { 'x-perf-trace-id': traceId } : undefined
      });
      if (!isCurrent()) return;
      if (!res.ok) throw new Error('Recipe detail request failed: ' + res.status);
      const data = await res.json();
      if (!isCurrent()) return;
      
      const recipeDetail = data?.recipe ?? null;
      if (!recipeDetail || recipeDetail.id !== recipe.id) throw new Error('Invalid recipe detail payload');
      
      recipeCache.current.set(recipe.id, recipeDetail);
      setSelectedRecipe(recipeDetail);
      
    } catch (error) {
      if (isCurrent()) console.error('Recipe fetch error:', error);
    } finally {
      if (isCurrent()) {
        recipeRequestRef.current = null;
        setModalLoading(false);
      }
    }
  }, [traceId, cancelRecipeRequest]);

  const handleCloseRecipe = useCallback(() => {
    cancelRecipeRequest();
    setSelectedRecipe(null);
    setModalLoading(false);
  }, [cancelRecipeRequest]);

  // Copy shopping list
  const handleCopyShoppingList = useCallback(async () => {
    if (!shoppingListView) return false;
    
    const copyText = formatShoppingListCopyText(shoppingListView);
    
    try {
      await navigator.clipboard.writeText(copyText);
      setSaveNotice('✅ 已複製到剪貼簿');
      setTimeout(() => setSaveNotice(''), 3000);
      return true;
    } catch {
      setSaveNotice('❌ 複製失敗，請選取清單文字複製');
      setTimeout(() => setSaveNotice(''), 3000);
      return false;
    }
  }, [shoppingListView]);

  // Save handler
  const handleSave = useCallback(async (customName?: string) => {
    // State updates are asynchronous; the ref also blocks same-tick clicks
    // and retained callbacks while token retrieval is still pending.
    if (planBlocked || saveInFlightRef.current) return;
    if (!isAuthenticated) {
      try {
        const redirect = loginRedirect ? loginRedirect() : window.location.pathname;
        window.location.href = '/login?redirect=' + encodeURIComponent(redirect);
      } catch {
        setSaveNotice('未能保留登入前草稿，請保留此頁，稍後再試。');
      }
      return;
    }

    const payload = normalizePlanForSave(weeklyPlan, servings, daysPerWeek);
    if (shoppingProgress) payload.shopping_progress = shoppingProgress;
    if (customName !== undefined) {
      const name = customName.trim();
      if (name.length > 100) {
        alert('餐單名稱不可超過 100 個字元');
        return;
      }
      payload.name = resolvePlanName(payload.name, name);
    }
    if (payload.items.length === 0) {
      alert('No meal plan to save');
      return;
    }

    saveInFlightRef.current = true;
    setIsSaving(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        alert('登入狀態已失效，請重新登入');
        window.location.href = '/login?redirect=' + encodeURIComponent(window.location.pathname);
        return;
      }
      const result = await saveGeneratedPlan(payload, token);
      if (!result.success) throw new Error(result.error);
      setSaveNotice(`✅ 已保存餐單：${payload.name}`);
      setTimeout(() => setSaveNotice(''), 3000);
    } catch (e) {
      alert('保存失敗: ' + (e as Error).message);
    } finally {
      saveInFlightRef.current = false;
      setIsSaving(false);
    }
  }, [planBlocked, isAuthenticated, getAccessToken, weeklyPlan, servings, daysPerWeek, loginRedirect, shoppingProgress]);

  const handleClearAll = useCallback(() => {
    handleCloseRecipe();
    clearShoppingList();
    setSaveNotice('');
  }, [handleCloseRecipe, clearShoppingList]);

  return {
    selectedRecipe: selectedRecipe && (vegetarian || excludeBeef) ? {
      ...selectedRecipe,
      ingredients: selectedRecipe.ingredients?.filter(item => !item.is_optional ||
        !excludeOptionalIngredient({ ...item, name: item.name || item.display_name }, vegetarian, excludeBeef)),
    } : selectedRecipe,
    modalLoading,
    handleRecipeClick,
    handleCloseRecipe,
    shoppingListView,
    showShoppingList,
    isShoppingListLoading,
    shoppingListError,
    preloadShoppingList,
    handleOpenShoppingList,
    handleCloseShoppingList,
    handleCopyShoppingList,
    saveNotice,
    isSaving,
    handleSave,
    handleClearAll,
  };
}
