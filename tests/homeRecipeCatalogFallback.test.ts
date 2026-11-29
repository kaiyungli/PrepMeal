import { beforeEach, describe, expect, it, vi } from 'vitest';

const { response, limit } = vi.hoisted(() => ({
  response: { current: {} as Record<string, unknown> },
  limit: vi.fn(),
}));

vi.mock('@/lib/supabaseServer', () => ({
  supabaseServer: {
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => ({
            order: () => ({ limit }),
          }),
        }),
      }),
    }),
  },
}));

import { fetchHomeRecipeCatalog, fetchRecipesForServerWithTotal } from '@/lib/recipesServer';

describe('homepage catalogue preload fallback', () => {
  beforeEach(() => {
    limit.mockReset();
    response.current = {};
    limit.mockImplementation(() => response.current);
  });

  it('returns a complete public catalogue', async () => {
    response.current = { data: [{ id: 1 }, { id: 2 }], count: 2, error: null };
    expect(await fetchHomeRecipeCatalog()).toEqual([{ id: 1 }, { id: 2 }]);
    expect(limit).toHaveBeenCalledWith(1000);
  });

  it('falls back when the database result is truncated or missing an exact count', async () => {
    response.current = { data: [{ id: 1 }], count: 2, error: null };
    expect(await fetchHomeRecipeCatalog()).toBeNull();
    response.current = { data: [{ id: 1 }], count: null, error: null };
    expect(await fetchHomeRecipeCatalog()).toBeNull();
  });

  it('falls back on a database error or thrown exception', async () => {
    response.current = { data: [], count: 0, error: { message: 'failed' } };
    expect(await fetchHomeRecipeCatalog()).toBeNull();
    limit.mockImplementation(() => { throw new Error('network failure'); });
    expect(await fetchHomeRecipeCatalog()).toBeNull();
  });
});


describe('recipe list preload failure handling', () => {
  beforeEach(() => { limit.mockReset(); });
  it('returns real populated and empty public results', async () => {
    limit.mockResolvedValueOnce({ data: [{ id: 1 }], count: 2, error: null });
    expect(await fetchRecipesForServerWithTotal()).toEqual({ recipes: [{ id: 1 }], total: 2 });
    limit.mockResolvedValueOnce({ data: [], count: 0, error: null });
    expect(await fetchRecipesForServerWithTotal()).toEqual({ recipes: [], total: 0 });
  });
  it('rejects query failures instead of returning a successful empty catalogue', async () => {
    limit.mockResolvedValueOnce({ data: null, count: null, error: { code: '57014' } });
    await expect(fetchRecipesForServerWithTotal()).rejects.toThrow();
    limit.mockRejectedValueOnce(new Error('network failure'));
    await expect(fetchRecipesForServerWithTotal()).rejects.toThrow();
  });
  it('rejects missing data or count instead of pretending the catalogue is empty', async () => {
    for (const result of [{ data: null, count: 0 }, { data: [], count: null }]) {
      limit.mockResolvedValueOnce({ ...result, error: null });
      await expect(fetchRecipesForServerWithTotal()).rejects.toThrow();
    }
  });
});
