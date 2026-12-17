import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps, ReactNode } from 'react';

type MockRouter = {
  pathname: string;
  asPath: string;
  isReady: boolean;
  query: Record<string, string | string[] | undefined>;
  push: ReturnType<typeof vi.fn>;
  replace: ReturnType<typeof vi.fn>;
  events: { on: ReturnType<typeof vi.fn>; off: ReturnType<typeof vi.fn> };
};

const routerState = vi.hoisted(() => {
  const push = vi.fn().mockResolvedValue(true);
  const replace = vi.fn().mockResolvedValue(true);
  const router: MockRouter = {
    pathname: '/recipes',
    asPath: '/recipes',
    isReady: true,
    query: {},
    push,
    replace,
    events: { on: vi.fn(), off: vi.fn() },
  };
  return {
    router,
    isAuthenticated: false,
    toggleFavorite: vi.fn().mockResolvedValue(true),
    lastFilteredCall: null as null | { filters: Record<string, string[]>; searchQuery: string; sortBy: string },
  };
});

vi.mock('next/router', () => ({ useRouter: () => routerState.router }));
vi.mock('next/head', () => ({ default: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('next/link', () => ({
  default: ({ href, children, prefetch, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) => {
    void prefetch;
    return <a href={href} {...props}>{children}</a>;
  },
}));
vi.mock('@/components', () => ({ Layout: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('@/hooks/useUserState', () => ({
  useUserState: () => ({
    isAuthenticated: routerState.isAuthenticated,
    isFavorite: () => false,
    isPending: () => false,
    toggleFavorite: routerState.toggleFavorite,
    favoritesLoading: false,
    favoritesError: null,
    favoritesMutationError: null,
  }),
}));
vi.mock('@/features/recipes/hooks/useFilteredRecipes', () => ({
  useFilteredRecipes: (initial: Array<Record<string, unknown>>, options: { filters: Record<string, string[]>; searchQuery: string; sortBy: string }) => {
    routerState.lastFilteredCall = {
      filters: options.filters,
      searchQuery: options.searchQuery,
      sortBy: options.sortBy,
    };
    const filtered = initial.filter(recipe => {
      const q = options.searchQuery.trim().toLowerCase();
      if (q && !String(recipe.name ?? '').toLowerCase().includes(q)) return false;
      if (options.filters.cuisine?.length && !options.filters.cuisine.includes(String(recipe.cuisine ?? ''))) return false;
      return true;
    });
    return {
      recipes: filtered,
      totalCount: filtered.length,
      loading: false,
      fetchError: '',
      loadMore: vi.fn(),
      hasMore: false,
      loadingMore: false,
      isListSettled: () => true,
    };
  },
}));
vi.mock('@/components/RecipeDetailContent', () => ({
  default: ({ recipe }: { recipe?: { name?: string } | null }) => <div data-testid="modal-content">{recipe?.name}</div>,
}));
vi.mock('@/utils/perf', () => ({ perfNow: () => 0, perfLog: () => {}, measurePageLoadMetrics: () => undefined }));
vi.mock('@/features/performance/useNavigationDataReady', () => ({ useNavigationDataReady: () => {} }));

import RecipesPage from '@/pages/recipes';
import RecipeDetailModal from '@/components/RecipeDetailModal';
import { parseRecipesQuery, serializeRecipesQuery } from '@/features/recipes/recipesUrlState';

const sampleRecipes = [
  {
    id: 'fe923544-5b9a-4e28-920d-61b66c318e6b',
    slug: 'tomato-beef',
    name: '番茄炒牛肉',
    cuisine: 'chinese',
    total_time_minutes: 20,
    difficulty: 'easy',
    method: 'stir_fry',
    primary_protein: 'beef',
    dish_type: 'main',
    calories_per_serving: 360,
    protein_g: 28,
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    slug: 'lemon-chicken',
    name: '香煎檸檬雞',
    cuisine: 'western',
    total_time_minutes: 25,
    difficulty: 'easy',
    method: 'fried',
    primary_protein: 'chicken',
    dish_type: 'main',
    calories_per_serving: 390,
    protein_g: 32,
  },
];

beforeEach(() => {
  routerState.isAuthenticated = false;
  routerState.lastFilteredCall = null;
  routerState.toggleFavorite.mockReset().mockResolvedValue(true);
  routerState.router.isReady = true;
  routerState.router.query = {};
  routerState.router.push.mockReset().mockResolvedValue(true);
  routerState.router.replace.mockReset().mockImplementation((url: unknown) => {
    if (url && typeof url === 'object' && 'query' in url) {
      const target = url as { query?: Record<string, string> };
      if (target.query) {
        routerState.router.query = { ...target.query };
      }
    }
    return Promise.resolve(true);
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('recipesUrlState query serialization', () => {
  it('round-trips search, multi-value filters and non-default sort while discarding invalid or prototype keys', () => {
    const rawQuery: Record<string, string | string[] | undefined> = {
      q: '雞肉',
      sort: 'time_short',
      cuisine: 'japanese,chinese,invalid_cuisine',
      speed: ['quick', 'normal'],
      unknown: 'ignored',
    };
    Object.defineProperty(rawQuery, 'constructor', { value: 'polluted', enumerable: true });
    const parsed = parseRecipesQuery(rawQuery);
    expect(parsed.searchQuery).toBe('雞肉');
    expect(parsed.sortBy).toBe('time_short');
    expect(parsed.filters.cuisine).toEqual(['chinese', 'japanese']);
    expect(parsed.filters.speed).toEqual(['quick', 'normal']);
    expect(serializeRecipesQuery(parsed)).toEqual({
      q: '雞肉',
      sort: 'time_short',
      cuisine: 'chinese,japanese',
      speed: 'quick,normal',
    });
    expect(serializeRecipesQuery({ searchQuery: '  ', sortBy: 'recommended', filters: {} })).toEqual({});
    expect(serializeRecipesQuery({ searchQuery: '', sortBy: 'newest', filters: {} })).toEqual({ sort: 'newest' });
  });
});

describe('/recipes direct card navigation, favorites, and filter persistence', () => {
  it('links cards directly to canonical /recipes/[slug] pages without opening a preview modal and keeps favorite separate', () => {
    const { container, rerender } = render(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);
    expect(routerState.lastFilteredCall?.sortBy).toBe('recommended');
    const link = container.querySelector('a[href="/recipes/tomato-beef"]') as HTMLAnchorElement;
    expect(link).toBeTruthy();

    // Prevent jsdom full-navigation error while inspecting defaultPrevented cleanly.
    let prevented = true;
    link.addEventListener('click', event => {
      prevented = event.defaultPrevented;
      event.preventDefault();
    });
    fireEvent.click(link);
    expect(prevented).toBe(false);
    expect(screen.queryByText('預覽模式')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();

    // Guest clicking FavoriteButton shows toast without navigating via card link.
    const favBtn = screen.getByRole('button', { name: '收藏：番茄炒牛肉' });
    fireEvent.click(favBtn);
    expect(screen.getAllByRole('status').some(el => el.textContent?.includes('請先登入以收藏食譜'))).toBe(true);

    // Authenticated user clicking FavoriteButton calls toggleFavorite without navigating.
    routerState.isAuthenticated = true;
    rerender(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);
    fireEvent.click(screen.getByRole('button', { name: '收藏：番茄炒牛肉' }));
    expect(routerState.toggleFavorite).toHaveBeenCalledWith('fe923544-5b9a-4e28-920d-61b66c318e6b');
  });

  it('persists search, filter chips and sort across URL updates and restores them on returning to /recipes', () => {
    const firstVisit = render(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);

    fireEvent.change(screen.getByPlaceholderText(/搜尋食譜/), { target: { value: '牛肉' } });
    fireEvent.click(screen.getByRole('button', { name: '中式' }));
    fireEvent.change(screen.getByRole('combobox', { name: '排序方式' }), { target: { value: 'time_short' } });

    expect(routerState.router.replace).toHaveBeenCalledWith(
      { pathname: '/recipes', query: { q: '牛肉', sort: 'time_short', cuisine: 'chinese' } },
      undefined,
      { shallow: true, scroll: false }
    );
    expect(routerState.router.query).toEqual({ q: '牛肉', sort: 'time_short', cuisine: 'chinese' });

    // User navigates to recipe detail page (/recipes/tomato-beef) and then presses Back (SPA remount).
    firstVisit.unmount();

    const returnVisit = render(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);
    expect((screen.getByPlaceholderText(/搜尋食譜/) as HTMLInputElement).value).toBe('牛肉');
    expect(screen.getByRole('button', { name: '中式' })).toHaveAttribute('aria-pressed', 'true');
    expect((screen.getByRole('combobox', { name: '排序方式' }) as HTMLSelectElement).value).toBe('time_short');
    expect(routerState.lastFilteredCall).toEqual({
      searchQuery: '牛肉',
      sortBy: 'time_short',
      filters: expect.objectContaining({ cuisine: ['chinese'] }),
    });
    expect(returnVisit.container.querySelector('a[href="/recipes/tomato-beef"]')).toBeTruthy();
    expect(returnVisit.container.querySelector('a[href="/recipes/lemon-chicken"]')).toBeNull();

    // Clearing filters resets search & filter chips cleanly and syncs URL while keeping sort.
    fireEvent.click(screen.getByRole('button', { name: '清除全部' }));
    expect(routerState.router.query).toEqual({ sort: 'time_short' });
  });

  it('restores query state on hard back_forward hydration without wiping router.query before router becomes ready', () => {
    routerState.router.isReady = false;
    routerState.router.query = {};

    const view = render(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);
    expect(routerState.router.replace).not.toHaveBeenCalled();

    routerState.router.isReady = true;
    routerState.router.query = { q: '檸檬', cuisine: 'western', sort: 'calories_low' };
    view.rerender(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);

    expect((screen.getByPlaceholderText(/搜尋食譜/) as HTMLInputElement).value).toBe('檸檬');
    expect(screen.getByRole('button', { name: '西式' })).toHaveAttribute('aria-pressed', 'true');
    expect((screen.getByRole('combobox', { name: '排序方式' }) as HTMLSelectElement).value).toBe('calories_low');
    expect(routerState.router.replace).not.toHaveBeenCalled();
  });

  it('restores search, filter and sort when returning to a query whose earlier router.replace() returned false (cancelled)', async () => {
    routerState.router.replace.mockImplementation(() => Promise.resolve(false));

    const view = render(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);
    fireEvent.change(screen.getByPlaceholderText(/搜尋食譜/), { target: { value: '牛肉' } });
    fireEvent.click(screen.getByRole('button', { name: '中式' }));
    fireEvent.change(screen.getByRole('combobox', { name: '排序方式' }), { target: { value: 'time_short' } });
    await act(async () => {});

    expect(routerState.router.query).toEqual({});

    // Subsequent change succeeds and commits another URL state.
    routerState.router.replace.mockImplementation((url: unknown) => {
      if (url && typeof url === 'object' && 'query' in url) {
        const target = url as { query?: Record<string, string> };
        routerState.router.query = { ...(target.query ?? {}) };
      }
      return Promise.resolve(true);
    });
    fireEvent.change(screen.getByPlaceholderText(/搜尋食譜/), { target: { value: '檸檬' } });
    fireEvent.click(screen.getByRole('button', { name: '中式' }));
    fireEvent.click(screen.getByRole('button', { name: '西式' }));
    await act(async () => {});

    // Returning via history to the exact cancelled query must still restore search, filter and sort.
    routerState.router.query = { q: '牛肉', cuisine: 'chinese', sort: 'time_short' };
    view.rerender(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);

    expect((screen.getByPlaceholderText(/搜尋食譜/) as HTMLInputElement).value).toBe('牛肉');
    expect(screen.getByRole('button', { name: '中式' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '西式' })).toHaveAttribute('aria-pressed', 'false');
    expect((screen.getByRole('combobox', { name: '排序方式' }) as HTMLSelectElement).value).toBe('time_short');
  });

  it('cleans up failed/rejected router.replace() keys without unhandled rejection and restores later return to that query', async () => {
    routerState.router.replace.mockImplementation(() =>
      Promise.reject(Object.assign(new Error('Route Cancelled'), { cancelled: true }))
    );

    const view = render(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);
    fireEvent.change(screen.getByPlaceholderText(/搜尋食譜/), { target: { value: '牛肉' } });
    await act(async () => {});

    expect(routerState.router.query).toEqual({});

    routerState.router.replace.mockImplementation((url: unknown) => {
      if (url && typeof url === 'object' && 'query' in url) {
        const target = url as { query?: Record<string, string> };
        routerState.router.query = { ...(target.query ?? {}) };
      }
      return Promise.resolve(true);
    });
    fireEvent.change(screen.getByPlaceholderText(/搜尋食譜/), { target: { value: '檸檬' } });
    await act(async () => {});

    // Navigating back to q='牛肉' must restore cleanly instead of being skipped.
    routerState.router.query = { q: '牛肉' };
    view.rerender(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);

    expect((screen.getByPlaceholderText(/搜尋食譜/) as HTMLInputElement).value).toBe('牛肉');
  });

  it('handles superseded in-flight router.replace() during rapid typing without stale rollback or lost back restoration', async () => {
    const pending: Array<{ resolve: (v: boolean) => void; reject: (err: unknown) => void; query: Record<string, string> }> = [];
    routerState.router.replace.mockImplementation((url: unknown) => {
      const target = (url && typeof url === 'object' && 'query' in url)
        ? (url as { query?: Record<string, string> })
        : {};
      return new Promise<boolean>((resolve, reject) => {
        pending.push({ resolve, reject, query: { ...(target.query ?? {}) } });
      });
    });

    const view = render(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);
    fireEvent.change(screen.getByPlaceholderText(/搜尋食譜/), { target: { value: '牛' } });
    fireEvent.change(screen.getByPlaceholderText(/搜尋食譜/), { target: { value: '牛肉' } });
    expect(pending).toHaveLength(2);

    // First write rejects as cancelled; second write resolves and updates router.query.
    pending[0].reject(Object.assign(new Error('Cancelled'), { cancelled: true }));
    routerState.router.query = { ...pending[1].query };
    pending[1].resolve(true);
    await act(async () => {});
    view.rerender(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);
    expect((screen.getByPlaceholderText(/搜尋食譜/) as HTMLInputElement).value).toBe('牛肉');

    // Navigating back to the earlier rejected key q='牛' restores it cleanly.
    routerState.router.query = { q: '牛' };
    view.rerender(<RecipesPage initialRecipes={sampleRecipes} initialTotalCount={2} />);
    expect((screen.getByPlaceholderText(/搜尋食譜/) as HTMLInputElement).value).toBe('牛');
  });
});

describe('RecipeDetailModal full-recipe CTA routing', () => {
  it('navigates using canonical slug when present and falls back to id only when slug is absent', () => {
    const { rerender } = render(
      <RecipeDetailModal
        isOpen
        onClose={vi.fn()}
        recipe={{ id: 'fe923544-5b9a-4e28-920d-61b66c318e6b', slug: 'lemon-butter-fish-fillet', name: '檸檬牛油煎魚柳' }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /查看完整食譜/ }));
    expect(routerState.router.push).toHaveBeenCalledWith('/recipes/lemon-butter-fish-fillet');

    routerState.router.push.mockClear();
    rerender(
      <RecipeDetailModal
        isOpen
        onClose={vi.fn()}
        recipe={{ id: 'fe923544-5b9a-4e28-920d-61b66c318e6b', slug: null, name: '舊格式食譜' }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /查看完整食譜/ }));
    expect(routerState.router.push).toHaveBeenCalledWith('/recipes/fe923544-5b9a-4e28-920d-61b66c318e6b');
  });
});
