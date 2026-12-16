import Link from 'next/link';
import { GuidePage, GuideSection, GuideRecipeList } from '@/components/guides/GuidePage';
import type { GuideRecipe } from '@/features/guides/guideRecipes';
import type { PracticalRecipe } from '@/features/guides/practicalExamples';
import { ExampleLink, ExampleTiming, GuideTable } from '@/components/guides/PracticalExamples';

export default function SevenDayPlan({ recipes, examples = [] }: { recipes: GuideRecipe[]; examples?: PracticalRecipe[] }) {
  const days = [
    ['星期一', 'garlic-chicken-pasta', '乾意粉可即開即煮，唔需要提前預備熟飯；忙碌嘅星期一由熟悉快手菜起步最順手。'],
    ['星期二', 'tomato-tofu-rice', '豆腐盒裝耐存幾日；洋蔥可一次買夠星期二、三、五所需重量，減少出門補貨。'],
    ['星期三', 'beef-onion-stir-fry', '薄切牛肉快炒（兩人份牛肉 240g、洋蔥 200g，白飯另計）；預早一晚將牛肉放雪櫃保鮮格解凍。'],
    ['星期四', 'garlic-butter-shrimp-pasta', '沿用星期一買嘅乾意粉，口味轉海鮮牛油；急凍蝦前晚移到雪櫃解凍。'],
    ['星期五', 'vegetable-egg-fried-rice', '平日收尾菜式，用妥善冷藏保存嘅熟飯、蛋同耐放雜菜即可上碟。'],
    ['星期六', 'black-bean-steamed-pork-ribs', '週末時間充裕啲，電飯煲煮飯同時清蒸排骨，配清淡上湯娃娃菜就夠豐富。'],
    ['星期日', 'potato-braised-chicken-wings', '星期日補買新週材料，順手煮薯仔炆雞翼同煲滾湯，亦可預留翌日午餐便當。'],
  ];

  return <GuidePage updated="2026-12-16" title="一週七日晚餐節奏示例" path="/7-day-dinner-plan" description="由星期一至星期日兩人晚餐出發：平日慳時間、週末蒸炆補湯，配埋採購同帶飯建議，再按實際日程調整。">
    <GuideSection title="平日快煮＋週末蒸炆：七日兩人節奏示範">
      <p className="mb-4">上班族平日放工時間有限，但週末一般有空餘下廚。以下係為香港兩人家庭設計嘅星期一至日節奏：平日以單鍋意粉、快手飯餸為主；星期六、日安排清蒸主菜同炆煮配滾湯，成個星期唔會日日用同一個煮法。</p>
      <p className="mb-4">如果你想睇具體每晚「一肉一菜」連兩次買餸實際計算好嘅購物清單，可先參考<Link className="underline" href="/meal-plan-example">兩人五晚清單示例</Link>。</p>
      <GuideTable caption="星期一至星期日兩人晚餐示例" headers={['日子及主菜', '時間參考', '點解咁安排']} rows={[
        ...days.slice(0, 5).map(([day, slug, reason]) => [
          <span key={day}>{day}<br /><ExampleLink examples={examples} slug={slug} /></span>,
          <ExampleTiming key={slug} examples={examples} slug={slug} />,
          reason,
        ]),
        [
          <span key="sat">星期六<br /><ExampleLink examples={examples} slug="black-bean-steamed-pork-ribs" /> ＋ <ExampleLink examples={examples} slug="poached-baby-napa" /></span>,
          <ExampleTiming key="sat-t" examples={examples} slug="black-bean-steamed-pork-ribs" />,
          days[5][2],
        ],
        [
          <span key="sun">星期日<br /><ExampleLink examples={examples} slug="potato-braised-chicken-wings" /> ＋ <ExampleLink examples={examples} slug="fuzzy-melon-pork-soup" /></span>,
          <ExampleTiming key="sun-t" examples={examples} slug="potato-braised-chicken-wings" />,
          days[6][2],
        ],
      ]} />
      <p className="mt-3">網站所有食譜均以 1 人份作基準，兩人用膳直接將材料份量乘 2。你可以喺生成器選擇 3、5 或 7 日同人數，再鎖定心儀菜式，逐格替換其餘日子。</p>
    </GuideSection>
    <GuideSection title="分兩次補貨，新鮮蔬菜唔會放到變黃">
      <p>全週計劃唔一定要一次買晒七日鮮菜。實用做法係星期日買齊乾意粉、米、油鹽調味料及星期一至三嘅肉類同耐放瓜菜；星期三放工順道補買後半週葉菜同鮮肉；週末再按屋企剩餘存貨決定買海鮮定排骨。</p>
      <p className="mt-3">如果星期三突然出街食，喺餐單換走當晚菜式再重新打開購物清單，未買嘅項目自然減少；已買嘅鮮肉如未能兩日內煮完，應盡快分裝冷凍保存，避免反覆解凍。</p>
    </GuideSection>
    <GuideSection title="平日順手預留翌日帶飯份量">
      <p>星期日嘅炆煮菜（例如薯仔炆雞翼）或星期六嘅蒸菜特別適合做翌日午餐便當。如果想兩人晚餐順手多煮一人翌午份量，建議喺開飯前先用乾淨玻璃盒分裝預留份量並盡快放雪櫃冷藏，唔好等食剩先收起。</p>
      <p className="mt-3">帶返公司要留意「2 小時／4 小時法則」、保冷及翻熱溫度：熟食置於室溫（4°C 至 60°C）少於 2 小時可放雪櫃備用；置於室溫 2 至 4 小時只宜即時食用（不應再冷藏）；超過 4 小時應立即棄掉。已冷藏便當運送全程須保持 4°C 或以下（使用保溫袋配合至少兩個冷源），進食前徹底翻熱至中心溫度至少 75°C，並只翻熱一次。詳細安排見<Link className="underline" href="/workweek-lunchbox-prep-guide">上班族帶飯攻略</Link>。</p>
      <p className="mt-3 text-sm">參考：<a className="underline" href="https://www.cfs.gov.hk/tc_chi/consumer_zone/safefood_all/five_keys_apply_leftovers.html">食安中心：處理剩餘食物</a>、<a className="underline" href="https://www.cfs.gov.hk/tc_chi/consumer_zone/packed_meals.html">自備餐盒安全貼士</a>及<Link className="underline" href="/hong-kong-market-shopping-guide">香港買餸攻略</Link>。</p>
    </GuideSection>
    <GuideSection title="想加配「一鍋搞掂」嘅完整飯麵？">
      <p>平日如果唔想洗兩個鍋，可以由以下站內單碟飯麵配搭替換其中幾晚；完整餐已含主食，可按需要另外灼一碟簡單蔬菜就夠一餐。</p>
    </GuideSection>
    <GuideSection title="更多一鍋／完整餐選擇"><GuideRecipeList recipes={recipes} /></GuideSection>
    <GuideSection title="開始生成專屬七日餐單前，核對三點">
      <ol className="list-decimal pl-5 space-y-2">
        <li>決定好 3、5 定 7 日，以及每晚主要開飯人數。</li>
        <li>先打開生成器生成初稿，鎖定想食嘅日子（例如週末想蒸排骨），其餘再一鍵重抽或手換。</li>
        <li>出門前按購物清單核對家中米、豉油、麻油及蒜頭存貨，減低重複購買。</li>
      </ol>
    </GuideSection>
  </GuidePage>;
}

export async function getStaticProps() {
  const { getGuideProps } = await import('@/features/guides/guideRecipes.server');
  return getGuideProps('week');
}
