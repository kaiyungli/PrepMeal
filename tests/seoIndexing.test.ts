import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CONSOLIDATION_NOINDEX_SLUGS,
  hasDeepenedEditorialGuidance,
  isDiagnosticsPageEnabled,
  isIndexableRecipeDetail,
  isIndexableRecipeRow,
  isNoIndexRoute,
} from '@/lib/seoIndexing';

const deepenedSourceData = (reviewedOn = '2026-12-15', tipsCount = 4) => ({
  editorial_guidance: {
    version: 1,
    reviewed_on: reviewedOn,
    cooking_tips: Array.from({ length: tipsCount }, (_, i) => `貼士 ${i + 1}`),
    pairing_suggestions: ['可配蒜蓉菜心及白飯。'],
  },
});

describe('isNoIndexRoute', () => {
  it('marks account, admin and diagnostics routes as noindex', () => {
    for (const route of ['/account-help', '/login', '/profile', '/favorites', '/my-plans', '/my-plans/[id]', '/auth/callback',
      '/favorites-performance', '/admin', '/admin/login', '/admin/recipes', '/admin/ingredients']) {
      expect(isNoIndexRoute(route), route).toBe(true);
    }
  });

  it('keeps public content routes indexable', () => {
    for (const route of ['/', '/recipes', '/recipes/[id]', '/generate', '/about', '/privacy', '/terms', '/contact',
      '/faq', '/meal-plan-example', '/7-day-dinner-plan', '/administration-guide', undefined, null, '']) {
      expect(isNoIndexRoute(route as string), String(route)).toBe(false);
    }
  });
});

describe('curated recipe indexability', () => {
  it('accepts deepened recipes reviewed from 2026-12-15 onward with clean slugs and >= 3 tips', () => {
    for (const reviewedOn of ['2026-12-15', '2026-12-16']) {
      const source_data = deepenedSourceData(reviewedOn, 4);
      expect(hasDeepenedEditorialGuidance(source_data)).toBe(true);
      expect(isIndexableRecipeRow({ slug: 'steamed-pork-patty', source_data })).toBe(true);
      expect(isIndexableRecipeDetail({ slug: 'steamed-pork-patty', source_data })).toBe(true);
    }
    expect(hasDeepenedEditorialGuidance(deepenedSourceData('2026-12-15', 3))).toBe(true);
  });

  it('rejects un-deepened legacy dates, fewer than 3 tips, or malformed source_data', () => {
    for (const reviewedOn of ['2026-11-13', '2026-11-15', '2026-12-14', 'not-a-date', undefined]) {
      expect(isIndexableRecipeRow({
        slug: 'steamed-pork-patty',
        source_data: reviewedOn === undefined ? null : deepenedSourceData(reviewedOn, 4),
      })).toBe(false);
    }
    expect(isIndexableRecipeRow({ slug: 'steamed-pork-patty', source_data: deepenedSourceData('2026-12-16', 2) })).toBe(false);
    expect(isIndexableRecipeRow({ slug: 'steamed-pork-patty', source_data: { editorial_guidance: { version: 2, reviewed_on: '2026-12-16', cooking_tips: ['a', 'b', 'c'] } } })).toBe(false);
    expect(isIndexableRecipeRow({ slug: 'steamed-pork-patty', source_data: { editorial_guidance: { version: 1, reviewed_on: '2026-12-16', cooking_tips: ['a', '  ', 'c'] } } })).toBe(false);
  });

  it('excludes prepmeal-*, -xhs, and all consolidation near-duplicate slugs even if deepened', () => {
    const source_data = deepenedSourceData('2026-12-16', 4);
    for (const slug of [
      'prepmeal-25-01-nikujaga',
      'prepmeal-batch2-04',
      'cold-tomato-xhs',
      'garlic-napa-xhs',
      'kelp-tofu-soup-xhs',
      'spinach-tofu-soup-xhs',
      'stir-fried-gai-lan-xhs',
      '',
      null,
      'bad slug',
      ...CONSOLIDATION_NOINDEX_SLUGS,
    ]) {
      expect(isIndexableRecipeRow({ slug: slug as string, source_data }), String(slug)).toBe(false);
      expect(isIndexableRecipeDetail({ slug: slug as string, is_indexable: true, source_data }), String(slug)).toBe(false);
    }

    for (const cleanSlug of ['garlic-napa', 'stir-fried-gai-lan']) {
      expect(isIndexableRecipeRow({ slug: cleanSlug, source_data }), cleanSlug).toBe(true);
      expect(isIndexableRecipeDetail({ slug: cleanSlug, is_indexable: true, source_data }), cleanSlug).toBe(true);
    }
  });

  it('honors precomputed is_indexable=false on normalized detail (e.g. stale fingerprint)', () => {
    expect(isIndexableRecipeDetail({
      slug: 'steamed-pork-patty',
      is_indexable: false,
      source_data: deepenedSourceData('2026-12-16', 4),
    })).toBe(false);
    expect(isIndexableRecipeDetail({
      slug: 'steamed-pork-patty',
      is_indexable: true,
    })).toBe(true);
  });
});

describe('favorites diagnostics page', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

  it('is disabled only on the production deployment', () => {
    expect(isDiagnosticsPageEnabled('production')).toBe(false);
    expect(isDiagnosticsPageEnabled('preview')).toBe(true);
    expect(isDiagnosticsPageEnabled('development')).toBe(true);
    expect(isDiagnosticsPageEnabled(undefined)).toBe(true);
  });

  it('returns notFound from getStaticProps in production and renders on preview', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'synthetic');
    vi.stubEnv('VERCEL_ENV', 'production');
    const prod = await import('@/pages/favorites-performance');
    expect(prod.getStaticProps()).toEqual({ notFound: true });
    vi.stubEnv('VERCEL_ENV', 'preview');
    expect(prod.getStaticProps()).toEqual({ props: {} });
  });
});
