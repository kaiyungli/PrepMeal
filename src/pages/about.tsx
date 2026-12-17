import Link from 'next/link';
import InformationPage, { SiteContact } from '@/components/layout/InformationPage';

export default function About() {
  return (
    <InformationPage title="關於今晚食乜" description="為香港家庭整理家常食譜、配對晚餐及準備購物清單，減少每日諗餸的時間。" path="/about" updatedDate="2026年12月16日">
      <section>
        <h2>點解整「今晚食乜」？</h2>
        <p>放工返到屋企，煮一餐家常菜未必最花心神，最消耗人嘅往往係日日諗「今晚食乜」，同埋行到街市先發現唔記得買齊幾樣餸、或者買返嚟分量太多食唔晒。</p>
        <p>「今晚食乜」（PrepMeal）專注為香港兩人至小家庭解決呢三個實際問題：揀好幾多人食、排定幾多晚，一鍵生成「一肉一菜」或單碟快餐組合，即時按食譜基準重算合併買餸清單，令每日煮飯有章可循。</p>
        <p>網站設計、食譜資料整理、份量換算工具同買餸烹調指南全部由我們編輯團隊持續維護及校對。</p>
      </section>
      <section>
        <h2>唔登入都可以用到嘅全部核心功能</h2>
        <p>你可以免費使用網站全部核心規劃工具，毋須預先註冊：</p>
        <ul>
          <li>瀏覽並按菜系、主要食材（雞、豬、牛、魚、蝦、豆腐、蛋、素菜）、烹調方法及預計時間篩選家常食譜；</li>
          <li>每道菜詳細頁直接查看 1 人份基準材料、烹調貼士、相關晚餐配搭建議（附按人數計算嘅合併食材表）及共用食材推薦；</li>
          <li>使用<Link href="/generate">一週餐單生成器</Link>安排 3、5 或 7 日晚餐、鎖定心儀菜式、逐晚替換及即時查看跨日購物清單；</li>
          <li>參閱編輯整理嘅<Link href="/hong-kong-market-shopping-guide">買餸攻略</Link>、<Link href="/hk-single-burner-cooking-order">細廚房煮食次序</Link>及<Link href="/frozen-meat-and-fish-defrosting-guide">急凍材料解凍攻略</Link>。</li>
        </ul>
        <p>只有在你想跨裝置收藏食譜、儲存多份一週餐單或長期保留採購剔選進度時，才需要登入帳戶。想先睇實際效果，可先閱讀<Link href="/meal-plan-example">兩人五日晚餐與分次買餸示例</Link>。</p>
      </section>
      <section>
        <h2>編輯標準：點樣整理每道食譜與飲食安全資料？</h2>
        <p>我們挑選適合香港家用廚房（常見單頭／雙頭煤氣或電磁爐、電飯煲、蒸鍋同平底鑊）實作嘅家常菜式，並按統一規格整理：</p>
        <ul>
          <li><strong>統一 1 人份基準</strong>：每道食譜材料與步驟均整理至 1 人份量，方便 1 至 6 人家庭直接乘倍計算，避免每份食譜寫死唔同份數造成換算混亂。</li>
          <li><strong>分批核對步驟與材料</strong>：我哋按批次持續覆核食譜（由精選家常菜開始），核對材料、單位、下鍋次序同分批落料是否清晰，同時標明選配食材及現成醬汁鹹度提醒。</li>
          <li><strong>本地食安及飲食參考</strong>：烹調指南內涉及肉類烹熟溫度、冷藏／冷凍儲存、解凍及自備餐盒安全建議均參考香港食物安全中心公開指引；<Link href="/healthy-dinner-guide">健康晚餐指南</Link>內嘅每日蔬肉份量簡介則對照香港衞生署「18至64歲成人健康飲食金字塔」。</li>
          <li><strong>來源標註與估算說明</strong>：已記錄出處或外部參考嘅食譜，會在該頁附來源連結及整理說明，我哋亦以自動化回歸測試核對人數換算與合併購物清單計算。時間同營養數字係參考估算（按材料估算，非實驗室化驗結果，亦不構成個人化營養目標），AI圖片亦只係菜式示意。</li>
        </ul>
      </section>
      <section>
        <h2>實用家常煮食與採購指南</h2>
        <p>除單品食譜外，我們亦為香港家庭常見的煮食難題撰寫長篇實戰指南：</p>
        <ul>
          <li><Link href="/hk-single-burner-cooking-order">香港細廚房單爐／雙爐煮食次序指南</Link> — 怎樣同步用電飯煲、湯煲同炒鑊，唔使第一道餸凍晒先上第二道。</li>
          <li><Link href="/frozen-meat-and-fish-defrosting-guide">急凍魚柳、雞翼、豬肉碎解凍與去腥實戰</Link> — 預早分裝與保鮮格解凍時間、抹乾技巧同煮前去腥。</li>
          <li><Link href="/hong-kong-leafy-greens-storage-and-stir-fry">香港常見青菜耐放次序與少油快炒攻略</Link> — 區分菠菜、生菜、菜心同西蘭花嘅採購先後及防出水火候。</li>
          <li><Link href="/steamed-dishes-temperature-and-timing-guide">港式家常蒸餸火候與防出水指南</Link> — 蒸水蛋、肉餅、排骨及魚柳嘅水量比例與盤器選擇。</li>
          <li><Link href="/workweek-lunchbox-prep-guide">香港上班族晚餐順手帶飯攻略</Link> — 揀菜貼士、分裝降溫與公司翻熱安全界線。</li>
        </ul>
      </section>
      <section>
        <h2>使用前請留意</h2>
        <p>篩選標籤及餐單配對不能保證排除所有致敏原，也不代表餐單適合所有健康狀況。請核對材料、產品標籤、份量及食物安全需要；如有特定健康或飲食需要，應向合資格專業人士查詢。</p>
        <p>草稿和部分採購資料可保存在目前瀏覽器，但不等同已保存到帳戶，也不代表整個網站可離線使用。詳情可參閱<Link href="/faq">常見問題</Link>、<Link href="/privacy">私隱政策</Link>及<Link href="/terms">使用條款</Link>。</p>
      </section>
      <section>
        <h2>聯絡與資料更正</h2>
        <p>如果發現材料重量、烹調步驟、單位換算、來源標註或網站操作有任何問題，歡迎附上相關頁面連結及說明聯絡我們，編輯團隊會盡快核查並修正。</p>
        <SiteContact />
      </section>
    </InformationPage>
  );
}
