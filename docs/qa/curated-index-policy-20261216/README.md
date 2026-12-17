# PrepMeal：精選食譜索引策略（Curated Index Policy）

## 目的

針對 Google AdSense「缺乏價值的內容」（Low-value content）審查問題，停止將尚未深化編輯指引、仍帶內部匯入代號（`prepmeal-*`）或屬高度重疊變體（13 組近重複合併候選）的食譜暴露於搜尋引擎索引，同時**完整保留全站 303 道公開食譜的站內功能**（搜尋、篩選、一週餐單生成、晚餐配搭及購物清單合併均不受影響）。

## 資料驅動準則（見 `src/lib/seoIndexing.ts`）

一道公開食譜只有在同時符合以下全部條件時，才會被標記為可索引（納入 `sitemap.xml`、納入 `/recipes` 頁面底部的 `<RecipeIndex curated />` 精選目錄、且 `/recipes/[id]` 不輸出 `noindex` 並維持公開頁面廣告政策資格）：

1. **乾淨網址**：有效且非空的 `slug`，不以 `prepmeal-` 開頭、亦不以 `-xhs` 結尾（`!slug.endsWith('-xhs')`）。即使個別 `-xhs` 菜式已先深化，在 PR #208 的 `rename.sql` 未執行前也不會洩漏進 `sitemap.xml` 或精選目錄；一旦資料庫改回乾淨 slug，無須重推程式即可自動納入索引。
2. **非合併候選重複變體**：不在 `CONSOLIDATION_NOINDEX_SLUGS` 清單（涵蓋 13 道近重複變體的前後拼寫，共 16 個 slug）。
3. **已完成第二輪或之後的深度編輯指引，並通過 `source_fingerprint` 雜湊驗證**：
   - `source_data.editorial_guidance.version === 1`
   - `reviewed_on >= '2026-12-15'`
   - `cooking_tips` 至少包含 3 條非空貼士（3–6 條）、`pairing_suggestions` 1–6 條非空文字
   - 由 `src/features/recipes/mappers/curatedRecipeIndexing.server.ts` 統一在 `/recipes/[id]`、`/sitemap.xml` 及 `/recipes` 精選目錄驗證 `source_fingerprint` 與實際材料／步驟一致；任何材料或步驟變動令指紋過期時，食譜頁仍維持 200 OK 正常瀏覽但輸出 `noindex,follow`，同時即時從 `sitemap.xml` 及 `/recipes` 精選目錄排除，不向公開頁外洩 `source_data` 或內部指紋。

## 行為對比

| 頁面／機制 | 可索引（已深化精選食譜） | 非可索引（未深化／`prepmeal-*`／`-xhs`／13 合併候選） |
| --- | --- | --- |
| `GET /recipes/<slug>` 訪客閱讀 | 正常顯示（200 OK） | 正常顯示（200 OK），站內功能完全相同 |
| `<meta name="robots">` | 不加 `noindex`（允許收錄） | `<meta name="robots" content="noindex,follow" />` |
| `/recipes/[id]` 廣告開關 `showAds` | `true`（受已核對槽位開關保護） | `false`（不請求廣告） |
| `GET /sitemap.xml` | 收錄 | 不收錄 |
| `/recipes` 底部 `<RecipeIndex />` | 收錄於「精選食譜目錄」 | 不放進精選目錄（上方搜尋與篩選仍可查閱） |

## 隨資料補丁自動擴展

- 目前正式資料庫已套用 Batches 1–3（PRs #200、#203、#204，合共 **30 道**已深化食譜）：在執行 PR #208 `rename.sql` 前，當中 5 道仍帶 `-xhs` 後綴的食譜（`cold-tomato-xhs`、`garlic-napa-xhs`、`kelp-tofu-soup-xhs`、`spinach-tofu-soup-xhs`、`stir-fried-gai-lan-xhs`）會因 `-xhs` 守衛暫不收錄，因此 `sitemap.xml` 與「精選食譜目錄」自動收錄 **25 道**乾淨網址的已深化食譜（連同靜態頁面與指南共 40–46 個高品質入口頁面）。
- 待套用 Batches 4–6（PRs #205–#207，再新增 30 道菜）並執行 PR #208 的 `docs/qa/slug-rename-xhs-20261216/rename.sql` 後，**毋須重新部署程式碼**，`sitemap.xml`、`/recipes` 精選目錄及 `/recipes/[id]` ISR 會自動擴展至 **60 道**乾淨網址的已深化食譜。
- **注意（切勿執行舊版 `prepmeal-*` 改名腳本）**：舊檔 `docs/qa/slug-rename-20261114/rename.sql`（100 個 `prepmeal-*` 網址）**不可再執行**——PR #199 已更新 `prepmeal-25-02-soboro-don`，令該舊腳本的 `content_md5` 過期而必定回滾失敗；而且所有 `prepmeal-*` 網址已由本策略設為 `noindex,follow` 並完全移出 `sitemap.xml`，無須改名。

## 13 組保留使用但暫不收錄索引的近重複菜式

以下 13 道食譜仍留在資料庫並可於站內正常瀏覽與配菜，等待後續人工合併／精簡：
- `garlic-eggplant`（蒜香茄子）
- `garlic-chicken-xhs` / `garlic-chicken`（蒜香雞胸）
- `pan-fried-chicken-breast-xhs` / `pan-fried-chicken-breast`（香煎雞胸（簡易版））
- `cream-chicken-pasta`（白汁雞肉意粉）
- `onion-scrambled-egg`（洋蔥炒蛋）
- `cucumber-scrambled-egg`（青瓜炒蛋）
- `green-pepper-scrambled-egg`（青椒炒蛋）
- `long-bean-scrambled-egg`（豆角炒蛋）
- `luncheon-meat-scrambled-egg`（午餐肉炒蛋）
- `egg-fried-rice`（蛋炒飯）
- `yangzhou-fried-rice`（蝦仁蛋炒飯）
- `peking-pork-ribs`（京都骨）
- `tomato-fish-fillet-soup-xhs` / `tomato-fish-fillet-soup`（番茄魚片湯）
