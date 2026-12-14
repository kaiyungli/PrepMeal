-- Read-only preflight check against production Supabase before approving apply.sql.
SELECT
  r.id,
  r.slug,
  r.name,
  r.method,
  r.is_public,
  r.source_data->'editorial_guidance'->>'source_fingerprint' AS editorial_fingerprint,
  (
    SELECT jsonb_agg(jsonb_build_object('step_no', s.step_no, 'text', s.text) ORDER BY s.step_no)
    FROM public.recipe_steps s
    WHERE s.recipe_id = r.id
  ) AS steps,
  (
    SELECT jsonb_agg(
      jsonb_build_object(
        'id', i.id,
        'name', i.name,
        'quantity', ri.quantity,
        'unit', u.code,
        'is_optional', ri.is_optional,
        'prep_note', ri.prep_note
      )
      ORDER BY i.id
    )
    FROM public.recipe_ingredients ri
    JOIN public.ingredients i ON i.id = ri.ingredient_id
    LEFT JOIN public.units u ON u.id = ri.unit_id
    WHERE ri.recipe_id = r.id
  ) AS ingredients
FROM public.recipes r
WHERE r.id IN (
  '34eabb40-e270-4f05-b2d1-2a045f4cd948'::uuid,
  '46b73cec-0c16-4479-ba99-77780d7fe299'::uuid,
  '53530b41-1a27-41ec-8ead-cf87ae1aaa59'::uuid,
  '193c3b41-c1c3-4a26-a069-3285cfbe11a9'::uuid,
  '63a5ab23-6828-44fc-9084-22a07b2d45d6'::uuid,
  '7d86b770-f8ab-4bde-b3fe-88624931fe84'::uuid,
  '238c2401-2eb8-43a4-9849-4c4623c97518'::uuid,
  'afc398ca-ac87-43d5-8ced-2fb3e1a48507'::uuid,
  '4355baeb-12b9-483b-9d61-696fcdb505ab'::uuid,
  '1d8364f5-5068-4bfc-992b-81abbfe7810a'::uuid,
  'a857763a-b6b6-4df6-9005-81d31a6ea592'::uuid
)
ORDER BY r.slug;
