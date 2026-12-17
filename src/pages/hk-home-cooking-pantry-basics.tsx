import Link from 'next/link';
import { GuidePage, GuideSection } from '@/components/guides/GuidePage';
import { GuideTable } from '@/components/guides/PracticalExamples';

export default function PantryBasicsGuide() {
  return (
    <GuidePage
      updated="2026-12-16"
      title="香港二人家庭常備調味料與耐放乾貨清單"
      path="/hk-home-cooking-pantry-basics"
      description="細廚房儲物位有限，唔使買幾十支冷門醬料。整理香港家常菜最高覆蓋率嘅基本調味同耐放乾貨，一週買一次鮮貨已經煮到十幾味餸。"
    >
      <GuideSection title="細廚房買調味料唔好貪大支，重覆用到先唔會放到過期">
        <p>啱啱搬出來住或者開始自己煮飯，最易一次買齊五、六支開胃醬料，結果整完一次某道特別菜式之後，半年都再冇郁過，塞爆雪櫃門格之餘又佔用廚櫃。其實整理站內幾百道中、港、日、西家常食譜後會發現，超過七成平日晚餐只係靠十樣八樣核心基本調味變化出嚟。</p>
        <p className="mt-3">買調味料前先分清楚「每週幾乎日日用嘅底味」同「有特定菜式先買嘅點綴醬」，盡量揀小瓶裝（250ml 至 500ml 為主），用完再補鮮味更佳。</p>
      </GuideSection>

      <GuideSection title="第一圈：中港家常每日底味（建議常備）">
        <GuideTable
          caption="覆蓋蒸、炒、炆、浸大多數中式及港式食譜"
          headers={['分類', '必備品項', '用法與保存留意位']}
          rows={[
            ['基礎油鹽糖', '中性食油（如花生／芥花籽／粟米油）、幼鹽、白砂糖、原粒／磨研黑胡椒粉', '炒菜、醃肉基本組合；胡椒粉盡量擺陰涼乾燥位置避開灶頭熱氣結塊。'],
            ['常用醬汁', '生抽（頭抽更鮮）、老抽（上色少許即夠）、蠔油（開封後必須入雪櫃）', '炒菜打底或煮蠔油冬菇、炒肉碎；緊記蠔油與蒸魚豉油開蓋後應冷藏保存。'],
            ['醃肉與勾芡', '生粉（粟粉／太白粉）、麻油、紹興酒（或米酒）', '生粉鎖住肉片嫩滑、煮麻婆豆腐等埋芡必備；麻油少少幾滴起鑊用已好香。'],
            ['新鮮耐放香料', '原個蒜頭、老薑、紅蔥頭／青蔥', '蒜頭放通風陰涼籃可放 2 至 3 週；用唔完嘅青蔥洗淨印乾切蔥花密封冷凍，隨時撒面用。'],
          ]}
        />
      </GuideSection>

      <GuideSection title="第二圈：救命耐放乾貨與「雪櫃空晒都煮到」後備糧">
        <p>有時落大雨唔想落街買餸，或者放工返屋企發現雪櫃得返兩隻蛋同幾瓣蒜，只要廚櫃常備以下五款耐放乾貨，一樣十五分鐘開飯：</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>
            <strong>綠豆乾粉絲</strong>：唔佔位又擺得耐，涼拌或煮{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/minced-pork-vermicelli-pot">肉碎粉絲煲</Link>吸收晒肉汁好送飯；緊記冷水浸軟唔好用熱水長時間浸到斷碎。
          </li>
          <li>
            <strong>乾冬菇</strong>：早一晚用涼水放雪櫃浸泡發透，翌晚配蠔油同少量冰糖即可炆好{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/mushroom-in-oyster-sauce">蠔油冬菇</Link>，浸菇水留用吊味（隔淨泥沙），亦可以切粒入蒸肉餅或炒飯。
          </li>
          <li>
            <strong>豆豉蒜蓉醬／辣豆瓣醬（各一小瓶）</strong>：蒸排骨、蒸魚柳靠一湯匙豆豉立即升級；雪櫃有盒豆腐同少許豬肉碎，用豆瓣醬即成{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/mapo-tofu">麻婆豆腐</Link>。
          </li>
          <li>
            <strong>乾意粉＋水浸罐頭吞拿魚＋番茄膏／罐頭茄茸</strong>：忙碌週一唔使買新鮮魚肉，用{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/tomato-scrambled-egg">蕃茄</Link>或意粉搭配已經煮到熱騰騰一鍋意粉。
          </li>
          <li>
            <strong>雞蛋與大豆芽</strong>：雞蛋屬最百搭高性價比蛋白質（冷藏可存 2 至 3 週，留意食用期限）；大豆芽／綠豆芽便宜大包、熟得快，配蔥花同生抽快炒{' '}
            <Link className="underline text-[#9B6035]" href="/recipes/soybean-sprout-stir-fry">豉油皇炒芽菜</Link>即添一碟脆口配菜。
          </li>
        </ul>
      </GuideSection>

      <GuideSection title="出門買餸前點用購物清單清倉？">
        <p>喺本網站生成一週餐單後，生抽、油、鹽、糖、生粉等會自動歸納去「調味料及儲備」欄，唔會同新鮮肉菜撈埋一齊。出門前順便睇一次屋企廚櫃缺邊樣先剔入清單，減少買重覆，荷包同雪櫃都會鬆動好多。</p>
        <p className="mt-3 text-sm">延伸閱讀：<Link className="underline" href="/ingredient-pairing-guide">按雪櫃已有主要食材揀菜</Link>、<Link className="underline" href="/hong-kong-market-shopping-guide">香港買餸與採購攻略</Link>。</p>
      </GuideSection>
    </GuidePage>
  );
}
