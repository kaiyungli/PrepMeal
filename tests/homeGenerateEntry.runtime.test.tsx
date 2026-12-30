import { act, cleanup, renderHook } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGeneratePreferences } from '@/hooks/useGeneratePreferences';
import { useHomeGenerateEntry } from '@/features/generate/hooks/useHomeGenerateEntry';
import { parseHomeGenerateEntry } from '@/features/generate/homeEntry';

const router = vi.hoisted(() => ({ isReady: true, query: {} as Record<string, unknown>, replace: vi.fn().mockResolvedValue(true) }));
vi.mock('next/router', () => ({ useRouter: () => router }));
afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); router.isReady = true; router.query = { source: 'home', days: '5', servings: '4' }; });

function useHarness({ ready = true, loading = false, error = null as string | null, conflict = false, hasRecipes = false } = {}) {
  const preferences = useGeneratePreferences();
  const generate = vi.fn();
  const clear = vi.fn();
  const entry = useHomeGenerateEntry({ ready, loading, error, conflict, hasRecipes, preferences, generate, clear });
  return { ...entry, preferences, generate, clear };
}

describe('homepage generator handoff', () => {
  it('rejects malformed, duplicate and unsupported settings', () => {
    for (const query of [{}, { source: 'home', days: '4', servings: '2' }, { source: 'home', days: ['7'], servings: '2' }, { source: 'home', days: '7', servings: '0' }, { source: 'home', days: '7', servings: '2.0' }]) expect(parseHomeGenerateEntry(query)).toBeNull();
    expect(parseHomeGenerateEntry({ source: 'home', days: '7', servings: '6' })).toEqual({ days: 7, servings: 6 });
  });

  it('waits for draft, router and recipes, then generates with committed settings once', () => {
    const generate = vi.fn();
    const clear = vi.fn();
    const result = renderHook(({ ready, loading, error }) => {
      const preferences = useGeneratePreferences();
      const entry = useHomeGenerateEntry({ ready, loading, error, conflict: false, hasRecipes: false, preferences, clear,
        generate: () => generate({ days: preferences.daysPerWeek, servings: preferences.servings, composition: preferences.dailyComposition }) });
      return { entry, preferences };
    }, { initialProps: { ready: false, loading: true, error: null as string | null }, wrapper: ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode> });
    expect(generate).not.toHaveBeenCalled();
    result.rerender({ ready: true, loading: false, error: 'offline' });
    expect(generate).not.toHaveBeenCalled();
    result.rerender({ ready: true, loading: false, error: null });
    expect(generate).toHaveBeenCalledExactlyOnceWith({ days: 5, servings: 4, composition: 'meat_veg' });
    expect(clear).toHaveBeenCalledTimes(1);
    expect(result.result.current.preferences.allowCompleteMeal).toBe(false);
    result.rerender({ ready: true, loading: false, error: null });
    expect(generate).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith({ pathname: '/generate', query: {} }, undefined, { shallow: true });
  });

  it('keeps existing meals and settings until the visitor accepts', () => {
    const generate = vi.fn(); const clear = vi.fn();
    const { result } = renderHook(() => {
      const preferences = useGeneratePreferences();
      const entry = useHomeGenerateEntry({ ready: true, loading: false, error: null, conflict: false, hasRecipes: true, preferences, generate, clear });
      return { ...entry, preferences };
    });
    expect(result.current.pending).toEqual({ days: 5, servings: 4 });
    expect(result.current.preferences.servings).toBe(2);
    expect(clear).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
    act(() => result.current.accept());
    expect(result.current.pending).toBeNull();
    expect(result.current.preferences.servings).toBe(4);
    expect(generate).toHaveBeenCalledTimes(1);
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it('dismisses without touching an existing draft; conflicts block initiation', () => {
    const { result, rerender } = renderHook(({ conflict }) => useHarness({ conflict, hasRecipes: true }), { initialProps: { conflict: true } });
    expect(result.current.pending).toBeNull();
    rerender({ conflict: false });
    expect(result.current.pending).not.toBeNull();
    act(() => result.current.dismiss());
    expect(result.current.pending).toBeNull();
    expect(result.current.preferences.servings).toBe(2);
    expect(router.replace).toHaveBeenCalledTimes(1);
  });
  it('carries people and days into preferences without clearing, generating or resetting tastes', () => {
    router.query.intent = 'preferences';
    const generate = vi.fn(), clear = vi.fn();
    const { result } = renderHook(() => {
      const preferences = useGeneratePreferences();
      useHomeGenerateEntry({ ready: true, loading: false, error: null, conflict: false, hasRecipes: false, preferences, generate, clear });
      return preferences;
    });
    expect(result.current.servings).toBe(4);
    expect(result.current.daysPerWeek).toBe(5);
    expect(generate).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith({ pathname: '/generate', query: {} }, undefined, { shallow: true });
  });

  it('protects an existing draft before applying preferences and never generates on acceptance', () => {
    router.query.intent = 'preferences';
    const { result } = renderHook(() => useHarness({ hasRecipes: true }));
    expect(result.current.pending?.intent).toBe('preferences');
    expect(result.current.preferencesOpenRequest).toBe(0);
    act(() => result.current.preferences.setExclusions(['芫荽']));
    expect(result.current.preferences.servings).toBe(2);
    act(() => result.current.accept());
    expect(result.current.preferences.servings).toBe(4);
    expect(result.current.preferences.daysPerWeek).toBe(5);
    expect(result.current.preferences.exclusions).toEqual(['芫荽']);
    expect(result.current.preferencesOpenRequest).toBe(1);
    expect(result.current.generate).not.toHaveBeenCalled();
    expect(result.current.clear).not.toHaveBeenCalled();
  });

  it('dismisses preferences without replacing draft settings and rejects unknown intents', () => {
    router.query.intent = 'preferences';
    const { result } = renderHook(() => useHarness({ hasRecipes: true }));
    act(() => result.current.dismiss());
    expect(result.current.preferencesOpenRequest).toBe(0);
    expect(result.current.preferences.servings).toBe(2);
    expect(result.current.generate).not.toHaveBeenCalled();
    expect(parseHomeGenerateEntry({ source: 'home', days: '7', servings: '2', intent: 'unknown' })).toBeNull();
  });

});

it('retains dietary restrictions when accepting a fresh homepage generation', () => {
  const { result } = renderHook(() => useHarness({ hasRecipes: true }));
  act(() => {
    result.current.preferences.setFilters({ ...result.current.preferences.filters, diet: ['vegetarian', 'high_protein'] });
    result.current.preferences.setExclusions(['beef']);
  });
  act(() => result.current.accept());
  expect(result.current.preferences.filters.diet).toEqual(['vegetarian']);
  expect(result.current.preferences.exclusions).toEqual(['beef']);
});
