BEGIN;
CREATE TEMP TABLE recipe_data_patch ON COMMIT DROP AS
SELECT value p FROM jsonb_array_elements($recipe_patch$[{"id":"34eabb40-e270-4f05-b2d1-2a045f4cd948","slug":"garlic-enoki-xhs","canonical_slug":null,"name":"蒜蓉金針菇","old_method":"steamed","new_method":"stir_fry","step_changes":[],"required_ingredients":[],"old_fingerprint":"c264898282ffa6438588baccac4df4934011446116ebf3126aa965623c178ce1","new_fingerprint":"e3615ddd9e0be5b3282719d0316205c67cc283747d8a0b84dc1bac15b26f9c70"},{"id":"46b73cec-0c16-4479-ba99-77780d7fe299","slug":"oyster-broccoli","canonical_slug":null,"name":"蠔油西蘭花","old_method":"stir_fry","new_method":"boiled","step_changes":[{"step_no":1,"old":"西蘭花切小朵，沖洗乾淨後瀝乾。","text":"西蘭花切小朵，沖洗乾淨後瀝乾；蒜頭切蓉備用。"},{"step_no":4,"old":"小鍋加入材料表全份蠔油、清水15毫升及全份食油，小火拌勻。","text":"小鍋加入材料表全份食油，小火爆香蒜蓉，再加入全份蠔油及清水15毫升拌勻。"}],"required_ingredients":[{"id":"244b5f26-cb2f-440f-88f9-3adcb7185a97","name":"蒜頭"}],"old_fingerprint":"fc88ce324d983e167a4f172a9338c8ea71fc1f2e9cfc667e7dd6b859b1f75a10","new_fingerprint":"46a9d3457b9ec02f2dae32c089d34ab77ab4ce28bc0c350d34bd4131eb3fb599"},{"id":"53530b41-1a27-41ec-8ead-cf87ae1aaa59","slug":"prepmeal-25-02-soboro-don","canonical_slug":"soboro-don","name":"日式雞肉碎三色丼","old_method":"stir_fry","new_method":"boiled","step_changes":[],"required_ingredients":[],"old_fingerprint":"671910dbb9a0e7f6167a1a0c88346bf902d3ade1aa3cb49f098244d118fc5de5","new_fingerprint":"866084157425995783eaacd9f19c184a4972feec02a8d11e4199f43529467d84"},{"id":"193c3b41-c1c3-4a26-a069-3285cfbe11a9","slug":"teriyaki-tofu-don","canonical_slug":null,"name":"照燒豆腐丼","old_method":"stir_fry","new_method":"fried","step_changes":[],"required_ingredients":[],"old_fingerprint":"51b9ac3431feb320162a8d6de8aa021ab6ee43d62bff8f25c1a7f9625eb2f5f7","new_fingerprint":"4e8473c054c44b4c5d9ffa6133cb554a33eee05f00805a73684b82c4ea308df9"},{"id":"63a5ab23-6828-44fc-9084-22a07b2d45d6","slug":"corn-fish-rice","canonical_slug":null,"name":"粟米魚柳飯","old_method":"stir_fry","new_method":"fried","step_changes":[],"required_ingredients":[],"old_fingerprint":"6546eb2b3bc497eb7b1d65b9031b7511528edc4482af9df7d67f61cf6d359151","new_fingerprint":"711d0cdbe65ecfaba8eaf4f950720744ecb270aa7e22057680e524e2857fe559"},{"id":"7d86b770-f8ab-4bde-b3fe-88624931fe84","slug":"white-sauce-seafood-rice","canonical_slug":null,"name":"白汁海鮮飯","old_method":"boiled","new_method":"boiled","step_changes":[{"step_no":6,"old":"小火煮 3 至 5 分鐘，直至白汁變濃、海鮮熟透。","text":"加入材料表的鹽 1/8 茶匙及黑胡椒 1/4 茶匙拌勻，小火煮 3 至 5 分鐘，直至白汁變濃、海鮮熟透。"}],"required_ingredients":[{"id":"92a6a27a-ad0b-4375-b166-935d7455c9ff","name":"鹽"},{"id":"c8ab2483-73dd-488c-b2ca-75ef594b0136","name":"黑胡椒"}],"old_fingerprint":"cb4f1d0fcd37d5a7e6b9d5fce732a4c53186ed7c6ef53a7c4aa672ca2a11980b","new_fingerprint":"c1ce58371dcd2c90ed2e7e28edf0524ee011a026e25dfa0dbf7f64dc645300d1"}]$recipe_patch$::jsonb);

DO $fix$
DECLARE
  rec record;
  step_item jsonb;
  ing_item jsonb;
  rid uuid;
  n integer;
BEGIN
  IF (SELECT count(DISTINCT p->>'id') FROM recipe_data_patch) <> 6 THEN
    RAISE EXCEPTION 'Target patch count precondition changed';
  END IF;

  PERFORM id FROM public.recipes
  WHERE id IN (SELECT (p->>'id')::uuid FROM recipe_data_patch)
  ORDER BY id FOR UPDATE;

  PERFORM id FROM public.recipe_steps
  WHERE recipe_id IN (SELECT (p->>'id')::uuid FROM recipe_data_patch)
  ORDER BY id FOR UPDATE;

  PERFORM id FROM public.recipe_ingredients
  WHERE recipe_id IN (SELECT (p->>'id')::uuid FROM recipe_data_patch)
  ORDER BY id FOR UPDATE;

  CREATE TEMP TABLE patch_protected ON COMMIT DROP AS
  SELECT
    r.id,
    to_jsonb(r) - ARRAY['method', 'source_data', 'updated_at'] AS protected_cols,
    r.source_data - 'editorial_guidance' AS protected_source,
    (r.source_data->'editorial_guidance') - 'source_fingerprint' AS protected_guidance
  FROM public.recipes r
  WHERE r.id IN (SELECT (p->>'id')::uuid FROM recipe_data_patch);

  IF (SELECT count(*) FROM patch_protected) <> 6 THEN
    RAISE EXCEPTION 'Target recipes missing';
  END IF;

  -- Verify all preconditions before writing any row.
  FOR rec IN SELECT p FROM recipe_data_patch LOOP
    rid := (rec.p->>'id')::uuid;

    IF NOT EXISTS (
      SELECT 1 FROM public.recipes r
      WHERE r.id = rid
        AND r.is_public = true
        AND r.slug = ANY(ARRAY[rec.p->>'slug', COALESCE(rec.p->>'canonical_slug', rec.p->>'slug')])
        AND r.method = rec.p->>'old_method'
        AND jsonb_typeof(r.source_data) = 'object'
        AND jsonb_typeof(r.source_data->'editorial_guidance') = 'object'
        AND r.source_data->'editorial_guidance'->>'source_fingerprint' = rec.p->>'old_fingerprint'
    ) THEN
      RAISE EXCEPTION 'Recipe precondition changed: %', rec.p->>'slug';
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

    FOR ing_item IN SELECT value FROM jsonb_array_elements(rec.p->'required_ingredients') LOOP
      IF NOT EXISTS (
        SELECT 1 FROM public.recipe_ingredients ri
        JOIN public.ingredients i ON i.id = ri.ingredient_id
        WHERE ri.recipe_id = rid
          AND i.id = (ing_item->>'id')::uuid
          AND i.name = ing_item->>'name'
          AND ri.is_optional = false
      ) THEN
        RAISE EXCEPTION 'Required ingredient precondition changed: % %', rec.p->>'slug', ing_item->>'name';
      END IF;
    END LOOP;
  END LOOP;

  -- Apply method, step text, and matching editorial_guidance.source_fingerprint updates.
  FOR rec IN SELECT p FROM recipe_data_patch LOOP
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
      method = rec.p->>'new_method',
      source_data = jsonb_set(
        source_data,
        '{editorial_guidance,source_fingerprint}',
        to_jsonb(rec.p->>'new_fingerprint'),
        false
      )
    WHERE id = rid;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN
      RAISE EXCEPTION 'Recipe update row count mismatch: %', rec.p->>'slug';
    END IF;
  END LOOP;

  -- Post-update validation: protected fields, non-fingerprint guidance, and expected state.
  FOR rec IN SELECT p FROM recipe_data_patch LOOP
    rid := (rec.p->>'id')::uuid;
    IF NOT EXISTS (
      SELECT 1
      FROM public.recipes r
      JOIN patch_protected b ON b.id = r.id
      WHERE r.id = rid
        AND r.method = rec.p->>'new_method'
        AND r.source_data->'editorial_guidance'->>'source_fingerprint' = rec.p->>'new_fingerprint'
        AND (to_jsonb(r) - ARRAY['method', 'source_data', 'updated_at']) = b.protected_cols
        AND (r.source_data - 'editorial_guidance') = b.protected_source
        AND ((r.source_data->'editorial_guidance') - 'source_fingerprint') = b.protected_guidance
    ) THEN
      RAISE EXCEPTION 'Post-update validation failed: %', rec.p->>'slug';
    END IF;
  END LOOP;
END $fix$;
COMMIT;
