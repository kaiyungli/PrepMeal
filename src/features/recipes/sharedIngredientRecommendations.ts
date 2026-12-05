import { mapRawCategoryToKey } from '@/features/shopping-list/mappers';
import type { ShoppingCategoryKey } from '@/features/shopping-list/types';
import type { RecipeLink } from './recipeLinks';

export interface SharedIngredientAnchor {
  id: string;
  name: string;
  category: string;
  is_optional?: boolean;
}

export interface SharedIngredientMatch {
  recipeId: string;
  recipe: RecipeLink;
  ingredient: { id: string; name: string; slug: string; category: string };
  optional?: boolean;
}

export interface SharedIngredientRecommendation extends RecipeLink {
  ingredients: Array<{ id: string; name: string }>;
}

// Use the actual shopping taxonomy: no pantry, seasoning, dry staples or
// unknown categories. Exclude frequent minor aromatics and butter by their
// catalogue slugs even when classified as fresh vegetables/dairy.
const FRESH_CATEGORIES = new Set<ShoppingCategoryKey>(['meat','seafood','tofu_egg','vegetable','dairy','frozen']);
const STAPLE_SLUGS = new Set(['water','garlic','ginger','spring-onion','butter']);
const eligibleCategory = (category: string) => FRESH_CATEGORIES.has(mapRawCategoryToKey(category));

export function eligibleSharedIngredientIds(ingredients: SharedIngredientAnchor[]): string[] {
  return [...new Set(ingredients.filter(row => row.id && row.name && row.is_optional !== true &&
    eligibleCategory(row.category)).map(row => row.id))].sort();
}

/** Rank by exact shared required ingredient IDs, not name similarity or
 * inferred leftovers. Every returned reason is tied to the selected recipe.
 */
export function selectSharedIngredientRecommendations(
  current: { id: string; slug: string; ingredients: SharedIngredientAnchor[] },
  matches: SharedIngredientMatch[],
  existingSlugs: string[] = [],
): SharedIngredientRecommendation[] {
  const eligible = new Set(eligibleSharedIngredientIds(current.ingredients));
  const excluded = new Set([current.slug, ...existingSlugs]);
  const groups = new Map<string, { recipe: RecipeLink; ingredients: Map<string,string> }>();
  for (const row of matches) {
    const ingredient = row.ingredient;
    if (!row.recipeId || row.recipeId === current.id || !row.recipe.slug || !row.recipe.name ||
      excluded.has(row.recipe.slug) || row.optional === true || !eligible.has(ingredient.id) ||
      !ingredient.name || !eligibleCategory(ingredient.category) ||
      STAPLE_SLUGS.has(ingredient.slug)) continue;
    if (!groups.has(row.recipeId)) groups.set(row.recipeId, { recipe: row.recipe, ingredients: new Map() });
    groups.get(row.recipeId)!.ingredients.set(ingredient.id, ingredient.name);
  }
  const seenSlugs = new Set<string>();
  return [...groups.values()]
    .map(group => ({ ...group.recipe, ingredients: [...group.ingredients.entries()]
      .map(([id,name]) => ({id,name})).sort((a,b) => a.name.localeCompare(b.name,'zh-Hant-HK') || a.id.localeCompare(b.id)) }))
    .sort((a,b) => b.ingredients.length - a.ingredients.length || a.slug.localeCompare(b.slug))
    .filter(row => { if (seenSlugs.has(row.slug)) return false; seenSlugs.add(row.slug); return true; })
    .slice(0,4);
}
