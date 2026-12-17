import { describe, expect, it } from 'vitest';
import {
  BATCH_SLUG_RENAMES,
  RECIPE_SLUG_RENAMES,
  XHS_SLUG_RENAMES,
  canonicalRecipeSlug,
  findRecipeBySlug,
  slugAliases,
} from '@/constants/recipeSlugRenames';
import { exampleSlugs, selectPracticalExamples } from '@/features/guides/practicalExamples';
import { readFileSync } from 'node:fs';

describe('recipe slug renames', () => {
  it('maps only internal batch or -xhs slugs to readable, unique, URL-safe slugs', () => {
    const batchEntries = Object.entries(BATCH_SLUG_RENAMES);
    const xhsEntries = Object.entries(XHS_SLUG_RENAMES);
    const entries = Object.entries(RECIPE_SLUG_RENAMES);
    expect(batchEntries).toHaveLength(100);
    expect(xhsEntries).toHaveLength(28);
    expect(entries).toHaveLength(128);
    for (const [from] of batchEntries) expect(from).toMatch(/^prepmeal-(25|batch[234])-/);
    for (const [from, to] of xhsEntries) {
      expect(from).toMatch(/-xhs$/);
      expect(to).toBe(from.replace(/-xhs$/, ''));
    }
    for (const [from, to] of entries) {
      expect(from).toMatch(/^(prepmeal-(25|batch[234])-|.*-xhs$)/);
      expect(to).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(to).not.toMatch(/prepmeal|batch|xhs/);
      expect(RECIPE_SLUG_RENAMES[to]).toBeUndefined();
    }
    expect(new Set(entries.map(([, to]) => to)).size).toBe(entries.length);
  });

  it('gives both spellings for renamed slugs (including -xhs) and only the slug otherwise', () => {
    expect(slugAliases('prepmeal-25-01-nikujaga')).toEqual(['prepmeal-25-01-nikujaga', 'nikujaga']);
    expect(slugAliases('garlic-napa-xhs')).toEqual(['garlic-napa-xhs', 'garlic-napa']);
    expect(slugAliases('garlic-napa')).toEqual(['garlic-napa', 'garlic-napa-xhs']);
    expect(slugAliases('mapo-tofu')).toEqual(['mapo-tofu']);
    expect(slugAliases('nikujaga')).toEqual(['nikujaga', 'prepmeal-25-01-nikujaga']);
    for (const value of ['constructor', '__proto__', 'toString']) {
      expect(slugAliases(value)).toEqual([value]);
      expect(canonicalRecipeSlug(value)).toBe(value);
    }
  });

  it('has no existing target collision in the reviewed 303-public-recipe snapshot', () => {
    const rows: { id: string; slug: string }[] = JSON.parse(readFileSync('docs/qa/editorial-guidance-20261113/recipe-snapshot.json', 'utf8'));
    const slugs = new Set(rows.map(r => r.slug));
    expect(rows).toHaveLength(303);
    for (const [from, to] of Object.entries(RECIPE_SLUG_RENAMES)) {
      expect(slugs.has(from)).toBe(true);
      expect(slugs.has(to)).toBe(false);
      expect(canonicalRecipeSlug(to)).toBe(to);
    }
    expect(new Set(rows.map(r => canonicalRecipeSlug(r.slug))).size).toBe(rows.length);
  });

  it('resolves current catalogue rows in both directions without mutating IDs or slugs', () => {
    for (const [from, to] of Object.entries(RECIPE_SLUG_RENAMES)) {
      const before = { id: 'same-id', slug: from }, after = { id: 'same-id', slug: to };
      expect(findRecipeBySlug(from, [after])).toBe(after);
      expect(findRecipeBySlug(to, [before])).toBe(before);
      expect(before.slug).toBe(from); expect(after.slug).toBe(to);
    }
  });

  it('uses only clean slugs for editorial guide practical examples', () => {
    for (const slug of exampleSlugs) {
      expect(slug).not.toMatch(/^prepmeal-|-xhs$/);
      expect(canonicalRecipeSlug(slug)).toBe(slug);
    }
    const [row] = selectPracticalExamples([{ id: 'x', slug: 'beef-onion-stir-fry', name: '牛肉炒洋蔥', base_servings: 1,
      prep_time_minutes: 8, cook_time_minutes: 6, total_time_minutes: 14 }]);
    expect(row).toMatchObject({ slug: 'beef-onion-stir-fry', url_slug: 'beef-onion-stir-fry' });
  });
  it.each([false, true])('retains every practical example and current link before/after rename: %s', renamed => {
    const catalogue = exampleSlugs.map((slug, i) => ({ id: String(i), slug: renamed ? canonicalRecipeSlug(slug) : slug,
      name: `食譜${i}`, base_servings: 1, prep_time_minutes: 5, cook_time_minutes: 10, total_time_minutes: 15 }));
    const rows = selectPracticalExamples(catalogue);
    expect(rows.map(r => r.slug)).toEqual([...exampleSlugs]);
    expect(rows.map(r => r.url_slug)).toEqual(catalogue.map(r => r.slug));
    expect(rows.map(r => r.id)).toEqual(catalogue.map(r => r.id));
  });
});
