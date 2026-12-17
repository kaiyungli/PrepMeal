import Link from 'next/link';
import { GuidePage, GuideSection } from '@/components/guides/GuidePage';
import { GuideTable } from '@/components/guides/PracticalExamples';

export default function SteamedDishesGuide() {
  return (
    <GuidePage
      updated="2026-12-16"
      title="港式家常蒸餸火候與防出水指南"
      path="/steamed-dishes-temperature-and-timing-guide"
      description="隔水蒸餸少油健康又啱細廚房，但點解蒸水蛋總有蜂窩、蒸肉餅乾硬或成碟水？整理香港四款經典蒸餸水量、盤器同火候細節。"
    >
      <GuideSection title="港式蒸餸最重「導熱平均」同「水蒸氣唔好滴返落碟」">
        <p>隔水清蒸唔單止少油煙，重可以令雙爐或單爐家庭專心留番炒菜位。但同一道蒸菜，有人蒸出來嫩滑入味，有人卻變成「碗底成攤水、蛋面起凹凸蜂窩、魚肉邊硬中間生」—— 問題多數唔係調味錯，而係用錯太深厚嘅陶瓷碟、肉堆太厚，或者忘記控制水滾入鍋與蓋面滴水。</p>
      </GuideSection>

      <GuideSection title="五款家常蒸餸時間、火力與盤器要點">
        <GuideTable
          caption="常見香港蒸菜火候對照（確保豬肉、魚類及蛋類徹底熟透）"
          headers={['菜式', '建議器皿與擺法', '水滾後火力與觀察點']}
          rows={[
            [
              <Link key="egg" className="underline text-[#9B6035]" href="/recipes/steamed-egg">蒸水蛋</Link>,
              '選用淺平寬身碟（蛋液高約 1.5 至 2cm），蛋與溫水約 1:2 至 1:2.4 比例打勻過篩、舀走氣泡。',
              '水滾後轉中小火（切忌猛烈大火滾），鍋蓋微留縫隙或覆保鮮紙刺小孔防倒汗水；蒸約 10 至 12 分鐘至中心蛋液完全凝固冇流動生蛋汁。',
            ],
            [
              <span key="patty"><Link className="underline text-[#9B6035]" href="/recipes/steamed-pork-patty">蒸肉餅</Link>／<Link className="underline text-[#9B6035]" href="/recipes/salted-fish-steamed-pork-patty">鹹魚蒸肉餅</Link></span>,
              '肉碎攪拌加少量水同生粉後，一定要平鋪壓成薄片（約 1 至 1.5cm 厚，中間可略凹），避免堆成厚肉團。',
              '大火水滾落鍋中大火蒸 10 至 14 分鐘。薄鋪可令邊緣與中心同步徹底煮熟，切開無粉紅血水、肉汁清澈。',
            ],
            [
              <Link key="ribs" className="underline text-[#9B6035]" href="/recipes/black-bean-steamed-pork-ribs">豉汁蒸排骨</Link>,
              '排骨斬細件（約 3cm 寬），儘量單層平鋪於淺寬碟面，切忌重疊兩層否則下層極難熟。',
              '水滾後中大火加蓋蒸約 18 至 22 分鐘。揀最厚帶骨一塊刺檢查，確認肉汁清澈及骨邊無粉紅血色、中心達 75°C 或以上。',
            ],
            [
              <Link key="fish" className="underline text-[#9B6035]" href="/recipes/steamed-fish">清蒸魚柳</Link>,
              '急凍魚柳先完全解凍印乾水，碟底用蔥白段或薑片微微墊起魚肉，有助四周蒸氣對流並避免浸泡死水。',
              '水大滾落鑊大火蒸約 8 至 10 分鐘（視厚度），以竹籤刺入魚柳最厚位置應輕鬆貫穿，魚肉呈現均勻不透明白色；熟後先倒走碟內多餘腥水先淋熟油熟豉油。',
            ],
            [
              <span key="shrimp"><Link className="underline text-[#9B6035]" href="/recipes/garlic-steamed-shrimp">蒜蓉蒸蝦</Link>／<Link className="underline text-[#9B6035]" href="/recipes/steamed-garlic-pumpkin">蒜蓉蒸南瓜</Link></span>,
              '蝦開背攤平、南瓜切約 1cm 均勻厚片平鋪，方便快速均勻受熱。',
              '蒸南瓜需約 12 至 15 分鐘至筷子輕易插入；蒜蓉蒸蝦水滾落鍋約 5 至 7 分鐘至蝦肉完全轉白捲曲不透明即可離火，免過熟變硬。',
            ],
          ]}
        />
      </GuideSection>

      <GuideSection title="防止蒸出「一碟倒汗水」四個簡單習慣">
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>用不鏽鋼或較薄嘅耐熱淺碟</strong>：厚陶瓷大碗儲熱慢、傳熱亦慢，蒸水蛋或肉餅時會出現外邊熟硬而中央仲生，迫住蒸長成倍時間兼逼晒水出嚟。</li>
          <li><strong>肉餅一定要「吸水先上粉」</strong>：整肉餅如果一開始將油、生粉一齊落晒先加水，水分會留喺外圍蒸成水塘。正確應該先將生抽、糖與清水少量分次攪打入豬肉碎內吸實，再加麻油同薄生粉鎖水。</li>
          <li><strong>熟蒸魚出鍋「倒汁再淋熟油豉油」</strong>：魚類本身帶有腥水，蒸熟後先把碟上帶魚腥嘅蒸汁輕手倒出（僅留一兩匙底汁或完全倒清），再撲蔥絲淋滾油及蒸魚豉油，成碟鮮甜好多。</li>
          <li><strong>務必確認中心徹底熟透（食安界線）</strong>：食安中心提醒，家常煮熟肉類、排骨、蛋及水產應確保中心溫度達到至少 75°C 並維持 30 秒，肉汁呈清澈而非帶血水，蛋液完全凝固，唔好為追求過嫩口感而半生食用。</li>
        </ul>
        <p className="mt-4 text-sm">延伸閱讀：<Link className="underline" href="/hk-single-burner-cooking-order">香港細廚房單爐煮食次序指南</Link>、<Link className="underline" href="/50-classic-hk-recipes">經典家常菜靈感組合</Link>。</p>
      </GuideSection>
    </GuidePage>
  );
}
