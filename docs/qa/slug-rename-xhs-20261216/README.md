# PrepMeal：28個 `-xhs` 食譜網址改名方案

狀態：已通過靜態基線衝突核對及本地 PGlite 原子交易回歸測試設計；`rename.sql` 尚未套用正式資料庫（待 Codex／擁有者審核及按次序執行）。

## 目的

移除 28 道公開食譜網址（`slug`）尾部的 `-xhs` 內部來源後綴，令對外網址與語意一致（例如 `/recipes/garlic-napa-xhs` → `/recipes/garlic-napa`），並為舊網址保留 HTTP 308 永久轉址與首頁示例相容。

## 審查檔案

| 檔案 | 用途 |
| --- | --- |
| `preflight.json` | 28 組 UUID、菜名與舊／新網址對照 |
| `verify.sql` | 執行前後唯讀檢查（公／私食譜總數、舊／新網址筆數、缺失 ID、菜名／公開狀態不符及衝突） |
| `rename.sql` | 原子交易改名 SQL（含鎖表、前置守衛、冪等檢查、前後欄比對及異常回滾） |
| `../../../src/constants/recipeSlugRenames.ts` | 前端／SSR 相容對照表（`XHS_SLUG_RENAMES` + `BATCH_SLUG_RENAMES` 合共 128 組） |
| `../../../tests/recipeXhsSlugRenameTransaction.test.ts` | PGlite 原子交易、重跑與異常回滾測試 |

## 安全守衛設計

1. **只修改 `recipes.slug`**：不改 UUID、食材、步驟、公開狀態或 `source_data`；`trg_recipes_updated_at` 保持啟用，自動更新 `updated_at` 以通知 `sitemap.xml` 的 `lastmod`。
2. **相容 Batches 2–6 執行順序**：由於 Batch 2–6（PRs #203–#207）當中 9 道菜的補丁目前仍以舊 `-xhs` 網址作為前置核對，本 `rename.sql` 守衛對齊 `id`、`name`、`is_public = true`、精確 `old_slug`／`new_slug`、跨公私資料零碰撞，以及交易前後 `to_jsonb(r) - 'slug' - 'updated_at'` 完全一致，避免因提前鎖死 `description`/`source_data` MD5 而與 Batches 2–6 衝突。（註：Batches 2–3／PRs #203–#204 已於實庫套用，餘下 Batches 4–6／PRs #205–#207 須在執行本目錄 `rename.sql` 前套用。）
3. **短鎖與冪等**：使用 `LOCK TABLE public.recipes IN SHARE ROW EXCLUSIVE MODE`、`lock_timeout = '3s'`、`statement_timeout = '30s'`；全部已改名則安全 no-op；任何部分改名或 `BEFORE`/`AFTER UPDATE` trigger 異常均整批回滾。

## 建議上線次序（供 Codex／擁有者審核）

1. 先合併並部署本 PR（PR #208）應用程式相容層（即使資料庫尚未改名，所有舊 `-xhs` 網址及首頁輪換依然正常運作）。
2. 在 Supabase 核實並套用尚未寫入實庫的 Batches 4–6 食譜深化 SQL 補丁（PRs #205–#207；Batches 1–3／PRs #200、#203、#204 已於實庫套用）。
3. 以 `postgres` 角色在 Supabase 僅執行本目錄 `verify.sql` → `rename.sql` → `verify.sql`（將 28 個 `-xhs` 網址改名為乾淨 slug）。
   - **重要警告（切勿執行舊腳本）**：**不要**再執行 `docs/qa/slug-rename-20261114/rename.sql`（100 個 `prepmeal-*` 網址）。因 PR #199 已更新 `prepmeal-25-02-soboro-don`，該舊腳本的 `content_md5` 前置守衛已過期並會回滾失敗；而且 PR #209 的精選索引策略已將全部 `prepmeal-*` 設為 `noindex,follow` 並移出 `sitemap.xml`，無需再改名。
4. 確認舊 `-xhs` 網址返回 HTTP 308 至對應乾淨新網址且無 404／轉址循環後，合併並部署 PR #209 與 PR #210，再於 Google Search Console 提交 `sitemap.xml`。
