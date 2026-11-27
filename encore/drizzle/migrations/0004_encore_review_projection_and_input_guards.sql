ALTER TABLE public.reviews ADD COLUMN artist_id uuid REFERENCES public.artists(id);
UPDATE public.reviews r SET artist_id=b.artist_id FROM public.bookings b WHERE b.id=r.booking_id;
CREATE FUNCTION public.encore_review_artist() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN SELECT artist_id INTO NEW.artist_id FROM public.bookings WHERE id=NEW.booking_id; RETURN NEW; END $$;
CREATE TRIGGER review_artist_projection BEFORE INSERT ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.encore_review_artist();
CREATE INDEX reviews_artist_idx ON public.reviews(artist_id,direction);
CREATE FUNCTION private.encore_validate_input(_action text,_data jsonb) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE k text; n numeric;
BEGIN
IF jsonb_typeof(_data)<>'object' THEN RAISE EXCEPTION 'Invalid request'; END IF;
IF _action IN ('request','gig') THEN
 IF (_data->>'guests')::int NOT BETWEEN 1 AND 10000 OR length(coalesce(_data->>'venue','')) NOT BETWEEN 1 AND 500 OR length(coalesce(_data->>'eventType','')) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Invalid event details'; END IF;
 IF _data->>'date' IS NULL OR (_data->>'date') !~ '^\d{4}-\d{2}-\d{2}$' THEN RAISE EXCEPTION 'Invalid event date'; END IF;
END IF;
IF _action='request' THEN
 IF _data->>'time' IS NULL OR _data->>'time' !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR length(coalesce(_data->>'notes',''))>4000 THEN RAISE EXCEPTION 'Invalid request details'; END IF;
 IF jsonb_typeof(_data->'addOns') IS DISTINCT FROM 'array' OR jsonb_array_length(_data->'addOns')>30 OR (SELECT count(*)<>count(DISTINCT value) FROM jsonb_array_elements(_data->'addOns')) THEN RAISE EXCEPTION 'Invalid add-ons'; END IF;
ELSIF _action='quote' THEN
 FOREACH k IN ARRAY ARRAY['artistRate','encoreFee','tax','travel'] LOOP n:=(_data->>k)::numeric; IF n IS NULL OR n<0 OR n>1000000 THEN RAISE EXCEPTION 'Invalid quote amount'; END IF; END LOOP;
 IF length(coalesce(_data->>'notes',''))>4000 THEN RAISE EXCEPTION 'Quote notes too long'; END IF;
ELSIF _action='gig' THEN
 IF length(coalesce(_data->>'title','')) NOT BETWEEN 1 AND 150 OR length(coalesce(_data->>'description','')) NOT BETWEEN 1 AND 4000 OR (_data->>'budget')::numeric NOT BETWEEN 0 AND 1000000 OR jsonb_typeof(_data->'categories') IS DISTINCT FROM 'array' OR jsonb_array_length(_data->'categories') NOT BETWEEN 1 AND 10 THEN RAISE EXCEPTION 'Invalid gig'; END IF;
ELSIF _action='bid' THEN
 IF length(coalesce(_data->>'message','')) NOT BETWEEN 1 AND 4000 OR (_data->>'amount')::numeric NOT BETWEEN 0 AND 1000000 THEN RAISE EXCEPTION 'Invalid bid'; END IF;
ELSIF _action='review' THEN
 IF length(coalesce(_data->>'body','')) NOT BETWEEN 1 AND 4000 OR (_data->>'rating')::int NOT BETWEEN 1 AND 5 THEN RAISE EXCEPTION 'Invalid review'; END IF;
 FOREACH k IN ARRAY ARRAY['quality','communication','value'] LOOP IF (_data->'categoryRatings'->>k) IS NULL OR (_data->'categoryRatings'->>k)::int NOT BETWEEN 1 AND 5 THEN RAISE EXCEPTION 'Invalid review categories'; END IF; END LOOP;
ELSIF _action='change' THEN
 IF length(coalesce(_data->>'reason','')) NOT BETWEEN 1 AND 4000 THEN RAISE EXCEPTION 'Invalid change request'; END IF;
END IF;
END $$;
REVOKE ALL ON FUNCTION private.encore_validate_input(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION private.encore_validate_input(text,jsonb) TO authenticated;
CREATE OR REPLACE FUNCTION public.encore_marketplace(_action text,_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,private AS $$ BEGIN PERFORM private.encore_validate_input(_action,_data); RETURN private.encore_marketplace(_action,_data); END $$;
