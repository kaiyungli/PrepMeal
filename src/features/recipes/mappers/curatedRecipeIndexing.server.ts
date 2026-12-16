import type { SupabaseClient } from '@supabase/supabase-js';
import {
  CURATED_MIN_COOKING_TIPS,
  hasDeepenedEditorialGuidance,
  isCleanIndexableSlug,
  isIndexableRecipeRow,
} from '@/lib/seoIndexing';
import { recipeEditorialGuidance, type EditorialGuidance } from './recipeEditorialGuidance';
import type { RecipeDetailRow, RecipeIngredient, RecipeStep } from '../services/getRecipeDetail';

export const CURATED_RECIPE_FINGERPRINT_FIELDS =
  'id, slug, name, method, base_servings, meal_role, is_complete_meal, primary_protein, diet, source_data';

export const CURATED_SITEMAP_RECIPE_FIELDS = `${CURATED_RECIPE_FINGERPRINT_FIELDS}, updated_at`;

const CURATED_INGREDIENT_FIELDS =
  'id, recipe_id, quantity, is_optional, prep_note, unit:units(code, name), ingredients(id, name)';
const CURATED_STEP_FIELDS = 'id, recipe_id, step_no, text';
const CHILD_ID_CHUNK_SIZE = 25;
const CHILD_PAGE_SIZE = 1000;

export interface CuratedRecipeCandidateRow {
  id: string;
  slug?: string | null;
  name: string;
  method?: string | null;
  base_servings?: number | null;
  meal_role?: string | null;
  is_complete_meal?: boolean | null;
  primary_protein?: string | null;
  diet?: string[] | null;
  source_data?: unknown;
  updated_at?: string | null;
}

export interface CuratedRecipeVerificationInput extends CuratedRecipeCandidateRow {
  ingredients?: RecipeIngredient[] | null;
  steps?: RecipeStep[] | null;
}

type JoinedChildIngredientRow = {
  recipe_id: string;
  quantity: number | null;
  is_optional?: boolean | null;
  prep_note?: string | null;
  unit: { code: string; name?: string | null } | { code: string; name?: string | null }[] | null;
  ingredients: { id: string; name: string } | { id: string; name: string }[] | null;
};

type ChildStepRow = {
  recipe_id: string;
  step_no: number;
  text: string;
};

function toRecipeDetailRow(recipe: CuratedRecipeVerificationInput): RecipeDetailRow {
  return {
    id: recipe.id,
    slug: recipe.slug ?? null,
    name: recipe.name,
    image_url: null,
    cuisine: null,
    difficulty: null,
    method: recipe.method ?? null,
    total_time_minutes: null,
    cook_time_minutes: null,
    prep_time_minutes: null,
    calories_per_serving: null,
    protein_g: null,
    carbs_g: null,
    fat_g: null,
    meal_role: recipe.meal_role ?? null,
    primary_protein: recipe.primary_protein ?? null,
    dish_type: null,
    diet: recipe.diet ?? null,
    is_complete_meal: Boolean(recipe.is_complete_meal),
    created_at: '',
    base_servings: recipe.base_servings ?? null,
    source_data: recipe.source_data,
    ingredients: recipe.ingredients ?? [],
    steps: recipe.steps ?? [],
  };
}

/**
 * Single server-side source of truth for curated indexability across /recipes/[id],
 * /sitemap.xml, and /recipes curated index. Verifies slug hygiene, editorial guidance
 * policy, AND cryptographic source_fingerprint against hydrated ingredients & steps.
 */
export function evaluateCuratedRecipeIndexability(
  recipe: CuratedRecipeVerificationInput,
): { indexable: boolean; editorial: EditorialGuidance } {
  const editorial = recipeEditorialGuidance(toRecipeDetailRow(recipe));
  const indexable = Boolean(
    isCleanIndexableSlug(recipe.slug) &&
      hasDeepenedEditorialGuidance(recipe.source_data) &&
      (editorial.cooking_tips?.length ?? 0) >= CURATED_MIN_COOKING_TIPS &&
      (editorial.pairing_suggestions?.length ?? 0) >= 1,
  );
  return { indexable, editorial };
}

export function isVerifiedIndexableRecipe(recipe: CuratedRecipeVerificationInput): boolean {
  return evaluateCuratedRecipeIndexability(recipe).indexable;
}

async function fetchChunkedChildRows<Row>(
  supabase: Pick<SupabaseClient, 'from'>,
  table: 'recipe_ingredients' | 'recipe_steps',
  fields: string,
  recipeIds: string[],
): Promise<Row[] | null> {
  const collected: Row[] = [];
  for (let start = 0; start < recipeIds.length; start += CHILD_ID_CHUNK_SIZE) {
    const chunk = recipeIds.slice(start, start + CHILD_ID_CHUNK_SIZE);
    let total: number | null = null;
    let fetched = 0;
    for (let from = 0; ; from += CHILD_PAGE_SIZE) {
      const { data, error, count } = await supabase
        .from(table)
        .select(fields, { count: 'exact' })
        .in('recipe_id', chunk)
        .order('id', { ascending: true })
        .range(from, from + CHILD_PAGE_SIZE - 1);
      if (error || !data) return null;
      if (count != null) {
        if (total !== null && count !== total) return null;
        total = count;
      }
      const pageRows = data as unknown as Row[];
      collected.push(...pageRows);
      fetched += pageRows.length;
      if (total !== null) {
        if (fetched === total) break;
        if (pageRows.length === 0 || fetched > total) return null;
      } else if (pageRows.length < CHILD_PAGE_SIZE) {
        break;
      }
    }
  }
  return collected;
}

/**
 * Filters public recipe rows to those passing metadata policy AND hydrated
 * source_fingerprint verification. Returns null if any hydration query fails so
 * callers (sitemap / curated index) never publish an unverified partial set.
 */
export async function filterVerifiedIndexableRecipes<T extends CuratedRecipeCandidateRow>(
  supabase: Pick<SupabaseClient, 'from'>,
  rows: T[],
): Promise<T[] | null> {
  const candidates = rows.filter(row => isIndexableRecipeRow(row));
  if (candidates.length === 0) return [];

  try {
    const candidateIds = candidates.map(candidate => candidate.id);
    const [ingredientRows, stepRows] = await Promise.all([
      fetchChunkedChildRows<JoinedChildIngredientRow>(
        supabase,
        'recipe_ingredients',
        CURATED_INGREDIENT_FIELDS,
        candidateIds,
      ),
      fetchChunkedChildRows<ChildStepRow>(
        supabase,
        'recipe_steps',
        CURATED_STEP_FIELDS,
        candidateIds,
      ),
    ]);

    if (!ingredientRows || !stepRows) return null;

    const ingredientsByRecipeId = new Map<string, RecipeIngredient[]>();
    for (const row of ingredientRows) {
      const unit = Array.isArray(row.unit) ? row.unit[0] : row.unit;
      const ingredient = Array.isArray(row.ingredients) ? row.ingredients[0] : row.ingredients;
      const list = ingredientsByRecipeId.get(row.recipe_id) ?? [];
      list.push({
        id: ingredient?.id || '',
        name: ingredient?.name || '',
        slug: '',
        shopping_category: null,
        quantity: row.quantity ?? 1,
        is_optional: row.is_optional === true,
        prep_note: row.prep_note ?? null,
        unit: unit ? { code: unit.code, name: unit.name ?? '' } : null,
      });
      ingredientsByRecipeId.set(row.recipe_id, list);
    }

    const stepsByRecipeId = new Map<string, RecipeStep[]>();
    for (const row of stepRows) {
      const list = stepsByRecipeId.get(row.recipe_id) ?? [];
      list.push({
        step_no: row.step_no,
        text: row.text,
        time_seconds: null,
      });
      stepsByRecipeId.set(row.recipe_id, list);
    }

    return candidates.filter(candidate =>
      isVerifiedIndexableRecipe({
        ...candidate,
        ingredients: ingredientsByRecipeId.get(candidate.id) ?? [],
        steps: stepsByRecipeId.get(candidate.id) ?? [],
      }),
    );
  } catch {
    return null;
  }
}
