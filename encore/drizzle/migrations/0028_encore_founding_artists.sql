ALTER TABLE public.pricing_policy ADD COLUMN founding_artist_fee_percent numeric CHECK (founding_artist_fee_percent BETWEEN 0 AND 100);
GRANT SELECT(founding_artist_fee_percent) ON public.pricing_policy TO anon,authenticated;
CREATE TABLE public.founding_invites(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),code text UNIQUE NOT NULL CHECK(code ~ '^[A-F0-9]{24}$'),created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,label text NOT NULL CHECK(length(label) BETWEEN 1 AND 100),max_uses integer NOT NULL CHECK(max_uses BETWEEN 1 AND 100),uses integer NOT NULL DEFAULT 0 CHECK(uses>=0 AND uses<=max_uses),active boolean NOT NULL DEFAULT true,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.founding_invites TO authenticated; GRANT ALL ON public.founding_invites TO service_role;
ALTER TABLE public.founding_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY founding_invites_read ON public.founding_invites FOR SELECT TO authenticated USING(created_by=auth.uid() OR public.has_role(auth.uid(),'ops'));
CREATE TABLE public.founding_applications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,application_id uuid REFERENCES public.artist_applications(id) ON DELETE CASCADE,claim_id uuid REFERENCES public.listing_claims(id) ON DELETE CASCADE,artist_id uuid REFERENCES public.artists(id),stage_name text NOT NULL CHECK(length(stage_name) BETWEEN 1 AND 100),category text NOT NULL CHECK(length(category) BETWEEN 1 AND 100),neighborhood text NOT NULL CHECK(length(neighborhood) BETWEEN 1 AND 100),links jsonb NOT NULL DEFAULT '[]' CHECK(jsonb_typeof(links)='array' AND jsonb_array_length(links)<=8 AND octet_length(links::text)<=16000),sample_url text NOT NULL CHECK(length(sample_url)<=2000),contact text NOT NULL CHECK(length(contact) BETWEEN 3 AND 255),invite_id uuid REFERENCES public.founding_invites(id),status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','waitlisted')),slot integer UNIQUE CHECK(slot BETWEEN 1 AND 100),approved_at timestamptz,fee_expires_at timestamptz,created_at timestamptz NOT NULL DEFAULT now(),CHECK((application_id IS NULL)<>(claim_id IS NULL)),CHECK((status='approved' AND slot IS NOT NULL AND approved_at IS NOT NULL AND artist_id IS NOT NULL) OR (status<>'approved' AND slot IS NULL)));
GRANT SELECT ON public.founding_applications TO authenticated; GRANT ALL ON public.founding_applications TO service_role;
ALTER TABLE public.founding_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY founding_applications_read ON public.founding_applications FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.has_role(auth.uid(),'ops'));
CREATE INDEX founding_queue_idx ON public.founding_applications(status,category,created_at);
CREATE FUNCTION private.encore_founding_public() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$ SELECT jsonb_build_object('filled',(SELECT count(*) FROM public.founding_applications WHERE slot IS NOT NULL),'remaining',100-(SELECT count(*) FROM public.founding_applications WHERE slot IS NOT NULL),'feePercent',(SELECT founding_artist_fee_percent FROM public.pricing_policy WHERE id=true),'artists',coalesce((SELECT jsonb_agg(jsonb_build_object('artistId',f.artist_id,'slot',f.slot)) FROM public.founding_applications f JOIN public.artists a ON a.id=f.artist_id WHERE f.slot IS NOT NULL AND a.published),'[]'::jsonb)) $$;
REVOKE ALL ON FUNCTION private.encore_founding_public() FROM PUBLIC; GRANT EXECUTE ON FUNCTION private.encore_founding_public() TO anon,authenticated;
CREATE FUNCTION public.encore_founding_public() RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_founding_public() $$;
REVOKE ALL ON FUNCTION public.encore_founding_public() FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.encore_founding_public() TO anon,authenticated;
CREATE FUNCTION private.encore_founding_notify() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$ DECLARE title_text text; BEGIN
IF TG_OP='UPDATE' AND OLD.status=NEW.status THEN RETURN NEW; END IF;
title_text:=CASE NEW.status WHEN 'approved' THEN 'Welcome, Founding Artist #'||NEW.slot WHEN 'waitlisted' THEN 'You are on the Founding Artists waitlist' WHEN 'rejected' THEN 'Founding Artist application reviewed' ELSE 'Founding Artist application received' END;
INSERT INTO public.notifications(user_id,title,body,kind,event_key,href) SELECT DISTINCT u,title_text,'Open Encore to review your recruitment update.','bookings','founding:'||NEW.id||':'||NEW.status,'/app/recruitment' FROM unnest(ARRAY[NEW.user_id]||ARRAY(SELECT user_id FROM public.user_roles WHERE role='ops')) u ON CONFLICT(user_id,event_key) WHERE event_key IS NOT NULL DO NOTHING;
RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_founding_notify() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER founding_notify AFTER INSERT OR UPDATE ON public.founding_applications FOR EACH ROW EXECUTE FUNCTION private.encore_founding_notify();
CREATE FUNCTION private.encore_founding_decision() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE f public.founding_applications; n integer; a uuid; BEGIN
IF NEW.status NOT IN ('approved','rejected') OR NEW.status=OLD.status THEN RETURN NEW; END IF;
PERFORM pg_advisory_xact_lock(7100100);
SELECT * INTO f FROM public.founding_applications WHERE (TG_TABLE_NAME='artist_applications' AND application_id=NEW.id) OR (TG_TABLE_NAME='listing_claims' AND claim_id=NEW.id) FOR UPDATE;
IF f.id IS NULL OR f.status='approved' THEN RETURN NEW; END IF;
IF NEW.status='rejected' THEN UPDATE public.founding_applications SET status='rejected' WHERE id=f.id; RETURN NEW; END IF;
SELECT id INTO a FROM public.artists WHERE user_id=NEW.user_id;
IF a IS NULL THEN RAISE EXCEPTION 'Verified listing required'; END IF;
SELECT s INTO n FROM generate_series(1,100) s WHERE NOT EXISTS(SELECT 1 FROM public.founding_applications WHERE slot=s) ORDER BY s LIMIT 1;
IF n IS NULL THEN UPDATE public.founding_applications SET status='waitlisted',artist_id=a WHERE id=f.id; RETURN NEW; END IF;
UPDATE public.founding_applications SET status='approved',artist_id=a,slot=n,approved_at=now(),fee_expires_at=now()+interval '12 months' WHERE id=f.id;
INSERT INTO public.founding_invites(code,created_by,label,max_uses) SELECT upper(substr(replace(gen_random_uuid()::text,'-',''),1,24)),f.user_id,'Founding Artist #'||n||' invitation '||s,1 FROM generate_series(1,3) s;
INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES(auth.uid(),'founding_slot_approved','founding_application',f.id,jsonb_build_object('slot',n));
RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_founding_decision() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER founding_application_decision AFTER UPDATE ON public.artist_applications FOR EACH ROW EXECUTE FUNCTION private.encore_founding_decision();
CREATE TRIGGER founding_claim_decision AFTER UPDATE ON public.listing_claims FOR EACH ROW EXECUTE FUNCTION private.encore_founding_decision();
CREATE FUNCTION private.encore_founding_action(_action text,_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE u uuid:=auth.uid(); ops boolean; f public.founding_applications; inv public.founding_invites; r jsonb; rid uuid; aid uuid; pct numeric; BEGIN
IF u IS NULL THEN RAISE EXCEPTION 'Sign in to continue'; END IF;
IF octet_length(_data::text)>24000 THEN RAISE EXCEPTION 'Application is too long'; END IF;
IF NOT (private.encore_take_limit('gigs',u::text)->>'allowed')::boolean THEN RAISE EXCEPTION 'Slow down. Please wait before saving more changes.'; END IF;
ops:=private.has_role(u,'ops');
IF _action='apply' THEN
IF NOT private.has_role(u,'artist') THEN RAISE EXCEPTION 'Use an artist account to apply'; END IF;
IF EXISTS(SELECT 1 FROM public.founding_applications WHERE user_id=u) THEN RAISE EXCEPTION 'Your application is already recorded'; END IF;
IF length(trim(coalesce(_data->>'stageName',''))) NOT BETWEEN 1 AND 100 OR length(trim(coalesce(_data->>'category',''))) NOT BETWEEN 1 AND 100 OR length(trim(coalesce(_data->>'neighborhood',''))) NOT BETWEEN 1 AND 100 OR length(coalesce(_data->>'contact','')) NOT BETWEEN 3 AND 255 OR jsonb_typeof(_data->'links')<>'array' OR jsonb_array_length(_data->'links')>8 OR coalesce(_data->>'sampleUrl','')!~'^https://' OR length(_data->>'sampleUrl')>2000 OR EXISTS(SELECT 1 FROM jsonb_array_elements_text(_data->'links') l WHERE l!~'^https://' OR length(l)>2000) THEN RAISE EXCEPTION 'Check your application details and HTTPS links'; END IF;
IF coalesce(_data->>'inviteCode','')<>'' THEN
SELECT * INTO inv FROM public.founding_invites WHERE code=upper(_data->>'inviteCode') FOR UPDATE;
IF inv.id IS NULL OR NOT inv.active OR inv.uses>=inv.max_uses OR inv.created_by=u THEN RAISE EXCEPTION 'Invite code is unavailable'; END IF;
UPDATE public.founding_invites SET uses=uses+1 WHERE id=inv.id;
END IF;
IF nullif(_data->>'artistId','') IS NOT NULL THEN
r:=private.encore_phase_three('claim',jsonb_build_object('artistId',_data->>'artistId','evidence',_data->>'evidence')); rid:=(r->>'id')::uuid; aid:=(_data->>'artistId')::uuid;
INSERT INTO public.founding_applications(user_id,claim_id,artist_id,stage_name,category,neighborhood,links,sample_url,contact,invite_id,status) VALUES(u,rid,aid,trim(_data->>'stageName'),trim(_data->>'category'),trim(_data->>'neighborhood'),_data->'links',_data->>'sampleUrl',_data->>'contact',inv.id,CASE WHEN (SELECT count(*) FROM public.founding_applications WHERE slot IS NOT NULL)>=100 THEN 'waitlisted' ELSE 'pending' END) RETURNING id INTO rid;
ELSE
r:=private.encore_finish_action('application',jsonb_build_object('stageName',trim(_data->>'stageName'),'category',trim(_data->>'category'),'neighborhood',trim(_data->>'neighborhood'),'bio','', 'travelRadius',0,'bufferMinutes',0,'media','[]'::jsonb,'packages','[]'::jsonb,'submit',true)); rid:=(r->>'id')::uuid;
INSERT INTO public.founding_applications(user_id,application_id,stage_name,category,neighborhood,links,sample_url,contact,invite_id,status) VALUES(u,rid,trim(_data->>'stageName'),trim(_data->>'category'),trim(_data->>'neighborhood'),_data->'links',_data->>'sampleUrl',_data->>'contact',inv.id,CASE WHEN (SELECT count(*) FROM public.founding_applications WHERE slot IS NOT NULL)>=100 THEN 'waitlisted' ELSE 'pending' END) RETURNING id INTO rid;
END IF;
ELSIF _action='decide' THEN
IF NOT ops THEN RAISE EXCEPTION 'Only ops may review applications'; END IF;
PERFORM pg_advisory_xact_lock(7100100);
SELECT * INTO f FROM public.founding_applications WHERE id=(_data->>'id')::uuid FOR UPDATE;
IF f.id IS NULL OR f.status NOT IN ('pending','waitlisted') OR _data->>'decision' NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Pending application required'; END IF;
r:=private.encore_phase_three(CASE WHEN f.claim_id IS NULL THEN 'application_decide' ELSE 'claim_decide' END,jsonb_build_object('id',coalesce(f.claim_id,f.application_id),'decision',_data->>'decision','notes',left(coalesce(_data->>'notes',''),4000))); rid:=f.id;
ELSIF _action='invite' THEN
IF NOT ops THEN RAISE EXCEPTION 'Only ops may create additional invites'; END IF;
IF length(trim(coalesce(_data->>'label',''))) NOT BETWEEN 1 AND 100 OR (_data->>'maxUses')::integer NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Check invite label and use limit'; END IF;
INSERT INTO public.founding_invites(code,created_by,label,max_uses) VALUES(upper(substr(replace(gen_random_uuid()::text,'-',''),1,24)),u,trim(_data->>'label'),(_data->>'maxUses')::integer) RETURNING id INTO rid;
ELSIF _action='invite_disable' THEN
IF NOT ops THEN RAISE EXCEPTION 'Only ops may disable invites'; END IF;
UPDATE public.founding_invites SET active=false WHERE id=(_data->>'id')::uuid RETURNING id INTO rid;
ELSIF _action='fee' THEN
IF NOT ops THEN RAISE EXCEPTION 'Only ops may set founding fees'; END IF;
pct:=(_data->>'percent')::numeric;
IF pct IS NOT NULL AND (pct<0 OR pct>=(SELECT artist_fee_percent FROM public.pricing_policy WHERE id=true)) THEN RAISE EXCEPTION 'Founding fee must be lower than the standard artist fee'; END IF;
UPDATE public.pricing_policy SET founding_artist_fee_percent=pct,updated_by=u,updated_at=now() WHERE id=true; rid:=u;
ELSE RAISE EXCEPTION 'Unknown recruitment action'; END IF;
INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES(u,'founding_'||_action,'founding_recruitment',rid,CASE WHEN _action='fee' THEN jsonb_build_object('percent',pct) ELSE '{}'::jsonb END);
RETURN jsonb_build_object('id',rid); END $$;
REVOKE ALL ON FUNCTION private.encore_founding_action(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION private.encore_founding_action(text,jsonb) TO authenticated;
CREATE FUNCTION public.encore_founding_action(_action text,_data jsonb) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_founding_action(_action,_data) $$;
REVOKE ALL ON FUNCTION public.encore_founding_action(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.encore_founding_action(text,jsonb) TO authenticated;
DO $$ DECLARE s text; BEGIN SELECT pg_get_functiondef('private.encore_profit_price()'::regprocedure) INTO s; s:=replace(s,'NEW.encore_fee:=CASE','IF p.founding_artist_fee_percent IS NOT NULL AND EXISTS(SELECT 1 FROM public.founding_applications WHERE artist_id=NEW.artist_id AND status=''approved'' AND fee_expires_at>now()) THEN pct:=least(pct,p.founding_artist_fee_percent); END IF; NEW.encore_fee:=CASE'); EXECUTE s; END $$;