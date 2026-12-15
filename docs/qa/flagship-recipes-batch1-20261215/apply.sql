BEGIN;
CREATE TEMP TABLE flagship_batch1_patch ON COMMIT DROP AS
SELECT value p FROM jsonb_array_elements($batch1_patch$[{"id":"1f18bcb4-3f67-4db7-b7be-2e56501952e4","slug":"steamed-pork-patty","name":"蒸肉餅","method":"steamed","old_description":"經典港式蒸肉餅，簡單易做，配飯一流。","new_description":"家常蒸肉餅按豬肉碎、生粉及分次拌入的少量清水調出鬆軟肉餡，鋪成約1.5厘米厚以中火隔水蒸熟，保留肉汁之餘容易拌飯。","step_changes":[{"step_no":1,"old":"豬肉碎加入生抽1茶匙、生粉半茶匙、鹽1/8茶匙及清水15毫升；如選用麻油，加入1/4茶匙拌勻。","text":"豬肉碎拌入生抽1茶匙、生粉半茶匙及鹽1/8茶匙；如選用麻油可同時加入1/4茶匙，先撈勻至表面略為上勁。"},{"step_no":2,"old":"朝同一方向攪拌 1 至 2 分鐘，至肉餡有黏性。","text":"分兩次拌入清水15毫升，沿同一方向攪拌1至2分鐘至肉餡吸收水分並帶黏性；每次加水後拌至不見遊離水才再加。"},{"step_no":3,"old":"將肉餡壓平成約 1.5 厘米厚，放入耐熱碟。","text":"用有邊淺耐熱碟將肉餡鋪平至約1.5厘米厚，邊緣與中心厚度相若，中間用匙背輕壓微凹，避免蒸時中心隆起難熟。"},{"step_no":4,"old":"蒸鍋水滾後放入肉餅，中火蒸約 12 分鐘。","text":"蒸鍋水大滾後才放入肉餅，保持中火及穩定蒸氣隔水蒸約12分鐘；火太猛易令邊位變老而中心未熟。"},{"step_no":5,"old":"熄火後焗 1 分鐘，確認中心熟透。","text":"熄火後稍掀鍋蓋以免大量倒汗水滴落；切開最厚中心位置，用乾淨食物溫度計確認達75°C並維持至少30秒，見肉汁清澈、無粉紅生肉色才取出。"},{"step_no":6,"old":"取出後可灑蔥花，配飯食用。","text":"取出後按需要灑上選配蔥花；如與同餐炒青菜分工，可在蒸肉餅最後約4至5分鐘才起鑊炒菜，一齊熱辣配白飯上枱。"}],"old_fingerprint":"e6ca93cb5a1e7a7c534e9a83f9e6fb33d229eadc49b47d6a2188597f7b63413c","new_fingerprint":"f18fd2bf3fbab2d88b26c00487f046ef7b064932e68a849d886fe2e1c4c7b35d","old_guidance":{"version":1,"reviewed_on":"2026-11-13","review_method":"desk_review_not_test_cooked","source_fingerprint":"e6ca93cb5a1e7a7c534e9a83f9e6fb33d229eadc49b47d6a2188597f7b63413c","cooking_tips":["肉餡沿同一方向拌至有黏性，再攤成約1.5厘米厚，不蒸成厚肉團。","蒸好須檢查肉餅中心，達75°C並維持至少30秒；表面變色或焗一分鐘並非熟度保證。"],"pairing_suggestions":["可配「清炒椰菜」及白飯；如要加湯，可選「菠菜豆腐湯」，各道份量分開計。"],"references":[{"title":"食物安全中心：烹煮及翻熱","url":"https://www.cfs.gov.hk/tc_chi/trade_zone/safe_kitchen/Cooking_and_reheating.html"}]},"new_guidance":{"version":1,"reviewed_on":"2026-12-15","review_method":"desk_review_not_test_cooked","source_fingerprint":"f18fd2bf3fbab2d88b26c00487f046ef7b064932e68a849d886fe2e1c4c7b35d","cooking_tips":["撈肉餡必須先放生粉同調味料再分次撞水，最後才壓薄成約1.5厘米；若一開始把15毫升水一次倒下去，肉碎容易出水散開。","常見失手是將肉餡堆成厚肉團或大火猛蒸，結果外層乾硬而中間未熟；若家中只有深碗，受熱會變慢，須改用闊口淺碟或延長蒸煮並測中心溫度。","想轉口味時，常見配搭可加入冬菇粒或少許馬蹄粒增添口感，但額外配料會改變厚度與調味比例，須相應重新確認熟度。","安排晚餐次序時可先開爐蒸肉餅，趁蒸煮中段備好青菜與蒜蓉，剩餘約4至5分鐘才開另一爐炒菜，兩道菜能同步熱食且不爭同一個爐頭。"],"pairing_suggestions":["可配「清炒椰菜」及白飯；如要加湯，可選「菠菜豆腐湯」，各道份量分開計。"],"references":[{"title":"食物安全中心：烹煮及翻熱","url":"https://www.cfs.gov.hk/tc_chi/trade_zone/safe_kitchen/Cooking_and_reheating.html"}]}},{"id":"221c4285-a059-4efe-b606-1604101236e2","slug":"black-bean-steamed-fish-fillet","name":"豉汁蒸魚柳","method":"steamed","old_description":"經典廣東蒸魚做法，豉汁鹹香，魚肉嫩滑。","new_description":"急凍或冰鮮無骨魚柳先徹底解凍印乾，鋪上輕拍的豆豉、薑絲與蒜蓉蒸熟，最後襯以蔥花增香；適合放工快速煮一碟有鹹鮮魚汁的蒸主菜。","step_changes":[{"step_no":1,"old":"魚柳洗淨抹乾，蒜頭切蓉，薑切片，豆豉略沖洗後輕拍。","text":"若用急凍魚柳，須預早放雪櫃保鮮格完全解凍；洗淨後用廚房紙徹底抹乾表面水分，較厚一端可輕劃淺刀，避免薄邊熟過頭而厚位未熟。"},{"step_no":2,"old":"將魚柳放上碟，加入蒜蓉、薑片及豆豉，輕輕鋪勻。","text":"豆豉1湯匙略沖洗瀝乾後用刀背輕拍壓碎，令豆香釋出而不至於整粒死鹹；蒜頭2瓣切蓉，薑2片切幼絲，蔥1條切蔥花備用。"},{"step_no":3,"old":"輕輕抹勻後醃 5 至 10 分鐘。","text":"魚柳單層鋪在淺蒸碟上，均勻鋪上蒜蓉、薑絲及拍碎豆豉，輕抹魚面醃5至10分鐘；醃太久容易令魚肉出水滲走鹹味。"},{"step_no":4,"old":"蒸鍋水滾後放入魚柳，大火蒸約 8 分鐘。","text":"蒸鍋水煮至大滾後才入鑊，蓋上鍋蓋以大火蒸約8分鐘；若魚柳超過2厘米厚須酌量延長時間。"},{"step_no":5,"old":"魚肉變白並容易分開後取出。","text":"蒸好後切勿單靠魚面變白判斷，用乾淨叉或探針測試魚柳最厚中心處：魚肉呈不透明奶白色、可輕易沿肌理分層且無半透明生芯才出鍋；可按喜好倒走過多魚水。"},{"step_no":6,"old":"灑上材料表所列的蔥花，即可上碟。","text":"出鍋後趁餘溫灑上蔥花即可上碟；如同時配炒西蘭花或菜心，可在蒸魚最後約3至4分鐘開另一爐炒菜。"}],"old_fingerprint":"cfa4799689fd5fb71b424c620abe2a3ad3f5220502e06f258a20be898c2e466e","new_fingerprint":"7ac58528d920118053e897976484628e8c6415d4b5281632cecbf20890b9399b","old_guidance":{"version":1,"reviewed_on":"2026-11-13","review_method":"desk_review_not_test_cooked","source_fingerprint":"cfa4799689fd5fb71b424c620abe2a3ad3f5220502e06f258a20be898c2e466e","cooking_tips":["豆豉略沖瀝乾後拍碎並鋪勻，避免魚上有一粒集中過鹹的豆豉。","蒸魚時間受厚度影響，最厚中心須熟透，不只看表面變白或容易分開。"],"pairing_suggestions":["可配「清炒菜心」及白飯；如要加湯，可選「海帶豆腐湯」，各道份量分開計。"],"references":[]},"new_guidance":{"version":1,"reviewed_on":"2026-12-15","review_method":"desk_review_not_test_cooked","source_fingerprint":"7ac58528d920118053e897976484628e8c6415d4b5281632cecbf20890b9399b","cooking_tips":["急凍魚柳未完全解凍就下鍋蒸，蒸碟會積聚大量冷水並令中心夾生；提前於雪櫃保鮮格有蓋解凍並印乾，魚肉較緊實不易散。","原粒豆豉直接放上魚面容易整啖過鹹或味道不勻，略沖去表面鹹霜並瀝乾拍碎再鋪開，鹹香味會均勻得多。","蒸魚須等水大滾先落鍋並保持足夠蒸氣；途中頻密掀蓋會令鍋溫驟降，拉長蒸煮時間反而令魚柳變嚡。","市售魚柳常有頭尾厚薄不均的情況，將過厚部分略為片薄或輕劃淺刀可縮短受熱差距；若改用連骨魚塊，蒸煮時間須隨骨位厚度調整。"],"pairing_suggestions":["可配「清炒菜心」及白飯；如要加湯，可選「海帶豆腐湯」，各道份量分開計。"],"references":[{"title":"食物安全中心：烹煮及翻熱","url":"https://www.cfs.gov.hk/tc_chi/trade_zone/safe_kitchen/Cooking_and_reheating.html"}]}},{"id":"af939a33-ebe9-4b4a-ae2d-07c46ba2331d","slug":"garlic-chicken-wings","name":"蒜香雞翼","method":"fried","old_description":"雞翼以蒜頭調味煮熟，蒜香濃郁，鹹鮮惹味。","new_description":"雞中翼先抹乾並以蒜蓉、鹽與黑胡椒醃透，先煎上色後轉中小火加蓋逼熟近骨中心，最後開蓋收乾水氣，做出皮香肉熟、少油的香蒜雞翼。","step_changes":[{"step_no":1,"old":"生雞中翼連骨秤取150克，用廚紙抹乾；避免沖洗生雞令水花污染廚房。","text":"生雞中翼4隻（連骨約150克）徹底解凍後用廚房紙完全抹乾；避免直接沖洗生雞令水花濺開，如需更易入味及受熱均勻，可在雞翼背面骨旁輕劃一淺刀（生肉器具分開）。"},{"step_no":2,"old":"蒜頭1瓣半切碎，與鹽1/4茶匙及黑椒1/4茶匙拌勻。","text":"蒜頭1瓣半切幼蓉，與鹽1/4茶匙及黑胡椒1/4茶匙拌勻；蒜蓉切太粗在下鑊後容易外焦。"},{"step_no":3,"old":"將蒜蓉調味料抹在雞翼上，醃 10 至 15 分鐘。","text":"將蒜蓉與調味料均勻抹在雞翼表面，放雪櫃醃10至15分鐘；下鑊前可輕撥走最易先焦的大粒蒜碎留於醃碟，免高溫燒苦。"},{"step_no":4,"old":"平底鑊加入食油1茶匙，中火放入雞翼。","text":"平底鑊下食油1茶匙以中火加熱，放入雞翼，皮厚較多一面朝下單層排開、切勿重疊。"},{"step_no":5,"old":"每面煎 4 至 5 分鐘，如表面太快焦可轉中小火。","text":"每面先煎約4至5分鐘至轉微金黃；若發現表面蒜碎開始轉深啡，立即調至中小火防止燒焦發苦。"},{"step_no":6,"old":"加蓋續煮，時間按雞翼大小調整；以探針量度最厚肉位，避開骨頭，達75°C並維持30秒。","text":"保持中小火加蓋續煮約4至6分鐘，利用鍋內微氣逼熟近骨肉位；以食物溫度計量度最厚肉位（避開骨頭），確認中心達75°C並維持至少30秒。"},{"step_no":7,"old":"開蓋煎至表面乾身金黃，即可上碟。","text":"全熟後打開鑊蓋轉回中火，每面快煎約30至60秒烘乾表面水汽並帶出金黃香脆皮面；最後可拌入早前撥出的蒜碎略兜熟上碟。"}],"old_fingerprint":"07edc04ff9e047b9853ef14d6dc2a40c2048cb923bb73334f9e4d5787f5d177d","new_fingerprint":"5729b0d643de2b9580198ed56b7599968ff8cb46f27151282a815ec4bbf8858f","old_guidance":{"version":1,"reviewed_on":"2026-11-13","review_method":"desk_review_not_test_cooked","source_fingerprint":"07edc04ff9e047b9853ef14d6dc2a40c2048cb923bb73334f9e4d5787f5d177d","cooking_tips":["蒜蓉黏在雞翼上容易先焦，表面太快變深色便減火，不靠大火催熟近骨肉。","150克是生雞翼連骨重量，探針避開骨頭量最厚肉位至75°C至少30秒才完成。"],"pairing_suggestions":["可配「清炒椰菜」及白飯；如要加湯，可選「海帶豆腐湯」，各道份量分開計。"],"references":[{"title":"食物安全中心：烹煮及翻熱","url":"https://www.cfs.gov.hk/tc_chi/trade_zone/safe_kitchen/Cooking_and_reheating.html"}]},"new_guidance":{"version":1,"reviewed_on":"2026-12-15","review_method":"desk_review_not_test_cooked","source_fingerprint":"5729b0d643de2b9580198ed56b7599968ff8cb46f27151282a815ec4bbf8858f","cooking_tips":["蒜蓉黏在雞皮上最怕全程大火乾煎：一見蒜粒開始變深啡便要減火，否則雞皮焦苦而近骨肉仍帶血水。","雞翼下鑊前必須用廚房紙徹底印乾，否則遇到熱油容易彈油且會先出水煮白，拖慢上色。","單靠開蓋乾煎往往難以逼熟雞翼骨縫；先兩面煎定形、加蓋中小火燜熟中心、最後開蓋烘乾表皮，較易兼顧熟度與香口。","如要前一晚先醃定雞翼，應放入有蓋容器置於雪櫃保鮮格下層冷藏，與即食水果或涼拌蔬菜分開擺放。"],"pairing_suggestions":["可配「清炒椰菜」及白飯；如要加湯，可選「海帶豆腐湯」，各道份量分開計。"],"references":[{"title":"食物安全中心：烹煮及翻熱","url":"https://www.cfs.gov.hk/tc_chi/trade_zone/safe_kitchen/Cooking_and_reheating.html"}]}},{"id":"c8307f45-9b0c-47e9-b540-67ba64c4a239","slug":"curry-chicken","name":"咖哩雞","method":"braised","old_description":"濃郁咖哩雞配薯仔，適合配飯。","new_description":"家常港式咖哩雞以洋蔥甜味配現成咖哩醬同煮雞件與薯仔，過程中以中細火讓薯仔釋出微澱粉勾自然濃稠度，毋須另加生粉勾芡亦好送飯。","step_changes":[{"step_no":1,"old":"雞肉切件，薯仔和洋蔥切件備用。","text":"雞肉150克切約一口大小均勻雞件（生肉刀具砧板分開），薯仔120克去皮切約2.5至3厘米滾刀塊，洋蔥80克切粗件；薯仔大小一致才能同時軟熟。"},{"step_no":2,"old":"燒熱鑊下油，先炒香洋蔥。","text":"炒鍋或深煲加入食油1茶匙，中火先炒洋蔥2至3分鐘至邊緣微軟呈半透明並帶甜香，減少生辛辣味。"},{"step_no":3,"old":"加入雞件略炒至表面轉色，再加入薯仔拌炒。","text":"轉中大火放入雞件略炒至表面轉白定形（未必全熟），隨即加入薯仔件一同翻炒約1分鐘裹油增香。"},{"step_no":4,"old":"加入咖哩醬炒勻，再倒入清水。","text":"調至細火加入咖哩醬1湯匙慢炒約30秒釋出香氣（勿用大火避免香料焦黑），隨即倒入清水180毫升拌勻並刮起鍋底洋蔥香料。"},{"step_no":5,"old":"蓋上以中火煮約 15 至 20 分鐘，至薯仔變腍、雞肉熟透。","text":"煮滾後加蓋轉中細火燜煮約15至20分鐘，途中輕攪1至2次防黏底，至薯仔用筷子可輕易刺穿、汁液微稠，並以溫度計確認最厚雞件中心達75°C維持至少30秒。"},{"step_no":6,"old":"試味後如選用鹽，可按需要加入最多1/8茶匙調味。","text":"試味後由於各品牌咖哩醬鹹度差距極大，按需要才加入選配鹽（最多1/8茶匙）；安排配菜時可先煮咖哩雞，最後剩5分鐘才另炒青菜上枱。"}],"old_fingerprint":"d95566067a4c31c6fec19dd83f39ac113a6d51dbdc9f487b5d0212fe345c92e6","new_fingerprint":"eed2dd1cf4503d72e2458e8e9b17a75b712de87825edbdcb04ed915fd1f06841","old_guidance":{"version":1,"reviewed_on":"2026-11-13","review_method":"desk_review_not_test_cooked","source_fingerprint":"d95566067a4c31c6fec19dd83f39ac113a6d51dbdc9f487b5d0212fe345c92e6","cooking_tips":["雞件表面轉色只是前段炒香，仍要在咖哩汁中繼續煮至中心熟透。","薯仔切成相若大小；先試煮好的咖哩汁再決定是否用選配鹽。"],"pairing_suggestions":["這道菜已有薯仔，可配「清炒芥蘭」；其他主食按整餐份量安排。"],"references":[]},"new_guidance":{"version":1,"reviewed_on":"2026-12-15","review_method":"desk_review_not_test_cooked","source_fingerprint":"eed2dd1cf4503d72e2458e8e9b17a75b712de87825edbdcb04ed915fd1f06841","cooking_tips":["落咖哩醬時要先收細火炒半分鐘出香即加水，若大火乾炒極易黏鍋焦底並帶出苦味。","薯仔在燜煮後段會釋放澱粉令咖哩汁變稠，記得在最後10分鐘刮一刮鍋底一兩次，最能避免糊底黏住醬汁。","市售港式黃咖哩醬、日系咖哩或泰式咖哩醬的鹹度與辣度相差很大，必須等煮好後先試汁再決定是否落選配鹽。","這道菜本身已含120克薯仔提供澱粉，配餐時可相應減少白飯份量，並配少油快炒葉菜（例如清炒芥蘭或蒜蓉生菜）平衡口感。"],"pairing_suggestions":["這道菜已有薯仔，可配「清炒芥蘭」；其他主食按整餐份量安排。"],"references":[{"title":"食物安全中心：烹煮及翻熱","url":"https://www.cfs.gov.hk/tc_chi/trade_zone/safe_kitchen/Cooking_and_reheating.html"}]}},{"id":"24a17129-1fb6-4168-9f0a-4239b45a1dcb","slug":"mapo-tofu","name":"麻婆豆腐","method":"braised","old_description":"麻婆豆腐香辣濃味，十分送飯。","new_description":"板豆腐或硬實豆腐先用清水短暫汆水去豆腥兼定形，再用豆瓣醬炒香豬肉碎後輕推燒煮並分步勾薄芡，減少碎爛、令辣香肉汁均勻掛在豆腐表面。","step_changes":[{"step_no":1,"old":"從全份75毫升煮食水中先取15毫升冷水拌勻1茶匙生粉；豆腐切約2厘米方塊，蒜頭切蓉。","text":"先從材料表75毫升煮食水中量取15毫升冷水，拌勻1茶匙生粉成生粉水靜置備用（餘下60毫升水用來燒豆腐）；豆腐200克切約2厘米方塊，蒜頭1瓣切蓉。"},{"step_no":2,"old":"另煲汆水用清水，不另加鹽，將豆腐汆約1分鐘後瀝乾；汆水倒去，不算入75毫升煮食水。","text":"另煲一鍋清水（不加鹽油，且不計入75毫升煮食水），微滾後放豆腐輕汆約1分鐘去豆腥並讓表面微收緊，撈起充分瀝乾、倒去汆水。"},{"step_no":3,"old":"鑊中加少量油，中火炒香蒜蓉和肉碎，炒至肉碎轉色。","text":"炒鍋加入食油1茶匙以中小火加熱，放入豬肉碎50克邊炒邊撥散至轉色，再下蒜蓉炒香；先炒散肉碎才不會結成硬肉團。"},{"step_no":4,"old":"加入豆瓣醬1湯匙及材料表的糖半茶匙，炒勻出香，避免燒焦。","text":"轉細火加入豆瓣醬1湯匙及糖半茶匙慢炒至釋出紅油與醬香，切勿大火乾炒以免豆瓣醬焦黑發苦。"},{"step_no":5,"old":"加入豆腐、餘下60毫升水及材料表的生抽1茶匙，輕推拌勻，不大力翻碎。","text":"倒入餘下60毫升水及生抽1茶匙推勻，加入瀝乾豆腐，全程只用鑊鏟背面沿鍋邊輕輕推拌，避免大力翻鏟壓碎。"},{"step_no":6,"old":"煮約4至5分鐘至豆腐熱透、肉碎全熟；不再為試味另加超出材料表的生抽。","text":"中小火煮約4至5分鐘讓豆腐熱透並使肉碎全熟；豆瓣醬與生抽已有足夠鹹味，先試湯汁，不再另外加超出材料表的生抽。"},{"step_no":7,"old":"預留生粉水再攪勻後慢慢加入，煮滾至薄芡，確認全鍋中心達75°C並維持至少30秒後上碟。","text":"把預留生粉水重新攪勻後轉小火分兩次沿鍋邊淋入，輕推煮滾至薄芡掛上豆腐，確認全鍋中心達75°C並維持至少30秒後上碟。"}],"old_fingerprint":"7b7f2f1c3d0ba8999a71a087507b7275e14c79108ab60f8bca9f938478ade1e5","new_fingerprint":"408909ac2f1d552767f64e8a48478697e2b27ade45ec7dbdaed8d87f530ffdec","old_guidance":{"version":1,"reviewed_on":"2026-11-13","review_method":"desk_review_not_test_cooked","source_fingerprint":"7b7f2f1c3d0ba8999a71a087507b7275e14c79108ab60f8bca9f938478ade1e5","cooking_tips":["豆腐下鑊後用輕推代替大力炒，肉碎先炒散並在醬汁中繼續煮熟。","豆瓣醬已有鹹味，調味依材料表總量；生粉先用預留水調開，不直接灑乾粉入熱汁。"],"pairing_suggestions":["可配「蒜蓉西蘭花」及白飯；如要加湯，可選「菠菜豆腐湯」，各道份量分開計。"],"references":[]},"new_guidance":{"version":1,"reviewed_on":"2026-12-15","review_method":"desk_review_not_test_cooked","source_fingerprint":"408909ac2f1d552767f64e8a48478697e2b27ade45ec7dbdaed8d87f530ffdec","cooking_tips":["切塊後先微滾短汆1分鐘再瀝乾，有助去掉豆腥氣及減少推煮時出水碎散；選偏實身的板豆腐比嫩滑豆腐更易保持完整方塊。","炒豆瓣醬一定要轉細火，見到醬汁散發醬香並令油色微紅即可落水，火力過猛幾十秒便會黏鍋變苦。","勾芡常見失手是生粉沉底沒再攪勻便一次倒入變成一坨粉漿；落鍋前須先拌勻並轉小火分兩次淋入輕推。","如果當週餐單同時編排蒸肉餅，購買豬肉碎時可按兩晚總用量買齊再即場分出50克這一小份冷凍保存。"],"pairing_suggestions":["可配「蒜蓉西蘭花」及白飯；如要加湯，可選「菠菜豆腐湯」，各道份量分開計。"],"references":[{"title":"食物安全中心：烹煮及翻熱","url":"https://www.cfs.gov.hk/tc_chi/trade_zone/safe_kitchen/Cooking_and_reheating.html"}]}},{"id":"952d14b9-33ff-44c9-84f0-7af3ada9350b","slug":"onion-chicken-steak-stir-fry","name":"洋蔥炒雞扒","method":"stir_fry","old_description":"洋蔥炒雞扒香甜惹味，材料簡單，適合平日晚餐。","new_description":"去骨雞腿肉切均勻件後先以豉油蠔油醃入味，採分段煎炒方式：先兩面煎香雞件盛起，原鑊炒軟洋蔥出甜再回鑊加水炆熟，保留雞腿嫩滑多汁。","step_changes":[{"step_no":1,"old":"雞扒切件，加入生抽、蠔油、糖和生粉拌勻，醃 10 分鐘。","text":"去骨雞腿肉160克抹乾，切成約3厘米相若大小的肉塊（較厚處輕劃平）；拌入生抽1湯匙、蠔油1茶匙、糖半茶匙及生粉1茶匙醃10分鐘。"},{"step_no":2,"old":"洋蔥切絲，蒜頭切蓉。","text":"洋蔥80克逆紋切粗絲（口感軟甜又不易炒糊），蒜頭1瓣切蓉；生熟刀具砧板分開。"},{"step_no":3,"old":"鑊中加入食油，中火煎雞扒件至表面金黃，先盛起。","text":"平底鑊下食油1湯匙中火加熱，先放雞件單層鋪開（避免疊起），煎約2至3分鐘至表面金黃定形即盛起；此時中心未必須全熟。"},{"step_no":4,"old":"原鑊加入蒜蓉和洋蔥，炒 2 分鐘至洋蔥軟身。","text":"利用原鑊餘油轉中火下蒜蓉及洋蔥絲炒約2至3分鐘，至洋蔥變軟轉半透明並散出焦糖甜香。"},{"step_no":5,"old":"雞扒回鑊，加入 30毫升水拌炒。","text":"將半熟雞件連醃碟內餘汁倒回鑊中，加入30毫升水拌勻，轉中細火翻炒或略蓋鍋煮約2至3分鐘至汁液微稠裹上雞件。"},{"step_no":6,"old":"雞扒完全熟透、洋蔥汁包住雞肉即可上碟。","text":"切開最大件雞塊或以溫度計量度中心達75°C並維持至少30秒（無粉紅生肉汁）即可盛碟；搭配青菜時可在雞件回鑊收汁期間另爐快炒葉菜。"}],"old_fingerprint":"919cc8722e8d567013f058b2c6582aee8c72fb1103805af5759b0f8105df6f46","new_fingerprint":"b73cbf365d092ce40e4b3db1a0105fd04edc98285ced19473cfa354db6ad82dc","old_guidance":{"version":1,"reviewed_on":"2026-11-13","review_method":"desk_review_not_test_cooked","source_fingerprint":"919cc8722e8d567013f058b2c6582aee8c72fb1103805af5759b0f8105df6f46","cooking_tips":["雞扒先煎香盛起，洋蔥炒軟後回鍋與30毫升水同煮，不能把前段金黃當成已熟。","醃料的生粉已拌在雞肉上，不另加一大份生粉水使洋蔥汁過厚。"],"pairing_suggestions":["可配「蒜蓉生菜」及白飯；如要加湯，可選「菠菜豆腐湯」，各道份量分開計。"],"references":[]},"new_guidance":{"version":1,"reviewed_on":"2026-12-15","review_method":"desk_review_not_test_cooked","source_fingerprint":"b73cbf365d092ce40e4b3db1a0105fd04edc98285ced19473cfa354db6ad82dc","cooking_tips":["帶醬汁的雞件若一次疊在一起落鑊，很容易變成水煮雞；單層煎定形微金黃先盛起，之後洋蔥才能炒出甜味而不吸滿生肉水。","洋蔥切約半厘米粗絲較合適：切太幼絲在回鑊加水煮汁時容易煮糊，粗絲仍能保有少許軟爽層次。","醃料中的1茶匙生粉與30毫升水合煮後已足以令醬汁掛面，切忌額外再開一大碗生粉水令汁身太漿糊。","若只能買到帶骨雞上脾肉，可自行去骨後按160克可食重切件，並注意各塊厚薄一致以確保熟度同步。"],"pairing_suggestions":["可配「蒜蓉生菜」及白飯；如要加湯，可選「菠菜豆腐湯」，各道份量分開計。"],"references":[{"title":"食物安全中心：烹煮及翻熱","url":"https://www.cfs.gov.hk/tc_chi/trade_zone/safe_kitchen/Cooking_and_reheating.html"}]}},{"id":"90d23ff8-7a4b-403b-b82b-35541302db7c","slug":"garlic-steamed-shrimp","name":"蒜蓉蒸蝦","method":"steamed","old_description":"蒜蓉蒸蝦鮮味十足，做法簡單。","new_description":"開背去腸後的鮮蝦或解凍海蝦鋪上蒜蓉調味，水滾後大火蒸6至8分鐘至剛剛熟透；並明確控制拌蒜與最後淋面合共只用選配1茶匙油的清爽做法。","step_changes":[{"step_no":1,"old":"蝦洗淨後開背去腸，用廚紙抹乾。","text":"蝦140克如用急凍蝦須先放雪櫃保鮮格解凍；剪去長鬚後沿蝦背開一刀剔淨蝦腸，洗淨並用廚房紙徹底抹乾水分，減少蒸後腥水積聚。"},{"step_no":2,"old":"蒜頭切碎，加入生抽1茶匙；如選用食油，可取部分拌勻，餘下留作淋面。","text":"蒜頭2瓣切幼蓉與生抽1茶匙拌勻；如選用食油1茶匙，可將全份油或半份油先拌入蒜蓉（餘下留作最後淋面），亦可取半份蒜用最細火炒香混入生蒜成簡易金銀蒜。"},{"step_no":3,"old":"將蝦排在碟上，均勻鋪上蒜蓉調味。","text":"用淺蒸碟把蝦單層平鋪排開、切勿疊高，將蒜蓉均勻填入開背蝦肉縫內，令蒜香更易透入。"},{"step_no":4,"old":"蒸鍋水滾後放入蝦，中火蒸 6 至 8 分鐘。","text":"蒸鍋水大滾後才放入，蓋好以中大火蒸約6至8分鐘；體型較小約5至6分鐘，大隻海蝦須延至7至8分鐘。"},{"step_no":5,"old":"按蝦隻大小調整時間，確認蝦肉完全熟透、呈不透明狀後取出。","text":"見蝦身蜷曲轉成明顯橙紅色、蝦肉呈全不透明緊實白色（沒有灰暗半透明生芯）即取出；切勿熟後繼續留鍋焗太久令肉質變嚡。"},{"step_no":6,"old":"如選用食油，可將留起的部分加熱後淋面；如選用蔥花，灑上即可。","text":"如保留了部分選配食油可加熱後連選配蔥花灑面（合共仍依1茶匙油上限）；配合同一餐滾菜湯時，可先煮好菜湯，最後6至8分鐘才落鍋蒸蝦以保鮮甜彈牙。"}],"old_fingerprint":"410e042b691e72dac7b46423addf5e11d34e16cf5fa41f21416456ada3c73200","new_fingerprint":"43a1ba60dc05ca84f9e34cde859fba1bc74a982619290afeaa0be2438e09a017","old_guidance":{"version":1,"reviewed_on":"2026-11-13","review_method":"desk_review_not_test_cooked","source_fingerprint":"410e042b691e72dac7b46423addf5e11d34e16cf5fa41f21416456ada3c73200","cooking_tips":["蝦開背後排開不重疊，蒜蓉調味鋪勻，按蝦的大小延長至中心熟透。","拌蒜及最後淋面的油合共仍是材料表總量，不在兩處各用一全份油。"],"pairing_suggestions":["可配「清炒菜心」及白飯；如要加湯，可選「海帶豆腐湯」，各道份量分開計。"],"references":[]},"new_guidance":{"version":1,"reviewed_on":"2026-12-15","review_method":"desk_review_not_test_cooked","source_fingerprint":"43a1ba60dc05ca84f9e34cde859fba1bc74a982619290afeaa0be2438e09a017","cooking_tips":["蝦背開深一點再吸乾表面水分，既容易一次挑清蝦腸，亦能把蒜蓉卡緊在蝦肉上而不被水蒸氣沖散滑走。","拌蒜與最後淋面合共仍是材料表的選配1茶匙油總量，切記不要在調蒜汁與淋熟油時各用一整茶匙。","蒸蝦最常見失手是蒸過龍或熄火後忘記拿出來，熱氣會將蝦肉越燜越縮水；確認熟透立即離火上碟口感最爽甜。","同餐如煮上湯娃娃菜等蔬菜湯，可先做好保溫，留最後6分鐘先蒸蝦，免得蝦放涼變硬。"],"pairing_suggestions":["可配「清炒菜心」及白飯；如要加湯，可選「海帶豆腐湯」，各道份量分開計。"],"references":[]}},{"id":"b5402590-4c59-41b6-9a2d-69ccabb3b991","slug":"stir-fried-choy-sum","name":"清炒菜心","method":"stir_fry","old_description":"菜心清炒至剛熟，菜味清甜，口感爽嫩。","new_description":"180克鮮菜心將較厚莖部斜切並與菜葉分開先後落鑊，用1茶匙油大火快炒並按需要點少許水氣逼熟菜梗，留住翠綠與清甜口感。","step_changes":[{"step_no":1,"old":"菜心洗淨切段，較粗的莖部可斜切，蒜頭切碎。","text":"菜心180克摘除過老根段及黃葉，洗淨後充分瀝乾；將較粗莖部與嫩葉切開分盤，特別粗硬的菜梗斜切或剖半以利同時熟透，蒜頭1瓣切碎。"},{"step_no":2,"old":"鑊中加入 1 茶匙食油，中火爆香蒜蓉。","text":"炒鑊加入食油1茶匙以中火燒暖，下蒜蓉炒約15至20秒至散出蒜香即可，切忌待蒜粒變深啡才落菜。"},{"step_no":3,"old":"先加入菜心莖部大火炒 1 分鐘。","text":"轉大火先加入菜心莖部快手翻炒約1分鐘至表面轉翠綠微透。"},{"step_no":4,"old":"再加入葉部快炒；如選用清水，可按需要分次加入，最多30毫升。","text":"加入菜葉一同大火兜炒；如鑊底過乾起焦煙，沿鑊邊分次點入少許選配清水（上限30毫升）借水氣燜熟厚莖，菜嫩有水便毋須加足。"},{"step_no":5,"old":"加入鹽1/8茶匙調味。","text":"臨起鍋前均勻灑入鹽1/8茶匙快炒10至15秒融化調味，避免過早放鹽把菜水迫出。"},{"step_no":6,"old":"炒至菜心剛熟仍翠綠即可上碟。","text":"見菜葉剛軟身、菜莖爽脆無生澀青草味即熄火盛起；如配合蒸肉餅或炆咖哩雞同食，留在主菜最後3分鐘先落鑊快炒上枱。"}],"old_fingerprint":"01611afe7ff17ae07850ca87dd0364cb0adb742f992538c178d0726188dfd946","new_fingerprint":"c0666bda6f0c890ab1d1c7dd5a91fec93080b185e91b26d84ac8b718e3fc45fd","old_guidance":{"version":1,"reviewed_on":"2026-11-13","review_method":"desk_review_not_test_cooked","source_fingerprint":"01611afe7ff17ae07850ca87dd0364cb0adb742f992538c178d0726188dfd946","cooking_tips":["較粗菜心莖先斜切，再先炒莖後落葉，避免以菜葉顏色代替莖部熟度。","選配水分次加來幫助煮梗，不必一次倒足30毫升把菜炒成浸菜。"],"pairing_suggestions":["可配「薑蔥豉油蒸豆腐（簡易版）」及白飯，把這道菜作蔬菜配搭；各道份量另按餐單安排。"],"references":[]},"new_guidance":{"version":1,"reviewed_on":"2026-12-15","review_method":"desk_review_not_test_cooked","source_fingerprint":"c0666bda6f0c890ab1d1c7dd5a91fec93080b185e91b26d84ac8b718e3fc45fd","cooking_tips":["菜心粗莖與薄葉熟度相差甚遠，先炒莖約1分鐘再放葉，可避免菜葉已黃爛而菜梗仍生硬。","青菜洗淨後至少在菜籃瀝水數分鐘才落鑊；若帶著大量冷水下鑊會立刻拖低油溫，令菜色發黑兼浸出滿碟水。","選配的30毫升水只是乾鑊時的分次補水上限，不代表每次都要全部倒下去；加太多會由快炒變成烚菜。","買回菜心後建議在採購首一兩日內優先煮食；若莖部極粗老，下刀前先撕走外層硬皮吃起來較爽甜。"],"pairing_suggestions":["可配「薑蔥豉油蒸豆腐（簡易版）」及白飯，把這道菜作蔬菜配搭；各道份量另按餐單安排。"],"references":[]}},{"id":"2aaec965-feb8-4b14-a62a-5633ab8ceb19","slug":"stir-fried-cabbage","name":"清炒椰菜","method":"stir_fry","old_description":"椰菜清炒至剛熟，清甜爽脆，適合作家常配菜。","new_description":"家常清炒椰菜手撕或切勻粗絲後徹底瀝乾，先爆蒜蓉再以大火快速兜炒逼出自然蔬菜甜味，鹽量恰當且少油爽口，耐放度高適合一週買菜中後段使用。","step_changes":[{"step_no":1,"old":"椰菜洗淨切粗絲，蒜頭切碎。","text":"椰菜180克切開或手撕成約2至3厘米寬粗絲／塊，若連中間較硬的白色菜脈可另斜片切薄令熟度一致；洗淨後務必充分甩乾或瀝水，蒜頭1瓣切碎。"},{"step_no":2,"old":"鑊中加入 1 茶匙食油，中火爆香蒜蓉。","text":"炒鑊加入食油1茶匙以中火預熱，放入蒜蓉爆香約15秒至微散香味。"},{"step_no":3,"old":"加入椰菜，大火翻炒 2 分鐘。","text":"轉大火加入椰菜快炒1至2分鐘，令菜葉均勻沾上薄油並開始邊緣轉微透帶甜。"},{"step_no":4,"old":"如鑊太乾，可按需要加入最多20毫升選配清水，繼續翻炒。","text":"如鍋內較乾，沿鑊邊少量加入選配清水（最多20毫升）略炒或半蓋鍋20秒迫軟厚菜脈；若已自然出水就不再補水。"},{"step_no":5,"old":"加入鹽1/8茶匙調味，快速拌勻。","text":"灑入鹽1/8茶匙迅速拌炒均勻約15秒，確保鹽分融化而不過早把水分逼出來。"},{"step_no":6,"old":"炒至椰菜剛熟仍爽口即可。","text":"試夾較厚菜梗呈微熟而仍保清脆爽甜即關火上碟；在一週買餸餐單裡比綠葉菜耐擺，可優先安排於第4至第7日才煮。"}],"old_fingerprint":"fb9c1eb5780030087b4e9f1dcb9b57d9af71683f1da60ea3a94365ecc53e6dee","new_fingerprint":"5449696eec8b7643a37d2a869cab1662bb80f6a6b33835c9741476d3793dc661","old_guidance":{"version":1,"reviewed_on":"2026-11-13","review_method":"desk_review_not_test_cooked","source_fingerprint":"fb9c1eb5780030087b4e9f1dcb9b57d9af71683f1da60ea3a94365ecc53e6dee","cooking_tips":["椰菜粗絲大小盡量一致，洗後瀝乾，入鑊後才不會一下變成一鍋水。","菜本身出水便不用再加全份選配水，炒至熟而仍爽口即可盛起。"],"pairing_suggestions":["可配「蒸水蛋」及白飯，把這道菜作蔬菜配搭；各道份量另按餐單安排。"],"references":[]},"new_guidance":{"version":1,"reviewed_on":"2026-12-15","review_method":"desk_review_not_test_cooked","source_fingerprint":"5449696eec8b7643a37d2a869cab1662bb80f6a6b33835c9741476d3793dc661","cooking_tips":["切椰菜時別忘了把最厚硬的白色主脈斜片切薄，否則葉片已經炒軟出甜，白梗部分依然硬口帶青味。","椰菜葉層間極易藏水，洗好不瀝乾就落鑊會拖垮鑊氣，令成品變得淡而水汪汪。","相比油麥菜或菠菜，原個或切封好的椰菜在雪櫃保鮮格放幾日仍較挺身，很適合放在五日或七日餐單的後段日子消耗。","想作簡易變化時，可配合蒸肉餅或煎雞翼這類較惹味主菜作清爽配菜，維持整餐少油平衡。"],"pairing_suggestions":["可配「蒸水蛋」及白飯，把這道菜作蔬菜配搭；各道份量另按餐單安排。"],"references":[]}},{"id":"30aaa4c4-48d3-4e2b-8d43-82e48087965b","slug":"poached-baby-napa","name":"上湯娃娃菜","method":"boiled","old_description":"以高湯煮至娃娃菜菜梗軟身，配蒜蓉及少量鹽調味，連湯上碟的家常蔬菜配菜。","new_description":"180克娃娃菜縱切半或條狀保留菜梗完整甜味，先用少量蒜蓉起鍋再倒雞湯煮滾，厚梗朝下加蓋煮至軟透，連清甜菜湯一同上碟，煮飯洗鑊亦更輕鬆。","step_changes":[{"step_no":1,"old":"娃娃菜洗淨後切半或切長條，蒜頭切碎。","text":"娃娃菜180克切去最底老根後縱切成四份長條（保留梗葉相連不易散開），掰洗菜葉根部夾縫的泥沙並瀝乾；蒜頭1瓣拍鬆切碎。"},{"step_no":2,"old":"鍋中加入食油，炒香蒜頭，再加入高湯150毫升煮滾。","text":"小湯鍋或深鑊加入食油1茶匙以中小火輕爆蒜頭約20秒至微微金香（不要炒燶免令湯變苦或浮黑粒），倒入雞湯150毫升大火煮滾。"},{"step_no":3,"old":"放入娃娃菜，菜梗較厚的位置向下。","text":"放入娃娃菜時將較粗厚的菜梗部分朝下浸入湯汁中，較薄菜葉留在上方藉蒸氣熟透。"},{"step_no":4,"old":"加蓋中火煮 3 至 4 分鐘至菜梗軟身。","text":"加蓋以中火煮約3至4分鐘，途中輕輕壓一壓菜身使各面浸熟，至菜梗用筷子能輕鬆刺入並轉半透明軟身。"},{"step_no":5,"old":"試味後按需要加入鹽約1/8茶匙。","text":"關火前先用湯匙試一試湯底鹹度：各款盒裝雞湯鹹度差異甚大，若本身夠鹹可減少甚至略過材料表的鹽1/8茶匙，不夠鹹才逐少加入。"},{"step_no":6,"old":"連湯上碟即可。","text":"連菜帶湯一同上深碟；與蒸蝦或蒸肉餅配搭一餐時，用小湯鍋煮上湯娃娃菜可錯開蒸鍋爐頭，亦無須同時爭用同一個大炒鑊。"}],"old_fingerprint":"8867e526e34bd04828f07a7a83a06238d87e6da0419f9bf924b61dd965190cf4","new_fingerprint":"06a8bc85825323a2a005d5cb715d431929c274d49dd6b61888fd1bc2f3225fe8","old_guidance":{"version":1,"reviewed_on":"2026-11-13","review_method":"desk_review_not_test_cooked","source_fingerprint":"8867e526e34bd04828f07a7a83a06238d87e6da0419f9bf924b61dd965190cf4","cooking_tips":["娃娃菜厚梗向下接觸湯汁，讓菜梗與較薄菜葉較接近同時煮軟。","先試煮好的湯再決定是否加鹽，盒裝雞湯的鹹度會因品牌而異。"],"pairing_suggestions":["可配「蒸水蛋」及白飯，把這道菜作蔬菜配搭；各道份量另按餐單安排。"],"references":[]},"new_guidance":{"version":1,"reviewed_on":"2026-12-15","review_method":"desk_review_not_test_cooked","source_fingerprint":"06a8bc85825323a2a005d5cb715d431929c274d49dd6b61888fd1bc2f3225fe8","cooking_tips":["入鍋擺位記得「梗向下、葉向上」：厚梗浸在滾雞湯裡受熱快，上面薄葉靠蒸氣燜熟，不會未煮軟菜梗就把菜葉煮爛。","不同品牌清雞湯的鈉含量差距頗大，加上娃娃菜煮熟會釋出甜味，一定要試過煮好的湯先決定是否補落1/8茶匙鹽。","爆香蒜蓉只須中小火輕兜出香即下雞湯；只要蒜蓉炒焦，整鍋清亮的上湯會變得濁黑帶苦。","若家中沒有現成雞湯，可臨時改用150毫升清水配合材料表蒜頭清煮，但無高湯鹹鮮底時須自行重新評估用鹽與調味。"],"pairing_suggestions":["可配「蒸水蛋」及白飯，把這道菜作蔬菜配搭；各道份量另按餐單安排。"],"references":[]}}]$batch1_patch$::jsonb);

DO $fix$
DECLARE
  rec record;
  step_item jsonb;
  rid uuid;
  n integer;
BEGIN
  IF (SELECT count(DISTINCT p->>'id') FROM flagship_batch1_patch) <> 10 THEN
    RAISE EXCEPTION 'Target patch count precondition changed';
  END IF;

  PERFORM id FROM public.recipes
  WHERE id IN (SELECT (p->>'id')::uuid FROM flagship_batch1_patch)
  ORDER BY id FOR UPDATE;

  PERFORM id FROM public.recipe_steps
  WHERE recipe_id IN (SELECT (p->>'id')::uuid FROM flagship_batch1_patch)
  ORDER BY id FOR UPDATE;

  PERFORM id FROM public.recipe_ingredients
  WHERE recipe_id IN (SELECT (p->>'id')::uuid FROM flagship_batch1_patch)
  ORDER BY id FOR UPDATE;

  CREATE TEMP TABLE batch1_protected ON COMMIT DROP AS
  SELECT
    r.id,
    to_jsonb(r) - ARRAY['description', 'source_data', 'updated_at'] AS protected_cols,
    r.source_data - 'editorial_guidance' AS protected_source
  FROM public.recipes r
  WHERE r.id IN (SELECT (p->>'id')::uuid FROM flagship_batch1_patch);

  IF (SELECT count(*) FROM batch1_protected) <> 10 THEN
    RAISE EXCEPTION 'Target recipes missing';
  END IF;

  -- Verify all preconditions across all 10 recipes before modifying any row.
  FOR rec IN SELECT p FROM flagship_batch1_patch LOOP
    rid := (rec.p->>'id')::uuid;

    IF NOT EXISTS (
      SELECT 1 FROM public.recipes r
      WHERE r.id = rid
        AND r.is_public = true
        AND r.slug = rec.p->>'slug'
        AND r.method = rec.p->>'method'
        AND r.description IS NOT DISTINCT FROM (rec.p->>'old_description')
        AND jsonb_typeof(r.source_data) = 'object'
        AND r.source_data->'editorial_guidance' = rec.p->'old_guidance'
        AND r.source_data->'editorial_guidance'->>'source_fingerprint' = rec.p->>'old_fingerprint'
    ) THEN
      RAISE EXCEPTION 'Recipe precondition changed: %', rec.p->>'slug';
    END IF;

    IF (SELECT count(*) FROM public.recipe_steps s WHERE s.recipe_id = rid) <> jsonb_array_length(rec.p->'step_changes') THEN
      RAISE EXCEPTION 'Step count precondition changed: %', rec.p->>'slug';
    END IF;

    FOR step_item IN SELECT value FROM jsonb_array_elements(rec.p->'step_changes') LOOP
      IF NOT EXISTS (
        SELECT 1 FROM public.recipe_steps s
        WHERE s.recipe_id = rid
          AND s.step_no = (step_item->>'step_no')::integer
          AND s.text = step_item->>'old'
      ) THEN
        RAISE EXCEPTION 'Step precondition changed: % step %', rec.p->>'slug', step_item->>'step_no';
      END IF;
    END LOOP;
  END LOOP;

  -- Apply deepened steps, descriptions, and updated editorial_guidance.
  FOR rec IN SELECT p FROM flagship_batch1_patch LOOP
    rid := (rec.p->>'id')::uuid;

    FOR step_item IN SELECT value FROM jsonb_array_elements(rec.p->'step_changes') LOOP
      UPDATE public.recipe_steps
      SET text = step_item->>'text'
      WHERE recipe_id = rid
        AND step_no = (step_item->>'step_no')::integer
        AND text = step_item->>'old';
      GET DIAGNOSTICS n = ROW_COUNT;
      IF n <> 1 THEN
        RAISE EXCEPTION 'Step update row count mismatch: %', rec.p->>'slug';
      END IF;
    END LOOP;

    UPDATE public.recipes
    SET
      description = rec.p->>'new_description',
      source_data = jsonb_set(
        source_data,
        '{editorial_guidance}',
        rec.p->'new_guidance',
        false
      )
    WHERE id = rid;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN
      RAISE EXCEPTION 'Recipe update row count mismatch: %', rec.p->>'slug';
    END IF;
  END LOOP;

  -- Post-update validation: protected fields, non-guidance source_data, and expected state.
  FOR rec IN SELECT p FROM flagship_batch1_patch LOOP
    rid := (rec.p->>'id')::uuid;
    IF NOT EXISTS (
      SELECT 1
      FROM public.recipes r
      JOIN batch1_protected b ON b.id = r.id
      WHERE r.id = rid
        AND r.description IS NOT DISTINCT FROM (rec.p->>'new_description')
        AND r.source_data->'editorial_guidance' = rec.p->'new_guidance'
        AND r.source_data->'editorial_guidance'->>'source_fingerprint' = rec.p->>'new_fingerprint'
        AND (to_jsonb(r) - ARRAY['description', 'source_data', 'updated_at']) = b.protected_cols
        AND (r.source_data - 'editorial_guidance') = b.protected_source
    ) THEN
      RAISE EXCEPTION 'Post-update validation failed: %', rec.p->>'slug';
    END IF;
  END LOOP;
END $fix$;
COMMIT;
