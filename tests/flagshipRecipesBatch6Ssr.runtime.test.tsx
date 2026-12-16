import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { normalizeRecipeDetail } from '@/features/recipes/mappers/normalizeRecipeDetail';
import { selectRecipeDetailRecommendations } from '@/features/recipes/recipeLinks';
import type { RecipeDetailRow } from '@/features/recipes/services/getRecipeDetail';

vi.mock('next/head', () => ({ default: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('next/router', () => ({
  useRouter: () => ({ pathname: '/recipes/[id]', asPath: '/recipes/a', isFallback: false, events: { on() {}, off() {} } }),
}));
vi.mock('@/features/layout/hooks/useHeaderController', () => ({
  useHeaderController: () => ({
    isAuthenticated: false,
    loading: false,
    loggingOut: false,
    navLinks: [{ label: '生成餐單', path: '/generate' }],
    trustLinks: [],
    isActiveRoute: () => false,
    handleLogout() {},
    onFavoritesIntent() {},
  }),
}));
vi.mock('@/lib/recipeStructuredData.tsx', () => ({ RecipeStructuredData: () => null }));
vi.mock('@/features/recipes', () => ({ loadRecipeDetail: vi.fn() }));
vi.mock('@/lib/recipesServer', () => ({ fetchRecipeLinkCatalog: vi.fn().mockResolvedValue(null) }));
vi.mock('@/utils/perf', () => ({ measurePageLoadMetrics: () => () => {} }));

import RecipeDetail from '@/pages/recipes/[id]';

interface PatchEntry {
  id: string;
  slug: string;
  name: string;
  method: string;
  new_description: string;
  expected_ingredients: Array<{
    id: string;
    name: string;
    note: string | null;
    unit: string;
    optional: boolean;
    quantity: number;
  }>;
  step_changes: Array<{ step_no: number; old: string; text: string }>;
  new_guidance: {
    version: number;
    reviewed_on: string;
    review_method: string;
    source_fingerprint: string;
    cooking_tips: string[];
    pairing_suggestions: string[];
    references: Array<{ title: string; url: string }>;
    served_cold?: boolean;
  };
}

interface SnapshotRecipe {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  method: string;
  meal_role: string | null;
  is_complete_meal: boolean;
  primary_protein: string | null;
  base_servings: number;
  total_time_minutes: number | null;
  diet: string[];
}

const batchPatches = JSON.parse(
  readFileSync(resolve(process.cwd(), 'docs/qa/flagship-recipes-batch6-20261216/patch.json'), 'utf8'),
) as PatchEntry[];
const snapshotCatalogue = JSON.parse(
  readFileSync(resolve(process.cwd(), 'docs/qa/editorial-guidance-20261113/recipe-snapshot.json'), 'utf8'),
) as SnapshotRecipe[];

describe('Batch 6 flagship recipes SSR fixture rendering', () => {
  it.each(batchPatches.map((entry) => [entry.slug, entry] as const))(
    'renders deepened description, steps, tips, brief nutrition estimates, and zero internal disclaimers for %s',
    (_slug, patch) => {
      const snap = snapshotCatalogue.find((item) => item.id === patch.id)!;
      const steps = patch.step_changes.map((s) => ({
        step_no: s.step_no,
        text: s.text,
        time_seconds: null,
      }));

      const row: RecipeDetailRow = {
        id: snap.id,
        slug: snap.slug,
        name: snap.name,
        description: patch.new_description,
        image_url: 'https://images.unsplash.com/photo-test',
        cuisine: 'chinese',
        difficulty: 'easy',
        method: patch.method,
        total_time_minutes: snap.total_time_minutes,
        cook_time_minutes: 15,
        prep_time_minutes: 10,
        calories_per_serving: 280,
        protein_g: 20,
        carbs_g: 12,
        fat_g: 14,
        meal_role: snap.meal_role,
        primary_protein: snap.primary_protein,
        dish_type: snap.meal_role === 'soup' ? 'soup' : snap.meal_role === 'veg_side' ? 'side' : 'main',
        diet: snap.diet,
        is_complete_meal: snap.is_complete_meal,
        base_servings: snap.base_servings,
        created_at: '2026-09-04T00:00:00Z',
        source_data: {
          internal_ledger: 'private',
          editorial_guidance: patch.new_guidance,
          nutrition: { status: 'estimated' },
        },
        ingredients: patch.expected_ingredients.map((ing) => ({
          id: ing.id,
          name: ing.name,
          slug: `ingredient-${ing.id}`,
          shopping_category: null,
          quantity: ing.quantity,
          is_optional: ing.optional,
          prep_note: ing.note || null,
          unit: { code: ing.unit, name: ing.unit },
        })),
        steps,
      };

      const normalized = normalizeRecipeDetail(row);
      expect(normalized.cooking_tips).toEqual(patch.new_guidance.cooking_tips);

      const related = selectRecipeDetailRecommendations(
        { ...normalized, slug: normalized.slug ?? snap.slug },
        snapshotCatalogue,
      );
      expect(related.dinners?.length).toBeGreaterThan(0);
      const html = renderToString(<RecipeDetail recipe={normalized} related={related} error={null} />);

      expect(html).toContain(patch.new_description);
      for (const step of patch.step_changes) {
        expect(html).toContain(step.text);
      }
      for (const tip of patch.new_guidance.cooking_tips) {
        expect(html).toContain(tip);
      }
      expect(html).toContain('營養資料（每人份）');
      expect(html).toContain('營養數值為估算，僅供參考。');
      expect(html).toContain('280');
      expect(html).not.toMatch(/desk_review_not_test_cooked|source_fingerprint|未經試煮|未試煮/);
    },
  );
});
