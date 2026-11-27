ALTER POLICY availability_calendar ON public.availability USING (EXISTS (SELECT 1 FROM public.artists a WHERE a.id=artist_id AND (a.published OR a.user_id=auth.uid())) OR public.has_role(auth.uid(),'ops'));
ALTER POLICY availability_public ON public.availability USING (EXISTS (SELECT 1 FROM public.artists a WHERE a.id=artist_id AND a.published));
-- Calendar slots of published artists are public intentionally; booking identifiers are not.
REVOKE SELECT ON public.availability FROM anon, authenticated;
GRANT SELECT (id,artist_id,starts_at,ends_at,state) ON public.availability TO anon,authenticated;
REVOKE SELECT ON public.pricing_policy FROM anon,authenticated;
GRANT SELECT (id,fee_percent,flat_fee,tax_percent,attorney_fee,deposit_percent,travel_rule,cancellation,rider,liability,confirmed,updated_at) ON public.pricing_policy TO anon,authenticated;
-- Public estimates and contract terms are intentional; updater account IDs stay private.
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (display_name) ON public.profiles TO authenticated;
CREATE OR REPLACE FUNCTION private.encore_input_size_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ BEGIN IF octet_length(to_jsonb(NEW)::text)>262144 THEN RAISE EXCEPTION 'Input exceeds size limit'; END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_input_size_guard() FROM PUBLIC,anon,authenticated;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['profiles','gigs','bids','messages','reviews','artist_applications','journal_articles','booking_change_requests','disputes','dispute_evidence','listing_claims','contract_templates','contract_versions','notification_preferences'] LOOP EXECUTE format('CREATE TRIGGER encore_input_size_guard BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION private.encore_input_size_guard()',t); END LOOP; END $$;