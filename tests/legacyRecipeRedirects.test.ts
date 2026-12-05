import { expect,it } from 'vitest';
import { LEGACY_RECIPE_REDIRECTS,retiredRecipeTarget } from '@/constants/legacyRecipeRedirects';
import { RECIPE_SLUG_RENAMES } from '@/constants/recipeSlugRenames';
it('keeps 11 separate verified retirement mappings with no conflicts or chains',()=>{
 const entries=Object.entries(LEGACY_RECIPE_REDIRECTS);
 expect(entries).toHaveLength(11);
 expect(new Set(entries.map(([,target])=>target)).size).toBe(11);
 for(const [from,to] of entries){
   expect(from).not.toBe(to);
   expect(Object.hasOwn(LEGACY_RECIPE_REDIRECTS,to)).toBe(false);
   expect(Object.hasOwn(RECIPE_SLUG_RENAMES,from)).toBe(false);
   expect(Object.hasOwn(RECIPE_SLUG_RENAMES,to)).toBe(false);
   expect(Object.values(RECIPE_SLUG_RENAMES)).not.toContain(from);
   expect(retiredRecipeTarget(from)).toBe(to);
 }
 for(const slug of ['baby-bok-choy-soup','__proto__','constructor','toString']) expect(retiredRecipeTarget(slug)).toBe(slug);
});
