-- Read-only preflight check against production Supabase before approving Batch 4 apply.sql.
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
  'bb681471-3c7b-472d-936a-e834eac6bc1f'::uuid,
  'cfeeeff6-edcb-41f1-9fb1-8ae55a3bbf1d'::uuid,
  '0aeb44cd-f33f-4b3a-bc87-8a7581c026a6'::uuid,
  '68abae98-7609-4337-ab3b-4e4a6597bd76'::uuid,
  '0472b240-170b-4334-9d74-afb67a570ba2'::uuid,
  'aa83c327-b63c-4e3e-bcf5-1e99469c0ddf'::uuid,
  '68f1c838-ef2e-4b0b-8232-5df00bf84b81'::uuid,
  '2144aa30-8efd-4f60-8228-cff67b5556b6'::uuid,
  'b333f252-424a-40a3-a160-23c287de07f4'::uuid,
  'a0a9d821-8e2b-445f-9c0d-6e4dc7f3090b'::uuid
)
ORDER BY r.slug;
