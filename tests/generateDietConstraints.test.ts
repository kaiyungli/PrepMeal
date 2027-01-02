import { inspectVisiblePlan } from '@/features/generate/utils/visiblePlan';
import { describe, expect, it } from 'vitest';
import { filterMealCandidates, passesRestrictions } from '@/features/generate/utils/mealFilters';
import { planWeekAdvanced } from '@/lib/mealPlanner';
import { replaceRecipeInPlan } from '@/features/generate/engine/recipeReplacer';
import { getCandidatesForAddRandom } from '@/features/generate/hooks/useGenerateHandlers';
import { COMPOSITION_CONFIG } from '@/constants/composition';
import { getPlanAvailabilityWarnings } from '@/features/generate/utils/planAvailability';

const chicken = { id: 'c', name: '雞', primary_protein: 'chicken', meal_role: 'protein_main', diet: ['high_protein'] };
const tofu = { ...chicken, id: 't', name: '豆腐', primary_protein: 'tofu', diet: ['vegetarian'] };
const side = { ...tofu, id: 's', name: '菜心', primary_protein: 'vegetarian', meal_role: 'veg_side' };
const fishSide = { ...side, id: 'f', name: '魚露椰菜', diet: [], primary_protein: 'fish' };
const all = [chicken, tofu, side, fishSide];

describe('Generate dietary constraints', () => {
  it('never fills a vegetarian plan with meat to satisfy a nutrition target', () => {
    const filters = { diet: ['vegetarian', 'high_protein'] };
    expect(filterMealCandidates(all, filters, [], 'meat_veg')).toEqual([]);
    const high = { ...tofu, diet: ['vegetarian', 'high_protein'] };
    expect(filterMealCandidates([...all, high], filters, [], 'meat_veg')).toEqual([side, high]);
    expect(passesRestrictions(chicken, filters.diet, [])).toBe(false);
  });

  it('keeps all other diet requirements and speed filters on vegetables', () => {
    const slow = { ...side, speed: 'slow', diet: ['vegetarian', 'low_fat'] };
    const fast = { ...slow, speed: 'quick' };
    expect(filterMealCandidates([slow, fast, { ...fast, diet: ['low_fat'] }],
      { diet: ['vegetarian', 'low_fat'], speed: ['quick'] }, [])).toEqual([fast]);
  });

  it('does not turn a side into a standalone high protein meal or admit excluded proteins', () => {
    const complete = { ...tofu, meal_role: 'complete_meal' };
    expect(filterMealCandidates([complete, side], { diet: ['high_protein'] }, [], 'complete_meal')).toEqual([]);
    expect(passesRestrictions({ ...side, protein: ['egg', 'beef'] }, [], ['beef'])).toBe(false);
    expect(filterMealCandidates(all, { protein: ['chicken'] }, ['chicken'], 'meat_veg')).toEqual([]);
  });

  it.each([{ diet: ['high_protein'], protein: [] }, { protein: ['chicken'], diet: [] }])('scopes %o to mains across generation, locking, replacing and adding', filters => {
    const pool = filterMealCandidates(all, filters, [], 'meat_veg');
    expect(pool).toEqual([chicken, side, fishSide]);
    const plan = planWeekAdvanced(pool, { ...COMPOSITION_CONFIG.meat_veg, dailyComposition: 'meat_veg',
      daysPerWeek: 1, isWeekend: () => false, cuisines: [], exclusions: [], cookingConstraints: [], budget: 'normal',
      pantryIngredients: [], lockedSlots: { 'mon-0': true, 'mon-1': true }, lockedRecipes: { 'mon-0': tofu, 'mon-1': side } });
    expect(plan.mon.map(r => r?.id)).toEqual(['c', 's']);
    expect(replaceRecipeInPlan(plan, 'mon', 1, pool)?.mon[1]?.id).toBe('f');
    expect(getCandidatesForAddRandom(pool, { mon: [null, side] }, 'mon', 'protein_main')).toEqual([chicken]);
    expect(getPlanAvailabilityWarnings({ recipes: pool, composition: 'meat_veg', daysPerWeek: 1 })).toEqual([]);
  });
});

describe('visible dinner validation', () => {
  it('finds sides without mains and hidden days even with valid replacement candidates', () => {
    const grid = { mon: [null, side], tue: [null, null], wed: [tofu, null], thu: [] };
    const raw = { ...grid, tue: [chicken, null], fri: [chicken] };
    expect(inspectVisiblePlan(grid, raw, 'meat_veg', true))
      .toEqual({ missingMainDays: [1, 2], hasRestrictedSlots: true });
    expect(inspectVisiblePlan(grid, grid, 'meat_veg', true))
      .toEqual({ missingMainDays: [1], hasRestrictedSlots: false });
  });

  it('accepts either main slot and respects the complete-meal setting', () => {
    const grid = { mon: [null, tofu, side], tue: [{ meal_role: 'complete_meal' }, null, side] };
    expect(inspectVisiblePlan(grid, grid, 'two_meat_one_veg', true).missingMainDays).toEqual([]);
    expect(inspectVisiblePlan(grid, grid, 'two_meat_one_veg', false).missingMainDays).toEqual([2]);
    expect(inspectVisiblePlan({ mon: [side] }, {}, 'complete_meal', true).missingMainDays).toEqual([1]);
  });
});
