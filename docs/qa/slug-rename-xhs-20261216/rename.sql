-- REVIEW ARTIFACT ONLY. Not executed on Production.
-- Target: PrepMeal / hivnajhqqvaokthzhugx. Changes 28 -xhs slugs; updated_at trigger remains enabled.
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';
LOCK TABLE public.recipes IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE slug_rename_xhs_expected ON COMMIT DROP AS
SELECT * FROM jsonb_to_recordset($rename_payload$[{"id":"6d9a3e2d-31d9-4621-aef0-856038c1373b","name":"黑椒牛肉片","old_slug":"black-pepper-beef-xhs","new_slug":"black-pepper-beef","is_public":true},{"id":"b3d03435-db93-4196-bbdb-b93b73c14587","name":"涼拌木耳","old_slug":"cold-black-fungus-xhs","new_slug":"cold-black-fungus","is_public":true},{"id":"4bc7a1af-dce3-4ef5-9990-24d55a295d9c","name":"涼拌秋葵","old_slug":"cold-okra-xhs","new_slug":"cold-okra","is_public":true},{"id":"a9e4a872-b2b5-43b5-a267-538e9a798b62","name":"涼拌海帶絲","old_slug":"cold-seaweed-xhs","new_slug":"cold-seaweed","is_public":true},{"id":"52f80de1-87df-4e5d-9c12-184449419847","name":"涼拌番茄","old_slug":"cold-tomato-xhs","new_slug":"cold-tomato","is_public":true},{"id":"37560d69-a723-4bb3-91b4-0ded9a53eaac","name":"粟米蛋花湯","old_slug":"corn-egg-drop-soup-xhs","new_slug":"corn-egg-drop-soup","is_public":true},{"id":"7986fa4d-f3eb-4450-9e35-1f9a8ede379f","name":"節瓜鹹蛋湯","old_slug":"fuzzy-melon-salted-egg-soup-xhs","new_slug":"fuzzy-melon-salted-egg-soup","is_public":true},{"id":"feb53292-415f-4e28-ae83-2f21d6fcbddb","name":"蒜香雞胸","old_slug":"garlic-chicken-xhs","new_slug":"garlic-chicken","is_public":true},{"id":"34eabb40-e270-4f05-b2d1-2a045f4cd948","name":"蒜蓉金針菇","old_slug":"garlic-enoki-xhs","new_slug":"garlic-enoki","is_public":true},{"id":"13a6c777-fce5-4f8a-93d0-1dca46eb9caa","name":"蒜蓉娃娃菜","old_slug":"garlic-napa-xhs","new_slug":"garlic-napa","is_public":true},{"id":"68f1c838-ef2e-4b0b-8232-5df00bf84b81","name":"蒜蓉豆苗","old_slug":"garlic-pea-shoots-xhs","new_slug":"garlic-pea-shoots","is_public":true},{"id":"f7415cac-3de3-4217-8754-9fa36bfbb4ff","name":"蒜香蝦仁","old_slug":"garlic-shrimp-xhs","new_slug":"garlic-shrimp","is_public":true},{"id":"4b437b93-e3ec-4399-8f76-de6dac058eb7","name":"海帶豆腐湯","old_slug":"kelp-tofu-soup-xhs","new_slug":"kelp-tofu-soup","is_public":true},{"id":"5b4f8238-1df2-4521-878f-bb9ed73b19fa","name":"韓式泡菜豆腐湯","old_slug":"kimchi-tofu-soup-xhs","new_slug":"kimchi-tofu-soup","is_public":true},{"id":"9b57f597-db0f-4876-a085-d8c05f054ff7","name":"味噌豆腐湯","old_slug":"miso-tofu-soup-xhs","new_slug":"miso-tofu-soup","is_public":true},{"id":"86dd6cd9-46c7-431e-a671-5516b0558286","name":"蠔油生菜","old_slug":"oyster-lettuce-xhs","new_slug":"oyster-lettuce","is_public":true},{"id":"6570b737-3fbc-4670-956f-d0e52559fe11","name":"香煎雞胸（簡易版）","old_slug":"pan-fried-chicken-breast-xhs","new_slug":"pan-fried-chicken-breast","is_public":true},{"id":"eb7fb246-3225-4947-9710-a7f4cc47271d","name":"香煎杏鮑菇","old_slug":"pan-fried-king-oyster-xhs","new_slug":"pan-fried-king-oyster","is_public":true},{"id":"f6620034-a8ac-4cde-a116-c1ccfd3bfd15","name":"蔥花煎蛋","old_slug":"scallion-omelette-xhs","new_slug":"scallion-omelette","is_public":true},{"id":"bb378af9-9522-4588-b776-4bd3a9f246cc","name":"紫菜蛋花湯","old_slug":"seaweed-egg-drop-soup-xhs","new_slug":"seaweed-egg-drop-soup","is_public":true},{"id":"c5ba657e-15c2-4d48-9d33-bfc70ead04e9","name":"菠菜豆腐湯","old_slug":"spinach-tofu-soup-xhs","new_slug":"spinach-tofu-soup","is_public":true},{"id":"19ccf93b-df76-400a-b8a5-9fc4f9ccd25e","name":"清炒芥蘭","old_slug":"stir-fried-gai-lan-xhs","new_slug":"stir-fried-gai-lan","is_public":true},{"id":"083e9e5b-824b-4f63-acd9-7ac2fcdba8e2","name":"照燒雞粒","old_slug":"teriyaki-chicken-cubes-xhs","new_slug":"teriyaki-chicken-cubes","is_public":true},{"id":"03e3a194-18bc-41f3-bd5a-828e14114f09","name":"番茄蛋花湯","old_slug":"tomato-egg-soup-xhs","new_slug":"tomato-egg-soup","is_public":true},{"id":"116a305a-d4ad-48a8-8862-a5a467d0b914","name":"番茄魚片湯","old_slug":"tomato-fish-fillet-soup-xhs","new_slug":"tomato-fish-fillet-soup","is_public":true},{"id":"c09336c5-4868-4d6a-88e4-32313529d11d","name":"酸辣薯仔絲","old_slug":"vinegar-potato-xhs","new_slug":"vinegar-potato","is_public":true},{"id":"173c40bd-9160-4f28-a0bd-fce17bdb1058","name":"白蘿蔔牛肉湯","old_slug":"white-radish-beef-soup-xhs","new_slug":"white-radish-beef-soup","is_public":true},{"id":"8f02080a-b2a9-4700-b00b-d0f486ae0c29","name":"冬瓜蝦米湯","old_slug":"winter-melon-dried-shrimp-soup-xhs","new_slug":"winter-melon-dried-shrimp-soup","is_public":true}]$rename_payload$::jsonb)
AS p(id uuid, name text, old_slug text, new_slug text, is_public boolean);

DO $guards$
DECLARE old_count integer; new_count integer; affected integer;
BEGIN
  IF (SELECT count(*) FROM slug_rename_xhs_expected) <> 28
     OR (SELECT count(DISTINCT id) FROM slug_rename_xhs_expected) <> 28
     OR (SELECT count(DISTINCT old_slug) FROM slug_rename_xhs_expected) <> 28
     OR (SELECT count(DISTINCT new_slug) FROM slug_rename_xhs_expected) <> 28 THEN
    RAISE EXCEPTION 'Expected exactly 28 unique recipe IDs and old/new slugs';
  END IF;
  IF EXISTS (SELECT 1 FROM slug_rename_xhs_expected WHERE new_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR new_slug ~ '(prepmeal|batch|xhs)' OR old_slug = new_slug)
     OR EXISTS (SELECT 1 FROM slug_rename_xhs_expected a JOIN slug_rename_xhs_expected b ON a.new_slug=b.old_slug) THEN
    RAISE EXCEPTION 'Unsafe target slug or redirect chain';
  END IF;
  IF (SELECT count(*) FROM public.recipes r JOIN slug_rename_xhs_expected p ON r.id=p.id) <> 28
     OR EXISTS (SELECT 1 FROM public.recipes r JOIN slug_rename_xhs_expected p ON r.id=p.id
                WHERE r.is_public IS DISTINCT FROM true OR r.name IS DISTINCT FROM p.name) THEN
    RAISE EXCEPTION 'Recipe identity or visibility changed';
  END IF;
  IF EXISTS (SELECT 1 FROM public.recipes r JOIN slug_rename_xhs_expected p ON r.slug=p.new_slug WHERE r.id<>p.id) THEN
    RAISE EXCEPTION 'Target occupied by another recipe, including private rows';
  END IF;
  SELECT count(*) INTO old_count FROM public.recipes r JOIN slug_rename_xhs_expected p ON r.id=p.id AND r.slug=p.old_slug;
  SELECT count(*) INTO new_count FROM public.recipes r JOIN slug_rename_xhs_expected p ON r.id=p.id AND r.slug=p.new_slug;
  IF new_count=28 AND old_count=0 THEN
    RAISE NOTICE 'All 28 xhs recipe slugs already renamed; no changes';
    RETURN;
  END IF;
  IF old_count<>28 OR new_count<>0 THEN
    RAISE EXCEPTION 'Unexpected or partial rename state: old %, new %', old_count, new_count;
  END IF;

  CREATE TEMP TABLE slug_rename_xhs_before ON COMMIT DROP AS
    SELECT r.id, to_jsonb(r)-'slug'-'updated_at' AS unchanged
    FROM public.recipes r JOIN slug_rename_xhs_expected p ON r.id=p.id;
  UPDATE public.recipes r SET slug=p.new_slug
    FROM slug_rename_xhs_expected p WHERE r.id=p.id AND r.slug=p.old_slug;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected<>28 THEN RAISE EXCEPTION 'Expected 28 updated recipes, found %', affected; END IF;
  SELECT count(*) INTO new_count FROM slug_rename_xhs_expected p JOIN public.recipes r ON r.id=p.id AND r.slug=p.new_slug;
  IF new_count<>28 OR EXISTS (
       SELECT 1 FROM slug_rename_xhs_expected p
       LEFT JOIN public.recipes r ON r.id=p.id
       LEFT JOIN slug_rename_xhs_before b ON b.id=p.id
       WHERE r.id IS NULL OR b.id IS NULL OR r.slug IS DISTINCT FROM p.new_slug
          OR to_jsonb(r)-'slug'-'updated_at' IS DISTINCT FROM b.unchanged) THEN
    RAISE EXCEPTION 'Post-update validation failed; transaction must roll back';
  END IF;
END;
$guards$;
SELECT count(*) AS renamed_rows FROM public.recipes r JOIN slug_rename_xhs_expected p ON r.id=p.id AND r.slug=p.new_slug;
COMMIT;
