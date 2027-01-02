import type { Recipe } from '@/lib/mealPlanner';
import { useCallback } from 'react';
import { matchesConfiguredSlotRole } from '@/lib/slotRoles';
import { getSlotRoleForIndex, matchesSlotRole, allowsCrossRoleFallback, fitsDailyCompleteMealLimit, fitsCompleteMealSetting, getOtherSlotsInDay } from '../utils/slotRoleFilter';
import { matchesBudgetPreference, preferBudgetRecipes } from '../engine/budgetPreference';
import { buildNoCandidateFeedback, FEEDBACK_DURATION_MS } from '../utils/planFeedback';
import type { GenerateNotify } from './useGeneratePlan';

const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function getRecentRecipesForDiversity(weeklyPlan: Record<string, (Recipe | null)[]>, dayKey: string): Recipe[] {
  const currentIdx = DAY_ORDER.indexOf(dayKey);
  if (currentIdx <= 0) return [];
  
  const recent: Recipe[] = [];
  for (let i = 1; i <= 2; i++) {
    const prevDay = DAY_ORDER[currentIdx - i];
    if (prevDay && weeklyPlan[prevDay]) {
      recent.push(...weeklyPlan[prevDay].filter((recipe): recipe is Recipe => !!recipe));
    }
  }
  
  return recent;
}

function hasRecentDuplicate(candidate: Recipe, recent: Recipe[]): boolean {
  if (!recent.length) return false;
  
  const recentProteins = recent.map(r => r.primary_protein).filter(Boolean);
  const recentMethods = recent.map(r => r.method).filter(Boolean);
  
  return (
    !!(candidate.primary_protein && recentProteins.includes(candidate.primary_protein)) ||
    !!(candidate.method && recentMethods.includes(candidate.method))
  );
}

function buildSelectionReasons(candidate: Recipe, slotRole: string, recent: Recipe[], budget?: string, weeklyPlan?: Record<string, (Recipe | null)[]>): string[] {
  const reasons: string[] = [];
  
  if (slotRole === 'protein_main' && candidate.primary_protein) {
    reasons.push('protein_main');
  } else if (slotRole === 'protein_main' && candidate.dish_type === 'main') {
    reasons.push('protein_main (dish_type)');
  } else if (slotRole === 'veg_side' && !candidate.primary_protein && candidate.dish_type === 'side') {
    reasons.push('veg_side');
  }
  
  if (!hasRecentDuplicate(candidate, recent)) {

  // Budget match
  if (matchesBudgetPreference(candidate, budget)) {
    reasons.push('budget_match');
  }

  // Ingredient reuse
  if (weeklyPlan) {
    const keywords = new Set<string>();
    for (const dayRecipes of Object.values(weeklyPlan)) {
      for (const r of (Array.isArray(dayRecipes) ? dayRecipes : [])) {
        if (r?.name || r?.description) {
          const text = (r.name + ' ' + (r.description || '')).toLowerCase();
          const matches = text.match(/[\u4e00-\u9fa5]{2,4}/g) || [];
          matches.slice(0, 3).forEach(m => keywords.add(m));
        }
      }
    }
    const candText = ((candidate.name || '') + ' ' + (candidate.description || '')).toLowerCase();
    if ([...keywords].some(k => candText.includes(k))) {
      reasons.push('ingredient_reuse');
    }
  }
    reasons.push('diverse');
  }
  
  return reasons;
}

/**
 * Get candidates for add-random: exact role first, then any unused recipe for
 * slots that allow a cross-role fallback. A complete-meal slot stays empty.
 */
export function getCandidatesForAddRandom(
  filteredRecipes: Recipe[],
  weeklyPlan: Record<string, (Recipe | null)[]>,
  dayKey: string,
  slotRole: string,
  // Slot being filled, composition and allowCompleteMeal, for the complete-meal rules
  slot?: { index: number; composition: string; allowCompleteMeal?: boolean }
): Recipe[] {
  // Get recipes already in this day
  const dayRecipes = (weeklyPlan[dayKey] || []).filter((recipe): recipe is Recipe => !!recipe);
  const dayRecipeIds = new Set(dayRecipes.map((r: Recipe) => r.id));

  // Filter out already-used recipes, a second complete meal for the day and
  // complete meals the allowCompleteMeal setting excludes
  const otherSlotsInDay = slot ? getOtherSlotsInDay(weeklyPlan, dayKey, slot.index, slot.composition) : dayRecipes;
  const unused = filteredRecipes.filter((r: Recipe) => !dayRecipeIds.has(r.id)
    && fitsDailyCompleteMealLimit(r, otherSlotsInDay)
    && (!slot || fitsCompleteMealSetting(r, slot.composition, slot.allowCompleteMeal)));

  // Exact role match first
  const exact = unused.filter((r: Recipe) => slot
    ? matchesConfiguredSlotRole(r, slotRole, slot.composition, slot.allowCompleteMeal)
    : matchesSlotRole(r, slotRole));
  if (exact.length > 0) return exact;

  return allowsCrossRoleFallback(slotRole) ? unused : [];
}


// Apply soft budget preference (filter, not block)
// Extract ingredient keywords from existing recipes
function getIngredientKeywords(weeklyPlan: Record<string, (Recipe | null)[]>): string[] {
  const allRecipes = Object.values(weeklyPlan).flat().flat().filter((recipe): recipe is Recipe => !!recipe);
  const keywords: string[] = [];
  
  for (const recipe of allRecipes) {
    const text = ((recipe.name || "") + " " + (recipe.description || "")).toLowerCase();
    const matches = text.match(/[一-龥]{2,4}/g) || [];
    keywords.push(...matches.slice(0, 3));
  }
  
  return [...new Set(keywords)];
}

// Apply ingredient reuse preference (soft bias)
function applyIngredientReusePreference(candidates: Recipe[], weeklyPlan: Record<string, (Recipe | null)[]>): Recipe[] {
  const keywords = getIngredientKeywords(weeklyPlan);
  if (keywords.length === 0) return candidates;
  
  const reuseCandidates = candidates.filter(c => {
    const text = ((c.name || "") + " " + (c.description || "")).toLowerCase();
    return keywords.some(k => text.includes(k));
  });
  
  return reuseCandidates.length > 0 ? reuseCandidates : candidates;
}


interface UseGenerateHandlersOptions {
  budget?: string;
  weeklyPlan: Record<string, (Recipe | null)[]>;
  setWeeklyPlan: import('react').Dispatch<import('react').SetStateAction<Record<string, (Recipe | null)[]>>>;
  lockedSlots?: Record<string, boolean>;
  unlockSlot?: (dayKey: string, index: number) => void;
  filteredRecipes: Recipe[];
  clearFilters: () => void;
  actionsClearAll: () => void;
  handleResetPlan: () => void;
  dailyComposition: string;
  allowCompleteMeal?: boolean;
  notify?: GenerateNotify;
}

export function useGenerateHandlers({
  weeklyPlan,
  setWeeklyPlan,
  lockedSlots,
  unlockSlot,
  filteredRecipes,
  clearFilters,
  actionsClearAll,
  handleResetPlan,
  dailyComposition,
  budget,
  allowCompleteMeal,
  notify,
}: UseGenerateHandlersOptions) {

  const handleAddRandomRecipe = useCallback((dayKey: string, slotIndex: number): void => {
    const slotKey = `${dayKey}-${slotIndex}`;
    const hasExistingRecipe = Boolean(weeklyPlan[dayKey]?.[slotIndex]);
    if (hasExistingRecipe && lockedSlots?.[slotKey]) {
      notify?.('此菜式已鎖定，請先解鎖再更換。', 'info', FEEDBACK_DURATION_MS);
      return;
    }
    if (!hasExistingRecipe && lockedSlots?.[slotKey]) {
      unlockSlot?.(dayKey, slotIndex);
    }
    const composition = dailyComposition || 'meat_veg';
    const nextSlotRole = getSlotRoleForIndex(composition, slotIndex);
    
    // Get candidates - exact role first, fallback to any unused
    let candidates = getCandidatesForAddRandom(
      filteredRecipes,
      weeklyPlan,
      dayKey,
      nextSlotRole,
      { index: slotIndex, composition, allowCompleteMeal }
    );
    
    if (candidates.length === 0) {
      console.warn('[generate] add random failed: no candidates', {
        dayKey,
        slotIndex,
        nextSlotRole,
        filteredCount: filteredRecipes.length,
        dayRecipeCount: (weeklyPlan[dayKey] || []).filter((recipe): recipe is Recipe => !!recipe).length,
      });
      notify?.(buildNoCandidateFeedback(nextSlotRole), 'info', FEEDBACK_DURATION_MS);
      return;
    }
    
    // Diversity filter (BEFORE preferences)
    const recent = getRecentRecipesForDiversity(weeklyPlan, dayKey);
    const diverseCandidates = candidates.filter((r: Recipe) => !hasRecentDuplicate(r, recent));
    candidates = diverseCandidates.length > 0 ? diverseCandidates : candidates;
    
    // Budget preference (after diversity)
    candidates = preferBudgetRecipes(candidates, budget);
    
    // Ingredient reuse preference (last before random)
    candidates = applyIngredientReusePreference(candidates, weeklyPlan);
    
    // Select random
    const random = candidates[Math.floor(Math.random() * candidates.length)];
    
    // Attach reasons
    const reasons = buildSelectionReasons(random, nextSlotRole, recent, budget, weeklyPlan);
    const randomWithReasons = { ...random, selectionReasons: reasons };
    
    setWeeklyPlan((prev: Record<string, (Recipe | null)[]>) => {
      const dayRecipes = [...(prev[dayKey] || [])];
      dayRecipes[slotIndex] = randomWithReasons;
      return { ...prev, [dayKey]: dayRecipes };
    });
  }, [weeklyPlan, lockedSlots, unlockSlot, filteredRecipes, setWeeklyPlan, dailyComposition, budget, allowCompleteMeal, notify]);

  const removeRecipe = useCallback((dayKey: string, index: number): void => {
    const slotKey = `${dayKey}-${index}`;
    if (lockedSlots?.[slotKey]) {
      notify?.('此菜式已鎖定，請先解鎖再移除。', 'info', FEEDBACK_DURATION_MS);
      return;
    }
    unlockSlot?.(dayKey, index);
    setWeeklyPlan((prev: Record<string, (Recipe | null)[]>) => {
      const dayRecipes = [...(prev[dayKey] || [])];
      dayRecipes[index] = null;
      return { ...prev, [dayKey]: dayRecipes };
    });
  }, [lockedSlots, notify, setWeeklyPlan, unlockSlot]);

  const handleClearPlan = useCallback((): void => {
    actionsClearAll();
    handleResetPlan();
  }, [actionsClearAll, handleResetPlan]);

  const handleClearAll = useCallback(() => {
    handleClearPlan();
    clearFilters();
  }, [handleClearPlan, clearFilters]);

  return {
    handleAddRandomRecipe,
    removeRecipe,
    handleClearPlan,
    handleClearAll,
  };
}
