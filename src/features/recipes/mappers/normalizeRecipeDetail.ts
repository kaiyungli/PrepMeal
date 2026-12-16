/**
 * Recipe Detail Normalizer
 * 
 * Single source for normalizing recipe detail data.
 * Transforms raw DB response to API response shape.
 */
import type { RecipeDetailRow, RecipeIngredient } from '../services/getRecipeDetail';
import { recipeProvenance, type RecipeProvenance } from './recipeProvenance';
import { vegetarianProductNote } from '@/constants/vegetarianProductNotes';
import { recipeEditorialGuidance, type EditorialGuidance } from './recipeEditorialGuidance';
import { CURATED_MIN_COOKING_TIPS, isIndexableRecipeRow } from '@/lib/seoIndexing';

export interface NormalizedRecipe extends RecipeProvenance, EditorialGuidance {
  dietary_notes?: string[];
  is_indexable?: boolean;
  slug: string | null;
  base_servings: number | null;
  description: string | null;
  id: string | number;
  name: string;
  image_url: string | null;
  cuisine: string | null;
  difficulty: string | null;
  method: string | null;
  total_time_minutes: number | null;
  cook_time_minutes: number | null;
  prep_time_minutes: number | null;
  calories_per_serving: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  meal_role: string | null;
  primary_protein: string | null;
  dish_type: string | null;
  diet: string[] | null;
  is_complete_meal: boolean;
  ingredients: Array<{
    id: string;
    name: string;
    quantity: number;
    is_optional: boolean;
    prep_note: string | null;
    unit: string | { code: string; name: string } | null;
    category: string;
  }>;
  steps: string[];
  created_at: string;
}

/**
 * Normalize recipe detail from DB to API response shape
 * @param recipe - Raw recipe row
 * @returns Normalized recipe
 */
export function normalizeRecipeDetail(recipe: RecipeDetailRow): NormalizedRecipe {
  // Normalize ingredients - preserve real quantity and unit
  const normalizedIngredients: NormalizedRecipe['ingredients'] = (recipe.ingredients || []).map(
    (ing: RecipeIngredient) => ({
      id: ing.id || '',
      name: ing.name || '',
      quantity: ing.quantity ?? 1,
      is_optional: ing.is_optional === true,
      prep_note: ing.prep_note ?? null,
      unit: ing.unit || '',
      category: ing.shopping_category || 'other'
    })
  );

  // Normalize steps - convert to string array
  const normalizedSteps = (recipe.steps || []).map((step) => 
    step.text || ''
  ).filter(Boolean);

  const editorial = recipeEditorialGuidance(recipe);

  return {
    dietary_notes: [vegetarianProductNote(recipe.diet, recipe.ingredients || [])].filter((note): note is string => Boolean(note)),
    slug: recipe.slug || null,
    ...recipeProvenance(recipe.source_data),
    ...editorial,
    is_indexable: isIndexableRecipeRow(recipe) && (editorial.cooking_tips?.length ?? 0) >= CURATED_MIN_COOKING_TIPS,
    base_servings: Number.isFinite(Number(recipe.base_servings)) && Number(recipe.base_servings) > 0 ? Number(recipe.base_servings) : null,
    description: recipe.description || null,
    id: recipe.id,
    name: recipe.name || '未知食譜',
    image_url: recipe.image_url || null,
    cuisine: recipe.cuisine || null,
    difficulty: recipe.difficulty || null,
    method: recipe.method || null,
    total_time_minutes: recipe.total_time_minutes || null,
    cook_time_minutes: recipe.cook_time_minutes || null,
    prep_time_minutes: recipe.prep_time_minutes || null,
    calories_per_serving: recipe.calories_per_serving ?? null,
    protein_g: recipe.protein_g ?? null,
    carbs_g: recipe.carbs_g ?? null,
    fat_g: recipe.fat_g ?? null,
    meal_role: recipe.meal_role ?? null,
    primary_protein: recipe.primary_protein || null,
    dish_type: recipe.dish_type || null,
    diet: recipe.diet || null,
    is_complete_meal: recipe.is_complete_meal || false,
    ingredients: normalizedIngredients,
    steps: normalizedSteps,
    created_at: recipe.created_at
  };
}
