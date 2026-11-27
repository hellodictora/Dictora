ALTER TABLE public.availability_rules ADD COLUMN state text NOT NULL DEFAULT 'available' CHECK(state IN ('available','blocked'));
ALTER TABLE public.availability ADD COLUMN booking_id uuid REFERENCES public.bookings(id);
ALTER TABLE public.bookings ADD COLUMN pricing_ready boolean NOT NULL DEFAULT false;
ALTER TABLE public.contract_signatures ADD COLUMN ip_source text NOT NULL DEFAULT 'unavailable';
ALTER TABLE public.contracts ADD COLUMN brief_lease_until timestamptz;
GRANT SELECT(fee_percent,flat_fee,tax_percent,deposit_percent,travel_rule,confirmed) ON public.pricing_policy TO anon;
CREATE POLICY pricing_public_read ON public.pricing_policy FOR SELECT TO anon USING(true);
CREATE POLICY evidence_participant_file_read ON storage.objects FOR SELECT TO authenticated USING(bucket_id='encore-private-documents' AND EXISTS(SELECT 1 FROM public.dispute_evidence e WHERE e.path=name));
CREATE POLICY media_orphan_delete ON storage.objects FOR DELETE TO authenticated USING(bucket_id='encore-artist-media' AND (storage.foldername(name))[1]=auth.uid()::text AND NOT EXISTS(SELECT 1 FROM public.artists a WHERE a.media @> jsonb_build_array(jsonb_build_object('path',name))) AND NOT EXISTS(SELECT 1 FROM public.artist_applications a WHERE a.payload->'media' @> jsonb_build_array(jsonb_build_object('path',name))));
CREATE POLICY document_orphan_delete ON storage.objects FOR DELETE TO authenticated USING(bucket_id='encore-private-documents' AND (storage.foldername(name))[1]=auth.uid()::text AND NOT EXISTS(SELECT 1 FROM public.artist_documents d WHERE d.path=name) AND NOT EXISTS(SELECT 1 FROM public.dispute_evidence e WHERE e.path=name));
DO $$ DECLARE s text; BEGIN
 SELECT pg_get_functiondef('private.encore_marketplace(text,jsonb)'::regprocedure) INTO s;
 s:=replace(s,'isclient:=private.has_role','PERFORM private.encore_validate_input(_action,_data); isclient:=private.has_role');
 s:=replace(s,' IF EXISTS(SELECT 1 FROM public.availability WHERE artist_id=a.id AND state IN (''blocked'',''booked'') AND starts_at<((_data->>''date'')::date+1)::timestamptz AND ends_at>(_data->>''date'')::date::timestamptz) THEN RAISE EXCEPTION ''Artist is unavailable on this date''; END IF;','');
 s:=replace(s,'  UPDATE public.bookings SET status=''accepted'' WHERE id=b.id;','  IF NOT b.pricing_ready THEN RAISE EXCEPTION ''Pricing policy pending; ask ops to configure rates and request a refreshed quote''; END IF; UPDATE public.bookings SET status=''accepted'' WHERE id=b.id;');
 s:=replace(s,' UPDATE public.bookings SET status=''quoted'' WHERE id=rid; UPDATE public.bookings SET status=''accepted''',' IF NOT (SELECT pricing_ready FROM public.bookings WHERE id=rid) THEN RAISE EXCEPTION ''Pricing policy pending''; END IF; UPDATE public.bookings SET status=''quoted'' WHERE id=rid; UPDATE public.bookings SET status=''accepted'''); EXECUTE s;
 SELECT pg_get_functiondef('private.encore_refresh_contract(uuid)'::regprocedure) INTO s;
 s:=replace(s,' OR EXISTS(SELECT 1 FROM public.contract_signatures WHERE contract_id=c.id)','');
 s:=replace(s,'SELECT version,body INTO tv,template FROM public.contract_templates ORDER BY version DESC','SELECT t.version,t.body INTO tv,template FROM public.contract_templates t ORDER BY t.version DESC'); EXECUTE s;
 SELECT pg_get_functiondef('private.encore_phase_three(text,jsonb)'::regprocedure) INTO s;
 s:=replace(s,'IF EXISTS(SELECT 1 FROM public.contract_signatures WHERE contract_id=c.id AND version=c.current_version) THEN RAISE EXCEPTION ''Signed version is immutable''; END IF;','IF EXISTS(SELECT 1 FROM public.bookings WHERE id=c.booking_id AND status NOT IN (''contract_pending'',''attorney_review'')) THEN RAISE EXCEPTION ''Final signed bookings are immutable''; END IF; IF _data->>''decision''<>''redline'' AND EXISTS(SELECT 1 FROM public.contract_signatures WHERE contract_id=c.id AND version=c.current_version) THEN RAISE EXCEPTION ''Use a new redline version to change partially signed terms''; END IF;');
 s:=replace(s,'left(coalesce(_data->>''ip'',''unavailable''),100)','''unavailable'''); EXECUTE s;
END $$;
CREATE FUNCTION private.encore_finish_action(_action text,_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$
DECLARE u uuid:=auth.uid(); a public.artists; g public.gigs; d public.bids; app public.artist_applications; item jsonb; tid uuid; rid uuid; ownpath text; BEGIN
IF u IS NULL THEN RAISE EXCEPTION 'Sign in required' USING ERRCODE='42501'; END IF;
IF _action='application' THEN
 IF NOT private.has_role(u,'artist') OR jsonb_typeof(_data)<>'object' OR length(coalesce(_data->>'stageName',''))>100 OR length(coalesce(_data->>'bio',''))>10000 OR jsonb_typeof(_data->'media') IS DISTINCT FROM 'array' OR jsonb_array_length(_data->'media')>20 OR jsonb_typeof(_data->'packages') IS DISTINCT FROM 'array' OR jsonb_array_length(_data->'packages')>20 THEN RAISE EXCEPTION 'Check profile details'; END IF;
 FOR item IN SELECT * FROM jsonb_array_elements(_data->'media') LOOP
 IF item->>'path' NOT LIKE u::text||'/%' OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='encore-artist-media' AND name=item->>'path') THEN RAISE EXCEPTION 'Upload your own photos first'; END IF; END LOOP;
 IF coalesce((_data->>'submit')::boolean,false) THEN
 IF length(trim(coalesce(_data->>'stageName','')))=0 OR length(trim(coalesce(_data->>'bio','')))<50 OR length(trim(coalesce(_data->>'neighborhood','')))=0 OR jsonb_array_length(_data->'media')=0 OR jsonb_array_length(_data->'packages')=0 OR NOT EXISTS(SELECT 1 FROM public.artist_documents WHERE user_id=u AND kind='id') OR NOT EXISTS(SELECT 1 FROM public.artist_documents WHERE user_id=u AND kind='insurance') THEN RAISE EXCEPTION 'Complete identity, biography, neighborhood, photos, packages, ID and insurance'; END IF;
 FOR item IN SELECT * FROM jsonb_array_elements(_data->'packages') LOOP IF length(trim(coalesce(item->>'name','')))=0 OR (item->>'price')::numeric NOT BETWEEN 0 AND 1000000 OR (item->>'duration')::numeric NOT BETWEEN 0.25 AND 72 THEN RAISE EXCEPTION 'Complete package details'; END IF; END LOOP; END IF;
 INSERT INTO public.artist_applications(user_id,payload,status) VALUES(u,_data,CASE WHEN coalesce((_data->>'submit')::boolean,false) THEN 'pending' ELSE 'draft' END) ON CONFLICT(user_id) DO UPDATE SET payload=EXCLUDED.payload,status=EXCLUDED.status,updated_at=now() RETURNING id INTO rid;
ELSIF _action='remove_document' THEN
 SELECT path INTO ownpath FROM public.artist_documents WHERE id=(_data->>'id')::uuid AND user_id=u FOR UPDATE;
 IF ownpath IS NULL OR EXISTS(SELECT 1 FROM public.artist_applications WHERE user_id=u AND status='pending') THEN RAISE EXCEPTION 'Only your draft documents can be removed'; END IF;
 DELETE FROM public.artist_documents WHERE id=(_data->>'id')::uuid;rid:=u;
ELSIF _action='file_inspect' THEN
 IF NOT private.has_role(u,'ops') OR (NOT EXISTS(SELECT 1 FROM public.artist_documents WHERE path=_data->>'path') AND NOT EXISTS(SELECT 1 FROM public.dispute_evidence WHERE path=_data->>'path')) THEN RAISE EXCEPTION 'Recorded file and ops access required'; END IF;rid:=u;
ELSIF _action='market_intervene' THEN
 IF NOT private.has_role(u,'ops') OR length(trim(coalesce(_data->>'notes','')))<5 OR _data->>'kind' NOT IN ('cancel','reassign','message') OR _data->>'entity' NOT IN ('gig','bid') THEN RAISE EXCEPTION 'Ops action and notes required' USING ERRCODE='42501'; END IF;
 SELECT * INTO g FROM public.gigs WHERE id=CASE WHEN _data->>'entity'='gig' THEN (_data->>'id')::uuid ELSE (SELECT gig_id FROM public.bids WHERE id=(_data->>'id')::uuid) END FOR UPDATE;
 IF g.id IS NULL THEN RAISE EXCEPTION 'Gig unavailable'; END IF;
 IF _data->>'entity'='bid' THEN
 SELECT * INTO d FROM public.bids WHERE id=(_data->>'id')::uuid FOR UPDATE;
 IF d.booking_id IS NOT NULL AND _data->>'kind'<>'message' THEN RAISE EXCEPTION 'Use booking actions for accepted bids'; END IF;
 IF _data->>'kind' IN ('cancel','reassign') THEN UPDATE public.bids SET status='declined' WHERE id=d.id; END IF;
 ELSE IF _data->>'kind'='cancel' THEN
 IF EXISTS(SELECT 1 FROM public.bids WHERE gig_id=g.id AND booking_id IS NOT NULL) THEN RAISE EXCEPTION 'Use booking actions for accepted gigs'; END IF;
 UPDATE public.gigs SET status='closed' WHERE id=g.id; UPDATE public.bids SET status='declined' WHERE gig_id=g.id AND status='submitted'; END IF; END IF;
 IF _data->>'kind'='reassign' THEN
 SELECT * INTO a FROM public.artists WHERE id=(_data->>'artistId')::uuid AND published AND user_id IS NOT NULL;
 IF a.id IS NULL OR g.status<>'open' OR a.user_id=g.client_id OR a.id=d.artist_id THEN RAISE EXCEPTION 'Open gig and different owned artist required'; END IF;
 INSERT INTO public.notifications(user_id,title,body) VALUES(a.user_id,'Encore replacement gig invitation',_data->>'notes'||' Submit your own bid. New client acceptance is required.');
 END IF;
 FOR tid IN SELECT id FROM public.message_threads WHERE CASE WHEN _data->>'entity'='bid' THEN bid_id=d.id ELSE gig_id=g.id END LOOP
 INSERT INTO public.thread_members(thread_id,user_id) VALUES(tid,u) ON CONFLICT DO NOTHING;
 INSERT INTO public.messages(thread_id,sender_id,body,client_token) VALUES(tid,u,_data->>'notes',gen_random_uuid()); END LOOP;
 INSERT INTO public.notifications(user_id,title,body) VALUES(g.client_id,'Encore ops gig update',_data->>'notes');rid:=(_data->>'id')::uuid;
ELSE RAISE EXCEPTION 'Unknown completion action'; END IF;
INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES(u,'phase3_'||_action,coalesce(_data->>'entity','phase3'),rid,_data-ARRAY['media','packages','bio']);RETURN jsonb_build_object('id',rid,'ok',true);END $$;
REVOKE ALL ON FUNCTION private.encore_finish_action(text,jsonb) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION private.encore_finish_action(text,jsonb) TO authenticated;
CREATE FUNCTION public.encore_finish_action(_action text,_data jsonb) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_finish_action(_action,_data) $$;
REVOKE ALL ON FUNCTION public.encore_finish_action(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.encore_finish_action(text,jsonb) TO authenticated;
CREATE FUNCTION private.encore_policy_price() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE p public.pricing_policy; travel numeric; BEGIN
IF TG_OP='UPDATE' AND OLD.status NOT IN ('requested','quoted') THEN RETURN NEW; END IF;
SELECT * INTO p FROM public.pricing_policy WHERE id=true;
travel:=CASE WHEN p.travel_rule ~ '^flat:[0-9]+(\.[0-9]{1,2})?$' THEN split_part(p.travel_rule,':',2)::numeric WHEN lower(p.travel_rule) IN ('none','included','no travel charge') THEN 0 ELSE NULL END;
NEW.encore_fee:=coalesce(round(NEW.artist_rate*p.fee_percent/100+p.flat_fee,2),0);NEW.travel:=coalesce(travel,0);NEW.tax:=coalesce(round((NEW.artist_rate+NEW.encore_fee+NEW.travel)*p.tax_percent/100,2),0);
NEW.attorney_fee:=coalesce(p.attorney_fee,0);
NEW.pricing_ready:=coalesce(p.confirmed AND p.fee_percent IS NOT NULL AND p.flat_fee IS NOT NULL AND p.tax_percent IS NOT NULL AND travel IS NOT NULL AND p.deposit_percent IS NOT NULL AND p.attorney_fee IS NOT NULL,false);
RETURN NEW;END $$;
REVOKE ALL ON FUNCTION private.encore_policy_price() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER booking_policy_price BEFORE INSERT OR UPDATE OF artist_rate,encore_fee,tax,travel,status ON public.bookings FOR EACH ROW EXECUTE FUNCTION private.encore_policy_price();
CREATE OR REPLACE FUNCTION private.encore_calendar_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE a public.artists; start_time timestamptz; end_time timestamptz; hours numeric; BEGIN
IF TG_OP='UPDATE' AND NEW.status='cancelled' AND OLD.status<>'cancelled' THEN DELETE FROM public.availability WHERE booking_id=NEW.id; RETURN NEW; END IF;
IF TG_OP='INSERT' OR (TG_OP='UPDATE' AND NEW.status='accepted' AND OLD.status<>'accepted') THEN
 SELECT * INTO a FROM public.artists WHERE id=NEW.artist_id FOR UPDATE;
 SELECT duration INTO hours FROM public.packages WHERE id=NEW.package_id;
 start_time:=NEW.event_date-a.buffer_minutes*interval '1 minute';end_time:=NEW.event_date+coalesce(hours,1)*interval '1 hour'+a.buffer_minutes*interval '1 minute';
 IF EXISTS(SELECT 1 FROM public.availability WHERE artist_id=a.id AND state IN ('blocked','booked') AND starts_at<end_time AND ends_at>start_time AND booking_id IS DISTINCT FROM NEW.id) THEN RAISE EXCEPTION 'Artist unavailable including package duration and buffer'; END IF;
 IF TG_OP='UPDATE' THEN INSERT INTO public.availability(artist_id,starts_at,ends_at,state,booking_id) VALUES(a.id,start_time,end_time,'booked',NEW.id); END IF;
END IF;RETURN NEW;END $$;
CREATE FUNCTION private.encore_availability_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ BEGIN
 PERFORM 1 FROM public.artists WHERE id=NEW.artist_id FOR UPDATE;
 IF NEW.state IN ('blocked','booked') AND EXISTS(SELECT 1 FROM public.availability WHERE artist_id=NEW.artist_id AND state='booked' AND id<>NEW.id AND starts_at<NEW.ends_at AND ends_at>NEW.starts_at) THEN RAISE EXCEPTION 'Calendar change conflicts with a reserved booking'; END IF;RETURN NEW;END $$;
REVOKE ALL ON FUNCTION private.encore_availability_guard() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER availability_reservation_guard BEFORE INSERT OR UPDATE ON public.availability FOR EACH ROW EXECUTE FUNCTION private.encore_availability_guard();
REVOKE EXECUTE ON FUNCTION public.encore_record_view(uuid) FROM anon,authenticated;
REVOKE EXECUTE ON FUNCTION private.encore_record_view(uuid) FROM anon,authenticated;
CREATE TABLE public.artist_view_limits(visitor_hash text NOT NULL,artist_id uuid NOT NULL REFERENCES public.artists(id),last_seen timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(visitor_hash,artist_id));
GRANT ALL ON public.artist_view_limits TO service_role;ALTER TABLE public.artist_view_limits ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION private.encore_record_view_throttled(_artist uuid,_visitor text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE changed integer;BEGIN
IF length(_visitor)<>64 OR NOT EXISTS(SELECT 1 FROM public.artists WHERE id=_artist AND published) THEN RETURN false; END IF;
INSERT INTO public.artist_view_limits(visitor_hash,artist_id) VALUES(_visitor,_artist) ON CONFLICT(visitor_hash,artist_id) DO UPDATE SET last_seen=now() WHERE artist_view_limits.last_seen<now()-interval '30 minutes';GET DIAGNOSTICS changed=ROW_COUNT;
IF changed=1 THEN INSERT INTO public.artist_metrics(artist_id,kind) VALUES(_artist,'view');END IF;RETURN changed=1;END $$;
REVOKE ALL ON FUNCTION private.encore_record_view_throttled(uuid,text) FROM PUBLIC,anon,authenticated;GRANT EXECUTE ON FUNCTION private.encore_record_view_throttled(uuid,text) TO service_role;
CREATE FUNCTION public.encore_record_view_throttled(_artist uuid,_visitor text) RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_record_view_throttled(_artist,_visitor) $$;
REVOKE ALL ON FUNCTION public.encore_record_view_throttled(uuid,text) FROM PUBLIC,anon,authenticated;GRANT EXECUTE ON FUNCTION public.encore_record_view_throttled(uuid,text) TO service_role;