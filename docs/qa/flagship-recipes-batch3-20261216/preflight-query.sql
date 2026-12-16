-- Read-only preflight check against production Supabase before approving Batch 3 apply.sql.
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
  '19ccf93b-df76-400a-b8a5-9fc4f9ccd25e'::uuid,
  '793ba258-c35b-4c26-a7cc-e08b64541dcf'::uuid,
  '13a6c777-fce5-4f8a-93d0-1dca46eb9caa'::uuid,
  '52f80de1-87df-4e5d-9c12-184449419847'::uuid,
  '8d7d22fe-8c9b-4511-a29b-19170cf6eb07'::uuid,
  '2efb4c55-8fd2-466a-9135-eadd27af16b7'::uuid,
  'ff2d0784-7319-443f-b455-15768b76df4d'::uuid,
  '0084b56c-e61d-46fb-9e5d-5482b3ca56e6'::uuid,
  '558fef74-be29-4855-bccb-93acc122c593'::uuid,
  'e383cfeb-cba5-46c0-a82d-4d9960433ad7'::uuid
)
ORDER BY r.slug;
