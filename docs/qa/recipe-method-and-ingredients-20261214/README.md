# 6 道食譜做法標籤及漏用材料修補方案（2026-12-14）

## 範圍與核實基準

- **核實基準**：本目錄內容以已核准並提交之 [`docs/qa/editorial-guidance-20261113/recipe-snapshot.json`](../editorial-guidance-20261113/recipe-snapshot.json) 套用 [`docs/qa/editorial-guidance-20261113/apply.sql`](../editorial-guidance-20261113/apply.sql) 後的資料庫快照狀態（共 303 道公開食譜）為基準。
- **環境限制（未直連正式庫）**：本工作環境未配置正式 Supabase 連線憑證且無法直連外部資料庫，因此**尚未對線上正式庫執行唯讀查詢**。任何線上寫入前，須先由具備權限的操作者以唯讀方式執行 [`preflight-query.sql`](./preflight-query.sql) 核對 11 道相關食譜的線上現值。
- **本輪交付界線**：僅包含文件、[`patch.json`](./patch.json)、guarded SQL（[`preflight-query.sql`](./preflight-query.sql)、[`apply.sql`](./apply.sql)、[`rollback.sql`](./rollback.sql)）及 `PGlite` 交易回歸測試（[`tests/recipeDataPatch20261214.test.ts`](../../../tests/recipeDataPatch20261214.test.ts)）。不寫入正式資料庫、不修改 `docs/qa/editorial-guidance-20261113/`、亦不批量改 slug。
- **重疊檢查**：已核對 [`src/features/recipes/mappers/recipeReaderText.ts`](../../../src/features/recipes/mappers/recipeReaderText.ts) 及 PR #193 差異，6 道目標食譜均無文案覆寫衝突。另外 `prepmeal-25-02-soboro-don` 已納入 [`docs/qa/slug-rename-20261114/preflight.json`](../slug-rename-20261114/preflight.json)（對應 `soboro-don`），因此 SQL 前置驗證同時相容新舊 slug。

## 6 道目標修訂清單（5 項做法標籤 + 2 項漏用材料，共 6 道菜）

| Slug（UUID） | 菜名 | 快照現值 | 步驟與材料證據 | 建議修正 | `source_fingerprint`（舊 → 新） |
| --- | --- | --- | --- | --- | --- |
| `garlic-enoki-xhs`<br>(`34eabb40-e270-4f05-b2d1-2a045f4cd948`) | 蒜蓉金針菇 | `method`: `steamed` | Step 3「平底鑊加入食油2茶匙，中火炒香蒜蓉。」；Step 4「加入金針菇炒 2 分鐘，炒至開始出水。」；Step 5「加入生抽及水15毫升拌勻，繼續煮至金針菇軟身。」全程並無蒸製步驟。 | `method` 改為 `stir_fry`；步驟與材料不變。 | `c264898282ffa6438588baccac4df4934011446116ebf3126aa965623c178ce1` → `e3615ddd9e0be5b3282719d0316205c67cc283747d8a0b84dc1bac15b26f9c70` |
| `oyster-broccoli`<br>(`46b73cec-0c16-4479-ba99-77780d7fe299`) | 蠔油西蘭花 | `method`: `stir_fry`<br>必填材料：`蒜頭`（1 clove, `is_optional = false`, `prep_note = '切蓉'`）於步驟中完全漏用 | Step 1「西蘭花切小朵，沖洗乾淨後瀝乾。」；Step 2「煲滾汆水用清水，放入西蘭花汆約1至2分鐘並按莖厚延長至熟；不另加未列的鹽或額外油。」；Step 4「小鍋加入材料表全份蠔油、清水15毫升及全份食油，小火拌勻。」全程屬汆水煮熟再煮汁淋面，無「炒」，且未提已列必填蒜頭。 | `method` 改為 `boiled`；Step 1 補入「；蒜頭切蓉備用。」；Step 4 改為「小鍋加入材料表全份食油，小火爆香蒜蓉，再加入全份蠔油及清水15毫升拌勻。」 | `fc88ce324d983e167a4f172a9338c8ea71fc1f2e9cfc667e7dd6b859b1f75a10` → `46a9d3457b9ec02f2dae32c089d34ab77ab4ce28bc0c350d34bd4131eb3fb599` |
| `prepmeal-25-02-soboro-don`<br>（待更名 `soboro-don`）<br>(`53530b41-1a27-41ec-8ead-cf87ae1aaa59`) | 日式雞肉碎三色丼 | `method`: `stir_fry` | 材料表無任何食油；Step 2「小鍋以中小火把雞肉碎邊攪邊煮散，煮至熟透及汁液收乾。」；Step 3「另一鍋小火攪煮成完全熟的蛋碎。」屬無油鍋煮熟收汁（見下方邊界個案說明）。 | `method` 改為 `boiled`（邊界註：亦可評估 `braised`）；步驟與材料不變。 | `671910dbb9a0e7f6167a1a0c88346bf902d3ade1aa3cb49f098244d118fc5de5` → `866084157425995783eaacd9f19c184a4972feec02a8d11e4199f43529467d84` |
| `teriyaki-tofu-don`<br>(`193c3b41-c1c3-4a26-a069-3285cfbe11a9`) | 照燒豆腐丼 | `method`: `stir_fry` | Step 3「放入豆腐，每面煎 2 至 3 分鐘至微金黃。」；Step 4–5 加入照燒汁與水以中小火煮至醬汁變稠包裹表面，屬平底鑊兩面煎香收汁。 | `method` 改為 `fried`；步驟與材料不變。 | `51b9ac3431feb320162a8d6de8aa021ab6ee43d62bff8f25c1a7f9625eb2f5f7` → `4e8473c054c44b4c5d9ffa6133cb554a33eee05f00805a73684b82c4ea308df9` |
| `corn-fish-rice`<br>(`63a5ab23-6828-44fc-9084-22a07b2d45d6`) | 粟米魚柳飯 | `method`: `stir_fry` | Step 3「放入魚柳，每面煎約 2 分鐘，煎至金黃並熟透，先盛起。」；Step 4–5 同鑊加水煮粟米粒 2 分鐘至微稠。主要熱烹動作為煎魚柳而非炒。 | `method` 改為 `fried`；步驟與材料不變。 | `6546eb2b3bc497eb7b1d65b9031b7511528edc4482af9df7d67f61cf6d359151` → `711d0cdbe65ecfaba8eaf4f950720744ecb270aa7e22057680e524e2857fe559` |
| `white-sauce-seafood-rice`<br>(`7d86b770-f8ab-4bde-b3fe-88624931fe84`) | 白汁海鮮飯 | `method`: `boiled`<br>必填材料：`鹽`（`0.125 tsp`, `is_optional = false`）及`黑胡椒`（`0.25 tsp`, `is_optional = false`）於步驟中完全漏提 | Step 1–7 僅描述海鮮、洋蔥、牛油、麵粉、牛奶、忌廉及白飯，未說明何時落鹽與黑胡椒調味。 | 維持 `method` 為 `boiled`；Step 6「小火煮 3 至 5 分鐘，直至白汁變濃、海鮮熟透。」改為「加入材料表的鹽 1/8 茶匙及黑胡椒 1/4 茶匙拌勻，小火煮 3 至 5 分鐘，直至白汁變濃、海鮮熟透。」 | `cb4f1d0fcd37d5a7e6b9d5fce732a4c53186ed7c6ef53a7c4aa672ca2a11980b` → `c1ce58371dcd2c90ed2e7e28edf0524ee011a026e25dfa0dbf7f64dc645300d1` |

> [!NOTE]
> `apply.sql` 只更新 `recipes.method`、`recipe_steps.text` 及 `recipes.source_data['editorial_guidance']['source_fingerprint']`，並於單一交易內驗證其餘所有欄位（營養、份量、食材表、`editorial_guidance` 其他文案）完全保持不變。

## 邊界個案與額外覆核（本輪 `apply.sql` 不作自動修改）

以下 4 道邊界個案及 1 道先前已修補食譜僅納入 [`preflight-query.sql`](./preflight-query.sql) 方便唯讀覆核，待另行確認取向再決定是否處理：

1. **`japanese-sweet-vinegar-chicken-lotus-root`（日式蓮藕甘醋雞，`238c2401-2eb8-43a4-9849-4c4623c97518`）**：快照現值為 `stir_fry`；步驟為平底鑊兩面煎 3–4 分鐘，再加蓋焗煮 4–6 分鐘，最後中火翻拌收汁。屬「先煎後焗收汁」複合做法，交由編輯決定維持 `stir_fry` 或改為 `fried`。
2. **`prepmeal-batch3-06`（日式牛油雜菇三文魚包，`afc398ca-ac87-43d5-8ced-2fb3e1a48507`）**：快照現值為 `steamed`；步驟為用錫紙包好後放入平底鑊底加 100 毫升水（不入包）加蓋煮 15–18 分鐘，實質屬隔水蒸焗，維持 `steamed` 屬合理分類。
3. **`tomato-egg-tofu-pot`（番茄滑蛋豆腐煲，`4355baeb-12b9-483b-9d61-696fcdb505ab`）**：快照現值為 `braised`；步驟為炒番茄出汁、加豆腐與 2 湯匙水推勻再倒蛋液推成滑蛋，未見明確加蓋燜煮步驟，且主分支 `recipeReaderText.ts` 已修訂其 reader 文案，列為邊界個案待另外決定是否改為 `stir_fry`。
4. **`prepmeal-batch2-22`（蒜蓉粉絲蒸帶子（簡易版），`1d8364f5-5068-4bfc-992b-81abbfe7810a`）**：材料表含 `辣椒`（`0.5 stick`, `is_optional = false`, `prep_note = '選鮮辣椒'`），但 Step 3 僅寫「其餘薑、蒜、芫荽、蔥及全部醬料拌勻至糖溶」，唯獨漏提鮮辣椒。因涉及「改為 `is_optional = true`（可選）」抑或「於 Step 3 明確補寫鮮辣椒」兩種編輯選擇，留待另行拍板。
5. **`prepmeal-25-14-som-tam`（泰式青木瓜沙律，`a857763a-b6b6-4df6-9005-81d31a6ea592`）**：根據 [`docs/qa/editorial-guidance-20261113/apply.sql`](../editorial-guidance-20261113/apply.sql) 記錄，已隨 `2026-11-13` 批次回報並更新為 `method = 'boiled'`（豆角須先沸水煮熟）。本輪納入 `preflight-query.sql` 供線上覆核確認，無須重複修補。

## 第二輪核對基準與正式上線次序（供審核，未批核切勿執行）

- **最新 `origin/main` 對齊**：已合併 `ab2b0b643abe8885fba0e7d2d3e14ef0fb7432cb`（含已上線的 PR #197 及 #198）。
- **本輪證據基礎**：以 repo 已提交之 `docs/qa/editorial-guidance-20261113/` 快照與 payload 為對照基準，並結合獨立 Codex 此前對線上正式庫執行之 `SELECT`-only 比對結果（6 道菜均符合本補丁 `old_method`、`old_fingerprint` 及必填材料預期）；本執行環境未設正式庫連線憑證，未直連正式庫亦未作任何寫入，僅於 `PGlite` 測試庫完整驗證 `preflight-query.sql`、`apply.sql`、`rollback.sql` 與回歸測試。
- **重疊檢查**：PR #193（12 道菜，純 `recipeReaderText.ts` 顯示映射，無 DB 寫入）與第一批主力食譜（10 道菜）之 UUID 均與本 PR #199（6 道菜）完全不重疊。惟須留意 `prepmeal-25-02-soboro-don` 同時存在於 [`docs/qa/slug-rename-20261114/rename.sql`](../slug-rename-20261114/rename.sql)：`#199` 的 `apply.sql` 已同時相容 `prepmeal-25-02-soboro-don` 與 `soboro-don`，但 `rename.sql` 會檢查包含 `method` 與 `source_data` 的 `content_md5`。

### 建議正式上線次序
1. **PR #193（可獨立先合）**：純前端顯示映射、不寫入資料庫，與 #199 零重疊。
2. **PR #199（獲資料庫寫入批核後）**：
   - 如 `slug-rename-20261114` 尚未執行，建議**先決定次序**：先跑 `slug-rename-20261114` 再跑 `#199` `apply.sql` 可直接通過兩者守衛；若先跑 `#199` `apply.sql`，之後執行 `slug-rename-20261114` 前須為 `soboro-don` 重新計算 `content_md5`。
   - **執行前**：先以唯讀帳號執行 [`preflight-query.sql`](./preflight-query.sql) 確認 6 道目標菜現值未再異動。
   - **寫入與驗收**：單一交易執行 [`apply.sql`](./apply.sql)，確認 6 道頁面的 `method`、步驟及編輯貼士／配搭正常顯示並視需要重整 ISR；如有異常即以 [`rollback.sql`](./rollback.sql) 原子還原。
3. **第一批主力食譜 Draft PR**：10 道菜與 #199、#193 及 `slug-rename-20261114` 均無重疊，可於批核後獨立上線（同樣遵守先 `preflight-query.sql` 後單一交易 `apply.sql`）。

