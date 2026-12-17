import Link from 'next/link';

export default function GenerateIntro() {
  return (
    <section aria-labelledby="generate-title" className="py-3 text-[#3A2010]">
      <h1 id="generate-title" className="text-2xl sm:text-3xl font-bold mb-2">一週餐單</h1>
      <p className="max-w-2xl text-sm leading-relaxed text-[#66594B]">
        先安排幾日晚餐，再集中一至兩次買餸。按口味同時間調整菜式，買餸前核對家中已有材料。
      </p>
      <ol aria-label="安排餐單步驟" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#66594B]">
        <li>1. 揀日數同人數</li>
        <li>2. 生成及調整菜式</li>
        <li>3. 查看買餸材料</li>
      </ol>
      <p className="mt-2 text-xs leading-relaxed text-[#66594B]">毋須登入即可生成及查看購物清單；保存到帳戶需登入。</p>
    </section>
  );
}


/** Public worked example, available before and after auth hydration. */
export function GenerateExample() {
  return (
    <aside className="mt-6 max-w-4xl space-y-4 text-sm leading-relaxed text-[#66594B]" aria-labelledby="generate-example-title">
      <div className="rounded-xl border border-[#DDD0B0] bg-white p-4 sm:p-5">
        <h2 id="generate-example-title" className="text-base font-semibold text-[#3A2010]">兩人晚餐點樣合併買餸？</h2>
        <p className="mt-2">以兩人五晚、一肉一菜的餐單示例為例：頭三晚安排蒸肉餅、豉汁蒸魚柳及麻婆豆腐，配不同蔬菜。買餸前先將重複用到的材料合計。</p>
        <p className="mt-2">例如兩份一人食譜分別需要100克及150克同一食材，兩人份合計就是500克（示意數字，實際用量以購物清單為準）。換菜後再核對清單，家中已有的材料毋須重複買。</p>
        <p className="mt-2"><Link href="/meal-plan-example" className="font-medium text-[#9B6035] underline underline-offset-2">查看完整五晚餐單與兩次採購清單</Link>。這是公開示例，不會改動你目前的餐單草稿。</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-[#DDD0B0] bg-white p-4 sm:p-5">
          <h2 className="text-base font-semibold text-[#3A2010]">餐式組合點揀？按人數同平日煮食時間選擇</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li><strong className="text-[#3A2010]">一肉一菜</strong>：適合兩人日常晚餐，一邊蒸或炆主菜、另一爐快炒青菜，一般約 25 至 35 分鐘可開飯。</li>
            <li><strong className="text-[#3A2010]">兩肉一菜或加湯</strong>：適合三至六人家庭，或想順手煮多一份留待翌日帶飯，備料前留意爐頭與雪櫃保鮮空間。</li>
            <li><strong className="text-[#3A2010]">完整餐（飯麵一鍋）</strong>：只用一隻鑊或電飯煲搞掂，減少洗碗與轉盤時間，特別適合夜放工獨食或忙碌週中。</li>
          </ul>
        </section>

        <section className="rounded-xl border border-[#DDD0B0] bg-white p-4 sm:p-5">
          <h2 className="text-base font-semibold text-[#3A2010]">由排餐到分兩次買餸：3 個減少剩菜的做法</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li><strong className="text-[#3A2010]">按人數換算材料</strong>：站內食譜以 1 人份作基準，設定 1 至 6 人後購物清單會自動換算可計算的份量並合併重複食材，購買前可先扣除家中常備油鹽醬料。</li>
            <li><strong className="text-[#3A2010]">先鎖定想食嘅菜再調整</strong>：按「鎖定」保留心水菜式後，重新安排其他位置亦不會改動該道菜；需要更換時先解鎖即可。</li>
            <li><strong className="text-[#3A2010]">葉菜與鮮肉分兩次採購</strong>：先買頭三晚葉菜、鮮魚與肉類，第四晚前再補後半週鮮貨；未登入草稿會自動留於此瀏覽器 7 日，登入後可保存到「我的餐單」。</li>
          </ul>
        </section>
      </div>

      <section className="rounded-xl border border-[#DDD0B0] bg-white p-4 sm:p-5">
        <h2 className="text-base font-semibold text-[#3A2010]">進一步參考</h2>
        <p className="mt-1">想先睇現成時間安排、買餸分裝次序或單獨搵菜式，可先閱覽以下公開頁面：</p>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/7-day-dinner-plan" className="font-medium text-[#9B6035] underline underline-offset-2">一週晚餐安排示例</Link>
          <Link href="/hong-kong-market-shopping-guide" className="font-medium text-[#9B6035] underline underline-offset-2">香港買餸攻略</Link>
          <Link href="/recipes" className="font-medium text-[#9B6035] underline underline-offset-2">瀏覽全部食譜</Link>
        </div>
      </section>
    </aside>
  );
}
