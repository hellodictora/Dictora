CREATE POLICY artist_media_approved ON storage.objects FOR SELECT TO anon,authenticated USING(bucket_id='encore-artist-media' AND EXISTS(SELECT 1 FROM public.artists a WHERE a.published AND a.media @> jsonb_build_array(jsonb_build_object('path',name))));
GRANT SELECT(id,artist_id,direction,rating,body,category_ratings,created_at,moderated) ON public.reviews TO anon;
CREATE POLICY public_artist_reviews ON public.reviews FOR SELECT TO anon USING(direction='client_to_artist' AND NOT moderated AND EXISTS(SELECT 1 FROM public.artists a WHERE a.id=artist_id AND a.published));
CREATE FUNCTION private.encore_phase_three(_action text,_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$
DECLARE u uuid:=auth.uid(); ops boolean; a public.artists; b public.bookings; c public.contracts; p public.pricing_policy; cl public.listing_claims; app public.artist_applications; d public.disputes; f public.content_flags; v public.contract_versions; rid uuid; peer uuid; aid uuid; day date; body text; terms jsonb; item jsonb; n integer; target_status text;
BEGIN
IF u IS NULL THEN RAISE EXCEPTION 'Sign in to continue' USING ERRCODE='42501'; END IF;
ops:=private.has_role(u,'ops');
IF _action IN ('policy','application_decide','claim_decide','assign','intervene','dispute_resolve','moderate','vip','template') AND NOT ops THEN RAISE EXCEPTION 'Only ops may perform this action' USING ERRCODE='42501'; END IF;
IF _action='application' THEN
 IF NOT private.has_role(u,'artist') THEN RAISE EXCEPTION 'Artist account required'; END IF;
 IF length(coalesce(_data->>'stageName','')) NOT BETWEEN 1 AND 100 OR length(coalesce(_data->>'bio',''))>10000 OR jsonb_typeof(_data->'packages')<>'array' OR jsonb_array_length(_data->'packages')>20 THEN RAISE EXCEPTION 'Check artist profile details'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(coalesce(_data->'media','[]')) m WHERE m->>'path' NOT LIKE u::text||'/%') THEN RAISE EXCEPTION 'Media must belong to your account'; END IF;
 FOR item IN SELECT * FROM jsonb_array_elements(_data->'packages') LOOP IF length(coalesce(item->>'name','')) NOT BETWEEN 1 AND 100 OR (item->>'price')::numeric NOT BETWEEN 0 AND 1000000 OR (item->>'duration')::numeric NOT BETWEEN 0.25 AND 72 OR item->>'priceUnit' NOT IN ('event','guest') THEN RAISE EXCEPTION 'Check package details'; END IF; END LOOP;
 INSERT INTO public.artist_applications(user_id,payload,status,updated_at) VALUES(u,_data,CASE WHEN coalesce((_data->>'submit')::boolean,false) THEN 'pending' ELSE 'draft' END,now()) ON CONFLICT(user_id) DO UPDATE SET payload=EXCLUDED.payload,status=EXCLUDED.status,updated_at=now() RETURNING id INTO rid;
ELSIF _action='document' THEN
 IF _data->>'path' NOT LIKE u::text||'/%' OR _data->>'kind' NOT IN ('id','insurance') OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='encore-private-documents' AND name=_data->>'path') THEN RAISE EXCEPTION 'Invalid document'; END IF;
 INSERT INTO public.artist_documents(user_id,path,kind) VALUES(u,_data->>'path',_data->>'kind') RETURNING id INTO rid;
ELSIF _action='claim' THEN
 IF NOT private.has_role(u,'artist') OR length(coalesce(_data->>'evidence','')) NOT BETWEEN 10 AND 4000 THEN RAISE EXCEPTION 'Artist account and ownership evidence required'; END IF;
 SELECT * INTO a FROM public.artists WHERE id=(_data->>'artistId')::uuid AND published;
 IF a.id IS NULL OR a.user_id IS NOT NULL THEN RAISE EXCEPTION 'Listing is unavailable to claim'; END IF;
 INSERT INTO public.listing_claims(user_id,artist_id,evidence) VALUES(u,a.id,_data->>'evidence') ON CONFLICT(user_id,artist_id) DO UPDATE SET evidence=EXCLUDED.evidence,status='pending' RETURNING id INTO rid;
ELSIF _action='claim_decide' THEN
 SELECT * INTO cl FROM public.listing_claims WHERE id=(_data->>'id')::uuid FOR UPDATE;
 IF cl.id IS NULL OR cl.status<>'pending' OR _data->>'decision' NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Pending claim required'; END IF;
 IF _data->>'decision'='approved' THEN
 SELECT * INTO a FROM public.artists WHERE id=cl.artist_id FOR UPDATE;
 IF a.user_id IS NOT NULL OR EXISTS(SELECT 1 FROM public.artists WHERE user_id=cl.user_id) THEN RAISE EXCEPTION 'Listing or account already has ownership'; END IF;
 UPDATE public.artists SET user_id=cl.user_id WHERE id=a.id;
 END IF;
 UPDATE public.listing_claims SET status=_data->>'decision',notes=left(coalesce(_data->>'notes',''),4000) WHERE id=cl.id; rid:=cl.id;
ELSIF _action='application_decide' THEN
 SELECT * INTO app FROM public.artist_applications WHERE id=(_data->>'id')::uuid FOR UPDATE;
 IF app.id IS NULL OR app.status<>'pending' OR _data->>'decision' NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Pending application required'; END IF;
 IF _data->>'decision'='approved' THEN
 SELECT * INTO a FROM public.artists WHERE user_id=app.user_id FOR UPDATE;
 IF a.id IS NULL THEN
 INSERT INTO public.artists(user_id,slug,stage_name,category,neighborhood,bio,media,travel_radius,buffer_minutes,verified,published) VALUES(app.user_id,'artist-'||replace(app.user_id::text,'-',''),app.payload->>'stageName',app.payload->>'category',app.payload->>'neighborhood',app.payload->>'bio',coalesce(app.payload->'media','[]'),coalesce((app.payload->>'travelRadius')::int,0),coalesce((app.payload->>'bufferMinutes')::int,0),true,true) RETURNING * INTO a;
 ELSE UPDATE public.artists SET stage_name=app.payload->>'stageName',category=app.payload->>'category',neighborhood=app.payload->>'neighborhood',bio=app.payload->>'bio',media=CASE WHEN jsonb_array_length(coalesce(app.payload->'media','[]'))>0 THEN app.payload->'media' ELSE media END,travel_radius=coalesce((app.payload->>'travelRadius')::int,0),buffer_minutes=coalesce((app.payload->>'bufferMinutes')::int,0),verified=true WHERE id=a.id; END IF;
 FOR item IN SELECT * FROM jsonb_array_elements(app.payload->'packages') LOOP
 INSERT INTO public.packages(artist_id,name,duration,price,price_unit,inclusions,add_ons) VALUES(a.id,item->>'name',(item->>'duration')::numeric,(item->>'price')::numeric,item->>'priceUnit',coalesce(item->'inclusions','[]'),coalesce(item->'addOns','[]')) ON CONFLICT(artist_id,name) DO UPDATE SET duration=EXCLUDED.duration,price=EXCLUDED.price,price_unit=EXCLUDED.price_unit,inclusions=EXCLUDED.inclusions,add_ons=EXCLUDED.add_ons;
 END LOOP;
 END IF;
 UPDATE public.artist_applications SET status=_data->>'decision',notes=left(coalesce(_data->>'notes',''),4000),updated_at=now() WHERE id=app.id; rid:=app.id;
ELSIF _action='availability' THEN
 SELECT * INTO a FROM public.artists WHERE user_id=u FOR UPDATE; IF a.id IS NULL THEN RAISE EXCEPTION 'An approved artist listing is required'; END IF;
 IF (_data->>'endsOn')::date<(_data->>'startsOn')::date OR (_data->>'endsOn')::date>(_data->>'startsOn')::date+366 OR _data->>'state' NOT IN ('available','blocked') THEN RAISE EXCEPTION 'Check calendar range'; END IF;
 UPDATE public.artists SET buffer_minutes=coalesce((_data->>'bufferMinutes')::int,buffer_minutes) WHERE id=a.id;
 IF _data ? 'weekday' AND _data->>'weekday' IS NOT NULL THEN
 INSERT INTO public.availability_rules(artist_id,weekday,starts_on,ends_on) VALUES(a.id,(_data->>'weekday')::int,(_data->>'startsOn')::date,(_data->>'endsOn')::date) ON CONFLICT(artist_id,weekday) DO UPDATE SET starts_on=EXCLUDED.starts_on,ends_on=EXCLUDED.ends_on;
 END IF;
 FOR day IN SELECT generate_series((_data->>'startsOn')::date,(_data->>'endsOn')::date,'1 day')::date LOOP
 IF NOT(_data ? 'weekday') OR _data->>'weekday' IS NULL OR extract(dow FROM day)=(_data->>'weekday')::int THEN
 DELETE FROM public.availability WHERE artist_id=a.id AND state<>'booked' AND starts_at=(day::timestamp AT TIME ZONE 'America/Chicago');
 INSERT INTO public.availability(artist_id,starts_at,ends_at,state) VALUES(a.id,day::timestamp AT TIME ZONE 'America/Chicago',(day+1)::timestamp AT TIME ZONE 'America/Chicago',_data->>'state');
 END IF; END LOOP; rid:=a.id;
ELSIF _action='policy' THEN
 INSERT INTO public.pricing_policy(id,fee_percent,flat_fee,tax_percent,attorney_fee,deposit_percent,travel_rule,cancellation,rider,liability,confirmed,updated_by) VALUES(true,(_data->>'feePercent')::numeric,(_data->>'flatFee')::numeric,(_data->>'taxPercent')::numeric,(_data->>'attorneyFee')::numeric,(_data->>'depositPercent')::numeric,nullif(_data->>'travelRule',''),nullif(_data->>'cancellation',''),nullif(_data->>'rider',''),nullif(_data->>'liability',''),coalesce((_data->>'confirmed')::boolean,false),u) ON CONFLICT(id) DO UPDATE SET fee_percent=EXCLUDED.fee_percent,flat_fee=EXCLUDED.flat_fee,tax_percent=EXCLUDED.tax_percent,attorney_fee=EXCLUDED.attorney_fee,deposit_percent=EXCLUDED.deposit_percent,travel_rule=EXCLUDED.travel_rule,cancellation=EXCLUDED.cancellation,rider=EXCLUDED.rider,liability=EXCLUDED.liability,confirmed=EXCLUDED.confirmed,updated_by=u,updated_at=now();
ELSIF _action='template' THEN
 IF length(coalesce(_data->>'body','')) NOT BETWEEN 10 AND 20000 THEN RAISE EXCEPTION 'Template text required'; END IF;
 PERFORM pg_advisory_xact_lock(837410);
 INSERT INTO public.contract_templates(version,body,created_by) SELECT coalesce(max(version),0)+1,_data->>'body',u FROM public.contract_templates RETURNING id INTO rid;
ELSIF _action='assign' THEN
 SELECT * INTO c FROM public.contracts WHERE id=(_data->>'id')::uuid FOR UPDATE;
 IF c.id IS NULL OR c.review_status='approved' OR NOT private.has_role((_data->>'attorneyId')::uuid,'attorney') THEN RAISE EXCEPTION 'Pending contract and attorney account required'; END IF;
 UPDATE public.contracts SET attorney_id=(_data->>'attorneyId')::uuid,review_status='in_review' WHERE id=c.id;
 UPDATE public.bookings SET status='attorney_review' WHERE id=c.booking_id AND status='contract_pending'; rid:=c.id;
ELSIF _action='review_contract' THEN
 SELECT * INTO c FROM public.contracts WHERE id=(_data->>'id')::uuid FOR UPDATE;
 IF c.id IS NULL OR c.attorney_id IS DISTINCT FROM u OR NOT private.has_role(u,'attorney') OR c.current_version<>(_data->>'version')::int OR _data->>'decision' NOT IN ('approved','changes_requested','redline') THEN RAISE EXCEPTION 'Assigned attorney and current contract version required' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM public.contract_signatures WHERE contract_id=c.id AND version=c.current_version) THEN RAISE EXCEPTION 'Signed version is immutable'; END IF;
 IF _data->>'decision'='approved' AND NOT c.terms_ready THEN RAISE EXCEPTION 'Pricing and legal terms are pending. Ask ops to configure policy and regenerate the contract.'; END IF;
 IF _data->>'decision'='redline' THEN
 IF length(coalesce(_data->>'body','')) NOT BETWEEN 10 AND 20000 THEN RAISE EXCEPTION 'Redline text required'; END IF;
 SELECT * INTO v FROM public.contract_versions WHERE contract_id=c.id AND version=c.current_version;
 INSERT INTO public.contract_versions(contract_id,version,body,terms,created_by) VALUES(c.id,c.current_version+1,_data->>'body',v.terms,u);
 UPDATE public.contracts SET current_version=current_version+1,review_status='changes_requested',review_notes=left(coalesce(_data->>'notes',''),4000),attorney_brief=NULL,brief_error=NULL WHERE id=c.id;
 ELSE UPDATE public.contracts SET review_status=_data->>'decision',review_notes=left(coalesce(_data->>'notes',''),4000) WHERE id=c.id; END IF; rid:=c.id;
ELSIF _action='sign' THEN
 SELECT * INTO c FROM public.contracts WHERE id=(_data->>'id')::uuid FOR UPDATE;
 SELECT * INTO b FROM public.bookings WHERE id=c.booking_id FOR UPDATE;
 SELECT * INTO a FROM public.artists WHERE id=b.artist_id;
 IF c.id IS NULL OR c.review_status<>'approved' OR NOT c.terms_ready OR c.current_version<>(_data->>'version')::int OR b.status<>'attorney_review' OR (u<>b.client_id AND u IS DISTINCT FROM a.user_id) OR (_data->>'consent')::boolean IS DISTINCT FROM true OR length(trim(coalesce(_data->>'typedName',''))) NOT BETWEEN 2 AND 100 THEN RAISE EXCEPTION 'Approved current contract, participant name and consent required' USING ERRCODE='42501'; END IF;
 INSERT INTO public.contract_signatures(contract_id,version,user_id,typed_name,consent,ip_address) VALUES(c.id,c.current_version,u,trim(_data->>'typedName'),true,left(coalesce(_data->>'ip','unavailable'),100));
 IF EXISTS(SELECT 1 FROM public.contract_signatures WHERE contract_id=c.id AND version=c.current_version AND user_id=b.client_id) AND EXISTS(SELECT 1 FROM public.contract_signatures WHERE contract_id=c.id AND version=c.current_version AND user_id=a.user_id) THEN UPDATE public.bookings SET status='signed' WHERE id=b.id; END IF; rid:=c.id;
ELSIF _action='dispute' THEN
 IF NOT private.booking_participant((_data->>'bookingId')::uuid,u) OR length(coalesce(_data->>'reason','')) NOT BETWEEN 10 AND 4000 THEN RAISE EXCEPTION 'Booking participant and dispute details required'; END IF;
 INSERT INTO public.disputes(booking_id,opened_by,reason,refund_requested) VALUES((_data->>'bookingId')::uuid,u,_data->>'reason',(_data->>'refundRequested')::numeric) RETURNING id INTO rid;
ELSIF _action='evidence' THEN
 SELECT * INTO d FROM public.disputes WHERE id=(_data->>'id')::uuid;
 IF d.id IS NULL OR (NOT ops AND NOT private.booking_participant(d.booking_id,u)) OR _data->>'path' NOT LIKE u::text||'/%' OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='encore-private-documents' AND name=_data->>'path') THEN RAISE EXCEPTION 'Participant evidence required'; END IF;
 INSERT INTO public.dispute_evidence(dispute_id,user_id,path,notes) VALUES(d.id,u,_data->>'path',left(coalesce(_data->>'notes',''),4000)) RETURNING id INTO rid;
ELSIF _action='dispute_resolve' THEN
 SELECT * INTO d FROM public.disputes WHERE id=(_data->>'id')::uuid FOR UPDATE;
 IF d.id IS NULL OR d.status='closed' OR _data->>'status' NOT IN ('investigating','resolved','closed') OR (_data->>'status' IN ('resolved','closed') AND length(coalesce(_data->>'resolution',''))<10) THEN RAISE EXCEPTION 'Valid dispute resolution required'; END IF;
 UPDATE public.disputes SET status=_data->>'status',resolution=left(coalesce(_data->>'resolution',''),4000) WHERE id=d.id; rid:=d.id;
ELSIF _action='flag' THEN
 IF length(coalesce(_data->>'reason','')) NOT BETWEEN 5 AND 4000 OR _data->>'kind' NOT IN ('review','media','message') THEN RAISE EXCEPTION 'Flag reason required'; END IF;
 IF (_data->>'kind'='message' AND NOT EXISTS(SELECT 1 FROM public.messages m WHERE m.id=(_data->>'targetId')::uuid AND private.thread_participant(m.thread_id,u))) OR (_data->>'kind'='review' AND NOT EXISTS(SELECT 1 FROM public.reviews r WHERE r.id=(_data->>'targetId')::uuid AND (r.direction='client_to_artist' OR r.reviewer_id=u OR r.subject_id=u))) OR (_data->>'kind'='media' AND NOT EXISTS(SELECT 1 FROM public.artists WHERE id=(_data->>'targetId')::uuid AND published)) THEN RAISE EXCEPTION 'Content is not accessible'; END IF;
 INSERT INTO public.content_flags(user_id,kind,target_id,reason) VALUES(u,_data->>'kind',(_data->>'targetId')::uuid,_data->>'reason') RETURNING id INTO rid;
ELSIF _action='moderate' THEN
 SELECT * INTO f FROM public.content_flags WHERE id=(_data->>'id')::uuid FOR UPDATE;
 IF f.id IS NULL OR f.status<>'pending' OR _data->>'decision' NOT IN ('dismissed','removed') THEN RAISE EXCEPTION 'Pending flag required'; END IF;
 UPDATE public.content_flags SET status=_data->>'decision',notes=left(coalesce(_data->>'notes',''),4000) WHERE id=f.id;
 IF _data->>'decision'='removed' THEN
 IF f.kind='review' THEN UPDATE public.reviews SET moderated=true,body='Removed after moderation' WHERE id=f.target_id;
 ELSIF f.kind='message' THEN UPDATE public.messages SET moderated=true,body='Removed after moderation' WHERE id=f.target_id;
 ELSE UPDATE public.artists SET media='[]' WHERE id=f.target_id; END IF; END IF; rid:=f.id;
ELSIF _action='vip' THEN
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=(_data->>'userId')::uuid) OR jsonb_typeof(_data->'perks')<>'array' THEN RAISE EXCEPTION 'Account and perk list required'; END IF;
 INSERT INTO public.vip_memberships(user_id,tier,perks) VALUES((_data->>'userId')::uuid,(_data->>'tier')::public.artist_tier,_data->'perks') ON CONFLICT(user_id) DO UPDATE SET tier=EXCLUDED.tier,perks=EXCLUDED.perks; rid:=(_data->>'userId')::uuid;
ELSIF _action='intervene' THEN
 SELECT * INTO b FROM public.bookings WHERE id=(_data->>'bookingId')::uuid FOR UPDATE;
 IF b.id IS NULL OR length(coalesce(_data->>'notes',''))<5 THEN RAISE EXCEPTION 'Booking and ops notes required'; END IF;
 IF _data->>'kind'='cancel' THEN UPDATE public.bookings SET status='cancelled' WHERE id=b.id;
 ELSIF _data->>'kind'='message' THEN
 SELECT id INTO rid FROM public.message_threads WHERE booking_id=b.id LIMIT 1;
 IF rid IS NULL THEN INSERT INTO public.message_threads(booking_id,subject) VALUES(b.id,'Encore operations') RETURNING id INTO rid; END IF;
 SELECT user_id INTO peer FROM public.artists WHERE id=b.artist_id;
 INSERT INTO public.thread_members(thread_id,user_id) VALUES(rid,b.client_id),(rid,u) ON CONFLICT DO NOTHING;
 IF peer IS NOT NULL THEN INSERT INTO public.thread_members(thread_id,user_id) VALUES(rid,peer) ON CONFLICT DO NOTHING; END IF;
 INSERT INTO public.messages(thread_id,sender_id,body,client_token) VALUES(rid,u,left(_data->>'notes',4000),gen_random_uuid());
 ELSIF _data->>'kind'='reassign' THEN
 IF b.status NOT IN ('requested','quoted') THEN RAISE EXCEPTION 'Accepted contracts cannot be reassigned. Cancel and request a replacement with renewed consent.'; END IF;
 SELECT * INTO a FROM public.artists WHERE id=(_data->>'artistId')::uuid AND user_id IS NOT NULL;
 IF a.id IS NULL OR a.id=b.artist_id THEN RAISE EXCEPTION 'Choose a different approved artist'; END IF;
 INSERT INTO public.booking_change_requests(booking_id,user_id,kind,reason) VALUES(b.id,u,'change','Replacement artist requested: '||a.stage_name||'. '||_data->>'notes');
 ELSE RAISE EXCEPTION 'Unknown intervention'; END IF; rid:=b.id;
ELSE RAISE EXCEPTION 'Unknown action'; END IF;
INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES(u,'phase3_'||_action,'phase3',rid,_data-ARRAY['ip','body','payload']);
RETURN jsonb_build_object('id',rid,'ok',true);
END $$;
REVOKE ALL ON FUNCTION private.encore_phase_three(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION private.encore_phase_three(text,jsonb) TO authenticated;
CREATE FUNCTION public.encore_phase_three(_action text,_data jsonb) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_phase_three(_action,_data) $$;
REVOKE ALL ON FUNCTION public.encore_phase_three(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.encore_phase_three(text,jsonb) TO authenticated;
CREATE FUNCTION private.encore_create_contract(_booking uuid,_actor uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$
DECLARE b public.bookings; a public.artists; p public.pricing_policy; c public.contracts; rid uuid; tv integer; template text; terms jsonb; ready boolean; body text;
BEGIN
 SELECT * INTO b FROM public.bookings WHERE id=_booking FOR UPDATE; SELECT * INTO a FROM public.artists WHERE id=b.artist_id;
 IF b.id IS NULL OR b.status NOT IN ('accepted','contract_pending','attorney_review') THEN RAISE EXCEPTION 'Accepted booking required'; END IF;
 SELECT * INTO c FROM public.contracts WHERE booking_id=b.id FOR UPDATE;
 IF c.id IS NOT NULL THEN RETURN c.id; END IF;
 SELECT * INTO p FROM public.pricing_policy WHERE id=true;
 SELECT version,body INTO tv,template FROM public.contract_templates ORDER BY version DESC LIMIT 1;
 ready:=coalesce(p.confirmed AND p.fee_percent IS NOT NULL AND p.flat_fee IS NOT NULL AND p.tax_percent IS NOT NULL AND p.attorney_fee IS NOT NULL AND p.deposit_percent IS NOT NULL AND p.travel_rule IS NOT NULL AND p.cancellation IS NOT NULL AND p.rider IS NOT NULL AND p.liability IS NOT NULL AND template IS NOT NULL AND a.user_id IS NOT NULL,false);
 IF p.attorney_fee IS NOT NULL THEN IF p.attorney_fee>b.artist_rate THEN RAISE EXCEPTION 'Attorney deduction exceeds artist rate'; END IF; UPDATE public.bookings SET attorney_fee=p.attorney_fee WHERE id=b.id; END IF;
 terms:=jsonb_build_object('client',b.client_id,'artist',a.stage_name,'artistAccount',a.user_id,'date',b.event_date,'venue',b.venue,'package',(SELECT name FROM public.packages WHERE id=b.package_id),'artistRate',b.artist_rate,'encoreFee',b.encore_fee,'tax',b.tax,'travel',b.travel,'total',b.total,'attorneyDeduction',p.attorney_fee,'depositPercent',p.deposit_percent,'cancellation',p.cancellation,'rider',p.rider,'liability',p.liability,'pricingConfirmed',p.confirmed);
 body:=coalesce(template,'DRAFT — Terms pending ops confirmation. Attorney review required.')||E'\n\nBOOKING TERMS\n'||jsonb_pretty(terms);
 INSERT INTO public.contracts(booking_id,terms_ready,template_version) VALUES(b.id,ready,coalesce(tv,1)) RETURNING id INTO rid;
 INSERT INTO public.contract_versions(contract_id,version,body,created_by,terms) VALUES(rid,1,body,_actor,terms);
 IF b.status='accepted' THEN UPDATE public.bookings SET status='contract_pending' WHERE id=b.id; END IF;
 INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id) VALUES(_actor,'contract_created','contract',rid);
 RETURN rid;
END $$;
REVOKE ALL ON FUNCTION private.encore_create_contract(uuid,uuid) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION private.encore_create_contract(uuid,uuid) TO service_role;
CREATE FUNCTION private.encore_contract_on_accept() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ BEGIN IF NEW.status='accepted' AND OLD.status<>'accepted' THEN PERFORM private.encore_create_contract(NEW.id,coalesce(auth.uid(),NEW.client_id)); END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_contract_on_accept() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER contract_on_accept AFTER UPDATE OF status ON public.bookings FOR EACH ROW EXECUTE FUNCTION private.encore_contract_on_accept();
CREATE FUNCTION private.encore_calendar_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE buffer integer; BEGIN IF TG_OP='INSERT' THEN SELECT buffer_minutes INTO buffer FROM public.artists WHERE id=NEW.artist_id FOR UPDATE; IF EXISTS(SELECT 1 FROM public.availability v WHERE v.artist_id=NEW.artist_id AND v.state IN ('blocked','booked') AND v.starts_at<NEW.event_date+((coalesce(buffer,0)+60)*interval '1 minute') AND v.ends_at>NEW.event_date-coalesce(buffer,0)*interval '1 minute') THEN RAISE EXCEPTION 'Artist is unavailable including buffer time'; END IF; ELSIF NEW.status='signed' AND OLD.status<>'signed' THEN INSERT INTO public.availability(artist_id,starts_at,ends_at,state) VALUES(NEW.artist_id,NEW.event_date-interval '1 minute'*coalesce((SELECT buffer_minutes FROM public.artists WHERE id=NEW.artist_id),0),NEW.event_date+interval '1 hour'*coalesce((SELECT duration FROM public.packages WHERE id=NEW.package_id),1)+interval '1 minute'*coalesce((SELECT buffer_minutes FROM public.artists WHERE id=NEW.artist_id),0),'booked'); END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_calendar_guard() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER calendar_booking_guard BEFORE INSERT OR UPDATE OF status ON public.bookings FOR EACH ROW EXECUTE FUNCTION private.encore_calendar_guard();