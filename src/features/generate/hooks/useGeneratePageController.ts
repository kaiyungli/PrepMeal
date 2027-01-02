/**
 * useGeneratePageController - Main orchestration hook for Generate page
 * Composes: useGenerateData + useFilteredRecipes + useGeneratePlan + useGenerateHandlers + useGenerateActions
 */
import { useMemo, useState, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { COMPOSITION_CONFIG } from '@/constants/composition';
import { useGeneratePreferences } from '@/hooks/useGeneratePreferences';

type GeneratePreferences = ReturnType<typeof useGeneratePreferences>;

import { useGenerateDraft } from './useGenerateDraft';

import { useGenerateData } from './useGenerateData';
import { useFilteredRecipes } from './useFilteredRecipes';
import { useGeneratePlan } from './useGeneratePlan';
import { useGenerateHandlers } from './useGenerateHandlers';
import { useGenerateActions } from './useGenerateActions';
import type { GenerateNotify } from './useGeneratePlan';
import { isVegetarianTag, passesRestrictions } from '../utils/mealFilters';
import { getVisiblePlan, inspectVisiblePlan } from '../utils/visiblePlan';
import { getPlanAvailabilityWarnings } from '../utils/planAvailability';

export function useGeneratePageController({
  preferences,
  traceId,
  showToast,
}: {
  preferences: GeneratePreferences;
  traceId?: string;
  // Page toast for empty-slot and failed replace/add feedback
  showToast?: GenerateNotify;
}) {
  // Auth
  const { isAuthenticated, user, getAccessToken } = useAuth();
  
  // Use passed-in preferences
  const { daysPerWeek, dailyComposition, servings, budget, filters, setFilters, clearFilters, allowCompleteMeal } = preferences;
  
  // Calculate effective dishes per day from composition config
  const effectiveDishesPerDay = COMPOSITION_CONFIG[dailyComposition as keyof typeof COMPOSITION_CONFIG]?.dishesPerDay || preferences.dishesPerDay;
  
  // Data hook
  const data = useGenerateData();
  
  // Filtered recipes
  const filteredRecipes = useFilteredRecipes({
    allRecipes: data.allRecipes,
    exclusions: preferences.exclusions,
    filters,
    composition: dailyComposition,
    allowCompleteMeal,
    traceId
  });
  
  // Plan hook
  const plan = useGeneratePlan({
    filteredRecipes,
    dailyComposition,
    daysPerWeek,
    effectiveDishesPerDay,
    cuisines: preferences.cuisines,
    exclusions: preferences.exclusions,
    cookingConstraints: preferences.cookingConstraints,
    budget: budget || 'normal',
    allowCompleteMeal: allowCompleteMeal,
    pantryIngredients: data.pantryIngredients,
    traceId,
    notify: showToast,
  });
  
  const excludeBeef = preferences.exclusions.includes('beef');
  const diet: string[] = filters.diet ?? [];
  // Keep the underlying draft intact while editing. Restricted slots must
  // disappear from the grid, shopping list and save payload together.
  const safePlan = useMemo<typeof plan.weeklyPlan>(() => {
    const selectedDiet: string[] = filters.diet ?? [];
    if (!selectedDiet.some(isVegetarianTag) && !preferences.exclusions.length) return plan.weeklyPlan;
    return Object.fromEntries(Object.entries(plan.weeklyPlan).map(([day, slots]) => [
      day, slots.map(recipe => recipe && passesRestrictions(recipe, selectedDiet, preferences.exclusions) ? recipe : null),
    ]));
  }, [plan.weeklyPlan, filters.diet, preferences.exclusions]);

  // What the grid shows; save, shopping list and counts use only this
  const visiblePlan = useMemo(
    () => getVisiblePlan(safePlan, daysPerWeek, effectiveDishesPerDay),
    [safePlan, daysPerWeek, effectiveDishesPerDay]
  );

  const { hasRestrictedSlots, missingMainDays } = inspectVisiblePlan(
    visiblePlan, plan.weeklyPlan, dailyComposition as keyof typeof COMPOSITION_CONFIG, allowCompleteMeal
  );
  // Candidate counts govern new generation only. Validate existing dinners by their visible mains.
  const planBlocked = missingMainDays.length > 0
    || data.loadingRecipes || !!data.recipesError;

  const availabilityWarnings = useMemo(() => getPlanAvailabilityWarnings({
    recipes: filteredRecipes, composition: dailyComposition, daysPerWeek,
    cuisines: preferences.cuisines, exclusions: preferences.exclusions, allowCompleteMeal,
    weeklyPlan: plan.weeklyPlan, lockedSlots: plan.lockedSlots,
  }), [filteredRecipes, dailyComposition, daysPerWeek, preferences.cuisines,
    preferences.exclusions, allowCompleteMeal, plan.weeklyPlan, plan.lockedSlots]);
  
  const draft = useGenerateDraft({ userId: user?.id ?? null, allRecipes: data.allRecipes,
    loadingRecipes: data.loadingRecipes, recipesError: data.recipesError, preferences,
    weeklyPlan: plan.weeklyPlan, lockedSlots: plan.lockedSlots,
    setWeeklyPlan: plan.setWeeklyPlan, setLockedSlots: plan.setLockedSlots });

  // Actions hook (called once)
  const actions = useGenerateActions({
    excludeBeef,
    vegetarian: diet.some(isVegetarianTag),
    loginRedirect: draft.prepareLogin,
    shoppingProgress: excludeBeef ? { ...draft.shoppingProgress, excludeBeef: true } : draft.shoppingProgress,
    planBlocked,
    weeklyPlan: visiblePlan,
    pantryIngredients: data.pantryIngredients,
    servings,
    daysPerWeek,
    isAuthenticated,
    userId: user?.id ?? null,
    getAccessToken,
    traceId
  });
  
  // Handlers hook (reuses actions)
  const handlers = useGenerateHandlers({
    weeklyPlan: safePlan,
    setWeeklyPlan: plan.setWeeklyPlan,
    lockedSlots: plan.lockedSlots,
    unlockSlot: plan.unlockSlot,
    filteredRecipes,
    clearFilters,
    actionsClearAll: actions.handleClearAll,
    handleResetPlan: plan.handleResetPlan,
    dailyComposition,
    budget,
    allowCompleteMeal,
    notify: showToast,
  });
  
  // Filter accordion state
  const [isFilterExpanded, setIsFilterExpanded] = useState(true);
  const handleToggleFilterExpanded = useCallback(() => {
    setIsFilterExpanded(function(prev) {
      
      return !prev;
    });
  }, []);
  
  // Derived state (no setState during render)
  const hasRecipes = useMemo(() => 
    Object.values(visiblePlan).some(arr => Array.isArray(arr) && arr.some(Boolean)),
    [visiblePlan]
  );
  
  const hasGenerated = hasRecipes;
  const selectedCount = useMemo(() => 
    Object.values(visiblePlan).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.filter(Boolean).length : 0), 0),
    [visiblePlan]
  );
  
  return {
    draft,
    // Preferences
    preferences,
    daysPerWeek,
    servings,
    effectiveDishesPerDay,
    
    // Data
    allRecipes: data.allRecipes,
    loadingRecipes: data.loadingRecipes,
    recipesError: data.recipesError,
    retryRecipes: data.retryRecipes,
    availabilityWarnings,
    hasRestrictedSlots,
    missingMainDays,
    planBlocked,
    pantryIngredients: data.pantryIngredients,
    filteredRecipes,
    
    // Plan
    weeklyPlan: safePlan,
    setWeeklyPlan: plan.setWeeklyPlan,
    lockedSlots: plan.lockedSlots,
    handleGenerate: () => { draft.resetShoppingProgress(); plan.handleGenerate(); },
    handleReplaceRecipe: plan.handleReplaceRecipe,
    handleResetPlan: plan.handleResetPlan,
    lockSlot: plan.lockSlot,
    unlockSlot: plan.unlockSlot,
    
    // Actions
    selectedRecipe: actions.selectedRecipe,
    modalLoading: actions.modalLoading,
    shoppingListView: actions.shoppingListView,
    shoppingListError: actions.shoppingListError,
    showShoppingList: actions.showShoppingList,
    isShoppingListLoading: actions.isShoppingListLoading,
    saveNotice: actions.saveNotice,
    isSaving: actions.isSaving,
    preloadShoppingList: actions.preloadShoppingList,
    handleOpenShoppingList: actions.handleOpenShoppingList,
    handleCopyShoppingList: actions.handleCopyShoppingList,
    handleCloseShoppingList: actions.handleCloseShoppingList,
    handleSave: actions.handleSave,
    handleRecipeClick: actions.handleRecipeClick,
    handleCloseRecipe: actions.handleCloseRecipe,
    
    // Handlers
    handleAddRandomRecipe: handlers.handleAddRandomRecipe,
    removeRecipe: handlers.removeRecipe,
    handleClearPlan: () => { draft.resetShoppingProgress(); handlers.handleClearPlan(); },
    handleClearAll: () => { draft.resetShoppingProgress(); handlers.handleClearAll(); preferences.setExclusions([]); },
    
    // Filters
    filters,
    setFilters,
    
    // Filter accordion
    isFilterExpanded,
    setIsFilterExpanded,
    handleToggleFilterExpanded,
    
    // Derived
    hasGenerated,
    hasRecipes,
    selectedCount,
  };
}
