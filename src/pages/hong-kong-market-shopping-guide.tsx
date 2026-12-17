import Link from 'next/link';
import { GuidePage, GuideSection, GuideRecipeList } from '@/components/guides/GuidePage';
import type { GuideRecipe } from '@/features/guides/guideRecipes';
import type { PracticalRecipe } from '@/features/guides/practicalExamples';
import { ExampleLink, GuideTable } from '@/components/guides/PracticalExamples';

export default function MarketGuide({ recipes, examples = [] }: { recipes: GuideRecipe[]; examples?: PracticalRecipe[] }) {
  return <GuidePage updated="2026-12-16" title="香港買餸與一週採購攻略" path="/hong-kong-market-shopping-guide" description="跟兩人五日晚餐例子，核對材料總量、家中存貨及一次或兩次街市／超市採購安排。">
    <GuideSection title="先訂餐單，再寫一張唔會買多嘅清單">
      <p className="mb-4">行街市同超市最易失手嘅位，係見到特價菜肉就買返屋企，結果放滿雪櫃諗唔到點夾。用<Link className="underline" href="/7-day-dinner-plan">一週晚餐計劃</Link>或<Link className="underline" href="/meal-plan-example">兩人五晚清單示例</Link>先排好菜式，再按下方方式合併重複食材同扣減屋企存貨，買返嚟幾乎件件用到清。</p>
      <GuideTable caption="兩人份材料合併核對示例" headers={['材料與跨晚用途', '兩人合計食譜用量', '出門前點樣對照買包裝']} rows={[
        [<span key="onion"><ExampleLink examples={examples} slug="tomato-tofu-rice" />＋<ExampleLink examples={examples} slug="beef-onion-stir-fry" />＋<ExampleLink examples={examples} slug="vegetable-egg-fried-rice" />嘅洋蔥</span>, '100g＋200g＋80g＝380g', '一個中型洋蔥去皮淨重約 140 至 170g；買三個細至中型已足夠，屋企已有一個就補買兩個。'],
        [<span key="pasta"><ExampleLink examples={examples} slug="garlic-chicken-pasta" />＋<ExampleLink examples={examples} slug="garlic-butter-shrimp-pasta" />嘅意粉</span>, '200g＋180g＝380g 乾重', '超市常見包裝多為 450g 或 500g，買一包足以煮晒兩晚，唔使擔心剩太多開咗口嘅意粉。'],
        ['兩晚含飯食譜所需熟飯', '360g＋360g＝720g 熟飯（星期三牛肉炒洋蔥白飯另計）', '清單顯示為熟飯參考重量，兩晚約等於 300 至 330g 乾米；連同星期三白飯一併計，三晚合共約需 450 至 500g 乾米。'],
        ['肉類與海產（按晚次分購）', '星期一雞胸 240g；星期三牛肉 240g；星期四蝦 240g', '分清鮮肉與急凍包：週初煮用冰鮮／鮮貨，週中後段煮揀急凍包返嚟直接入冰格，煮前喺雪櫃保鮮格解凍。'],
      ]} />
      <p className="mt-3">站內全部食譜都以 1 人份作基準（公式：1 人份用量 × 用膳人數）。網站購物清單會自動合併同單位食材；若同一食材涉及「隻／瓣」同「克」等不同計法，會分開行數顯示，避免錯誤估重。</p>
    </GuideSection>
    <GuideSection title="星期日＋星期三：最啱香港雙職家庭嘅兩段採購節奏">
      <ul className="list-disc pl-5 space-y-2">
        <li><strong>星期日大買（乾貨＋耐放菜＋頭三晚肉類）</strong>：出發前對照<Link className="underline" href="/hk-home-cooking-pantry-basics">常備調味料與耐放乾貨清單</Link>補齊油、米、生抽、蒜頭，再買頭三晚菜肉及西蘭花、椰菜、薯仔、紅蘿蔔等耐存食材。</li>
        <li><strong>星期三放工快補（後半週葉菜＋鮮魚或急凍肉）</strong>：補買菠菜、菜心、油麥菜等唔耐放葉菜，同確認洋蔥、蛋存貨足夠。每類葉菜保存期限大不同，詳見<Link className="underline" href="/hong-kong-leafy-greens-storage-and-stir-fry">香港青菜保存次序與快炒攻略</Link>。</li>
        <li><strong>若一週只能買一次餸</strong>：頭兩日煮葉菜類，第 3 至 5 日改配椰菜、娃娃菜、冬瓜或冷凍毛豆／雜菜，肉類一律按每次用膳份量分袋貼標籤即晚冷凍，前晚先移去雪櫃保鮮格解凍。</li>
      </ul>
    </GuideSection>
    <GuideSection title="街市定超市行街路線：跟食安次序攞貨最保鮮">
      <p>食物安全中心建議買餸時應先取常溫乾貨及耐放根莖瓜果，最後先買冰鮮肉類、急凍魚柳及豆腐。生肉、家禽與未經洗切蔬菜同即食食品分開環保袋裝好，防止血水滴漏。</p>
      <p className="mt-3">夏天由街市或遠距離超市返屋企，建議自備保冷袋；格價時記得留意淨重量同去骨／去殼後可用比例，唔好只比較一包標價。參考：<a className="underline" href="https://www.cfs.gov.hk/tc_chi/consumer_zone/safefood_all/five_keys_apply_purchase.html">食安中心：購買食物安全貼士</a>。</p>
    </GuideSection>
    <GuideSection title="善用站內購物清單功能邊買邊剔">
      <ul className="list-disc pl-5 space-y-2">
        <li>訪客喺<Link className="underline" href="/generate">一週餐單生成器</Link>排好餐單即可直接打開合併購物清單；登入後儲存餐單，仲可以跨晚剔選「已買」進度，並自行補充日用品或備註。</li>
        <li>臨改餐單人數或替換其中一道菜式後，清單會即時重新換算總用量。</li>
        <li>去街市前建議先用家居 Wi-Fi 打開當週清單載入頁面；已開啟嘅清單草稿可暫存於目前瀏覽器，但更換裝置前仍須先聯網登入帳戶查看。</li>
      </ul>
    </GuideSection>
    <GuideSection title="由現有家常菜開始安排採購"><GuideRecipeList recipes={recipes} /></GuideSection>
  </GuidePage>;
}

export async function getStaticProps() {
  const { getGuideProps } = await import('@/features/guides/guideRecipes.server');
  return getGuideProps('market');
}
