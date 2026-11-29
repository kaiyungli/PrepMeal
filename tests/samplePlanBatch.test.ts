import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadMealPlanExample } from '@/features/guides/samplePlan.server';
import { SAMPLE_PLAN_SLUGS } from '@/features/guides/samplePlan';

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('@/lib/supabaseServer', () => ({ supabaseServer: { from } }));

const recipes = SAMPLE_PLAN_SLUGS.map((slug, index) => ({
  id: `recipe-${index}`, slug, name: slug, base_servings: 1, diet: [],
}));
const ingredients = recipes.map(recipe => ({
  quantity: 1, recipe_id: recipe.id, ingredient_id: 'spinach',
  ingredients: { id: 'spinach', name: '菠菜', slug: 'spinach', shopping_category: 'vegetable' },
  recipes: { id: recipe.id, name: recipe.name },
  units: { code: 'g', display_name_zh: '克' },
  is_optional: false,
}));
const timeout = { code: '57014', message: 'canceling statement due to statement timeout' };

function mockDatabase({
  recipeRows = recipes, ingredientRows = ingredients,
  recipeError = null as typeof timeout | null, ingredientError = null as typeof timeout | null,
} = {}) {
  const lookup = vi.fn().mockResolvedValue({ data: recipeError ? null : recipeRows, error: recipeError });
  const publicRecipes = vi.fn().mockReturnValue({ in: lookup });
  const publicIngredients = vi.fn().mockResolvedValue({ data: ingredientError ? null : ingredientRows, error: ingredientError });
  const byId = vi.fn().mockReturnValue({ eq: publicIngredients });
  const ingredientSelect = vi.fn().mockReturnValue({ in: byId });
  from.mockImplementation(table => {
    if (table === 'recipes') return { select: () => ({ eq: publicRecipes }) };
    if (table === 'recipe_ingredients') return { select: ingredientSelect };
    throw new Error(`Unexpected table: ${table}`);
  });
  return { lookup, publicRecipes, publicIngredients, byId, ingredientSelect };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('meal plan example batch', () => {
  it('reads public recipes and ingredients once and scales each shopping trip independently', async () => {
    const db = mockDatabase();
    const example = await loadMealPlanExample();

    expect(from.mock.calls).toEqual([['recipes'], ['recipe_ingredients']]);
    expect(db.publicRecipes).toHaveBeenCalledWith('is_public', true);
    expect(db.lookup).toHaveBeenCalledWith('slug', SAMPLE_PLAN_SLUGS);
    expect(db.byId).toHaveBeenCalledWith('recipe_id', recipes.map(recipe => recipe.id));
    expect(db.ingredientSelect).toHaveBeenCalledWith(expect.stringContaining('recipes!inner'));
    expect(db.publicIngredients).toHaveBeenCalledWith('recipes.is_public', true);
    expect(example?.plan.days).toHaveLength(5);
    expect(example?.firstTrip.days).toHaveLength(3);
    expect(example?.secondTrip.days).toHaveLength(2);
    for (const [plan, amount, dishCount] of [
      [example?.plan, 20, 10], [example?.firstTrip, 12, 6], [example?.secondTrip, 8, 4],
    ] as const) {
      expect(plan?.sharedItems).toEqual([expect.objectContaining({ name: '菠菜', quantityText: `${amount} 克`, dishCount })]);
      expect(plan?.days[0].dishes[0].ingredientExcerpt).toEqual([{ name: '菠菜', quantityText: '2 克' }]);
    }
  });

  it('stops after a catalogue timeout', async () => {
    mockDatabase({ recipeError: timeout });
    await expect(loadMealPlanExample()).resolves.toBeNull();
    expect(from.mock.calls).toEqual([['recipes']]);
  });

  it('does not retry or produce example props after an ingredient timeout', async () => {
    mockDatabase({ ingredientError: timeout });
    await expect(loadMealPlanExample()).resolves.toBeNull();
    expect(from.mock.calls).toEqual([['recipes'], ['recipe_ingredients']]);
  });

  it('rejects incomplete results when a recipe becomes private between queries', async () => {
    mockDatabase({ ingredientRows: ingredients.slice(0, -1) });
    await expect(loadMealPlanExample()).resolves.toBeNull();
  });

  it('does not fetch ingredients when a recipe is absent from the public catalogue', async () => {
    mockDatabase({ recipeRows: recipes.slice(0, -1) });
    await expect(loadMealPlanExample()).resolves.toBeNull();
    expect(from.mock.calls).toEqual([['recipes']]);
  });
});
