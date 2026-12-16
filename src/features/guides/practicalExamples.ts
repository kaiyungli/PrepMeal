import type { GuideRecipe } from './guideRecipes';
import { slugAliases } from '@/constants/recipeSlugRenames';

export interface PracticalRecipe extends GuideRecipe {
  /** Current slug of the recipe page (differs from `slug` after a rename). */
  url_slug?: string;
  base_servings: number;
  prep_time_minutes: number;
  cook_time_minutes: number;
}

// Editorial examples, verified against public recipe details on 2026-12-16 (all clean non-batch slugs).
export const exampleSlugs = [
  'garlic-chicken-pasta', 'tomato-tofu-rice', 'beef-onion-stir-fry',
  'garlic-butter-shrimp-pasta', 'vegetable-egg-fried-rice',
  'onion-chicken-steak-stir-fry', 'poached-baby-napa', 'mapo-tofu', 'poached-spinach-broth',
  'black-bean-steamed-pork-ribs', 'potato-braised-chicken-wings', 'fuzzy-melon-pork-soup',
] as const;

export function selectPracticalExamples(catalogue: unknown[]): PracticalRecipe[] {
  return exampleSlugs.flatMap(slug => {
    // Match the recipe under its old or renamed slug; `slug` stays the lookup
    // key used by the guide pages, `url_slug` is the slug the link points to.
    const aliases = slugAliases(slug);
    const row = catalogue.find(value => value && typeof value === 'object'
      && aliases.includes(String((value as Record<string, unknown>).slug))) as Record<string, unknown> | undefined;
    if (!row || typeof row.id !== 'string' || typeof row.name !== 'string' || !row.name.trim()
      || !Number.isInteger(row.base_servings) || Number(row.base_servings) <= 0
      || !Number.isFinite(row.prep_time_minutes) || Number(row.prep_time_minutes) < 0
      || !Number.isFinite(row.cook_time_minutes) || Number(row.cook_time_minutes) < 0
      || !Number.isFinite(row.total_time_minutes) || Number(row.total_time_minutes) <= 0) return [];
    return [{ id: row.id, slug, url_slug: String(row.slug), name: row.name, base_servings: Number(row.base_servings),
      prep_time_minutes: Number(row.prep_time_minutes), cook_time_minutes: Number(row.cook_time_minutes),
      total_time_minutes: Number(row.total_time_minutes) }];
  });
}
