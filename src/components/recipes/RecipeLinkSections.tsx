import Link from 'next/link';
import DinnerIngredients from './DinnerIngredients';
import type { ReactNode } from 'react';
import type { DinnerCombination, DinnerRole, RecipeIndexGroup, RecipeLink, RelatedRecipes } from '@/features/recipes/recipeLinks';

const recipeHref = (slug: string) => `/recipes/${encodeURIComponent(slug)}`;

/** Link only supplied public dishes; leave all other prose unchanged. */
export function PairingSuggestion({ text, recipes = [] }: { text: string; recipes?: RecipeLink[] }) {
  const links = recipes.filter(recipe => recipe.name && text.includes(recipe.name));
  if (!links.length) return <>{text}</>;
  const names = [...new Set(links.map(recipe => recipe.name))].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(names.map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index!;
    parts.push(text.slice(cursor, index));
    const recipe = links.find(recipe => recipe.name === match[0])!;
    parts.push(<Link key={index} href={recipeHref(recipe.slug)} prefetch={false}
      className="underline underline-offset-2 hover:text-[#9B6035] focus-visible:outline-2 focus-visible:outline-offset-2">{match[0]}</Link>);
    cursor = index + match[0].length;
  }
  parts.push(text.slice(cursor));
  return <>{parts}</>;
}

const DINNER_ROLE_LABELS: Record<DinnerRole, string> = {
  protein_main: '主菜', protein_side: '小菜', veg_side: '蔬菜', soup: '湯', complete_meal: '完整餐',
};

/** Actual dinner groups from the current public catalogue, usable without JS. */
export function DinnerPairings({ dinners }: { dinners: DinnerCombination[] }) {
  return <div className="space-y-3" style={{ color: '#5A4030' }}>
    <p className="text-sm">以下每個配搭都包括本食譜，可按食量及口味選擇其中一組。</p>
    {dinners.map((dinner, index) => (
      <div key={dinner.dishes.map(dish => dish.slug).join(':')} className="rounded-lg border border-[#DDD0B0] bg-white p-3">
        <h4 className="mb-2 font-semibold text-sm text-[#3A2010]">晚餐配搭 {index + 1}</h4>
        <ul className="space-y-1 text-sm">
          {dinner.dishes.map(dish => <li className="flex gap-2" key={dish.slug}>
            <span className="shrink-0 text-[#7A6050]">{DINNER_ROLE_LABELS[dish.role]}：</span>
            {dish.current ? <span>{dish.name}（本食譜）</span> :
              <Link href={recipeHref(dish.slug)} prefetch={false} className="underline underline-offset-2 hover:text-[#9B6035]">{dish.name}</Link>}
          </li>)}
        </ul>
        <p className="mt-2 text-xs text-[#66594B]">{dinner.staple === 'separate'
          ? '主食可按個人食量另配白飯或其他主食。'
          : '以這道完整餐作主體，按個人食量決定是否另加主食。'}</p>
        <DinnerIngredients dinner={dinner} />
      </div>
    ))}
  </div>;
}

function LinkList({ recipes, navigation = false }: { recipes: RecipeLink[]; navigation?: boolean }) {
  return (
    <ul className={navigation ? "grid gap-2 sm:grid-cols-2" : "flex flex-wrap gap-2"}>
      {recipes.map(r => (
        <li key={r.slug}>
          <Link href={recipeHref(r.slug)} prefetch={false}
            className={navigation ? "flex min-h-12 w-full items-center justify-between gap-3 rounded-lg border border-[#DDD0B0] bg-white px-4 py-3 text-base font-semibold text-[#3A2010] shadow-sm hover:border-[#9B6035] hover:bg-[#F8F3E8] active:bg-[#E9E0D0] focus-visible:outline-2 focus-visible:outline-offset-2" : "inline-block rounded-full border border-[#DDD0B0] bg-white px-3 py-1 text-sm text-[#9B6035] hover:bg-[#FEFCF8]"}>
            {r.name}{navigation && <span aria-hidden="true" className="shrink-0 rounded-md bg-[#F3E7D5] px-3 py-1 text-sm font-medium text-[#824D2C]">查看 ›</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Links from a recipe page to dishes that complete the meal and similar dishes. */
export function RelatedRecipeLinks({ related, pairingsAlreadyShown = false }: { related?: RelatedRecipes | null; pairingsAlreadyShown?: boolean }) {
  if (!related || (!related.pairWith.length && !related.similar.length && !related.sharedIngredients?.length)) return null;
  return (
    <section className="mt-8 rounded-2xl border-2 border-[#DDD0B0] bg-[#FEFCF8] p-6 text-[#5A4030]" aria-labelledby="related-recipes">
      <h2 id="related-recipes" className="mb-4 text-lg font-bold text-[#3A2010]">再揀多道菜</h2>
      {!pairingsAlreadyShown && related.pairWith.length > 0 && (
        <div className="mb-4">
          <h3 className="mb-2 font-semibold">可以一齊煮</h3>
          <LinkList recipes={related.pairWith} navigation />
        </div>
      )}
      {related.similar.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold">同類食譜</h3>
          <p className="mb-3 text-sm">選擇菜式查看完整食譜。</p>
          <LinkList recipes={related.similar} navigation />
        </div>
      )}
      {!!related.sharedIngredients?.length && <div className="mt-5">
        <h3 className="mb-2 font-semibold">共用食材的其他菜式</h3>
        <p className="mb-3 text-sm">如果打算再買或使用相同食材，可參考以下菜式；按各食譜用量安排。</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {related.sharedIngredients.map(recipe => <li key={recipe.slug}>
            <Link href={recipeHref(recipe.slug)} prefetch={false}
              className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg border border-[#DDD0B0] bg-white px-4 py-3 text-base font-semibold text-[#3A2010] shadow-sm hover:border-[#9B6035] hover:bg-[#F8F3E8] active:bg-[#E9E0D0] focus-visible:outline-2 focus-visible:outline-offset-2">
              <span className="min-w-0">{recipe.name}<span className="mt-1 block text-sm font-normal text-[#7A6050]">共用：{recipe.ingredients.map(item => item.name).join('、')}</span></span>
              <span aria-hidden="true" className="shrink-0 rounded-md bg-[#F3E7D5] px-3 py-1 text-sm font-medium text-[#824D2C]">查看 ›</span>
            </Link>
          </li>)}
        </ul>
      </div>}
      <p className="mt-4 text-sm">
        想一次過安排幾晚？配好菜式，再查看合併購物清單。
      </p>
      <Link href="/generate" className="mt-3 flex min-h-11 items-center justify-between gap-2 rounded-lg bg-[#9B6035] px-4 py-3 font-semibold text-white hover:bg-[#824D2C] focus-visible:outline-2 focus-visible:outline-offset-2">生成一週晚餐餐單 <span aria-hidden="true">›</span></Link>
    </section>
  );
}

/** Server-rendered index of public recipes (all or curated), grouped by meal role. */
export function RecipeIndex({ groups, curated = false }: { groups?: RecipeIndexGroup[] | null; curated?: boolean }) {
  if (!groups || !groups.length) return null;
  const total = groups.reduce((n, g) => n + g.recipes.length, 0);
  return (
    <section className="mt-12 rounded-2xl bg-white p-6 shadow-sm text-[#5A4030]" aria-labelledby="recipe-index">
      <h2 id="recipe-index" className="mb-2 text-xl font-bold text-[#3A2010]">{curated ? '精選食譜目錄' : '全部食譜目錄'}</h2>
      <p className="mb-6 text-sm">{curated
        ? `按菜式類型列出 ${total} 個重點整理食譜，全部以 1 人份計，點入可睇完整材料、烹調貼士、晚餐配搭同營養資料；亦可用上方搜尋瀏覽全部公開食譜。`
        : `按菜式類型列出全部 ${total} 個食譜，全部以 1 人份計，點入可睇材料、步驟同營養資料。`}</p>
      {groups.map(g => (
        <div key={g.key} className="mb-6">
          <h3 className="mb-3 font-semibold text-[#3A2010]">{g.title}（{g.recipes.length}）</h3>
          <LinkList recipes={g.recipes} />
        </div>
      ))}
    </section>
  );
}
