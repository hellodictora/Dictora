CREATE FUNCTION private.encore_profit(_action text,_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$
DECLARE u uuid:=auth.uid(); e public.encore_events; b public.bookings; rid uuid; pids uuid[]; rentals uuid[]; item uuid; result jsonb; isops boolean; c public.encore_companies; target uuid; policy public.pricing_policy; BEGIN
IF u IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
PERFORM private.encore_require_legal();
IF octet_length(_data::text)>32000 OR jsonb_typeof(_data)<>'object' THEN RAISE EXCEPTION 'Invalid request'; END IF;
isops:=private.has_role(u,'ops');
IF NOT (private.encore_take_limit('gigs',u::text)->>'allowed')::boolean THEN RAISE EXCEPTION 'Slow down. Please wait before saving more changes.'; END IF;
IF _action='event_save' THEN
 IF NOT private.has_role(u,'client') THEN RAISE EXCEPTION 'Client access required'; END IF;
 pids:=ARRAY(SELECT jsonb_array_elements_text(_data->'packageIds')::uuid); rentals:=ARRAY(SELECT jsonb_array_elements_text(coalesce(_data->'rentalIds','[]'))::uuid);
 IF cardinality(pids) NOT BETWEEN 1 AND 20 OR cardinality(rentals)>20 OR (SELECT count(DISTINCT a.id) FROM public.packages p JOIN public.artists a ON a.id=p.artist_id WHERE p.id=ANY(pids) AND a.published AND a.user_id IS DISTINCT FROM u)<>cardinality(pids) THEN RAISE EXCEPTION 'Choose unique published artists and valid packages'; END IF;
 IF EXISTS(SELECT 1 FROM unnest(rentals) r WHERE NOT EXISTS(SELECT 1 FROM public.encore_partners WHERE id=r AND kind='rental' AND published)) THEN RAISE EXCEPTION 'Rental unavailable'; END IF;
 IF length(coalesce(_data->>'name','')) NOT BETWEEN 1 AND 100 OR length(coalesce(_data->>'venue','')) NOT BETWEEN 1 AND 500 OR length(coalesce(_data->>'preferences',''))>4000 OR (_data->>'date')::date<current_date OR (_data->>'guests')::int NOT BETWEEN 1 AND 10000 THEN RAISE EXCEPTION 'Invalid event details'; END IF;
 IF nullif(_data->>'companyId','') IS NOT NULL AND NOT private.encore_company_member((_data->>'companyId')::uuid,u) THEN RAISE EXCEPTION 'Company access required'; END IF;
 SELECT id INTO target FROM public.encore_partners WHERE code=upper(nullif(_data->>'referralCode','')) AND published AND kind<>'rental';
 IF nullif(_data->>'referralCode','') IS NOT NULL AND target IS NULL THEN RAISE EXCEPTION 'Referral code unavailable'; END IF;
 rid:=nullif(_data->>'id','')::uuid;
 IF rid IS NOT NULL THEN SELECT * INTO e FROM public.encore_events WHERE id=rid FOR UPDATE; IF NOT FOUND OR e.client_id<>u OR e.status<>'draft' THEN RAISE EXCEPTION 'Editable event required'; END IF;
 UPDATE public.encore_events SET name=_data->>'name',event_date=(_data->>'date')::date,event_time=_data->>'time',venue=_data->>'venue',guests=(_data->>'guests')::int,preferences=coalesce(_data->>'preferences',''),company_id=nullif(_data->>'companyId','')::uuid,insurance_requested=coalesce((_data->>'insurance')::boolean,false),referral_id=target,rental_ids=rentals WHERE id=rid;
 DELETE FROM public.encore_event_lines WHERE event_id=rid;
 ELSE INSERT INTO public.encore_events(client_id,name,event_date,event_time,venue,guests,preferences,company_id,insurance_requested,referral_id,rental_ids) VALUES(u,_data->>'name',(_data->>'date')::date,_data->>'time',_data->>'venue',(_data->>'guests')::int,coalesce(_data->>'preferences',''),nullif(_data->>'companyId','')::uuid,coalesce((_data->>'insurance')::boolean,false),target,rentals) RETURNING id INTO rid; END IF;
 INSERT INTO public.encore_event_lines(event_id,package_id) SELECT rid,unnest(pids);
ELSIF _action='event_request' THEN
 SELECT * INTO e FROM public.encore_events WHERE id=(_data->>'id')::uuid FOR UPDATE;
 IF NOT FOUND OR e.client_id<>u THEN RAISE EXCEPTION 'Event owner required'; END IF; rid:=e.id;
 IF e.status='requested' THEN RETURN jsonb_build_object('id',rid); END IF;
 IF NOT EXISTS(SELECT 1 FROM public.encore_event_lines WHERE event_id=e.id) THEN RAISE EXCEPTION 'Add artists first'; END IF;
 FOR item IN SELECT package_id FROM public.encore_event_lines WHERE event_id=e.id LOOP
 IF NOT EXISTS(SELECT 1 FROM public.packages p JOIN public.artists a ON a.id=p.artist_id WHERE p.id=item AND a.published) THEN RAISE EXCEPTION 'Artist unavailable'; END IF;
 result:=public.encore_marketplace('request',jsonb_build_object('packageId',item,'eventType',e.name,'date',e.event_date::text,'time',e.event_time,'venue',e.venue,'guests',e.guests,'notes',e.preferences,'addOns','[]'::jsonb));
 UPDATE public.bookings SET event_id=e.id WHERE id=(result->>'id')::uuid;
 UPDATE public.encore_event_lines SET booking_id=(result->>'id')::uuid WHERE event_id=e.id AND package_id=item;
 END LOOP;
 UPDATE public.encore_events SET status='requested',request_token=(_data->>'token')::uuid WHERE id=e.id;
ELSIF _action='book_again' THEN
 SELECT * INTO b FROM public.bookings WHERE id=(_data->>'bookingId')::uuid;
 IF NOT FOUND OR b.client_id<>u OR b.status NOT IN ('completed','cancelled') OR b.package_id IS NULL THEN RAISE EXCEPTION 'Past client booking required'; END IF;
 INSERT INTO public.encore_events(client_id,name,event_date,event_time,venue,guests,preferences) VALUES(u,b.event_type,(current_date+interval '1 year')::date,CASE WHEN b.event_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN b.event_time ELSE '18:00' END,b.venue,greatest(b.guests,1),b.notes) RETURNING id INTO rid;
 INSERT INTO public.encore_event_lines(event_id,package_id) VALUES(rid,b.package_id);
ELSIF _action='bundle_save' THEN
 IF NOT isops THEN RAISE EXCEPTION 'Ops access required'; END IF;
 pids:=ARRAY(SELECT jsonb_array_elements_text(_data->'packageIds')::uuid);
 IF cardinality(pids) NOT BETWEEN 2 AND 20 OR (SELECT count(DISTINCT a.id) FROM public.packages p JOIN public.artists a ON a.id=p.artist_id WHERE p.id=ANY(pids) AND a.published)<>cardinality(pids) THEN RAISE EXCEPTION 'Choose 2–20 distinct catalog artists'; END IF;
 INSERT INTO public.encore_bundles(name,description,package_ids,published) VALUES(_data->>'name',coalesce(_data->>'description',''),pids,coalesce((_data->>'published')::boolean,false)) RETURNING id INTO rid;
ELSIF _action='bundle_publish' THEN
 IF NOT isops THEN RAISE EXCEPTION 'Ops access required'; END IF;
 SELECT package_ids INTO pids FROM public.encore_bundles WHERE id=(_data->>'id')::uuid;
 IF pids IS NULL OR (SELECT count(DISTINCT a.id) FROM public.packages p JOIN public.artists a ON a.id=p.artist_id WHERE p.id=ANY(pids) AND a.published)<>cardinality(pids) THEN RAISE EXCEPTION 'Bundle artists unavailable'; END IF;
 UPDATE public.encore_bundles SET published=(_data->>'published')::boolean WHERE id=(_data->>'id')::uuid RETURNING id INTO rid;
ELSIF _action='interest' THEN
 IF (_data->>'plan'='Artist Pro' AND NOT private.has_role(u,'artist')) OR (_data->>'plan'<>'Artist Pro' AND NOT private.has_role(u,'client')) THEN RAISE EXCEPTION 'Plan does not match your role'; END IF;
 INSERT INTO public.encore_plan_interest(user_id,plan) VALUES(u,_data->>'plan') ON CONFLICT DO NOTHING;
ELSIF _action='company_create' THEN
 IF NOT private.has_role(u,'client') THEN RAISE EXCEPTION 'Client access required'; END IF;
 INSERT INTO public.encore_companies(owner_id,name) VALUES(u,_data->>'name') RETURNING id INTO rid;
 INSERT INTO public.encore_company_members(company_id,user_id) VALUES(rid,u);
ELSIF _action='company_member' THEN
 SELECT * INTO c FROM public.encore_companies WHERE id=(_data->>'id')::uuid;
 IF NOT FOUND OR c.owner_id<>u THEN RAISE EXCEPTION 'Company owner required'; END IF;
 target:=(_data->>'userId')::uuid;
 IF NOT private.has_role(target,'client') THEN RAISE EXCEPTION 'Invite an existing Encore client'; END IF;
 INSERT INTO public.encore_company_members(company_id,user_id) VALUES(c.id,target) ON CONFLICT DO NOTHING;
 INSERT INTO public.notifications(user_id,title,body,kind,href,event_key) VALUES(target,'Company workspace invitation','Your company workspace is available in Encore.','booking','/app/profit','company:'||c.id||':'||target) ON CONFLICT DO NOTHING;
ELSIF _action='company_approve' THEN
 IF NOT isops THEN RAISE EXCEPTION 'Ops access required'; END IF;
 UPDATE public.encore_companies SET net30_approved=(_data->>'approved')::boolean WHERE id=(_data->>'id')::uuid RETURNING id INTO rid;
ELSIF _action='partner_save' THEN
 IF NOT isops THEN RAISE EXCEPTION 'Ops access required'; END IF;
 INSERT INTO public.encore_partners(name,kind,code,payout_percent,listing,price,published) VALUES(_data->>'name',_data->>'kind',nullif(upper(_data->>'code'),''),(_data->>'payoutPercent')::numeric,coalesce(_data->>'listing',''),(_data->>'price')::numeric,coalesce((_data->>'published')::boolean,false)) RETURNING id INTO rid;
ELSIF _action='profit_policy' THEN
 IF NOT isops THEN RAISE EXCEPTION 'Ops access required'; END IF;
 IF _data->>'attorneyBilling'='collect_remit' AND NOT coalesce((_data->>'counselConfirmed')::boolean,false) THEN RAISE EXCEPTION 'Confirm structure with counsel before enabling legal collection/remittance'; END IF;
 INSERT INTO public.pricing_policy(id) VALUES(true) ON CONFLICT DO NOTHING;
 UPDATE public.pricing_policy SET client_service_percent=(_data->>'clientServicePercent')::numeric,artist_fee_percent=(_data->>'artistFeePercent')::numeric,pro_artist_fee_percent=(_data->>'proArtistFeePercent')::numeric,instant_payout_percent=(_data->>'instantPayoutPercent')::numeric,minimum_fee=(_data->>'minimumFee')::numeric,processing_percent=(_data->>'processingPercent')::numeric,processing_flat=(_data->>'processingFlat')::numeric,profit_enabled=coalesce((_data->>'enabled')::boolean,false),attorney_billing=_data->>'attorneyBilling',counsel_confirmed=coalesce((_data->>'counselConfirmed')::boolean,false),updated_by=u,updated_at=now() WHERE id=true;
ELSIF _action='reminder' THEN
 SELECT * INTO b FROM public.bookings WHERE id=(_data->>'bookingId')::uuid;
 IF NOT FOUND OR b.client_id<>u OR b.status<>'completed' THEN RAISE EXCEPTION 'Completed client booking required'; END IF;
 INSERT INTO public.encore_reminders(user_id,booking_id,next_on,enabled) VALUES(u,b.id,greatest(current_date+1,(b.event_date+interval '1 year')::date),(_data->>'enabled')::boolean) ON CONFLICT(user_id,booking_id) DO UPDATE SET enabled=excluded.enabled;
ELSE RAISE EXCEPTION 'Unknown action'; END IF;
INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id) VALUES(u,'profit_'||_action,'profit',rid);
RETURN jsonb_build_object('id',rid,'ok',true); END $$;
REVOKE ALL ON FUNCTION private.encore_profit(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION private.encore_profit(text,jsonb) TO authenticated;
CREATE FUNCTION public.encore_profit(_action text,_data jsonb) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_profit(_action,_data) $$;
REVOKE ALL ON FUNCTION public.encore_profit(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.encore_profit(text,jsonb) TO authenticated;
CREATE FUNCTION private.encore_profit_price() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE p public.pricing_policy; pct numeric; BEGIN
 IF TG_OP='UPDATE' AND OLD.status NOT IN ('requested','quoted') THEN NEW.artist_service_fee:=OLD.artist_service_fee;NEW.artist_net_payout:=OLD.artist_net_payout;NEW.legal_remittance:=OLD.legal_remittance;NEW.attorney_billing_snapshot:=OLD.attorney_billing_snapshot;NEW.profit_pricing:=OLD.profit_pricing; RETURN NEW; END IF;
 SELECT * INTO p FROM public.pricing_policy WHERE id=true;
 IF NOT coalesce(p.profit_enabled,false) THEN NEW.artist_service_fee:=0;NEW.artist_net_payout:=NEW.artist_rate-NEW.attorney_fee;NEW.profit_pricing:=false;RETURN NEW; END IF;
 pct:=CASE WHEN EXISTS(SELECT 1 FROM public.encore_pro_entitlements WHERE artist_id=NEW.artist_id AND active AND expires_at>now()) AND p.pro_artist_fee_percent IS NOT NULL THEN p.pro_artist_fee_percent ELSE p.artist_fee_percent END;
 NEW.encore_fee:=coalesce(greatest(round(NEW.artist_rate*p.client_service_percent/100,2),p.minimum_fee),0);
 NEW.artist_service_fee:=coalesce(round(NEW.artist_rate*pct/100,2),0);
 NEW.tax:=coalesce(round((NEW.artist_rate+NEW.encore_fee+NEW.travel)*p.tax_percent/100,2),0);
 NEW.attorney_billing_snapshot:=p.attorney_billing;NEW.legal_remittance:=CASE WHEN p.attorney_billing='collect_remit' THEN NEW.attorney_fee ELSE 0 END;
 NEW.artist_net_payout:=NEW.artist_rate-NEW.artist_service_fee-NEW.attorney_fee;NEW.profit_pricing:=true;
 NEW.pricing_ready:=NEW.pricing_ready AND p.client_service_percent IS NOT NULL AND p.minimum_fee IS NOT NULL AND pct IS NOT NULL AND NEW.artist_net_payout>=0 AND (p.attorney_billing<>'collect_remit' OR p.counsel_confirmed);
 RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_profit_price() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER booking_zz_profit_price BEFORE INSERT OR UPDATE OF artist_rate,encore_fee,tax,travel,status,artist_service_fee ON public.bookings FOR EACH ROW EXECUTE FUNCTION private.encore_profit_price();
CREATE FUNCTION public.encore_mask_contact(t text) RETURNS text LANGUAGE sql IMMUTABLE SECURITY INVOKER SET search_path=public AS $$ SELECT regexp_replace(regexp_replace(regexp_replace(regexp_replace(t,'[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}','[contact hidden]','gi'),'\+?[0-9][0-9 ()\-\.]{7,}[0-9]','[contact hidden]','g'),'((venmo|cashapp|cash app|paypal|zelle)[[:space:]:/@-]*[A-Z0-9_$@.-]+|\$[A-Z][A-Z0-9_]{2,}|@[A-Z0-9_]{3,})','[payment handle hidden]','gi'),'(paypal\.me|venmo\.com|cash\.app)/[^[:space:]]+','[payment handle hidden]','gi') $$;
REVOKE ALL ON FUNCTION public.encore_mask_contact(text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.encore_mask_contact(text) TO authenticated;
CREATE FUNCTION private.encore_mask_message() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.message_threads t JOIN public.bookings b ON b.id=t.booking_id WHERE t.id=NEW.thread_id AND b.status IN ('paid_deposit','confirmed','completed')) THEN
 NEW.body:=public.encore_mask_contact(NEW.body); IF TG_OP='INSERT' AND NEW.body LIKE '%hidden]%' THEN NEW.moderated:=true; END IF;
 END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_mask_message() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER message_contact_mask BEFORE INSERT OR UPDATE OF body ON public.messages FOR EACH ROW EXECUTE FUNCTION private.encore_mask_message();
CREATE FUNCTION private.encore_flag_contact() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ BEGIN
 IF NEW.moderated AND (NEW.body LIKE '%contact hidden]%' OR NEW.body LIKE '%payment handle hidden]%') THEN INSERT INTO public.encore_contact_flags(thread_id,sender_id,message_id,kinds) VALUES(NEW.thread_id,NEW.sender_id,NEW.id,ARRAY_REMOVE(ARRAY[CASE WHEN NEW.body LIKE '%contact hidden]%' THEN 'contact' END,CASE WHEN NEW.body LIKE '%payment handle hidden]%' THEN 'payment' END],NULL)); END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_flag_contact() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER message_contact_flag AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION private.encore_flag_contact();