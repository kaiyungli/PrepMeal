import Link from 'next/link';
import { GuidePage, GuideSection } from '@/components/guides/GuidePage';
import { GuideTable } from '@/components/guides/PracticalExamples';

export default function LeafyGreensStorageAndStirFryGuide() {
  return (
    <GuidePage
      updated="2026-12-16"
      title="香港常見青菜耐放次序與少油快炒攻略"
      path="/hong-kong-leafy-greens-storage-and-stir-fry"
      description="星期日買一次菜點樣避免星期三就變黃出水？分清嫩葉菜、半耐放菜同耐放瓜菜食法，兼睇少油高溫鎖水快炒技巧。"
    >
      <GuideSection title="一週餐單青菜成日爛？因為冇按「耐放程度」排先後">
        <p>香港家庭一到週末去街市或超市買齊幾日蔬菜，唔少人習慣「今晚想食乜就拆邊包」，結果擺到第 4 日發覺菠菜同生菜已經起黑水要掉，耐放嘅西蘭花同椰菜反而仲喺度。解決辦法好簡單：買返嚟跟住「嬌嫩葉菜 → 梗實葉菜 → 花球根瓜類」次序編排星期幾落鑊。</p>
      </GuideSection>

      <GuideSection title="香港街市／超市常見蔬菜耐放次序表">
        <GuideTable
          caption="由最快用完到最耐雪櫃保鮮格排列"
          headers={['耐放級別', '常見香港家常菜類', '保存與建議入饌日數（第 1 晚起計）']}
          rows={[
            [
              '第一批（最易變黃爛葉）',
              <span key="t1"><Link className="underline text-[#9B6035]" href="/recipes/garlic-spinach">蒜蓉菠菜</Link>、<Link className="underline text-[#9B6035]" href="/recipes/garlic-romaine-lettuce">蒜蓉油麥菜</Link>、豆苗、莧菜</span>,
              '建議買後第 1 至 2 晚優先食完。返屋企先挑走爛葉，鬆開綁繩用乾廚紙包住吸走濕氣再入保鮮袋。',
            ],
            [
              '第二批（中度耐放）',
              <span key="t2"><Link className="underline text-[#9B6035]" href="/recipes/stir-fried-choy-sum">清炒菜心</Link>、<Link className="underline text-[#9B6035]" href="/recipes/stir-fried-bok-choy">清炒小白菜</Link>、芥蘭、生菜（原棵）</span>,
              '葉柄較挺身，通常可保鮮 2 至 4 日。未煮前切忌預先洗水，連帶原本包裝或印乾表面後先放蔬果格。',
            ],
            [
              '第三批（最耐放壓軸菜）',
              <span key="t3"><Link className="underline text-[#9B6035]" href="/recipes/garlic-broccoli">蒜蓉西蘭花</Link>、<Link className="underline text-[#9B6035]" href="/recipes/stir-fried-cabbage">清炒椰菜</Link>、<Link className="underline text-[#9B6035]" href="/recipes/poached-baby-napa">上湯娃娃菜</Link>、冬瓜、南瓜</span>,
              '結構紮實，保鮮格一般放到第 4 至 6 日依然爽甜；適合一週只買一次餸嘅家庭安排去下半週。',
            ],
          ]}
        />
        <p className="mt-3 text-sm">實際保存期受新鮮度、雪櫃溫度（4°C 或以下）及包裝透氣度影響；使用前仍須檢查外觀及有否異味。</p>
      </GuideSection>

      <GuideSection title="少油唔出水快炒五個步驟（屋企電磁爐都做到）">
        <ol className="list-decimal pl-5 space-y-3">
          <li>
            <strong>洗完徹底瀝乾水分先炒</strong>：青菜帶住半碟冷水落油鑊，鑊面溫度會瞬間跌落 100°C 以下，立刻變成「水煮菜」又出晒黃水。洗菜後用隔篩甩乾，或者開煮前 15 分鐘洗好放旁邊自然滴水。
          </li>
          <li>
            <strong>切分梗葉、分批落鑊</strong>：炒{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/stir-fried-choy-sum">清炒菜心</Link>或芥蘭時，較粗嘅菜梗切片或切段比薄葉多需要一倍時間熟。先炒香蒜片，落菜梗兜炒 30 秒變翠綠後，先再倒入菜葉拌炒，唔會梗生葉黃。
          </li>
          <li>
            <strong>一茶匙油夠滑鑊＋沿鑊邊灒少許水燜熟</strong>：用少油烹調唔使落兩湯匙油「浸住炒」。站內家常炒菜（如{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/garlic-spinach">蒜蓉菠菜</Link>及{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/stir-fried-cabbage">清炒椰菜</Link>）通常只需約 1 茶匙油爆香蒜頭，落菜大火兜勻讓葉面裹上薄油，再喺鑊邊加約 15 至 30 毫升清水即刻冚蓋轉中大火借蒸氣焗 30 至 60 秒，菜色一樣翠綠油亮。
          </li>
          <li>
            <strong>臨熄火先落鹽</strong>：蔬菜早落鹽會因滲透壓不斷出水、塌晒仲易過鹹；等菜色八成熟轉油亮、準備關火前十秒先灑鹽兜兩轉即上碟。
          </li>
          <li>
            <strong>西蘭花切細朵先焯後炒更均勻</strong>：大粒花球直接生炒極易出焦味而中心未熟。煮{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/garlic-broccoli">蒜蓉西蘭花</Link>時將莖部去硬皮切片，花朵劈成約一口大小，可先滾水略焯 60 至 90 秒隔乾，再同蒜蓉少油炒香 30 秒，省油又保證全熟。
          </li>
        </ol>
      </GuideSection>

      <GuideSection title="唔想每日洗炒鑊？試下滾上湯或蒜蓉浸菜">
        <p>如果當晚主菜已經係煎魚或炒肉，蔬菜可以直接用小煲滾 150 毫升清雞湯或清水，加一瓣拍扁蒜頭同幾滴食油浸熟{' '}
        <Link className="underline text-[#9B6035]" href="/recipes/poached-baby-napa">上湯娃娃菜</Link>或菠菜，零油煙又容易湊夠衞生署建議每日蔬菜份量。</p>
        <p className="mt-3 text-sm">延伸閱讀：<Link className="underline" href="/hong-kong-market-shopping-guide">香港買餸與採購攻略</Link>、<Link className="underline" href="/healthy-dinner-guide">健康晚餐配搭指南</Link>。</p>
      </GuideSection>
    </GuidePage>
  );
}
