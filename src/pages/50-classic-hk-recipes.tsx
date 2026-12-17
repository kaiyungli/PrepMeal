import Link from 'next/link';
import { GuidePage, GuideSection, GuideRecipeList } from '@/components/guides/GuidePage';
import type { GuideRecipe } from '@/features/guides/guideRecipes';
import type { PracticalRecipe } from '@/features/guides/practicalExamples';
import { ExampleLink, ExampleTiming, GuideTable } from '@/components/guides/PracticalExamples';

export default function ClassicRecipes({ recipes, examples = [] }: { recipes: GuideRecipe[]; examples?: PracticalRecipe[] }) {
  return <GuidePage updated="2026-12-16" title={`${recipes.length}款家常菜靈感`} path="/50-classic-hk-recipes" description="用具體「一肉一菜」同豆腐配菜示例，核對兩人份量、主食配搭同爐具次序。">
    <GuideSection title="兩人一肉一菜：唔使每道都搶同一個鑊">
      <p className="mb-4">家常餸飯最忌兩道菜同時都要大火用炒鑊，煮到第二道時第一道已經攤凍。最穩陣係主菜與配菜分開烹調方式，例如一道落鑊煎炒配一道滾湯浸菜，或者一道隔水清蒸配一道烚煮豆腐，飯煲一熟就可以一齊開飯。</p>
      <GuideTable caption="兩組家常餸飯配搭" headers={['配搭', '兩人份量換算', '器具與次序']} rows={[
        [
          <span key="meat"><ExampleLink examples={examples} slug="onion-chicken-steak-stir-fry" />＋<ExampleLink examples={examples} slug="poached-baby-napa" /></span>,
          '兩道配方以 1 人份計，兩人用膳各乘 2：去骨雞腿肉 320g、洋蔥 160g、娃娃菜 360g（白飯另計）。',
          '先按電飯煲煮飯；小煲滾上湯浸娃娃菜，同時主鑊煎炒洋蔥雞扒；若得單爐，先浸好娃娃菜保溫再炒雞扒。',
        ],
        [
          <span key="tofu"><ExampleLink examples={examples} slug="mapo-tofu" />＋<ExampleLink examples={examples} slug="poached-spinach-broth" /></span>,
          '兩道配方以 1 人份計，兩人用膳各乘 2：豆腐 400g、豬肉碎 100g、菠菜 320g（白飯另計）。',
          '主鑊煮麻婆豆腐，同時小煲滾上湯浸菠菜，唔使兩道菜搶同一個鑊；若得單爐，先煮好麻婆豆腐保溫再快手浸菠菜。',
        ],
      ]} />
      <p className="mt-3">網站全部食譜均以 1 人份作基準，幾多人食就直接按人數乘大份量；醬油、豆瓣醬、腐乳等重鹹調味料可先落食譜建議量，上碟前試味再微調。</p>
    </GuideSection>
    <GuideSection title="點比較時間同備料，先唔會煮到手忙腳亂？">
      <p><ExampleLink examples={examples} slug="onion-chicken-steak-stir-fry" />（<ExampleTiming examples={examples} slug="onion-chicken-steak-stir-fry" />）＋<ExampleLink examples={examples} slug="poached-baby-napa" />（<ExampleTiming examples={examples} slug="poached-baby-napa" />）。開煮前先檢查雪櫃有冇去骨雞腿肉、洋蔥、清雞湯，以及生抽、蠔油等常備調味。</p>
      <p className="mt-3">如果主菜同配菜都用到蒜頭或蔥花，可以一開始一次過切齊，再用乾淨器皿分開處理生肉同蔬菜，避免交叉污染。如家人對甲殼類、黃豆或麩質敏感，點入食譜頁即可逐項檢視材料表同調味料備註。</p>
      <p className="mt-3">想系統安排一週幾晚同採購次序，可睇<Link className="underline" href="/7-day-dinner-plan">一週七日晚餐節奏</Link>及<Link className="underline" href="/hong-kong-market-shopping-guide">買餸攻略</Link>；想研究蒸餸點防出水、青菜點保留爽脆，可延伸閱讀<Link className="underline" href="/steamed-dishes-temperature-and-timing-guide">港式蒸餸火候與防出水指南</Link>同<Link className="underline" href="/hong-kong-leafy-greens-storage-and-stir-fry">香港青菜保存與快炒攻略</Link>。</p>
    </GuideSection>
    <GuideSection title="目前可查看的家常菜選集"><GuideRecipeList recipes={recipes} /></GuideSection>
    <GuideSection title="點樣組合一餐最舒服？">
      <ul className="list-disc pl-5 space-y-2">
        <li>已包含飯麵嘅完整餐（如炆飯或湯麵）適合忙極嘅平日，另外加一碟簡單烚菜或涼拌菜已好均衡。</li>
        <li>傳統「一肉一菜」或「二肉一菜」要預先計好白飯用量（通常 1 人約半至三分二量米杯生米）。</li>
        <li>炒菜容易攤凍放最後煮；炆菜、蒸排骨同滾湯保溫力較高，放前段完成最從容。</li>
      </ul>
    </GuideSection>
  </GuidePage>;
}

export async function getStaticProps() {
  const { getGuideProps } = await import('@/features/guides/guideRecipes.server');
  return getGuideProps('classic');
}
