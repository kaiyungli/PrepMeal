import Link from 'next/link';
import { GuidePage, GuideSection } from '@/components/guides/GuidePage';
import { GuideTable } from '@/components/guides/PracticalExamples';

export default function SingleBurnerCookingOrderGuide() {
  return (
    <GuidePage
      updated="2026-12-16"
      title="香港細廚房單爐／雙爐煮食次序指南"
      path="/hk-single-burner-cooking-order"
      description="針對香港常見細廚房與單頭／雙頭爐具，教你用電飯煲、蒸鍋同炒鑊同步安排兩餸一湯，煮完同時熱辣辣上枱。"
    >
      <GuideSection title="點解香港屋企煮兩道菜成日一冷一熱？">
        <p>好多香港住宅廚房工作枱面唔夠兩呎闊，電磁爐又得一個發熱圈，或者雙頭煤氣爐兩個爐心太近，同時放一隻中式炒鑊同一隻湯煲會撞手柄。結果唔少人習慣「煮完一碟肉先洗鑊再炒菜」，到第二碟菜上枱時，前面蒸好或炒好嘅主菜已經涼晒，仲要洗多轉鑊。</p>
        <p className="mt-3">想順手又準時開飯，關鍵唔係加快炒菜手速，而係將<strong>「唔使全程睇火嘅等待工序」</strong>（電飯煲煮飯、隔水蒸煮、小火慢炆）同<strong>「三至五分鐘大火快炒」</strong>錯開排隊。</p>
      </GuideSection>

      <GuideSection title="一條黃金次序：先米飯、再蒸炆、最後快炒">
        <ol className="list-decimal pl-5 space-y-3">
          <li>
            <strong>第 0 分鐘（洗米開飯＋浸乾貨）</strong>：一入廚房唔好急住切肉，先洗米落電飯煲按製（一般煮飯連焗透約 30 分鐘）。如當晚有需要泡發嘅乾粉絲或木耳，順手用凍水浸起。
          </li>
          <li>
            <strong>第 3 分鐘（一次過備料，分清生熟）</strong>：先切所有蒜頭、蔥花、青菜同配菜並裝碟；再換生肉専用砧板同刀處理肉類或魚柳並醃味。咁樣洗一次砧板就可全程專心開火。
          </li>
          <li>
            <strong>第 10 分鐘（交畀保溫力高嘅蒸／炆鍋）</strong>：如果是單頭爐，優先煮保溫久、耐放唔易變色嘅菜式，例如隔水蒸{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/steamed-pork-patty">蒸肉餅</Link>、{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/black-bean-steamed-fish-fillet">豉汁蒸魚柳</Link>，或者需小火炆煮嘅{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/curry-chicken">咖哩雞</Link>。主菜上鍋蒸／炆期間，將蒜蓉炒菜所需蒜片同調味料倒好落小碗。
          </li>
          <li>
            <strong>第 24 分鐘（主菜出鍋加蓋保溫，立刻大火快炒蔬菜）</strong>：單爐家庭喺主菜離火後即刻用蓋冚住或移入已關火但仍有餘溫嘅電飯煲邊保溫，立刻換上平底鑊高火炒{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/stir-fried-choy-sum">清炒菜心</Link>或煮{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/poached-baby-napa">上湯娃娃菜</Link>。因為青菜只炒 3 至 4 分鐘，兩道菜幾乎可以同一分鐘上枱。
          </li>
        </ol>
      </GuideSection>

      <GuideSection title="單爐 vs 雙爐實際時間表對照">
        <GuideTable
          caption="以「一肉一菜＋白飯」兩人晚餐為例"
          headers={['廚具條件', '建議菜式組合', '實戰節奏要點']}
          rows={[
            [
              '單頭電磁爐＋電飯煲',
              <span key="single"><Link className="underline text-[#9B6035]" href="/recipes/steamed-pork-patty">蒸肉餅</Link> ＋ <Link className="underline text-[#9B6035]" href="/recipes/stir-fried-choy-sum">清炒菜心</Link></span>,
              '電飯煲煮飯期間先蒸好肉餅（約 15 分鐘）；蒸鍋離火加蓋保溫，同一個爐頭換鑊 4 分鐘炒好菜心。全程毋須洗兩次主力鑊。',
            ],
            [
              '雙頭煤氣爐＋電飯煲',
              <span key="dual"><Link className="underline text-[#9B6035]" href="/recipes/curry-chicken">咖哩雞</Link> ＋ <Link className="underline text-[#9B6035]" href="/recipes/poached-baby-napa">上湯娃娃菜</Link></span>,
              '後爐細火慢炆咖哩雞收汁；最後 8 分鐘前爐開細煲滾上湯浸娃娃菜。兩鍋手柄各自向外側擺放，免撞手柄。',
            ],
            [
              '極速組合（無蒸架）',
              <span key="fast"><Link className="underline text-[#9B6035]" href="/recipes/tomato-scrambled-egg">蕃茄炒蛋</Link> ＋ <Link className="underline text-[#9B6035]" href="/recipes/poached-baby-napa">上湯娃娃菜</Link></span>,
              '一隻炒鑊全程搞掂：先大火炒好蕃茄炒蛋上碟，免洗鑊直接用廚紙抹乾淨（或沖水燒乾），即落雞湯滾娃娃菜，最後放返炒蛋旁上枱。',
            ],
          ]}
        />
      </GuideSection>

      <GuideSection title="無雙爐點樣減少洗鑊次數同枱面擠迫？">
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>一鑊兩用順序「先清淡、後濃味」</strong>：如果同一隻平底鑊要煮兩道餸，先做清炒時蔬或煎蛋，盛起保溫後再炒豆豉、沙茶或咖哩類肉菜，中間只需廚紙抹淨，慳返凍水沖熱鑊同再等燒熱時間。</li>
          <li><strong>借用電飯煲蒸籠「同煲煮飯兼蒸餸」</strong>：耐蒸、無需精準卡秒數嘅瓜菜或醃肉（例如南瓜粒或薄切肉餅）可隨白飯後半段入電飯煲蒸籠一併蒸熟，解放爐頭炒菜。</li>
          <li><strong>預先清理洗碗盤（Clear-as-you-go）</strong>：細廚房最怕疊滿未洗碗碟令你冇地方擺熱鍋。趁肉餅入鍋蒸緊或炆緊嗰 12 分鐘，順手洗淨砧板、刀同生肉醃碗，熄火即有位擺熱碟上菜。</li>
        </ul>
        <p className="mt-4 text-sm">想睇更多 30 分鐘內快手晚餐配搭或蒸餸細節，可延伸閱讀<Link className="underline" href="/30-minute-dinner-recipes">30分鐘快手家常菜</Link>同<Link className="underline" href="/steamed-dishes-temperature-and-timing-guide">港式家常蒸餸火候與防出水指南</Link>。</p>
      </GuideSection>
    </GuidePage>
  );
}
