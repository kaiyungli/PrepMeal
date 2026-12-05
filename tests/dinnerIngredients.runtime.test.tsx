import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import DinnerIngredients from '@/components/recipes/DinnerIngredients';
import { dinnerRecipeIds, fetchDinnerIngredients } from '@/features/recipes/services/fetchDinnerIngredients';
import type { DinnerCombination } from '@/features/recipes/recipeLinks';
import type { ShoppingListResponse } from '@/features/shopping-list/types';

const dinner: DinnerCombination = { staple: 'separate', dishes: [
  { id: 'a', slug: 'main', name: '主菜', role: 'protein_main', current: true },
  { id: 'b', slug: 'veg', name: '蔬菜', role: 'veg_side', current: false },
] };
const response = (quantity = 300): ShoppingListResponse => ({
  unavailableRecipeCount: 0, pantry: [],
  toBuy: [{ category: 'vegetable', items: [{
    ingredientId: 'onion', name: '洋蔥', normalizedName: '洋蔥', quantity, unit: 'g',
    unitDisplay: '克', category: 'vegetable', source: 'recipe_ingredients', quantityPending: false,
  }] }],
  byRecipe: ['a', 'b'].map(recipeId => ({ recipeId, recipeName: recipeId, pantry: [],
    toBuy: [{ ingredientId: 'onion', name: '洋蔥', quantity: quantity / 2, unit: '克' }] })),
  summary: { pantryCount: 0, toBuyCount: 1, sectionCount: 1 },
});
const jsonResponse = (data: ShoppingListResponse) => ({ ok: true, json: async () => data });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('dinner ingredient calculation', () => {
  it('uses one public calculator request with the complete selected set and servings', async () => {
    const fetcher = vi.fn().mockResolvedValue(jsonResponse(response()));
    vi.stubGlobal('fetch', fetcher);
    const signal = new AbortController().signal;
    const list = await fetchDinnerIngredients(['a','b'], 2, signal);
    expect(fetcher).toHaveBeenCalledWith('/api/shopping-list-preview', expect.objectContaining({
      method: 'POST', signal, body: JSON.stringify({ recipeIds: ['a','b'], servings: 2, pantryIngredients: [] }),
    }));
    expect(list.sections[0].items).toHaveLength(1);
    expect(list.sections[0].items[0].quantity).toBe(300);
    expect(list.sections[0].items[0].quantityText).toContain('300');
  });
  it('rejects missing, duplicate or invalid inputs and partial/unavailable meals', async () => {
    const signal = new AbortController().signal;
    expect(dinnerRecipeIds({...dinner, dishes: [dinner.dishes[0], {...dinner.dishes[1], id: undefined}]})).toBeNull();
    expect(dinnerRecipeIds({...dinner, dishes: [dinner.dishes[0], {...dinner.dishes[1], id: 'a'}]})).toBeNull();
    const fetcher = vi.fn().mockResolvedValueOnce(jsonResponse({...response(), unavailableRecipeCount: 1}))
      .mockResolvedValueOnce(jsonResponse({...response(), byRecipe: response().byRecipe.slice(0,1)}))
      .mockResolvedValueOnce(jsonResponse({...response(), byRecipe: response().byRecipe.map(g => ({...g,toBuy:[]}))}));
    vi.stubGlobal('fetch', fetcher);
    await expect(fetchDinnerIngredients(['a','b'], 0, signal)).rejects.toThrow();
    await expect(fetchDinnerIngredients(['a','a'], 2, signal)).rejects.toThrow();
    for(let i=0;i<3;i++) await expect(fetchDinnerIngredients(['a','b'], 2, signal)).rejects.toThrow('Incomplete');
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it('renders a lazy control in SSR without performing network calls', () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    expect(renderToString(<DinnerIngredients dinner={dinner}/>)).toContain('查看合併食材');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('changes servings using actual calculator response and does not display stale amounts', async () => {
    let resolveOld: ((value: ReturnType<typeof jsonResponse>) => void) | undefined;
    const fetcher = vi.fn()
      .mockImplementationOnce(() => new Promise(resolve => {resolveOld = resolve;}))
      .mockResolvedValueOnce(jsonResponse(response(450)));
    vi.stubGlobal('fetch', fetcher);
    render(<DinnerIngredients dinner={dinner}/>);
    expect(fetcher).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'查看合併食材'}));
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByRole('combobox',{name:'用餐人數'}), { target: {value: '3'} });
    await waitFor(() => expect(screen.getByText(/450/)).toBeTruthy());
    expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({recipeIds:['a','b'], servings:3, pantryIngredients: []});
    expect(fetcher.mock.calls[0][1].signal.aborted).toBe(true);
    resolveOld?.(jsonResponse(response(300)));
    await waitFor(() => expect(screen.queryByText(/300/)).toBeNull());
    expect(screen.getByText(/450/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'收起合併食材'}));
    expect(screen.queryByText(/450/)).toBeNull();
  });
  it('shows errors without a misleading partial list and supports retry', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(jsonResponse({...response(), unavailableRecipeCount: 1}))
      .mockResolvedValueOnce(jsonResponse(response(300)));
    vi.stubGlobal('fetch', fetcher);
    render(<DinnerIngredients dinner={dinner}/>);
    fireEvent.click(screen.getByRole('button',{name:'查看合併食材'}));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByText(/300/)).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'重試'}));
    expect(await screen.findByText(/300/)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
