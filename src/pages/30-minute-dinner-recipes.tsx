import Link from 'next/link';
import { GuidePage, GuideSection, GuideRecipeList } from '@/components/guides/GuidePage';
import type { GuideRecipe } from '@/features/guides/guideRecipes';
import type { PracticalRecipe } from '@/features/guides/practicalExamples';
import { ExampleLink, ExampleTiming, GuideTable } from '@/components/guides/PracticalExamples';

export default function QuickDinnerRecipes({ recipes, examples = [] }: { recipes: GuideRecipe[]; examples?: PracticalRecipe[] }) {
  return <GuidePage updated="2026-12-16" title="30分鐘快手家常菜" path="/30-minute-dinner-recipes" description="由真實食譜分清備料、烹調及熟飯前提，安排放工後嘅晚餐次序。">
    <GuideSection title="今晚有半個鐘，先揀唔使額外等待嘅菜">
      <p className="mb-4">放工返到屋企，由洗手、拎食材、煲水到上碟，真正可以用嚟開火嘅時間往往比想像短。以下比較三款常見快手菜嘅時間前提：開煮前先核對肉類有冇預早解凍、雪櫃有冇隔夜熟飯，同埋家中係單爐定雙爐。</p>
      <GuideTable caption="三款晚餐嘅時間前提" headers={['食譜', '原配方時間', '容易漏計嘅部分']} rows={[
        [<ExampleLink key="chicken" examples={examples} slug="garlic-chicken-pasta" />, <ExampleTiming key="ct" examples={examples} slug="garlic-chicken-pasta" />, '乾意粉煮熟需約 8 至 10 分鐘；雙爐可同時煮麵及煎雞，單爐則建議先煮麵留麵水再煎肉。'],
        [<ExampleLink key="tofu" examples={examples} slug="tomato-tofu-rice" />, <ExampleTiming key="tt" examples={examples} slug="tomato-tofu-rice" />, '材料寫熟白飯；若由生米開始煮起，須先計電飯煲約 25 至 35 分鐘煮飯時間。'],
        [<ExampleLink key="beef" examples={examples} slug="beef-onion-stir-fry" />, <ExampleTiming key="bt" examples={examples} slug="beef-onion-stir-fry" />, '原配方為 1 人份且不含飯，兩人用膳將材料乘 2（牛肉 240g、洋蔥 200g），白飯另計；薄切牛肉建議提前一晚喺雪櫃保鮮格解凍。'],
      ]} />
    </GuideSection>
    <GuideSection title="實際次序：兩人蒜香雞肉意粉">
      <ol className="list-decimal pl-5 space-y-2">
        <li>先讀完整做法及意粉包裝建議烹煮時間。網站食譜均以 1 人份作基準，兩人份將材料乘 2：雞胸 240g、乾意粉 200g，調味按實際比例微調。</li>
        <li>先煲一大鍋水（加少許鹽）準備煮麵，趁煲水時將蒜頭切片；切生雞肉使用專用砧板及刀，處理後立刻清潔雙手及工作枱。</li>
        <li>雙爐廚房可一邊烚意粉一邊用平底鑊煎香雞肉；單爐細廚房就先烚麵至八、九成熟撈起，保留約半杯煮麵水，再同一隻鑊或換煎鑊煮雞肉。</li>
        <li>雞肉徹底煮熟後先盛起或撥開，爆香蒜片後回鑊拌勻意粉及少量煮麵水收汁。若鑊面積細，雞胸切小塊分批煎熟更易均勻受熱。</li>
      </ol>
      <p className="mt-3">想將單爐煮食時間再壓縮，可配合<Link className="underline" href="/hk-single-burner-cooking-order">香港細廚房單爐／雙爐煮食次序指南</Link>；處理急凍肉類同魚柳可睇<Link className="underline" href="/frozen-meat-and-fish-defrosting-guide">急凍材料解凍與去腥實戰</Link>；規劃多晚快手菜可參考<Link className="underline" href="/7-day-dinner-plan">一週七日晚餐節奏</Link>。</p>
    </GuideSection>
    <GuideSection title="先分清「一道菜」同「一餐飯」嘅時間">
      <p>一道清炒蔬菜雖然只需十分鐘完成，但如果仲要等電飯煲煮飯同準備主菜，整餐總時間自然以較耐嗰樣為主。最快手嘅配合方法，係一返到屋企先洗米開電飯煲，或者同時用蒸架蒸熟肉餅或蛋類主菜，喺等熟期間處理蒜蓉同青菜，最後十分鐘先落鑊快炒。</p>
    </GuideSection>
    <GuideSection title={`目前推薦 ${recipes.length} 款快手菜`}>
      <p className="mb-4">以下列出站內總時間預計 30 分鐘或以內嘅公開菜式；點入每道菜可按人數自動換算材料份量同閱讀完整步驟。</p>
      <GuideRecipeList recipes={recipes} />
    </GuideSection>
    <GuideSection title="放工後減少手忙腳亂四個習慣">
      <ol className="list-decimal pl-5 space-y-2">
        <li>開火前先睇齊材料表，將要醃製、浸泡（如木耳或粉絲）同提前解凍嘅步驟喺前一日處理好。</li>
        <li>所有切配完成並用小碗備妥調味料先開爐，炒菜同煎肉過程唔會因急搵生抽、生粉而炒老。</li>
        <li>雙爐操作時，時間較長、火候容錯高嘅蒸煮或炆菜放後爐，需要睇火快炒嘅留喺面前爐頭。</li>
        <li>善用共用食材：兩晚同用洋蔥、蒜頭或西蘭花時一次切好部分備料，但生肉與熟食必須分盒存放。</li>
      </ol>
    </GuideSection>
  </GuidePage>;
}

export async function getStaticProps() {
  const { getGuideProps } = await import('@/features/guides/guideRecipes.server');
  return getGuideProps('quick');
}
