CREATE POLICY view_limits_service ON public.artist_view_limits FOR ALL TO service_role USING(true) WITH CHECK(true);
CREATE OR REPLACE FUNCTION private.encore_calendar_edit(_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE a public.artists; d date; rid uuid; BEGIN
SELECT * INTO a FROM public.artists WHERE user_id=auth.uid() FOR UPDATE;
IF a.id IS NULL OR NOT private.has_role(auth.uid(),'artist') OR (_data->>'endsOn')::date<(_data->>'startsOn')::date OR (_data->>'endsOn')::date>(_data->>'startsOn')::date+366 OR _data->>'state' NOT IN ('available','blocked') OR (_data->>'bufferMinutes')::int NOT BETWEEN 0 AND 1440 OR (_data->>'weekday')::int NOT BETWEEN 0 AND 6 THEN RAISE EXCEPTION 'Check artist calendar details'; END IF;
IF EXISTS(SELECT 1 FROM public.availability WHERE artist_id=a.id AND state='booked' AND starts_at<(((_data->>'endsOn')::date+1)::timestamp AT TIME ZONE 'America/Chicago') AND ends_at>((_data->>'startsOn')::date::timestamp AT TIME ZONE 'America/Chicago')) THEN RAISE EXCEPTION 'Calendar changes cannot overwrite reserved dates';END IF;
IF a.buffer_minutes<>(_data->>'bufferMinutes')::int AND EXISTS(SELECT 1 FROM public.bookings WHERE artist_id=a.id AND status NOT IN ('requested','quoted','completed','cancelled')) THEN RAISE EXCEPTION 'Buffer changes require no active reserved bookings';END IF;
UPDATE public.artists SET buffer_minutes=(_data->>'bufferMinutes')::int WHERE id=a.id;
IF _data->>'weekday' IS NOT NULL THEN INSERT INTO public.availability_rules(artist_id,weekday,starts_on,ends_on,state) VALUES(a.id,(_data->>'weekday')::int,(_data->>'startsOn')::date,(_data->>'endsOn')::date,_data->>'state') ON CONFLICT(artist_id,weekday) DO UPDATE SET starts_on=EXCLUDED.starts_on,ends_on=EXCLUDED.ends_on,state=EXCLUDED.state; END IF;
FOR d IN SELECT generate_series((_data->>'startsOn')::date,(_data->>'endsOn')::date,'1 day')::date LOOP
IF _data->>'weekday' IS NULL OR extract(dow FROM d)=(_data->>'weekday')::int THEN
DELETE FROM public.availability WHERE artist_id=a.id AND state<>'booked' AND starts_at=(d::timestamp AT TIME ZONE 'America/Chicago');
INSERT INTO public.availability(artist_id,starts_at,ends_at,state) VALUES(a.id,d::timestamp AT TIME ZONE 'America/Chicago',(d+1)::timestamp AT TIME ZONE 'America/Chicago',_data->>'state');END IF;END LOOP;
INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES(auth.uid(),'artist_calendar_updated','artist',a.id,_data);RETURN jsonb_build_object('id',a.id,'ok',true);END $$;
REVOKE ALL ON FUNCTION private.encore_calendar_edit(jsonb) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION private.encore_calendar_edit(jsonb) TO authenticated;
CREATE FUNCTION public.encore_calendar_edit(_data jsonb) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_calendar_edit(_data) $$;
REVOKE ALL ON FUNCTION public.encore_calendar_edit(jsonb) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.encore_calendar_edit(jsonb) TO authenticated;
DO $$ DECLARE s text;BEGIN
SELECT pg_get_functiondef('private.encore_phase_three(text,jsonb)'::regprocedure) INTO s;
s:=replace(s,'IF length(coalesce(_data->>''stageName'','''')) NOT BETWEEN 1 AND 100','IF length(coalesce(_data->>''stageName'','''')) NOT BETWEEN 1 AND 100');
s:=replace(s,'IF _data->>''path'' NOT LIKE u::text||''/%'' OR _data->>''kind''','IF NOT private.has_role(u,''artist'') OR _data->>''path'' NOT LIKE u::text||''/%'' OR _data->>''kind''');
s:=replace(s,' IF _data->>''decision''=''approved'' THEN
 SELECT * INTO a FROM public.artists WHERE user_id=app.user_id',' IF _data->>''decision''=''approved'' THEN
 IF NOT EXISTS(SELECT 1 FROM public.artist_documents WHERE user_id=app.user_id AND kind=''id'') OR NOT EXISTS(SELECT 1 FROM public.artist_documents WHERE user_id=app.user_id AND kind=''insurance'') THEN RAISE EXCEPTION ''ID and insurance required''; END IF;
 SELECT * INTO a FROM public.artists WHERE user_id=app.user_id');EXECUTE s;
SELECT pg_get_functiondef('private.encore_marketplace(text,jsonb)'::regprocedure) INTO s;s:=replace(s,'b.status<>''requested''','b.status NOT IN (''requested'',''quoted'')');EXECUTE s;
END $$;
CREATE FUNCTION private.encore_media_validate() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE item jsonb;BEGIN
FOR item IN SELECT * FROM jsonb_array_elements(NEW.media) LOOP IF item ? 'path' AND (item->>'path' NOT LIKE NEW.user_id::text||'/%' OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='encore-artist-media' AND name=item->>'path')) THEN RAISE EXCEPTION 'Approved media must exist and belong to artist';END IF;END LOOP;RETURN NEW;END $$;
REVOKE ALL ON FUNCTION private.encore_media_validate() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER artists_validate_uploaded_media BEFORE INSERT OR UPDATE OF media ON public.artists FOR EACH ROW EXECUTE FUNCTION private.encore_media_validate();
COMMENT ON COLUMN public.contract_signatures.ip_source IS 'cf-connecting-ip is captured only by an authenticated server function after the caller is validated; direct database signatures are unavailable provenance.';