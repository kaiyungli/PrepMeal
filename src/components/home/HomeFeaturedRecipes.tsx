import RecipeCard from '@/components/RecipeCard';
import Toast from '@/components/ui/Toast';
import { useHomeFeaturedFavorites } from '@/features/home/hooks/useHomeFeaturedFavorites';
import { useLayoutEffect, useState } from 'react';
import { getInitialHomeSelection, sameSelection, selectHomeChannel } from '@/features/home/homeSelection';
import Link from 'next/link';

import type { FeaturedRecipe } from '@/features/home/homeRotation';

export default function HomeFeaturedRecipes({ recipes }: { recipes: FeaturedRecipe[] }) {
  const favorites = useHomeFeaturedFavorites();
  const slugs = recipes.map(recipe => recipe.slug);
  const signature = JSON.stringify(slugs);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() => getInitialHomeSelection('featured', slugs));

  useLayoutEffect(() => {
    // Reuse this tab's selection on client navigation; never on focus or timers.
    const next = selectHomeChannel('featured', JSON.parse(signature) as string[]);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Synchronize rotated featured cards from browser storage after hydration.
    setSelectedSlugs(previous => sameSelection(previous, next) ? previous : next);
  }, [signature]);

  const selectedSet = new Set(selectedSlugs);
  const matched = recipes.filter(recipe => selectedSet.has(recipe.slug));
  const visibleRecipes = (matched.length > 0 ? matched : recipes).slice(0, 3);

  return (
    <section className="pm-wrap" aria-labelledby="featured-recipes">
      <div className="pm-section-head">
        <div><p className="pm-eyebrow">精選食譜</p><h2 id="featured-recipes">今晚，想食邊道？</h2><p>幾道家常菜，俾你一啲靈感。營養為每人份估算。</p></div>
        <Link href="/recipes" className="pm-text-action">搜尋全部食譜 →</Link>
      </div>
      <div className="pm-recipe-grid" id="home-featured-list">
        {visibleRecipes.map(recipe => (
          <RecipeCard key={recipe.id} recipe={recipe} variant="home-featured"
            isFavorite={favorites.isFavorite?.(recipe.id)} favoriteLoading={favorites.isPending?.(recipe.id)}
            onFavoriteClick={() => favorites.onFavoriteClick(recipe.id)} />
        ))}
      </div>
      <Toast toast={favorites.toast} />
    </section>
  );
}
