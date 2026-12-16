import { describe, expect, it, vi } from 'vitest';
vi.mock('@/features/guides/samplePlan.server', () => ({ loadSamplePlan: vi.fn(), loadRecipePreviews: vi.fn().mockResolvedValue([]) }));
vi.mock('@/lib/supabaseServer', () => ({ supabaseServer: null }));
import { createSampleLoader } from '@/features/home/homeSamples.server';
import { loadHomeContent } from '@/features/home/homeContent.server';
import { HOME_EXAMPLES, type HomeRecipe } from '@/features/home/homeRotation';
import type { SamplePlan } from '@/features/guides/samplePlan';
import { canonicalRecipeSlug } from '@/constants/recipeSlugRenames';
import { validHomeExample } from '@/features/home/homeRotation';
import { sampleDishName } from '@/features/home/samplePresentation';

function catalogue(): HomeRecipe[] {
  const rows = new Map<string, HomeRecipe>();
  for (const example of HOME_EXAMPLES) for (const day of example.days) day.slugs.forEach((slug, index) => rows.set(slug, {
    id: slug, slug, name: slug, image_url: `https://images.unsplash.com/${slug}.jpg`, total_time_minutes: 20,
    base_servings: 1, is_public: true, difficulty: 'easy', flavor: ['salty'], meal_role: index === 0 ? 'protein_main' : 'veg_side', is_complete_meal: false,
    primary_protein: index === 0 ? ['pork','fish','chicken','beef','shrimp','tofu','chicken'][example.days.indexOf(day)] : 'vegetarian',
    method: example.days.indexOf(day) % 2 ? 'steamed' : 'stir_fry',
  }));
  return [...rows.values()];
}
async function fakePlan(days: typeof HOME_EXAMPLES[number]['days'], rows?: HomeRecipe[]): Promise<SamplePlan | null> {
  return { servings: 2, days: days.map(d => ({ day: d.day, note: d.note,
    dishes: d.slugs.map(slug => ({ slug, name: slug, image_url: rows?.find(r => r.slug === slug)?.image_url, total_time_minutes: 20 })) })),
    sections: [{ key: 'meat', label: '肉類', items: [{ name: '材料', quantityText: 'from-existing-handler', dishCount: 1, category: 'meat' }] }], itemCount: 1, sharedItems: [] };
}

describe('homepage ISR content and safe fallbacks', () => {
  it('keeps all seven complete two-person groups and original IDs with old, renamed or mixed catalogue slugs', async () => {
    const original = catalogue();
    for (const mode of ['old', 'new', 'mixed']) {
      const rows = original.map((row, i) => ({ ...row,
        slug: mode === 'old' || (mode === 'mixed' && i % 2) ? row.slug : canonicalRecipeSlug(row.slug),
      }));
      const before = JSON.stringify(rows), plan = vi.fn(fakePlan);
      for (const example of HOME_EXAMPLES) expect(validHomeExample(example, rows)).toBe(true);
      const candidates = await createSampleLoader(plan)(rows, async () => true);
      expect(candidates.map(c => c.id)).toEqual(HOME_EXAMPLES.map(e => e.id));
      for (const [i, candidate] of candidates.entries()) {
        expect(candidate.plan.servings).toBe(2);
        expect(candidate.plan.days.flatMap(d => d.dishes)).toHaveLength(14);
        const expected = HOME_EXAMPLES[i].days.flatMap(d => d.slugs);
        expect(candidate.plan.days.flatMap(d => d.dishes.map(r => canonicalRecipeSlug(r.slug))))
          .toEqual(expected.map(canonicalRecipeSlug));
        expect(plan.mock.calls[i][1]?.map(r => r.id).sort())
          .toEqual(original.filter(r => expected.includes(r.slug)).map(r => r.id).sort());
        expect(candidate.plan.days.every(d => d.dishes.every(dish => rows.some(r => r.slug === dish.slug)))).toBe(true);
      }
      const content = await loadHomeContent(0, { catalogue: async () => rows, plan: vi.fn(fakePlan), image: async () => true });
      expect(content.homeExampleId).toBe(HOME_EXAMPLES[0].id);
      expect(content.sampleCandidates).toHaveLength(7);
      expect(content.featuredRecipes).toHaveLength(36);
      expect(JSON.stringify(rows)).toBe(before);
    }
    expect(sampleDishName({ slug: canonicalRecipeSlug('prepmeal-batch3-16'), name: '原名稱', total_time_minutes: 20 })).toBe('薑蔥豉油蒸豆腐');
    expect(sampleDishName({ slug: canonicalRecipeSlug('prepmeal-batch4-15'), name: '原名稱', total_time_minutes: 20 })).toBe('豉汁彩椒雞球');
  });
  it('passes the exact reviewed 14 recipes to the existing plan loader for all seven variants', async () => {
    const rows = catalogue();
    for (let index = 0; index < 7; index++) {
      const plan = vi.fn(fakePlan), image = vi.fn().mockResolvedValue(true), fetchCatalogue = vi.fn().mockResolvedValue(rows);
      const content = await loadHomeContent(index, { catalogue: fetchCatalogue, plan, image });
      expect(content.homeExampleId).toBe(HOME_EXAMPLES[index].id);
      expect(content.heroCandidates).toEqual([]);
      expect(content.samplePlan.sections[0].items[0].quantityText).toBe('from-existing-handler');
      expect(plan).toHaveBeenCalledTimes(7);
      expect(content.sampleCandidates).toHaveLength(7);
      expect(plan).toHaveBeenCalledWith(HOME_EXAMPLES[index].days, expect.any(Array), true);
      const [days, selected] = plan.mock.calls[index];
      expect(days).toEqual(HOME_EXAMPLES[index].days);
      expect(selected).toHaveLength(14);
      expect(selected?.map(r => r.slug).sort()).toEqual(days.flatMap(d => d.slugs).sort());
      expect(fetchCatalogue).toHaveBeenCalledTimes(1);
      expect(content.featuredRecipes).toHaveLength(36);
      expect('featuredBootstrap' in content).toBe(false);
    }
  });
  it.each(['missing', 'private', 'photo', 'role', 'image-request'])('falls back as a whole when the selected example has %s data', async failure => {
    const slug = HOME_EXAMPLES[0].days[0].slugs[0];
    const rows = catalogue().filter(r => failure !== 'missing' || r.slug !== slug).map(r => r.slug !== slug ? r : {
      ...r, is_public: failure !== 'private', image_url: failure === 'photo' ? null : r.image_url,
      meal_role: failure === 'role' ? 'veg_side' : r.meal_role,
    });
    const content = await loadHomeContent(0, { catalogue: async () => rows, plan: vi.fn(fakePlan),
      image: async url => failure !== 'image-request' || !url.includes(slug) });
    expect(content.homeExampleId).toBe(HOME_EXAMPLES[1].id);
    expect(content.requestedExampleId).toBe(HOME_EXAMPLES[0].id);
    expect(content.samplePlan.days).toHaveLength(7);
    expect(content.heroCandidates).toEqual([]);
    if (failure !== 'role') {
      expect(content.featuredRecipes.some(r => r.slug === slug)).toBe(false);
    }
  });
  it('tries a complete alternative after shopping calculation fails, without mixing days', async () => {
    const plan = vi.fn(fakePlan).mockResolvedValueOnce(null);
    const content = await loadHomeContent(0, { catalogue: async () => catalogue(), plan, image: async () => true });
    expect(plan).toHaveBeenCalledTimes(7);
    expect(content.sampleCandidates).toHaveLength(6);
    expect(content.samplePlan.days.map(d => d.dishes.map(r => r.slug))).toEqual(HOME_EXAMPLES[1].days.map(d => d.slugs));
  });
  it('throws on unavailable catalogue or all broken examples so ISR retains its complete prior page', async () => {
    await expect(loadHomeContent(0, { catalogue: async () => null })).rejects.toThrow('last complete');
    await expect(loadHomeContent(0, { catalogue: async () => catalogue(), image: async () => false })).rejects.toThrow('last complete');
    await expect(loadHomeContent(-1)).rejects.toThrow('Invalid home example');
  });
});


it('uses an independent cached hero pool without changing any daily menu', async () => {
  const outside = { slug: 'outside-main', name: '另一道主菜', image_url: 'https://images.unsplash.com/outside.jpg', total_time_minutes: 20, servings: 2, ingredientExcerpt: [{ name: '材料', quantityText: 'from-existing-calculator' }] };
  const hero = vi.fn().mockResolvedValue([outside]);
  for (let index = 0; index < 7; index++) {
    const content = await loadHomeContent(index, { catalogue: async () => catalogue(), plan: vi.fn(fakePlan), image: async () => true, hero });
    expect(content.heroCandidates).toEqual([outside]);
    expect(content.samplePlan.days.map(d => d.dishes.map(r => r.slug))).toEqual(HOME_EXAMPLES[index].days.map(d => d.slugs));
  }
});


it('caches all complete menus and in-flight calculations, invalidating on catalogue changes', async () => {
  const rows = catalogue(), plan = vi.fn(fakePlan), image = vi.fn().mockResolvedValue(true);
  const loader = createSampleLoader(plan);
  const [a, b] = await Promise.all([loader(rows, image), loader(rows, image)]);
  expect(a).toBe(b); expect(a).toHaveLength(7); expect(plan).toHaveBeenCalledTimes(7);
  await loader(rows, image); expect(plan).toHaveBeenCalledTimes(7);
  await loader(rows.map(r => ({ ...r, name: 'Updated ' + r.name })), image);
  expect(plan).toHaveBeenCalledTimes(14);
});

it('expires the shared complete-candidate cache after the existing ISR interval', async () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(1000);
  try {
    const plan = vi.fn(fakePlan), loader = createSampleLoader(plan), rows = catalogue();
    await loader(rows, async () => true);
    now.mockReturnValue(301001); await loader(rows, async () => true);
    expect(plan).toHaveBeenCalledTimes(14);
  } finally { now.mockRestore(); }
});

it('excludes a corrupt or throwing calculation as a whole and retains other complete groups', async () => {
  const plan = vi.fn(fakePlan).mockRejectedValueOnce(Error('unavailable')).mockImplementationOnce(async (days, rows) => {
    const corrupt = (await fakePlan(days, rows))!;
    corrupt.days[0].dishes[0].slug = 'wrong-dish'; return corrupt;
  });
  const candidates = await createSampleLoader(plan)(catalogue(), async () => true);
  expect(candidates.map(c => c.id)).toEqual(HOME_EXAMPLES.slice(2).map(e => e.id));
});

it('prioritizes verified curated recipes for featuredRecipes without leaking internal fields', async () => {
  const baseRows = catalogue();
  const curatedPool = baseRows.slice(0, 14).map(r => ({
    ...r,
    is_curated_indexable: true,
    source_data: { editorial_guidance: { source_fingerprint: 'secret-fp' } },
  }));
  const unverifiedClean = baseRows.slice(14).map(r => ({
    ...r,
    is_curated_indexable: false,
    source_data: { editorial_guidance: { source_fingerprint: 'unverified-fp' } },
  }));
  const content = await loadHomeContent(0, {
    catalogue: async () => [...curatedPool, ...unverifiedClean],
    plan: vi.fn(fakePlan),
    image: async () => true,
  });
  const curatedSlugs = new Set(curatedPool.map(r => r.slug));
  expect(content.featuredRecipes.length).toBeGreaterThanOrEqual(12);
  expect(content.featuredRecipes.every(r => curatedSlugs.has(r.slug))).toBe(true);
  expect(JSON.stringify(content.featuredRecipes)).not.toMatch(/source_data|source_fingerprint|is_curated_indexable/);
});
