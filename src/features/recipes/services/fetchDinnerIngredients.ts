import type { DinnerCombination } from '@/features/recipes/recipeLinks';
import type { ShoppingListResponse, ShoppingListViewModel } from '@/features/shopping-list/types';
import { mapShoppingListResponseToViewModel } from '@/features/shopping-list/mappers';

export function dinnerRecipeIds(dinner: DinnerCombination): string[] | null {
  const ids = dinner.dishes.map(dish => dish.id == null ? '' : String(dish.id));
  return ids.length >= 2 && ids.length <= 3 && ids.every(id => id.trim()) && new Set(ids).size === ids.length ? ids : null;
}

/** Same public calculator as guest planner. A missing dish must never become a
 * misleading total for the entire dinner. No optional selections or pantry
 * deductions: this is the base shopping list, not the user's saved plan.
 */
export async function fetchDinnerIngredients(recipeIds: string[], servings: number, signal: AbortSignal): Promise<ShoppingListViewModel> {
  if (recipeIds.length < 2 || recipeIds.length > 3 || new Set(recipeIds).size !== recipeIds.length ||
    !Number.isInteger(servings) || servings < 1 || servings > 6) throw new Error('Invalid dinner selection');
  const response = await fetch('/api/shopping-list-preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipeIds, servings, pantryIngredients: [] }),
    signal,
  });
  if (!response.ok) throw new Error('Unable to load dinner ingredients');
  const value: ShoppingListResponse = await response.json();
  if (value?.unavailableRecipeCount !== 0 || !Array.isArray(value.byRecipe) ||
    !Array.isArray(value.toBuy) || !Array.isArray(value.pantry) ||
    value.pantry.length !== 0 || value.byRecipe.length !== recipeIds.length ||
    !recipeIds.every(id => value.byRecipe.some(group => group.recipeId === id &&
      Array.isArray(group.toBuy) && group.toBuy.length > 0)) ||
    !value.toBuy.length || value.toBuy.some(section => !Array.isArray(section.items) || !section.items.length)) {
    throw new Error('Incomplete dinner ingredients');
  }
  const view = mapShoppingListResponseToViewModel(value);
  if (view.isEmpty) throw new Error('Empty dinner ingredients');
  return view;
}
