/**
 * Recipe Detail Service
 *
 * Single source for fetching recipe detail from database.
 * Uses RPC function get_recipe_detail_json for single DB round trip.
 * Falls back to direct reads when the RPC is unavailable on an older schema.
 */
import { supabaseServer } from '@/lib/supabaseServer';

// Server-side timing helper
const perfNow = () => Date.now();

export interface RecipeIngredient {
  id: string;
  name: string;
  slug: string;
  shopping_category: string | null;
  quantity: number;
  is_optional?: boolean;
  prep_note?: string | null;
  unit: { code: string; name: string } | null;
}

export interface RecipeStep {
  step_no: number;
  text: string;
  time_seconds: number | null;
}

type JoinedIngredientRow = {
  quantity: number | null;
  is_optional?: boolean | null;
  prep_note?: string | null;
  unit: { code: string; name: string } | { code: string; name: string }[] | null;
  ingredients: { id: string; name: string; slug: string; shopping_category: string | null } | { id: string; name: string; slug: string; shopping_category: string | null }[] | null;
};

function mapIngredientRow(row: JoinedIngredientRow): RecipeIngredient {
  const unit = Array.isArray(row.unit) ? row.unit[0] : row.unit;
  const ingredient = Array.isArray(row.ingredients) ? row.ingredients[0] : row.ingredients;
  return {
    id: ingredient?.id || '', name: ingredient?.name || '', slug: ingredient?.slug || '',
    shopping_category: ingredient?.shopping_category || null, quantity: row.quantity ?? 1,
    is_optional: row.is_optional === true, prep_note: row.prep_note ?? null,
    unit: unit ? { code: unit.code, name: unit.name } : null,
  };
}

export interface RecipeDetailRow {
  slug?: string | null;
  base_servings?: number | null;
  source_data?: unknown;
  description?: string | null;
  id: string;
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
  meal_role?: string | null;
  primary_protein: string | null;
  dish_type: string | null;
  diet: string[] | null;
  is_complete_meal: boolean;
  created_at: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
}

/**
 * Load recipe detail with ingredients and steps
 * @param recipeIdOrSlug - Recipe ID or slug
 * @param traceId - Optional trace ID for performance tracking
 * @returns Recipe detail row
 */
export async function getRecipeDetail(recipeIdOrSlug: string, traceId?: string): Promise<RecipeDetailRow> {
  const fnStart = perfNow();
  const supabase = supabaseServer;

  if (!supabase) {
    throw new Error('Supabase is not configured');
  }

  // Try RPC first for single DB round trip
  const rpcStart = perfNow();
  const { data: rpcRecipe, error: rpcError } = await supabase.rpc(
    'get_recipe_detail_json',
    { p_id_or_slug: recipeIdOrSlug }
  );

  console.log('[recipe-detail] rpc_done', {
    traceId,
    duration_ms: Math.round((perfNow() - rpcStart) * 100) / 100,
    id_or_slug: recipeIdOrSlug,
    hasRecipe: Boolean(rpcRecipe),
    hasError: Boolean(rpcError)
  });

  // If RPC succeeds, return directly
  if (!rpcError && rpcRecipe) {
    if (!Array.isArray(rpcRecipe.ingredients) || !Array.isArray(rpcRecipe.steps)) {
      throw new Error('Recipe fetch failed');
    }
    let detail = rpcRecipe;
    const needsIngredientMetadata = rpcRecipe.ingredients.some(
      (ingredient: RecipeIngredient) => ingredient.is_optional === undefined || ingredient.prep_note === undefined
    );
    // Older RPC versions omit these columns. Re-check public visibility when
    // hydrating with the server client, which bypasses RLS.
    if (rpcRecipe.base_servings === undefined || rpcRecipe.source_data === undefined || rpcRecipe.slug === undefined || rpcRecipe.meal_role === undefined || needsIngredientMetadata) {
      const { data, error } = await supabase.from('recipes')
        .select('base_servings, source_data, description, slug, meal_role')
        .eq('id', rpcRecipe.id).eq('is_public', true).maybeSingle();
      if (error) throw new Error('Recipe fetch failed');
      if (!data) throw new Error('Recipe not found');
      detail = { ...rpcRecipe, base_servings: data.base_servings ?? null,
        meal_role: data.meal_role ?? null, source_data: data.source_data ?? null, description: data.description ?? null, slug: data.slug ?? null };
    }
    if (needsIngredientMetadata) {
      const { data, error } = await supabase.from('recipe_ingredients')
        .select('quantity, is_optional, prep_note, unit:units(id, code, name, display_name_zh), ingredients(id, name, slug, shopping_category)')
        .eq('recipe_id', detail.id);
      if (error || !data) throw new Error('Recipe fetch failed');
      detail = { ...detail, ingredients: data.map(mapIngredientRow) };
    }
    const resolvedId = detail.id;
    const ingredientCount = detail.ingredients.length;
    const stepCount = detail.steps.length;

    console.log('[recipe-detail] service_total', {
      traceId,
      duration_ms: Math.round((perfNow() - fnStart) * 100) / 100,
      resolved_id: resolvedId,
      ingredient_count: ingredientCount,
      step_count: stepCount,
      source: 'rpc'
    });

    return detail as RecipeDetailRow;
  }

  // The RPC only returns public recipes, so a null result without an error
  // means "not found or not public". It must never fall through to the
  // service-role fallback below, which bypasses RLS.
  if (!rpcError) {
    throw new Error('Recipe not found');
  }

  // Avoid issuing more queries when the database timed out or failed.
  // The compatibility path is only for installations missing this RPC.
  const canFallback = rpcError.code === 'PGRST202';
  console.error('[recipe-detail] rpc_failed', {
    traceId,
    id_or_slug: recipeIdOrSlug,
    code: rpcError.code,
    error: rpcError.message,
    fallback: canFallback,
  });
  if (!canFallback) throw new Error('Recipe fetch failed');

  // Legacy multi-query approach
  // Detect UUID vs slug - UUIDs follow specific pattern
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(recipeIdOrSlug);

  // Build base query - optimized select (only needed fields)
  const baseQuery = supabase
    .from('recipes')
    .select(`
      id,
      slug,
      name,
      image_url,
      description,
      base_servings,
      source_data,
      difficulty,
      method,
      speed,
      calories_per_serving,
      protein_g,
      carbs_g,
      fat_g,
      total_time_minutes,
      cook_time_minutes,
      prep_time_minutes,
      cuisine,
      meal_role,
      primary_protein,
      dish_type,
      diet,
      is_complete_meal,
      created_at
    `)
    // supabaseServer is service-role and bypasses RLS, so public visibility
    // must be enforced here explicitly.
    .eq('is_public', true);

  // Query by id or slug
  const recipeQueryStart = perfNow();
  const recipeResult = isUuid
    ? await baseQuery.eq('id', recipeIdOrSlug).maybeSingle()
    : await baseQuery.eq('slug', recipeIdOrSlug).maybeSingle();
  const recipeQueryMs = perfNow() - recipeQueryStart;

  const { data: recipe, error: recipeError } = recipeResult;

  if (recipeError) {
    console.error('[recipe-detail] recipe_query_failed', { 
      traceId,
      id_or_slug: recipeIdOrSlug, 
      error: recipeError.message 
    });
    // Keep raw database errors in server logs only.
    throw new Error('Recipe fetch failed');
  }

  if (!recipe) {
    throw new Error('Recipe not found');
  }

  // CRITICAL: Use recipe.id from the fetched row, NOT the original route param
  const resolvedRecipeId = recipe.id;
  console.log('[recipe-detail] recipe_query_done', {
    traceId,
    duration_ms: Math.round(recipeQueryMs * 100) / 100,
    id_or_slug: recipeIdOrSlug,
    resolved_id: resolvedRecipeId
  });

  // Fetch related data in parallel using resolvedRecipeId
  const ingredientsQueryStart = perfNow();
  const stepsQueryStart = perfNow();
  
  const ingredientsResultPromise = supabase
    .from('recipe_ingredients')
    .select(`
      quantity,
      is_optional,
      prep_note,
      unit:units(id, code, name, display_name_zh),
      ingredients(id, name, slug, shopping_category)
    `)
    .eq('recipe_id', resolvedRecipeId);

  const stepsResultPromise = supabase
    .from('recipe_steps')
    .select('step_no, text, time_seconds')
    .eq('recipe_id', resolvedRecipeId)
    .order('step_no');

  const [ingredientsResult, stepsResult] = await Promise.all([
    ingredientsResultPromise,
    stepsResultPromise
  ]);

  if (ingredientsResult.error) {
    console.error('[recipe-detail] ingredients_query_failed', { 
      traceId,
      resolved_id: resolvedRecipeId, 
      error: ingredientsResult.error.message 
    });
  }
  if (stepsResult.error) {
    console.error('[recipe-detail] steps_query_failed', { 
      traceId,
      resolved_id: resolvedRecipeId, 
      error: stepsResult.error.message 
    });
  }

  if (ingredientsResult.error || stepsResult.error || !ingredientsResult.data || !stepsResult.data) {
    throw new Error('Recipe fetch failed');
  }
  const ingredientCount = ingredientsResult.data.length;
  const stepCount = stepsResult.data.length;

  console.log('[recipe-detail] ingredients_query_done', {
    traceId,
    duration_ms: Math.round((perfNow() - ingredientsQueryStart) * 100) / 100,
    resolved_id: resolvedRecipeId,
    ingredient_count: ingredientCount
  });
  
  console.log('[recipe-detail] steps_query_done', {
    traceId,
    duration_ms: Math.round((perfNow() - stepsQueryStart) * 100) / 100,
    resolved_id: resolvedRecipeId,
    step_count: stepCount
  });
  
  console.log('[recipe-detail] related_queries_done', { 
    traceId,
    resolved_id: resolvedRecipeId, 
    ingredient_count: ingredientCount, 
    step_count: stepCount 
  });
  
  // Transform ingredients with joined unit (no separate query needed)
  const ingredients = ingredientsResult.data.map(mapIngredientRow);

  const steps = stepsResult.data.map((s) => ({
    step_no: s.step_no,
    text: s.text,
    time_seconds: s.time_seconds
  }));

  const totalMs = Math.round((Date.now() - fnStart) * 100) / 100;
  console.log('[recipe-detail] service_total', {
    traceId,
    duration_ms: totalMs,
    resolved_id: resolvedRecipeId,
    ingredient_count: ingredientCount,
    step_count: stepCount,
    source: 'fallback'
  });

  return {
    ...recipe,
    ingredients,
    steps
  };
}
