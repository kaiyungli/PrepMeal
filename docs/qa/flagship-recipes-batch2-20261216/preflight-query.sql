-- Read-only preflight check against production Supabase before approving Batch 2 apply.sql.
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
  '201affc0-a59d-4012-9656-346d4a1d5fff'::uuid,
  '1007e867-9dc6-44ab-868e-46b297f4710b'::uuid,
  'abe99804-e55c-4db9-a2bf-a1c2eb78bc61'::uuid,
  '884c47af-bb79-435c-a4ec-21151721833a'::uuid,
  'a869d6e3-1079-4dd8-a519-eb601216421c'::uuid,
  '26e8f9ed-c5d9-4b24-930e-fc6045a11f5b'::uuid,
  '42cacc97-ca27-4bbf-8f30-9b284160e223'::uuid,
  '0679c8a0-b244-4426-967c-e61fb25fa6bd'::uuid,
  '4b437b93-e3ec-4399-8f76-de6dac058eb7'::uuid,
  'c5ba657e-15c2-4d48-9d33-bfc70ead04e9'::uuid
)
ORDER BY r.slug;
