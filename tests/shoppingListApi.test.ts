import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextApiRequest, NextApiResponse } from 'next';
import type { ShoppingListResponse } from '@/features/shopping-list/types';
import { formatAmountText } from '@/lib/quantityFormatter';

const { requireAuthMock, createClientMock } = vi.hoisted(() => ({
  requireAuthMock: vi.fn(),
  createClientMock: vi.fn(),
}));

vi.mock('../src/pages/api/user/_auth.js', () => ({
  requireAuth: requireAuthMock,
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: createClientMock,
}));

import handler, { handleShoppingList } from '../src/pages/api/shopping-list';

function createResponse() {
  const response = {
    statusCode: 200,
    body: undefined as unknown,
    status: vi.fn(),
    json: vi.fn(),
  };
  response.status.mockImplementation((statusCode: number) => {
      response.statusCode = statusCode;
      return response;
  });
  response.json.mockImplementation((body: unknown) => {
      response.body = body;
      return response;
  });
  return {
    response,
    apiResponse: response as unknown as NextApiResponse,
  };
}

function createRequest(value: Partial<NextApiRequest>): NextApiRequest {
  return value as NextApiRequest;
}

function createDatabase({
  visibleRecipeIds = ['recipe-1'],
  ingredientRows = [] as unknown[],
  failingTable = null as string | null,
  queryError = null as unknown,
  unitLanguage = 'zh',
}: { visibleRecipeIds?: string[]; ingredientRows?: unknown[]; failingTable?: string | null; queryError?: unknown; unitLanguage?: string } = {}) {
  const preferenceUserIds: string[] = [];
  let ingredientQueryCount = 0;

  const client = {
    from: vi.fn((table: string) => {
      if (table === 'user_preferences') {
        return {
          select: () => ({
            eq: (_column: string, userId: string) => {
              preferenceUserIds.push(userId);
              return { single: async () => ({ data: { unit_language: unitLanguage } }) };
            },
          }),
        };
      }

      if (table === 'recipes') {
        return {
          select: () => ({
            in: () => ({
              eq: async () => (failingTable === 'recipes'
                ? { data: null, error: queryError }
                : { data: visibleRecipeIds.map((id) => ({ id })), error: null }),
            }),
          }),
        };
      }

      if (table === 'recipe_ingredients') {
        return {
          select: () => ({
            in: () => ({
              eq: async (column: string, value: boolean) => {
                expect([column, value]).toEqual(['recipes.is_public', true]);
                ingredientQueryCount += 1;
                return failingTable === 'recipe_ingredients'
                  ? { data: null, error: queryError }
                  : { data: ingredientRows, error: null };
              },
            }),
          }),
        };
      }

      throw new Error(`Unexpected table: ${table}`);
    }),
  };

  return {
    client,
    preferenceUserIds,
    getIngredientQueryCount: () => ingredientQueryCount,
  };
}

describe('/api/shopping-list security boundary', () => {
  it('allows public preview without reading account preferences or requiring login', async () => {
    const database = createDatabase({ visibleRecipeIds: [] });
    createClientMock.mockReturnValue(database.client);
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'server-only-secret';
    const { response, apiResponse } = createResponse();
    await handleShoppingList(createRequest({ method: 'POST', headers: {}, body: { recipeIds: ['private-id'], servings: 2, userId: 'spoofed' } }), apiResponse, true);
    expect(response.statusCode).toBe(200);
    expect(requireAuthMock).not.toHaveBeenCalled();
    expect(database.preferenceUserIds).toEqual([]);
    expect(database.getIngredientQueryCount()).toBe(0);
    expect(JSON.stringify(response.body)).not.toContain('private-id');
  });
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'server-only-secret';
  });

  it('returns 401 before database access when authentication fails', async () => {
    requireAuthMock.mockImplementation(async (_request, response) => {
      response.status(401).json({ error: 'Unauthorized' });
      return null;
    });

    const { response, apiResponse } = createResponse();
    await handler(createRequest({ method: 'POST', headers: {}, body: { recipeIds: ['recipe-1'] } }), apiResponse);

    expect(response.statusCode).toBe(401);
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it('uses the verified user id and ignores a client-supplied userId', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const database = createDatabase();
    createClientMock.mockReturnValue(database.client);

    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { userId: 'attacker-selected-user', recipeIds: ['recipe-1'], servings: 1 },
    }), apiResponse);

    expect(response.statusCode).toBe(200);
    expect(database.preferenceUserIds).toEqual(['verified-user']);
    expect(createClientMock).toHaveBeenCalledWith(
      'https://example.supabase.co',
      'server-only-secret',
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  });

  it('skips a recipe that is not public instead of rejecting the whole request', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const database = createDatabase({ visibleRecipeIds: ['recipe-1'] });
    createClientMock.mockReturnValue(database.client);

    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1', 'private-recipe'], servings: 1 },
    }), apiResponse);

    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({ unavailableRecipeCount: 1 });
    expect(JSON.stringify(response.body)).not.toContain('private-recipe');
    expect(database.getIngredientQueryCount()).toBe(1);
  });

  it('does not query ingredients when no selected recipe is public', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const database = createDatabase({ visibleRecipeIds: [] });
    createClientMock.mockReturnValue(database.client);

    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['private-recipe', 'private-recipe'], servings: 1 },
    }), apiResponse);

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({
      pantry: [],
      toBuy: [],
      byRecipe: [],
      summary: { pantryCount: 0, toBuyCount: 0, sectionCount: 0 },
      unavailableRecipeCount: 2,
    });
    expect(database.getIngredientQueryCount()).toBe(0);
  });

  it('fails closed when the server-only key is missing', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1'] },
    }), apiResponse);

    expect(response.statusCode).toBe(500);
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it.each([
    ['the visibility query', 'recipes'],
    ['the ingredient query', 'recipe_ingredients'],
  ])('returns a generic 500 without database details when %s fails', async (_label, failingTable) => {
    requireAuthMock.mockResolvedValue('verified-user');
    const dbError = Object.assign(new Error('relation "recipe_ingredients" does not exist'), { code: '42P01' });
    const database = createDatabase({ failingTable, queryError: dbError });
    createClientMock.mockReturnValue(database.client);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1'], servings: 1 },
    }), apiResponse);

    expect(response.statusCode).toBe(500);
    expect(response.body).toEqual({ error: 'Internal error' });
    expect(consoleError).toHaveBeenCalledWith('[shopping-list api] fatal error:', dbError);
    consoleError.mockRestore();
  });

  it('merges the same ingredient across rows whose raw unit codes normalize to the same canonical unit, and applies the servings multiplier', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const database = createDatabase({
      ingredientRows: [
        {
          quantity: 2,
          recipe_id: 'recipe-1',
          ingredient_id: 'beef-1',
          ingredients: { id: 'beef-1', name: '牛肉', shopping_category: 'meat' },
          recipes: { id: 'recipe-1', name: 'Recipe One' },
          // Raw code 'gram' normalizes to 'g'
          units: { id: 'u1', code: 'gram', display_name_en: 'gram', display_name_zh: '克' },
        },
        {
          quantity: 3,
          recipe_id: 'recipe-1',
          ingredient_id: 'beef-1',
          ingredients: { id: 'beef-1', name: '牛肉', shopping_category: 'meat' },
          recipes: { id: 'recipe-1', name: 'Recipe One' },
          // Raw code 'g' is already the canonical unit
          units: { id: 'u2', code: 'g', display_name_en: 'gram', display_name_zh: '克' },
        },
      ],
    });
    createClientMock.mockReturnValue(database.client);

    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1'], servings: 2 },
    }), apiResponse);

    expect(response.statusCode).toBe(200);
    const items = (response.body as ShoppingListResponse).toBuy.flatMap((section) => section.items);
    // (2 * 2 servings) + (3 * 2 servings) = 10
    expect(items).toEqual([
      expect.objectContaining({ ingredientId: 'beef-1', quantity: 10, unit: 'g' }),
    ]);
  });

  it('converts g and kg to a single correct mass total', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const database = createDatabase({
      ingredientRows: [
        {
          quantity: 200,
          recipe_id: 'recipe-1',
          ingredient_id: 'beef-1',
          ingredients: { id: 'beef-1', name: '牛肉', shopping_category: 'meat' },
          recipes: { id: 'recipe-1', name: 'Recipe One' },
          units: { id: 'u1', code: 'g', display_name_en: 'gram', display_name_zh: '克' },
        },
        {
          quantity: 0.2,
          recipe_id: 'recipe-1',
          ingredient_id: 'beef-1',
          ingredients: { id: 'beef-1', name: '牛肉', shopping_category: 'meat' },
          recipes: { id: 'recipe-1', name: 'Recipe One' },
          units: { id: 'u2', code: 'kg', display_name_en: 'kilogram', display_name_zh: '千克' },
        },
      ],
    });
    createClientMock.mockReturnValue(database.client);

    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1'], servings: 1 },
    }), apiResponse);

    expect(response.statusCode).toBe(200);
    const items = (response.body as ShoppingListResponse).toBuy.flatMap((section) => section.items);
    // 200 g + 0.2 kg = 400 g, never 200.2 g.
    expect(items).toEqual([
      expect.objectContaining({ ingredientId: 'beef-1', quantity: 400, unit: 'g', unitDisplay: '克' }),
    ]);
  });

  it('converts tsp and tbsp to a single correct spoon total', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const database = createDatabase({
      ingredientRows: [
        {
          quantity: 2,
          recipe_id: 'recipe-1',
          ingredient_id: 'ginger-1',
          ingredients: { id: 'ginger-1', name: '薑', shopping_category: 'vegetable' },
          recipes: { id: 'recipe-1', name: 'Recipe One' },
          units: { id: 'u1', code: 'tsp', display_name_en: 'teaspoon', display_name_zh: '茶匙' },
        },
        {
          quantity: 3,
          recipe_id: 'recipe-1',
          ingredient_id: 'ginger-1',
          ingredients: { id: 'ginger-1', name: '薑', shopping_category: 'vegetable' },
          recipes: { id: 'recipe-1', name: 'Recipe One' },
          units: { id: 'u2', code: 'tbsp', display_name_en: 'tablespoon', display_name_zh: '湯匙' },
        },
      ],
    });
    createClientMock.mockReturnValue(database.client);

    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1'], servings: 1 },
    }), apiResponse);

    expect(response.statusCode).toBe(200);
    const items = (response.body as ShoppingListResponse).toBuy.flatMap((section) => section.items);
    // 2 tsp + 3 tbsp = 11 tsp.
    expect(items).toEqual([
      expect.objectContaining({ ingredientId: 'ginger-1', quantity: 11, unit: 'tsp', unitDisplay: '茶匙' }),
    ]);
  });

  it('shows a two-recipe salt total of 5/8 茶匙 as an easy spoon measure', async () => {
    // Review case: 白汁雞肉意粉 (1/2 茶匙) + 粟米魚柳飯 (1/8 茶匙), one serving each.
    requireAuthMock.mockResolvedValue('verified-user');
    const salt = (recipeId: string, quantity: number) => ({
      quantity,
      recipe_id: recipeId,
      ingredient_id: 'salt-1',
      ingredients: { id: 'salt-1', name: '鹽', shopping_category: 'seasoning' },
      recipes: { id: recipeId, name: recipeId },
      units: { id: 'u1', code: 'tsp', display_name_en: 'teaspoon', display_name_zh: '茶匙' },
    });
    const database = createDatabase({
      visibleRecipeIds: ['cream-chicken-pasta', 'corn-fish-rice'],
      ingredientRows: [salt('cream-chicken-pasta', 0.5), salt('corn-fish-rice', 0.125)],
    });
    createClientMock.mockReturnValue(database.client);

    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['cream-chicken-pasta', 'corn-fish-rice'], servings: 1 },
    }), apiResponse);

    expect(response.statusCode).toBe(200);
    const [item] = (response.body as ShoppingListResponse).toBuy.flatMap((section) => section.items);
    expect(item).toEqual(expect.objectContaining({ ingredientId: 'salt-1', quantity: 0.625, unit: 'tsp' }));
    expect(formatAmountText(item.quantity, item.unit, item.unitDisplay ?? '')).toBe('約3/4 茶匙');
  });

  it('converts ml and l, but never combines mass and volume for one ingredient', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const units = (code: string) => ({ id: code, code, display_name_en: code, display_name_zh: code });
    const makeRow = (quantity: number, code: string) => ({
      quantity, recipe_id: 'recipe-1', ingredient_id: 'stock-1',
      ingredients: { id: 'stock-1', name: '高湯', shopping_category: 'other' },
      recipes: { id: 'recipe-1', name: 'Recipe One' }, units: units(code),
    });
    const database = createDatabase({ ingredientRows: [
      makeRow(250, 'ml'), makeRow(0.5, 'l'), makeRow(10, 'g'),
    ] });
    createClientMock.mockReturnValue(database.client);
    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST', headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1'], servings: 1 },
    }), apiResponse);
    expect(response.statusCode).toBe(200);
    const items = (response.body as ShoppingListResponse).toBuy.flatMap(section => section.items);
    expect(items).toEqual([
      expect.objectContaining({ ingredientId: 'stock-1', quantity: 750, unit: 'ml' }),
      expect.objectContaining({ ingredientId: 'stock-1', quantity: 10, unit: 'g' }),
    ]);
  });

  it('merges millilitres with spoons at 5 ml per tsp and 15 ml per tbsp, labelled in Chinese', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const units = (code: string, zh: string) => ({ id: code, code, display_name_en: code, display_name_zh: zh });
    const makeRow = (recipeId: string, quantity: number, code: string, zh: string) => ({
      quantity, recipe_id: recipeId, ingredient_id: 'soy-1',
      ingredients: { id: 'soy-1', name: '生抽', slug: 'soy-sauce', shopping_category: 'seasoning' },
      recipes: { id: recipeId, name: recipeId }, units: units(code, zh),
    });
    const database = createDatabase({ visibleRecipeIds: ['recipe-1', 'recipe-2'], ingredientRows: [
      makeRow('recipe-1', 15, 'ml', '毫升'), makeRow('recipe-1', 1, 'tbsp', '湯匙'),
      makeRow('recipe-2', 2, 'tsp', '茶匙'), makeRow('recipe-2', 20, 'g', '克'),
    ] });
    createClientMock.mockReturnValue(database.client);
    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST', headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1', 'recipe-2'], servings: 1 },
    }), apiResponse);
    expect(response.statusCode).toBe(200);
    const result = response.body as ShoppingListResponse;
    // 15 ml + 15 ml + 10 ml = 40 ml; grams need a density and stay separate.
    expect(result.toBuy.flatMap(section => section.items)).toEqual([
      expect.objectContaining({ ingredientId: 'soy-1', quantity: 40, unit: 'ml', unitDisplay: '毫升' }),
      expect.objectContaining({ ingredientId: 'soy-1', quantity: 20, unit: 'g', unitDisplay: '克' }),
    ]);
    // Each recipe view converts only within its own recipe.
    expect(result.byRecipe.map(group => group.toBuy.map(item => [item.quantity, item.unit]))).toEqual([
      [[30, '毫升']], [[2, '茶匙'], [20, '克']],
    ]);
  });

  it('labels converted totals in English for English unit preference', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const makeRow = (quantity: number, code: string) => ({
      quantity, recipe_id: 'recipe-1', ingredient_id: 'sugar-1',
      ingredients: { id: 'sugar-1', name: 'Sugar', shopping_category: 'seasoning' },
      recipes: { id: 'recipe-1', name: 'Recipe One' }, units: { id: code, code, display_name_en: code, display_name_zh: code },
    });
    const database = createDatabase({ ingredientRows: [makeRow(1, 'tsp'), makeRow(1, 'tbsp')], unitLanguage: 'en' });
    createClientMock.mockReturnValue(database.client);
    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST', headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1'], servings: 1 },
    }), apiResponse);
    expect((response.body as ShoppingListResponse).toBuy.flatMap(section => section.items)).toEqual([
      expect.objectContaining({ quantity: 4, unit: 'tsp', unitDisplay: 'tsp' }),
    ]);
  });

  it('never lists tap water as something to buy', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const makeRow = (id: string, name: string, slug: string, quantity: number) => ({
      quantity, recipe_id: 'recipe-1', ingredient_id: id,
      ingredients: { id, name, slug, shopping_category: 'other' },
      recipes: { id: 'recipe-1', name: 'Recipe One' }, units: { id: 'ml', code: 'ml', display_name_en: 'ml', display_name_zh: '毫升' },
    });
    const database = createDatabase({ ingredientRows: [
      makeRow('water-1', '水', 'water', 500), makeRow('coconut-1', '椰子水', 'unsweetened-coconut-water', 200),
    ] });
    createClientMock.mockReturnValue(database.client);
    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST', headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1'], servings: 1 },
    }), apiResponse);
    const result = response.body as ShoppingListResponse;
    expect(result.toBuy.flatMap(section => section.items).map(item => item.name)).toEqual(['椰子水']);
    expect(result.byRecipe[0].toBuy.map(item => item.name)).toEqual(['椰子水']);
  });

  it('removes pantry ingredients from both buy views without matching a different oil', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const row = (recipeId: string, id: string, name: string, quantity: number, unit = 'g') => ({
      quantity,
      recipe_id: recipeId,
      ingredient_id: id,
      ingredients: { id, name, shopping_category: 'other' },
      recipes: { id: recipeId, name: recipeId },
      units: { id: unit, code: unit, display_name_en: unit, display_name_zh: unit },
    });
    const database = createDatabase({
      visibleRecipeIds: ['recipe-1', 'recipe-2'],
      ingredientRows: [
        row('recipe-1', 'egg-1', '雞蛋', 2, 'piece'),
        row('recipe-1', 'tomato-1', '番茄', 3),
        row('recipe-1', 'sesame-oil-1', '芝麻油', 1, 'tsp'),
        row('recipe-2', 'egg-1', '雞蛋', 1, 'piece'),
        row('recipe-2', 'oil-1', '油', 2, 'tbsp'),
      ],
    });
    createClientMock.mockReturnValue(database.client);

    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1', 'recipe-2'], pantryIngredients: [' egg ', '鸡蛋', '油', '菠蘿'], servings: 2 },
    }), apiResponse);

    expect(response.statusCode).toBe(200);
    const result = response.body as ShoppingListResponse;
    expect(result.pantry.map(item => item.name)).toEqual(['雞蛋', '油']);
    expect(result.pantry.map(item => item.ingredientId)).toEqual(['egg-1', 'oil-1']);
    expect(result.toBuy.flatMap(section => section.items)).toEqual([
      expect.objectContaining({ ingredientId: 'tomato-1', quantity: 6 }),
      expect.objectContaining({ ingredientId: 'sesame-oil-1', quantity: 2 }),
    ]);
    expect(result.byRecipe).toEqual([
      expect.objectContaining({
        recipeId: 'recipe-1',
        pantry: [expect.objectContaining({ ingredientId: 'egg-1', name: '雞蛋' })],
        toBuy: [expect.objectContaining({ ingredientId: 'tomato-1' }), expect.objectContaining({ ingredientId: 'sesame-oil-1' })],
      }),
      expect.objectContaining({
        recipeId: 'recipe-2',
        pantry: [expect.objectContaining({ ingredientId: 'egg-1' }), expect.objectContaining({ ingredientId: 'oil-1' })],
        toBuy: [],
      }),
    ]);
    expect(result.summary).toEqual({ pantryCount: 2, toBuyCount: 2, sectionCount: 1 });
  });

  it('counts a matched ingredient once even when its recipes use incompatible units', async () => {
    requireAuthMock.mockResolvedValue('verified-user');
    const database = createDatabase({
      ingredientRows: [
        {
          quantity: 200, recipe_id: 'recipe-1', ingredient_id: 'milk-1',
          ingredients: { id: 'milk-1', name: '牛奶', shopping_category: 'dairy' },
          recipes: { id: 'recipe-1', name: 'Recipe One' },
          units: { id: 'ml', code: 'ml', display_name_en: 'ml', display_name_zh: '毫升' },
        },
        {
          quantity: 50, recipe_id: 'recipe-1', ingredient_id: 'milk-1',
          ingredients: { id: 'milk-1', name: '牛奶', shopping_category: 'dairy' },
          recipes: { id: 'recipe-1', name: 'Recipe One' },
          units: { id: 'g', code: 'g', display_name_en: 'g', display_name_zh: '克' },
        },
      ],
    });
    createClientMock.mockReturnValue(database.client);

    const { response, apiResponse } = createResponse();
    await handler(createRequest({
      method: 'POST', headers: { authorization: 'Bearer valid-token' },
      body: { recipeIds: ['recipe-1'], pantryIngredients: ['牛奶', '菠蘿'], servings: 2 },
    }), apiResponse);

    expect(response.statusCode).toBe(200);
    const result = response.body as ShoppingListResponse;
    expect(result.pantry).toEqual([expect.objectContaining({ ingredientId: 'milk-1', name: '牛奶' })]);
    expect(result.toBuy).toEqual([]);
    expect(result.byRecipe[0].pantry).toEqual([expect.objectContaining({ ingredientId: 'milk-1', name: '牛奶' })]);
    expect(result.byRecipe[0].toBuy).toEqual([]);
    expect(result.summary).toEqual({ pantryCount: 1, toBuyCount: 0, sectionCount: 0 });
  });
});
