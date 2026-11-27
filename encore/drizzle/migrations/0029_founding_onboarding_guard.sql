GRANT EXECUTE ON FUNCTION public.encore_founding_public(),private.encore_founding_public() TO service_role;
DO $$ DECLARE s text; BEGIN SELECT pg_get_functiondef('private.encore_founding_action(text,jsonb)'::regprocedure) INTO s; s:=replace(s,'''submit'',true','''submit'',false'); EXECUTE s; END $$;
CREATE FUNCTION private.encore_founding_review_lock() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ BEGIN IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('approved','rejected') THEN PERFORM pg_advisory_xact_lock(7100100); END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_founding_review_lock() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER founding_review_lock BEFORE UPDATE ON public.artist_applications FOR EACH ROW EXECUTE FUNCTION private.encore_founding_review_lock();
CREATE TRIGGER founding_review_lock BEFORE UPDATE ON public.listing_claims FOR EACH ROW EXECUTE FUNCTION private.encore_founding_review_lock();
CREATE FUNCTION private.encore_founding_fee_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ BEGIN IF NEW.founding_artist_fee_percent IS NOT NULL AND (NEW.artist_fee_percent IS NULL OR NEW.founding_artist_fee_percent>=NEW.artist_fee_percent) THEN RAISE EXCEPTION 'Founding fee must be lower than standard artist fee'; END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_founding_fee_guard() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER founding_fee_guard BEFORE INSERT OR UPDATE ON public.pricing_policy FOR EACH ROW EXECUTE FUNCTION private.encore_founding_fee_guard();