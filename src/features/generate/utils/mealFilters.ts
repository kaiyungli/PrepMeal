import { getEffectiveDiet, recipeMatchesFilters, type FilterRecipe } from '@/constants/filters';
import { matchesConfiguredSlotRole, matchesSlotRole, type SlotRoleRecipe } from '@/lib/slotRoles';
import { normalizeIngredients } from '@/lib/ingredientNormalizer';

type Candidate = FilterRecipe & SlotRoleRecipe & { protein?: string[] | null };
type Filters = Record<string, string[]>;

export function isVegetarianTag(tag: string) {
  return tag === 'vegetarian' || tag === 'egg_lacto';
}

// Apply to every slot, including already generated recipes when preferences change.
export function passesRestrictions(recipe: Candidate, diet: string[], exclusions: string[]) {
  const tags = getEffectiveDiet(recipe);
  if (!diet.every(tag => !isVegetarianTag(tag) || tags.includes(tag))) return false;
  if (!exclusions.length) return true;
  const proteins = [...(recipe.protein || [])];
  if (recipe.primary_protein) proteins.push(recipe.primary_protein);
  const blocked = normalizeIngredients(exclusions);
  return !normalizeIngredients(proteins).some(protein => blocked.includes(protein));
}

// Only Generate scopes protein targets to mains. Catalogue search retains its
// independent multi-select semantics. Never relax an unknown dietary constraint.
export function filterMealCandidates<R extends Candidate>(
  recipes: R[], filters: Filters, exclusions: string[],
  composition?: string, allowCompleteMeal?: boolean,
): R[] {
  const { diet = [], protein = [], ...shared } = filters;
  const matches = recipes.filter(recipe => {
    try {
      if (!passesRestrictions(recipe, diet, exclusions)) return false;
      const side = matchesSlotRole(recipe, 'veg_side') && !matchesSlotRole(recipe, 'complete_meal');
      const tags = getEffectiveDiet(recipe);
      if (!diet.every(tag => (side && tag === 'high_protein') || tags.includes(tag))) return false;
      return recipeMatchesFilters(recipe, side ? shared : { ...shared, protein });
    } catch {
      return false;
    }
  });
  // A side alone is not a dinner. Let the empty-state UI explain this case.
  if (composition && (protein.length || diet.length || exclusions.length)) {
    const role = composition === 'complete_meal' ? 'complete_meal' : 'protein_main';
    if (!matches.some(r => matchesConfiguredSlotRole(r, role, composition, allowCompleteMeal))) return [];
  }
  return matches;
}
