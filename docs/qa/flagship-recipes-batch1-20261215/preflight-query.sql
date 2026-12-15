-- Read-only preflight check against production Supabase before approving Batch 1 apply.sql.
SELECT
  r.id,
  r.slug,
  r.name,
  r.method,
  r.is_public,
  r.description,
  r.source_data->'editorial_guidance'->>'source_fingerprint' AS editorial_fingerprint,
  r.source_data->'editorial_guidance' AS editorial_guidance,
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
        'quantity', trim_scale(ri.quantity),
        'unit', u.code,
        'note', ri.prep_note,
        'optional', ri.is_optional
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
  '1f18bcb4-3f67-4db7-b7be-2e56501952e4'::uuid,
  '221c4285-a059-4efe-b606-1604101236e2'::uuid,
  'af939a33-ebe9-4b4a-ae2d-07c46ba2331d'::uuid,
  'c8307f45-9b0c-47e9-b540-67ba64c4a239'::uuid,
  '24a17129-1fb6-4168-9f0a-4239b45a1dcb'::uuid,
  '952d14b9-33ff-44c9-84f0-7af3ada9350b'::uuid,
  '90d23ff8-7a4b-403b-b82b-35541302db7c'::uuid,
  'b5402590-4c59-41b6-9a2d-69ccabb3b991'::uuid,
  '2aaec965-feb8-4b14-a62a-5633ab8ceb19'::uuid,
  '30aaa4c4-48d3-4e2b-8d43-82e48087965b'::uuid
)
ORDER BY r.slug;
