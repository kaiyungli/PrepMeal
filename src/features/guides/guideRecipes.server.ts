import { fetchHomeRecipeCatalog, fetchVerifiedCuratedGuideCatalog } from '@/lib/recipesServer';
import { selectGuideRecipes, type GuideKind } from './guideRecipes';
import { selectPracticalExamples } from './practicalExamples';

export async function getGuideProps(kind: GuideKind) {
  const [fullCatalogue, curatedCatalogue] = await Promise.all([
    fetchHomeRecipeCatalog(),
    fetchVerifiedCuratedGuideCatalog(),
  ]);
  // Throw on an incomplete fetch: ISR keeps the previous valid page rather than
  // publishing an empty recommendation list or stale hard-coded recipe links.
  if (!fullCatalogue || !curatedCatalogue) {
    throw new Error('Unable to load the complete public guide catalogue');
  }
  return {
    props: {
      recipes: selectGuideRecipes(curatedCatalogue, kind),
      examples: selectPracticalExamples(fullCatalogue),
    },
    revalidate: 300,
  };
}
