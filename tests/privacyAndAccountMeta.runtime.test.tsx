import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';

const authState = vi.hoisted(() => ({
  loading: true,
  isAuthenticated: false,
  user: null as { id: string } | null,
  getAccessToken: async (): Promise<string | null> => null,
  requireAuth: () => false,
}));

vi.mock('next/head', () => ({ default: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('@/components/layout/Header', () => ({ default: () => null }));
vi.mock('@/components/layout/Footer', () => ({ default: () => null }));
vi.mock('@/features/layout/hooks/useHeaderController', () => ({ useHeaderController: () => ({}) }));
vi.mock('@/hooks/useAuthGuard', () => ({ useAuthGuard: () => authState }));
vi.mock('@/hooks/useFavorites', () => ({
  useAccountFavorites: () => ({
    recipes: [],
    loading: false,
    hasLoaded: false,
    refreshing: false,
    error: null,
    mutationError: null,
    isFavorite: () => false,
    isPending: () => false,
    setFavorite: vi.fn(),
    retry: vi.fn(),
  }),
}));
vi.mock('@/hooks/useRecipeFilters', () => ({
  useRecipeFilters: () => ({
    searchQuery: '',
    setSearchQuery: vi.fn(),
    sortBy: 'newest',
    setSortBy: vi.fn(),
    showFilters: false,
    setShowFilters: vi.fn(),
    recipeFilterSections: [],
    hasFilters: false,
    activeFilterCount: 0,
    clearFilters: vi.fn(),
    filterRecipes: (recipes: unknown[]) => recipes,
  }),
}));
vi.mock('@/features/performance/useNavigationDataReady', () => ({ useNavigationDataReady: () => {} }));
vi.mock('@/utils/favoritesTiming', () => ({ startFavoritesTiming: () => 0, finishFavoritesTiming: () => {} }));
vi.mock('@/components/RecipeList', () => ({ default: () => null }));
vi.mock('@/components/recipes/RecipeFilters', () => ({ default: () => null }));
vi.mock('@/components/myPlans/PlanCard', () => ({ default: () => null }));
vi.mock('@/components/ui/Toast', () => ({ default: () => null, useToast: () => ({ toast: null, showToast: vi.fn() }) }));

import Privacy from '@/pages/privacy';
import FavoritesPage from '@/pages/favorites';
import MyPlansPage from '@/pages/my-plans';

const normalizeSsr = (html: string) => html.replace(/<!--[\s\S]*?-->/g, '');

beforeEach(() => {
  authState.loading = true;
  authState.isAuthenticated = false;
  authState.user = null;
});

describe('Privacy policy AdSense disclosure and account SSR titles', () => {
  it('renders AdSense required cookie disclosures, opt-out links, and updated date on /privacy', () => {
    const html = normalizeSsr(renderToString(<Privacy />));
    expect(html).toContain('<title>私隱政策 | 今晚食乜</title>');
    expect(html).toContain('最後更新：2026年12月16日');
    expect(html).toContain('包括Google在內的第三方供應商會使用Cookie');
    expect(html).toContain('過往瀏覽本網站');
    expect(html).toContain('其他網站');
    expect(html).toContain('https://policies.google.com/technologies/partner-sites?hl=zh-HK');
    expect(html).toContain('https://adssettings.google.com/');
    expect(html).toContain('https://www.aboutads.info/choices/');
    expect(html).toContain('管理私隱選項');
  });

  it('renders the page title on /favorites while loading and when unauthenticated', () => {
    authState.loading = true;
    authState.isAuthenticated = false;
    const loadingHtml = normalizeSsr(renderToString(<FavoritesPage />));
    expect(loadingHtml).toContain('<title>我的收藏 - 今晚食乜</title>');
    expect(loadingHtml).not.toContain('name="robots"');

    authState.loading = false;
    authState.isAuthenticated = false;
    const guestHtml = normalizeSsr(renderToString(<FavoritesPage />));
    expect(guestHtml).toContain('<title>我的收藏 - 今晚食乜</title>');
    expect(guestHtml).not.toContain('name="robots"');
  });

  it('renders the page title on /my-plans while loading and when unauthenticated', () => {
    authState.loading = true;
    authState.isAuthenticated = false;
    const loadingHtml = normalizeSsr(renderToString(<MyPlansPage />));
    expect(loadingHtml).toContain('<title>我的餐單 - 今晚食乜</title>');
    expect(loadingHtml).not.toContain('name="robots"');

    authState.loading = false;
    authState.isAuthenticated = false;
    const guestHtml = normalizeSsr(renderToString(<MyPlansPage />));
    expect(guestHtml).toContain('<title>我的餐單 - 今晚食乜</title>');
    expect(guestHtml).not.toContain('name="robots"');
  });
});
