-- Read-only preflight check against production Supabase before approving Batch 5 apply.sql.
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
  '709f465d-f8db-439f-a76b-1991283aa424'::uuid,
  '91132717-231d-4916-81ee-5e886b5ffd16'::uuid,
  '1b704d61-0ed8-4944-9588-07f0eccf8dfb'::uuid,
  '5ada5229-ef1e-4931-841b-436db62c8943'::uuid,
  '8719bd8b-6d94-46c1-ac4b-a072b7153382'::uuid,
  '7709749a-94ba-44fb-aba1-ca5ca4425d2d'::uuid,
  'e678f804-19ee-4aad-a3c5-d69dcae9827d'::uuid,
  '0d2911ac-2887-4ec8-a682-c8fa5d2a33f6'::uuid,
  '6eeaa50a-da2c-40d6-9545-103c274eba63'::uuid,
  '68c07822-4ff1-41fb-a225-735dea948702'::uuid
)
ORDER BY r.slug;
