import { afterEach, describe, expect, it, vi } from 'vitest';
import { calculateShoppingList } from '@/features/shopping-list/calculateShoppingList.server';
import { fetchDinnerIngredients } from '@/features/recipes/services/fetchDinnerIngredients';

const row = (recipeId: string, id: string, name: string, quantity: number, unit: string, slug = id, optional = false) =>
  ({ recipe_id: recipeId, ingredient_id: id, quantity, is_optional: optional,
    recipes: { id: recipeId, name: recipeId },
    ingredients: { id, name, slug, shopping_category: 'vegetable' },
    units: { id: unit, code: unit, display_name_zh: unit === 'g' ? '克' : unit === 'kg' ? '公斤' : '件', display_name_en: unit },
  });
const rows = [
  row('a','onion','洋蔥',100,'g'),
  row('b','onion','洋蔥',0.1,'kg'),
  row('b','other-onion','洋蔥',1,'pc'), // distinct ingredient ID stays distinct
  row('a','water','清水',100,'g'),
  row('a','herb','香草',10,'g','herb',true),
] as unknown as Parameters<typeof calculateShoppingList>[1];

afterEach(() => vi.unstubAllGlobals());
describe('dinner ingredients use the actual shared calculator', () => {
  it('scales by base servings, merges safe units, excludes water and optional ingredients', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_url: string, options: RequestInit) => {
      const { recipeIds, servings } = JSON.parse(options.body as string) as { recipeIds: string[]; servings: number };
      const response = calculateShoppingList([{id:'a',base_servings:1,diet:[]},{id:'b',base_servings:2,diet:[]}],
        rows, new Map(recipeIds.map(id => [id,1])), servings);
      return {ok:true,json:async () => response};
    }));
    for (const servings of [1,2,6]) {
      const list = await fetchDinnerIngredients(['a','b'],servings,new AbortController().signal);
      const items = list.sections.flatMap(s => s.items);
      expect(items.find(i => i.ingredientId === 'onion')).toMatchObject({quantity:150 * servings,unit:'g'});
      expect(items.find(i => i.ingredientId === 'other-onion')).toMatchObject({quantity:0.5 * servings,unit:'pc'});
      expect(items.some(i => i.ingredientId === 'water' || i.ingredientId === 'herb')).toBe(false);
    }
  });
});
