import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import type { ComponentProps, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HomeHeroRecipe } from '@/features/home/homeHero';
import type { FeaturedRecipe } from '@/features/home/homeRotation';
import type { HomeSampleCandidate } from '@/features/home/homeSamples';
import { resetHomeSelectionState } from '@/features/home/homeSelection';

vi.mock('next/head', () => ({ default: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('next/link', () => ({
  default: ({ href, children, prefetch, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) => {
    void prefetch;
    return <a href={href} {...props}>{children}</a>;
  },
}));
vi.mock('@/components/layout/Layout', () => ({
  default: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}));
vi.mock('@/components/seo/SEO', () => ({ default: () => null }));
vi.mock('@/features/performance/useNavigationDataReady', () => ({ useNavigationDataReady: () => {} }));
vi.mock('@/features/home/hooks/useHomeFeaturedFavorites', () => ({
  useHomeFeaturedFavorites: () => ({ isFavorite: () => false, isPending: () => false, onFavoriteClick: vi.fn(), toast: null }),
}));

import Home from '@/pages/index';

const heroCandidates: HomeHeroRecipe[] = Array.from({ length: 12 }, (_, i) => ({
  slug: `hero-${i}`,
  name: `首頁主菜${i}`,
  image_url: `https://images.unsplash.com/hero-${i}.jpg`,
  total_time_minutes: 20,
  servings: 2,
  ingredientExcerpt: [{ name: `主材料${i}`, quantityText: `${100 + i} 克` }],
}));

const sampleCandidates: HomeSampleCandidate[] = Array.from({ length: 7 }, (_, groupIndex) => {
  const idx = groupIndex + 1;
  return {
    id: `example-${idx}`,
    plan: {
      servings: 2,
      days: Array.from({ length: 7 }, (__, dayIndex) => ({
        day: `第${dayIndex + 1}天`,
        note: '',
        dishes: [
          {
            slug: `sample-${idx}-main-${dayIndex}`,
            name: `組${idx}主菜${dayIndex}`,
            image_url: `https://images.unsplash.com/sample-${idx}-main-${dayIndex}.jpg`,
            total_time_minutes: 20,
          },
          {
            slug: `sample-${idx}-side-${dayIndex}`,
            name: `組${idx}配菜${dayIndex}`,
            image_url: `https://images.unsplash.com/sample-${idx}-side-${dayIndex}.jpg`,
            total_time_minutes: 10,
          },
        ],
      })),
      sections: [
        {
          key: 'meat',
          label: '肉類',
          items: [{ name: `組${idx}採購肉類`, quantityText: `${idx * 100} 克`, category: 'meat', dishCount: 2 }],
        },
        {
          key: 'seasoning',
          label: '調味料',
          items: [{ name: `組${idx}調味料`, quantityText: `${idx} 湯匙`, category: 'seasoning', dishCount: 1 }],
        },
      ],
      itemCount: 2,
      sharedItems: [],
    },
  };
});

const featuredRecipes: FeaturedRecipe[] = Array.from({ length: 36 }, (_, i) => ({
  id: `feat-id-${i}`,
  slug: `feat-${i}`,
  name: `精選菜式${i}`,
  image_url: `https://images.unsplash.com/feat-${i}.jpg`,
  total_time_minutes: 25,
  difficulty: 'easy',
  method: 'stir_fry',
  primary_protein: 'chicken',
  dish_type: 'main',
  calories_per_serving: 350 + i,
  protein_g: 28 + i,
}));

let root: Root | undefined;

beforeEach(() => {
  resetHomeSelectionState();
  sessionStorage.clear();
  localStorage.clear();
});

afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = undefined;
  cleanup();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('homepage single-render SSR, hydration, rotation and back-navigation consistency', () => {
  it('renders strictly 1 hero, 1 sample plan, and 3 featured recipes in SSR HTML with full JS-disabled readability', () => {
    const html = renderToString(
      <Home
        heroCandidates={heroCandidates}
        sampleCandidates={sampleCandidates}
        featuredRecipes={featuredRecipes}
        homeExampleId="example-1"
      />
    );
    const container = document.createElement('div');
    container.innerHTML = html;

    expect(container.querySelectorAll('.pm-hero-item')).toHaveLength(1);
    expect(container.querySelector('.pm-hero-item')?.getAttribute('data-hero-slug')).toBe('hero-0');
    expect(container.querySelectorAll('.pm-sample-item')).toHaveLength(1);
    expect(container.querySelector('.pm-sample-item')?.getAttribute('data-sample-id')).toBe('example-1');
    expect(container.querySelectorAll('.pm-recipe-card')).toHaveLength(3);
    expect(Array.from(container.querySelectorAll('.pm-recipe-card a')).map(a => a.getAttribute('href'))).toEqual([
      '/recipes/feat-0',
      '/recipes/feat-1',
      '/recipes/feat-2',
    ]);

    // Zero inline bootstrap script or visibility <style> hacks in SSR output.
    expect(container.querySelectorAll('script')).toHaveLength(0);
    expect(container.querySelectorAll('style')).toHaveLength(0);

    // JS-disabled content: active group is complete (form, 7 days, shopping list + <details>), others absent.
    expect(container.querySelector('form#home-plan-form')?.getAttribute('action')).toBe('/generate');
    expect(container.querySelectorAll('.pm-sample-item .pm-meal-row')).toHaveLength(7);
    expect(container.textContent).toContain('首頁主菜0（2人份）');
    expect(container.textContent).toContain('組1主菜0');
    expect(container.textContent).toContain('組1採購肉類');
    expect(container.querySelector('.pm-sample-item details')?.textContent).toContain('組1調味料');
    expect(container.textContent).not.toContain('首頁主菜1（2人份）');
    expect(container.textContent).not.toContain('組2主菜0');
    expect(container.textContent).not.toContain('組2採購肉類');
    expect(container.textContent).not.toContain('精選菜式3');

    const css = readFileSync('src/components/home/HomePage.module.css', 'utf8');
    expect(css).not.toContain(':not(:first-child)');
    expect(css).not.toContain(':nth-child(n+4)');
  });

  it('keeps cold hydration identical, preserves SPA returns, rotates consistently on reload, and restores on back_forward', async () => {
    const element = (
      <Home
        heroCandidates={heroCandidates}
        sampleCandidates={sampleCandidates}
        featuredRecipes={featuredRecipes}
        homeExampleId="example-1"
      />
    );
    const errors: unknown[] = [];
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // 1. Cold first visit: hydrates SSR selection with zero swap/errors.
    const container = document.createElement('div');
    document.body.appendChild(container);
    container.innerHTML = renderToString(element);
    await act(async () => {
      root = hydrateRoot(container, element, { onRecoverableError: err => errors.push(err) });
    });
    expect(errors).toEqual([]);
    expect(errorSpy).not.toHaveBeenCalled();
    expect(container.querySelector('.pm-hero-item')?.getAttribute('data-hero-slug')).toBe('hero-0');
    expect(container.querySelector('.pm-sample-item')?.getAttribute('data-sample-id')).toBe('example-1');
    const coldFeatured = Array.from(container.querySelectorAll('.pm-recipe-card a')).map(a => a.getAttribute('href'));
    expect(coldFeatured).toEqual(['/recipes/feat-0', '/recipes/feat-1', '/recipes/feat-2']);
    await act(async () => root!.unmount());
    container.remove();

    // 2. Reload: rotates all 3 sections cleanly with consistent dish names, images and shopping list.
    resetHomeSelectionState();
    vi.spyOn(window.performance, 'getEntriesByType').mockReturnValue([{ type: 'reload' } as unknown as PerformanceEntry]);
    const reloadContainer = document.createElement('div');
    document.body.appendChild(reloadContainer);
    reloadContainer.innerHTML = renderToString(element);
    await act(async () => {
      root = hydrateRoot(reloadContainer, element, { onRecoverableError: err => errors.push(err) });
    });
    expect(errors).toEqual([]);
    expect(errorSpy).not.toHaveBeenCalled();

    const rotatedHero = reloadContainer.querySelector('.pm-hero-item')?.getAttribute('data-hero-slug');
    const rotatedSample = reloadContainer.querySelector('.pm-sample-item')?.getAttribute('data-sample-id');
    const rotatedFeatured = Array.from(reloadContainer.querySelectorAll('.pm-recipe-card a')).map(a => a.getAttribute('href'));
    expect(rotatedHero).toMatch(/^hero-\d+$/);
    expect(rotatedHero).not.toBe('hero-0');
    expect(rotatedSample).toMatch(/^example-\d+$/);
    expect(rotatedSample).not.toBe('example-1');
    expect(rotatedFeatured).toHaveLength(3);
    expect(rotatedFeatured.every(href => !coldFeatured.includes(href!))).toBe(true);

    const rotatedHeroIndex = rotatedHero!.replace('hero-', '');
    expect(reloadContainer.querySelector('.pm-hero-item .pm-main-photo')?.getAttribute('alt')).toBe(`首頁主菜${rotatedHeroIndex}`);
    expect(reloadContainer.querySelector('.pm-hero-item .pm-mini-dish')?.textContent).toBe(`首頁主菜${rotatedHeroIndex}（2人份）`);

    const rotatedSampleNum = rotatedSample!.replace('example-', '');
    expect(reloadContainer.querySelector('.pm-sample-item .pm-meal-main')?.getAttribute('href')).toBe(`/recipes/sample-${rotatedSampleNum}-main-0`);
    expect(reloadContainer.querySelector('.pm-sample-item .pm-meal-main')?.textContent).toContain(`組${rotatedSampleNum}主菜0`);
    expect(reloadContainer.querySelector('.pm-sample-item .pm-meal-main img')?.getAttribute('src')).toContain(`sample-${rotatedSampleNum}-main-0.jpg`);
    expect(reloadContainer.querySelector('.pm-sample-item')?.textContent).toContain(`組${rotatedSampleNum}採購肉類`);
    expect(reloadContainer.querySelector('.pm-sample-item')?.textContent).toContain(`${Number(rotatedSampleNum) * 100} 克`);

    await act(async () => root!.unmount());
    reloadContainer.remove();

    // 3. SPA return (same document lifetime, unmounted and rendered again via client routing).
    const spaView = render(element);
    expect(spaView.container.querySelector('.pm-hero-item')?.getAttribute('data-hero-slug')).toBe(rotatedHero);
    expect(spaView.container.querySelector('.pm-sample-item')?.getAttribute('data-sample-id')).toBe(rotatedSample);
    expect(Array.from(spaView.container.querySelectorAll('.pm-recipe-card a')).map(a => a.getAttribute('href'))).toEqual(rotatedFeatured);
    spaView.unmount();

    // 4. Full-page back_forward: restores rotated selections on reload of document from bfcache/history.
    resetHomeSelectionState();
    vi.spyOn(window.performance, 'getEntriesByType').mockReturnValue([{ type: 'back_forward' } as unknown as PerformanceEntry]);
    const backContainer = document.createElement('div');
    document.body.appendChild(backContainer);
    backContainer.innerHTML = renderToString(element);
    await act(async () => {
      root = hydrateRoot(backContainer, element, { onRecoverableError: err => errors.push(err) });
    });
    expect(backContainer.querySelector('.pm-hero-item')?.getAttribute('data-hero-slug')).toBe(rotatedHero);
    expect(backContainer.querySelector('.pm-sample-item')?.getAttribute('data-sample-id')).toBe(rotatedSample);
    expect(Array.from(backContainer.querySelectorAll('.pm-recipe-card a')).map(a => a.getAttribute('href'))).toEqual(rotatedFeatured);
    expect(errors).toEqual([]);
  });

  it('keeps single-render layout and interactive shopping list disclosure intact on mobile viewport', () => {
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    const { container } = render(
      <Home
        heroCandidates={heroCandidates}
        sampleCandidates={sampleCandidates}
        featuredRecipes={featuredRecipes}
        homeExampleId="example-1"
      />
    );
    expect(container.querySelectorAll('.pm-hero-item')).toHaveLength(1);
    expect(container.querySelectorAll('.pm-sample-item')).toHaveLength(1);
    expect(container.querySelectorAll('.pm-recipe-card')).toHaveLength(3);
    const details = container.querySelector('.pm-extra-ingredients') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    expect(details.querySelector('summary')?.textContent).toContain('查看全部');
    expect(details.textContent).toContain('組1調味料');
    fireEvent.click(details.querySelector('summary')!);
    expect(details.querySelector('summary')).not.toBeNull();
  });
});
