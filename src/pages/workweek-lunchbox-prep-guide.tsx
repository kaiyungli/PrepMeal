import Link from 'next/link';
import { GuidePage, GuideSection } from '@/components/guides/GuidePage';
import { GuideTable } from '@/components/guides/PracticalExamples';

export default function WorkweekLunchboxGuide() {
  return (
    <GuidePage
      updated="2026-12-16"
      title="香港上班族晚餐順手帶飯攻略"
      path="/workweek-lunchbox-prep-guide"
      description="平日出街食 lunch 又貴又唔多菜？教兩人家庭開飯前順手分裝翌日便當，揀最啱微波爐翻熱唔變韌嘅菜式，並守住安全溫度界線。"
    >
      <GuideSection title="唔使另外煮！開飯前先撥出便當就唔會食剩先執手尾">
        <p>不少打工仔想自帶午餐慳錢兼食得清淡啲，但唔代表收工後仲要分開兩輪煮「晚餐＋翌午飯盒」。最慳心神嘅做法係：排一週晚餐時特別揀 2 至 3 晚適合作便當嘅主菜，直接喺生成器將該餐食譜或買餸用量加多一份（例如兩人食加多一人份帶飯），煮好熱辣辣未開餐前就先用乾淨飯盒裝好。</p>
        <p className="mt-3"><strong>點解要開飯前分出？</strong>因為一班人夾過食過嘅餸菜口水沾染較多，細菌滋生風險遠高於「剛煮透立刻分裝密封」嘅便當；趁乾淨滾熱先裝起放涼再冷藏，翌午食得更安心。</p>
      </GuideSection>

      <GuideSection title="邊啲家常菜最適合微波爐翻熱帶飯？">
        <GuideTable
          caption="上班族便當友善度與避雷分類"
          headers={['分類', '推薦家常菜示例', '翻熱後口感與處理要點']}
          rows={[
            [
              '汁炆與咖哩類（最穩陣）',
              <span key="l1"><Link className="underline text-[#9B6035]" href="/recipes/curry-chicken">咖哩雞</Link>、<Link className="underline text-[#9B6035]" href="/recipes/potato-braised-chicken-wings">薯仔炆雞翼</Link>、<Link className="underline text-[#9B6035]" href="/recipes/tomato-potato-minced-pork">番茄薯仔肉碎</Link></span>,
              '薯仔、洋蔥同濃汁喺微波翻熱時能保持肉汁唔會變乾柴，而且味道經過一晚更入味。',
            ],
            [
              '蒸肉餅與豆腐碎肉類',
              <span key="l2"><Link className="underline text-[#9B6035]" href="/recipes/steamed-pork-patty-with-preserved-mustard">梅菜蒸肉餅</Link>、<Link className="underline text-[#9B6035]" href="/recipes/minced-pork-tofu">肉碎豆腐</Link>、<Link className="underline text-[#9B6035]" href="/recipes/onion-pork-chop">洋蔥豬扒</Link></span>,
              '肉餅同切薄塊或切絲嘅肉類比大塊煎雞胸更耐翻熱；帶飯盒建議鋪平白飯旁放菜，減少熱度傳導不均。',
            ],
            [
              '較易變黃或變韌（建議即晚食清）',
              '綠葉快炒菜（特別是菠菜）、清蒸白肉魚柳、半熟炒滑蛋、酥脆炸物',
              '綠葉菜隔夜翻熱容易發黃出水同流失口感，帶飯可改配耐叮瓜類（西蘭花、冬瓜、南瓜、甜椒）；滑蛋翻熱極易變老，留返即晚食。',
            ],
          ]}
        />
      </GuideSection>

      <GuideSection title="分裝、返工交通與叮飯食安四條紅線">
        <ol className="list-decimal pl-5 space-y-2">
          <li>
            <strong>煮熟後兩小時內入雪櫃（遵循 2 小時／4 小時法則）</strong>：剛煮好嘅便當唔應放室溫攤涼幾粒鐘，可用小份分裝或淺盤協助盡快降溫，在 2 小時內放入 4°C 或以下雪櫃保鮮格；若食物置於室溫 2 至 4 小時只宜即時食用（不應再冷藏），超過 4 小時應立即棄掉。
          </li>
          <li>
            <strong>易腐冷食運送全程保持 4°C 或以下</strong>：離家前才打包已冷藏便當，按食安中心指引放入保溫袋或保溫餐盒，並配合至少兩個冷源（例如多個冷凍凝膠包，或冷凍凝膠包連同已結冰盒裝飲品／樽裝水，置於食物頂部及底部），全程保持在 4°C 或以下；到公司後應立即放入雪櫃，如工作地點無法冷存則避免攜帶需冷藏嘅易腐熟食。
          </li>
          <li>
            <strong>翻熱中心溫度至少達 75°C</strong>：辦公室微波爐功率各有不同，叮熱一半後可暫停用乾淨筷子／湯匙攪勻受熱位置（尤其飯底及大粒薯仔中心），確保徹底翻熱至出煙滾燙（中心 75°C 或以上）。
          </li>
          <li>
            <strong>只翻熱一次</strong>：當日午飯未能食完嘅便當唔應帶返屋企再用嚟做晚餐翻叮。
          </li>
        </ol>
        <p className="mt-3 text-sm">食安資料參考：食物安全中心〈<a className="underline" href="https://www.cfs.gov.hk/tc_chi/consumer_zone/packed_meals.html">自備餐盒安全貼士</a>〉及〈<a className="underline" href="https://www.cfs.gov.hk/tc_chi/consumer_zone/safefood_all/five_keys_apply_leftovers.html">處理剩餘食物要點</a>〉。</p>
      </GuideSection>

      <GuideSection title="幫下星期揀定三晚帶飯主力菜">
        <p>試下喺<Link className="underline" href="/7-day-dinner-plan">一週七日晚餐節奏</Link>入面將星期日、星期二同星期四設為炆煮或肉餅主菜，返工午餐自然有著落；如果想再檢查買餸分兩次買嘅材料量，可以先對照<Link className="underline" href="/meal-plan-example">兩人五晚清單示例</Link>。</p>
      </GuideSection>
    </GuidePage>
  );
}
