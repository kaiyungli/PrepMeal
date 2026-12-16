import Link from 'next/link';
import { GuidePage, GuideSection } from '@/components/guides/GuidePage';
import { GuideTable } from '@/components/guides/PracticalExamples';

export default function FrozenDefrostingGuide() {
  return (
    <GuidePage
      updated="2026-12-16"
      title="急凍魚柳、雞翼、豬肉碎解凍與去腥實戰"
      path="/frozen-meat-and-fish-defrosting-guide"
      description="好多上班族靠急凍魚柳、雞中翼同豬肉碎做平日晚餐；掌握安全解凍時差、抹乾同去腥步驟，煎炒蒸都唔會成鑊水兼帶雪味。"
    >
      <GuideSection title="點解急凍食材煮起上嚟容易出水同有腥味？">
        <p>星期一至五放工買唔切新鮮肉，超市急凍龍脷柳、雞翼同獨立包裝豬肉碎係最方便嘅備糧。但唔少人下班先打開冰格用室溫水浸甚至熱水沖，結果外層肉質煮熟變韌、中間仍然硬冰冰；落鑊煎魚柳時大量雪水迫出，油花四濺之餘，魚皮黐底散開，仲會有陣雪櫃味。</p>
        <p className="mt-3">根據食物安全中心建議，室溫下 4°C 至 60°C 屬於「危險溫度帶」，細菌容易快速繁殖；因此正確解凍應該盡早放雪櫃保鮮格進行，而煮前徹底印乾水分先係口感爽滑唔散嘅真正關鍵。</p>
      </GuideSection>

      <GuideSection title="三種安全解凍方法及香港家庭時間預算">
        <GuideTable
          caption="安全解凍方式比較（按食安中心指引整理）"
          headers={['解凍方式', '適用情況與預算時間', '實戰防踩雷貼士']}
          rows={[
            [
              '雪櫃保鮮格冷藏解凍（最推薦）',
              '維持 4°C 或以下，須於前一日晚上或當日出門前移入下格；一般份量需 8 至 16 小時。',
              '務必放在有邊緣或有蓋的玻璃盒內，並擺於雪櫃最下層，防止解凍血水滴落下方蔬果或即食熟食。',
            ],
            [
              '流動自來水解凍（放工應急）',
              '將食材放入密封容器或完全密封不漏水食物袋，置於持續流動嘅自來水下解凍（唔好用靜止浸水或每半小時換水方式）；解凍後必須立即烹煮，切勿放回雪櫃留待翌日。',
              '切勿用溫水或熱水，亦不建議用於供生吃或無須再煮嘅冷藏食物；解凍前後須徹底清潔鋅盆，確保包裝嚴密唔入水。',
            ],
            [
              '微波爐解凍功能（即時開煮）',
              '適合極薄肉片或單份雞翼，數分鐘完成；解凍後必須立即下鍋烹煮。',
              '按重量分段加熱並中途翻面，邊緣若見微微發白即停機；不可將微波解凍一半的肉類留待翌日再煮。',
            ],
          ]}
        />
        <p className="mt-3 text-sm">食安資料參考：食物安全中心〈<a className="underline" href="https://www.cfs.gov.hk/tc_chi/consumer_zone/safefood_all/five_keys_defrosting.html">安全解凍食物</a>〉及〈<a className="underline" href="https://www.cfs.gov.hk/tc_chi/consumer_zone/safefood_all/five_keys_apply_store.html">正確貯存食物溫度</a>〉。</p>
      </GuideSection>

      <GuideSection title="三大熱門急凍食材煮前去腥與防出水步驟">
        <ol className="list-decimal pl-5 space-y-3">
          <li>
            <strong>急凍魚柳（龍脷柳、鯛魚柳、三文魚）</strong>：完全解凍後，撕掉包裝袋並倒走所有融冰血水，再用多層廚房紙上下輕壓按乾表面至不滲水。準備煮{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/black-bean-steamed-fish-fillet">豉汁蒸魚柳</Link>時，碟底可先墊薑片或蔥段撐高魚肉；若煎{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/lemon-butter-fish-fillet">檸檬牛油魚柳</Link>，魚身抹乾後可薄撲少許生粉或鹽、黑胡椒即下熱鑊，煎出微脆表面同時唔易散碎。
          </li>
          <li>
            <strong>急凍雞中翼</strong>：超市大包急凍雞翼買返屋企時，未入冰格前先按一餐用量（例如兩人 6 至 8 隻）分袋平鋪壓扁再冷凍，日後解凍快一倍。解凍後同樣要用廚紙抹乾表面水分，唔好用清水長沖生雞避免飛濺水花污染工作枱面；落少許蒜蓉、鹽及胡椒或預先醃製一晚，煮{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/garlic-chicken-wings">蒜香雞翼</Link>時皮面貼鑊先煎至金黃，逼出雞油更香口。
          </li>
          <li>
            <strong>急凍豬肉碎</strong>：肉碎買返嚟最忌整大舊一嚿冷凍，中間解凍極慢。用保鮮袋裝起用筷子或手掌壓成約一厘米厚扁平片再凍，食前一晚放保鮮格解凍，或當晚放入完全密封容器／保鮮袋置於持續流動自來水下解凍後立即下鍋烹煮。蒸{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/steamed-pork-patty">蒸肉餅</Link>時，加入少許生粉同按順時針方向攪打至微微起膠吸足水分，唔單止去雪味，蒸好仲嫩滑；配豆瓣醬煮{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/mapo-tofu">麻婆豆腐</Link>則可先白鑊或少油炒鬆逼乾多餘水氣再落醬炒香。
          </li>
        </ol>
      </GuideSection>

      <GuideSection title="將解凍流程接落每週餐單：唔好等到肚餓先開雪櫃">
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>「食完今晚就移下一晚」習慣</strong>：每日收碗後，順手將聽晚主菜從冰格移去雪櫃保鮮格盒內，完全唔使記住幾點鐘開工。</li>
          <li><strong>非雪櫃解凍須立即煮，未煮過切忌重新急凍</strong>：按食安中心指引，凡使用流動自來水或微波爐等非雪櫃方式解凍嘅食材，解凍後應立即徹底煮熟食用，不應再放回雪櫃留待改日；只有全程喺 4°C 或以下雪櫃保鮮格內解凍嘅生肉或魚柳，若當晚臨時未煮方可一直留在雪櫃保鮮格按包裝指示短暫保存（一般約 1 至 2 日），且未煮前切勿放回冰格二次急凍；已徹底煮熟則可按食安建議冷藏保存。</li>
        </ul>
        <p className="mt-4 text-sm">可以參考<Link className="underline" href="/meal-plan-example">兩人五晚清單示例</Link>入面示範嘅跨晚解凍接力安排，同埋<Link className="underline" href="/hong-kong-market-shopping-guide">香港買餸與採購攻略</Link>點樣分袋放好雪櫃。</p>
      </GuideSection>
    </GuidePage>
  );
}
