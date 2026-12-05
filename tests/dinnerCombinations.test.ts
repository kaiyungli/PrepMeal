import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { selectDinnerCombinations, selectRecipeDetailRecommendations, type LinkRecipe } from '@/features/recipes/recipeLinks';

const r = (slug: string, meal_role: string, extra: Partial<LinkRecipe> = {}): LinkRecipe =>
  ({ id: slug, slug, name: '菜' + slug, meal_role, is_complete_meal: meal_role === 'complete_meal', ...extra });

const main = r('main', 'protein_main', { primary_protein: 'chicken', cuisine: 'chinese', method: 'fried', flavor: ['spicy'] });
const veg = r('veg', 'veg_side', { cuisine: 'chinese', method: 'steamed' });
const soup = r('soup', 'soup', { primary_protein: 'pork', cuisine: 'chinese', method: 'boiled' });
const side = r('side', 'protein_side', { primary_protein: 'egg' });
const complete = r('complete', 'complete_meal');

describe('complete dinner pairings', () => {
  it.each([
    [main, ['protein_main', 'veg_side', 'soup']],
    [veg, ['protein_main', 'veg_side', 'soup']],
    [soup, ['protein_main', 'veg_side', 'soup']],
    [side, ['protein_main', 'protein_side', 'veg_side']],
    [complete, ['complete_meal', 'veg_side', 'soup']],
  ])('respects typed roles for %o', (current, roles) => {
    const dinners = selectDinnerCombinations(current as LinkRecipe, [main, veg, soup, side, complete]);
    expect(dinners).toHaveLength(1);
    expect(dinners[0].dishes.map(d => d.role)).toEqual(roles);
    expect(dinners[0].dishes.filter(d => d.current).map(d => d.slug)).toEqual([(current as LinkRecipe).slug]);
    expect(dinners[0].staple).toBe(current === complete ? 'complete_meal' : 'separate');
  });
  it('does not silently substitute a protein side or complete meal for a required main', () => {
    expect(selectDinnerCombinations(veg, [side, complete, soup])).toEqual([]);
    expect(selectDinnerCombinations(soup, [main, side])).toEqual([]);
    expect(selectDinnerCombinations(r('x','other'), [main, veg, soup])).toEqual([]);
  });
  it('can omit optional soup, never a required vegetable', () => {
    expect(selectDinnerCombinations(main, [veg])[0].dishes.map(d => d.role)).toEqual(['protein_main','veg_side']);
    expect(selectDinnerCombinations(main, [soup])).toEqual([]);
  });
  it('scores the entire meal including compatibility between companion dishes', () => {
    const spicyVeg = r('spicyVeg','veg_side',{flavor:['spicy']});
    const mildVeg = r('mildVeg','veg_side',{flavor:['salty']});
    const spicySoup = r('spicySoup','soup',{flavor:['spicy']});
    const mildSoup = r('mildSoup','soup',{flavor:['salty']});
    const result = selectDinnerCombinations(main,[spicyVeg,mildVeg,spicySoup,mildSoup]);
    expect(result[0].dishes.map(d => d.slug)).toEqual(['main','mildVeg','mildSoup']);
    // Second option is independent, with no repeated companion links.
    expect(result[1].dishes.map(d => d.slug)).toEqual(['main','spicyVeg','spicySoup']);
  });
  it('uses the current catalogue flavor when normalized detail omits it', () => {
    const anchor = {...main, flavor: undefined};
    const hot = r('hot','veg_side',{flavor:['spicy']});
    const cool = r('cool','veg_side',{flavor:['salty']});
    expect(selectDinnerCombinations(anchor,[main,hot,cool])[0].dishes.map(d => d.slug)).toEqual(['main','cool']);
  });
  it('excludes current and repeated identities across every meal', () => {
    const duplicate = {...veg, slug: 'veg-alias'};
    const anchorAlias = {...main, slug: 'main-alias', meal_role:'veg_side'};
    const result = selectDinnerCombinations(main,[main,anchorAlias,veg,duplicate,soup]);
    expect(result).toHaveLength(1);
    const ids = result[0].dishes.map(d => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(result[0].dishes.filter(d => d.current)).toHaveLength(1);
  });
  it('is deterministic, valid and distinct across the checked 303-recipe catalogue', () => {
    const rows: LinkRecipe[] = JSON.parse(readFileSync('docs/qa/editorial-guidance-20261113/recipe-snapshot.json','utf8'));
    let completeGroups = 0;
    for (const current of rows) {
      const { dinners = [], similar } = selectRecipeDetailRecommendations(current, rows);
      expect(dinners).toEqual(selectDinnerCombinations(current,[...rows].reverse()));
      expect(dinners.length).toBeLessThanOrEqual(2);
      const companions = dinners.flatMap(d => d.dishes.filter(x => !x.current));
      expect(new Set(companions.map(x => x.slug)).size).toBe(companions.length);
      for (const d of dinners) {
        completeGroups++;
        expect(d.dishes.filter(x => x.current).map(x => x.slug)).toEqual([current.slug]);
        const roles = d.dishes.map(x => x.role);
        expect(roles.filter(x => x === 'complete_meal').length).toBeLessThanOrEqual(1);
        expect(roles).toContain('veg_side');
        expect(roles.includes('protein_main') || roles.includes('complete_meal')).toBe(true);
        expect(d.dishes.every(x => rows.some(row => row.slug === x.slug))).toBe(true);
      }
      expect(similar.some(x => companions.some(y => y.slug === x.slug))).toBe(false);
    }
    expect(completeGroups).toBeGreaterThan(0);
  });
});
