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
    <aside className="mt-4 max-w-2xl rounded-xl border border-[#DDD0B0] bg-white p-4 text-sm leading-relaxed text-[#66594B]" aria-labelledby="generate-example-title">
      <h2 id="generate-example-title" className="font-semibold text-[#3A2010]">兩人晚餐點樣合併買餸？</h2>
      <p className="mt-2">以兩人五晚、一肉一菜的餐單示例為例：頭三晚安排蒸肉餅、豉汁蒸魚柳及麻婆豆腐，配不同蔬菜。買餸前先將重複用到的材料合計。</p>
      <p className="mt-2">例如兩份一人食譜分別需要100克及150克同一食材，兩人份合計就是500克（示意數字，實際用量以購物清單為準）。換菜後再核對清單，家中已有的材料毋須重複買。</p>
      <p className="mt-2"><Link href="/meal-plan-example" className="font-medium text-[#9B6035] underline underline-offset-2">查看完整五晚餐單與兩次採購清單</Link>。這是公開示例，不會改動你目前的餐單草稿。</p>
    </aside>
  );
}
