-- Read-only preflight check against production Supabase before approving Batch 6 apply.sql.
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
  '03e3a194-18bc-41f3-bd5a-828e14114f09'::uuid,
  'a8c1c77b-b47e-4908-9908-c9ecb04ce1f0'::uuid,
  '7986fa4d-f3eb-4450-9e35-1f9a8ede379f'::uuid,
  'bb378af9-9522-4588-b776-4bd3a9f246cc'::uuid,
  'cac951ef-c704-4527-9477-56d5a09512ec'::uuid,
  'baa7c100-632b-4d95-8268-13ffcea570d5'::uuid,
  'fe923544-02da-4eba-a61e-436366cf0d59'::uuid,
  '66129a6f-9968-4737-b2ae-68c4b0dd3821'::uuid,
  '34e01988-7217-4251-b6ad-167648188e66'::uuid,
  'da2b2dba-09df-4bae-9b0c-0be8938be3e8'::uuid
)
ORDER BY r.slug;
