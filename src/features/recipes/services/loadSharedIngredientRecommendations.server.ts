import { supabaseServer } from '@/lib/supabaseServer';
import type { RelatedRecipes } from '@/features/recipes/recipeLinks';
import { eligibleSharedIngredientIds, selectSharedIngredientRecommendations,
  type SharedIngredientAnchor, type SharedIngredientMatch, type SharedIngredientRecommendation } from '@/features/recipes/sharedIngredientRecommendations';

const PAGE_SIZE = 1000;
const FIELDS = 'recipe_id, ingredient_id, is_optional, ingredients!inner(id,name,slug,shopping_category), recipes!inner(id,slug,name,is_public)';

type Anchor = { id: string | number; slug: string | null; ingredients: SharedIngredientAnchor[] };
type IngredientRelation = { id: string; name: string; slug: string | null; shopping_category: string | null };
type RecipeRelation = { id: string; slug: string | null; name: string | null; is_public: boolean };
type MatchRow = { recipe_id: string; ingredient_id: string; is_optional: boolean | null;
  ingredients: IngredientRelation | IngredientRelation[] | null; recipes: RecipeRelation | RecipeRelation[] | null };
const single = <T>(row: T | T[] | null): T | null => Array.isArray(row) ? row[0] ?? null : row;

/** One paginated lookup of public required recipe-ingredient rows, by actual
 * ingredient IDs. Any query failure omits this supplementary section, never
 * interrupts the existing recipe page or publishes a truncated result.
 */
export async function loadSharedIngredientRecommendations(current: Anchor, related: RelatedRecipes): Promise<SharedIngredientRecommendation[]> {
  if (!supabaseServer || !current.slug) return [];
  const ids = eligibleSharedIngredientIds(current.ingredients);
  if (!ids.length) return [];
  try {
    const rows: SharedIngredientMatch[] = [];
    let total: number | null = null;
    let fetched = 0;
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error, count } = await supabaseServer
        .from('recipe_ingredients').select(FIELDS,{count:'exact'})
        .in('ingredient_id',ids).neq('recipe_id',String(current.id))
        .eq('recipes.is_public',true).or('is_optional.is.null,is_optional.eq.false')
        .order('recipe_id',{ascending:true}).order('ingredient_id',{ascending:true})
        .range(from,from+PAGE_SIZE-1);
      if (error || !data || count == null || (total !== null && count !== total)) return [];
      total = count;
      fetched += data.length;
      for (const row of data as unknown as MatchRow[]) {
        const ingredient = single(row.ingredients);
        const recipe = single(row.recipes);
        if (!ingredient || !recipe || recipe.is_public !== true ||
          row.is_optional === true || ingredient.id !== row.ingredient_id ||
          recipe.id !== row.recipe_id || !recipe.slug || !recipe.name) continue;
        rows.push({ recipeId: recipe.id, recipe: {slug:recipe.slug,name:recipe.name},
          ingredient: {id:ingredient.id,name:ingredient.name,slug:ingredient.slug || '',category:ingredient.shopping_category || ''} });
      }
      if (fetched === total) break;
      if (data.length < PAGE_SIZE || fetched > total) return [];
    }
    const visiblePairings = related.dinners?.length
      ? related.dinners.flatMap(d => d.dishes.filter(dish => !dish.current))
      : related.pairWith;
    const existingSlugs = [...visiblePairings,...related.similar].map(recipe => recipe.slug);
    return selectSharedIngredientRecommendations({id:String(current.id),slug:current.slug,ingredients:current.ingredients},rows,existingSlugs);
  } catch {
    return [];
  }
}
