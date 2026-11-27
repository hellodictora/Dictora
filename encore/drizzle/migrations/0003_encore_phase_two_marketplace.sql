ALTER TABLE public.artists ADD COLUMN response_minutes integer CHECK(response_minutes>0);
ALTER TABLE public.bookings ADD COLUMN guests integer NOT NULL DEFAULT 1 CHECK(guests>0), ADD COLUMN event_time text NOT NULL DEFAULT '', ADD COLUMN notes text NOT NULL DEFAULT '', ADD COLUMN selected_add_ons jsonb NOT NULL DEFAULT '[]', ADD COLUMN quote_notes text NOT NULL DEFAULT '';
ALTER TABLE public.gigs ADD COLUMN categories text[] NOT NULL DEFAULT '{}', ADD COLUMN guests integer NOT NULL DEFAULT 1 CHECK(guests>0);
ALTER TABLE public.bids ADD COLUMN package_id uuid REFERENCES public.packages(id), ADD COLUMN booking_id uuid REFERENCES public.bookings(id);
ALTER TABLE public.message_threads ADD COLUMN gig_id uuid REFERENCES public.gigs(id), ADD COLUMN bid_id uuid UNIQUE REFERENCES public.bids(id);
CREATE UNIQUE INDEX threads_booking_unique ON public.message_threads(booking_id) WHERE booking_id IS NOT NULL;
ALTER TABLE public.thread_members ADD COLUMN last_read_at timestamptz NOT NULL DEFAULT '1970-01-01';
GRANT UPDATE(last_read_at) ON public.thread_members TO authenticated;
CREATE POLICY members_mark_read ON public.thread_members FOR UPDATE TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
ALTER TABLE public.messages ADD COLUMN client_token uuid;
CREATE UNIQUE INDEX messages_dedup ON public.messages(sender_id,client_token) WHERE client_token IS NOT NULL;
ALTER TABLE public.reviews ADD COLUMN category_ratings jsonb NOT NULL DEFAULT '{}';
CREATE TABLE public.booking_change_requests(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),booking_id uuid NOT NULL REFERENCES public.bookings(id),requested_by uuid NOT NULL,kind text NOT NULL CHECK(kind IN ('change','cancel')),reason text NOT NULL CHECK(char_length(reason) BETWEEN 1 AND 4000),status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','declined')),created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.booking_change_requests TO authenticated; GRANT ALL ON public.booking_change_requests TO service_role;
ALTER TABLE public.booking_change_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY changes_read ON public.booking_change_requests FOR SELECT TO authenticated USING(public.booking_participant(booking_id,auth.uid()) OR public.has_role(auth.uid(),'ops'));
CREATE POLICY artist_reviews_catalog ON public.reviews FOR SELECT TO authenticated USING(direction='client_to_artist');
CREATE POLICY availability_calendar ON public.availability FOR SELECT TO authenticated USING(true);
REVOKE INSERT,UPDATE,DELETE ON public.gigs FROM authenticated;
REVOKE INSERT ON public.bids FROM authenticated;
COMMENT ON TABLE public.bookings IS 'Participant-validated atomic marketplace workflows only; financial fields never depend on VIP. Payments and signature transitions are not exposed in Phase 2.';
CREATE INDEX reviews_booking_idx ON public.reviews(booking_id);
CREATE INDEX bids_gig_idx ON public.bids(gig_id);
CREATE INDEX availability_artist_time_idx ON public.availability(artist_id,starts_at,ends_at);
CREATE INDEX changes_booking_idx ON public.booking_change_requests(booking_id);
CREATE FUNCTION private.encore_marketplace(_action text,_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$
DECLARE u uuid:=auth.uid(); a public.artists; p public.packages; b public.bookings; g public.gigs; d public.bids; rid uuid; tid uuid; peer uuid; rate numeric; extra numeric:=0; item jsonb; found_add jsonb; kind text; isclient boolean; isartist boolean;
BEGIN
IF u IS NULL THEN RAISE EXCEPTION 'Sign in required' USING ERRCODE='42501'; END IF;
isclient:=private.has_role(u,'client'); isartist:=private.has_role(u,'artist');
IF _action='request' THEN
 IF NOT isclient THEN RAISE EXCEPTION 'Only clients request bookings' USING ERRCODE='42501'; END IF;
 SELECT * INTO p FROM public.packages WHERE id=(_data->>'packageId')::uuid; IF NOT FOUND THEN RAISE EXCEPTION 'Package not found'; END IF;
 SELECT * INTO a FROM public.artists WHERE id=p.artist_id; IF a.user_id=u THEN RAISE EXCEPTION 'Cannot book yourself'; END IF;
 IF (_data->>'guests')::int NOT BETWEEN 1 AND 10000 OR (_data->>'date')::date<current_date THEN RAISE EXCEPTION 'Invalid event details'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(coalesce(_data->'addOns','[]')) LOOP
  SELECT value INTO found_add FROM jsonb_array_elements(p.add_ons) WHERE value->>'name'=item#>>'{}';
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown add-on'; END IF; extra:=extra+coalesce((found_add->>'price')::numeric,0);
 END LOOP;
 rate:=p.price*CASE WHEN p.price_unit='guest' THEN (_data->>'guests')::int ELSE 1 END+extra;
 IF EXISTS(SELECT 1 FROM public.availability WHERE artist_id=a.id AND state IN ('blocked','booked') AND starts_at<((_data->>'date')::date+1)::timestamptz AND ends_at>(_data->>'date')::date::timestamptz) THEN RAISE EXCEPTION 'Artist is unavailable on this date'; END IF;
 INSERT INTO public.bookings(client_id,artist_id,package_id,event_type,event_date,event_time,guests,venue,notes,selected_add_ons,artist_rate) VALUES(u,a.id,p.id,_data->>'eventType',((_data->>'date')||'T'||(_data->>'time')||':00')::timestamp AT TIME ZONE 'America/Chicago',_data->>'time',(_data->>'guests')::int,_data->>'venue',coalesce(_data->>'notes',''),coalesce(_data->'addOns','[]'),rate) RETURNING id INTO rid;
 peer:=a.user_id;
ELSIF _action IN ('quote','accept','change') THEN
 SELECT * INTO b FROM public.bookings WHERE id=(_data->>'bookingId')::uuid FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM public.artists WHERE id=b.artist_id;
 IF _action='quote' THEN
  IF NOT isartist OR a.user_id IS DISTINCT FROM u OR b.status<>'requested' THEN RAISE EXCEPTION 'Only the assigned artist may quote a request' USING ERRCODE='42501'; END IF;
  UPDATE public.bookings SET status='quoted',artist_rate=(_data->>'artistRate')::numeric,encore_fee=(_data->>'encoreFee')::numeric,tax=(_data->>'tax')::numeric,travel=(_data->>'travel')::numeric,quote_notes=coalesce(_data->>'notes','') WHERE id=b.id;
  rid:=b.id;peer:=b.client_id;
 ELSIF _action='accept' THEN
  IF NOT isclient OR b.client_id<>u OR b.status<>'quoted' THEN RAISE EXCEPTION 'Only the client can accept this quote' USING ERRCODE='42501'; END IF;
  UPDATE public.bookings SET status='accepted' WHERE id=b.id;rid:=b.id;peer:=a.user_id;
 ELSE
  IF b.client_id<>u OR NOT isclient OR b.status IN ('completed','cancelled') THEN RAISE EXCEPTION 'Cannot request this change' USING ERRCODE='42501'; END IF;
  INSERT INTO public.booking_change_requests(booking_id,requested_by,kind,reason) VALUES(b.id,u,_data->>'kind',_data->>'reason') RETURNING id INTO rid;peer:=a.user_id;
 END IF;
ELSIF _action='gig' THEN
 IF NOT isclient THEN RAISE EXCEPTION 'Only clients post gigs' USING ERRCODE='42501'; END IF;
 IF (_data->>'date')::date<current_date THEN RAISE EXCEPTION 'Choose a future date'; END IF;
 INSERT INTO public.gigs(client_id,title,event_type,event_date,venue,preferences,budget,status,categories,guests) VALUES(u,_data->>'title',_data->>'eventType',(_data->>'date')::date::timestamp AT TIME ZONE 'America/Chicago',_data->>'venue',_data->>'description',(_data->>'budget')::numeric,'open',ARRAY(SELECT jsonb_array_elements_text(_data->'categories')),(_data->>'guests')::int) RETURNING id INTO rid;
ELSIF _action='bid' THEN
 SELECT * INTO a FROM public.artists WHERE user_id=u; IF NOT FOUND OR NOT isartist THEN RAISE EXCEPTION 'An authorized artist listing is required' USING ERRCODE='42501'; END IF;
 SELECT * INTO g FROM public.gigs WHERE id=(_data->>'gigId')::uuid FOR UPDATE; IF NOT FOUND OR g.status<>'open' OR g.client_id=u THEN RAISE EXCEPTION 'Gig is not open for your bid'; END IF;
 SELECT * INTO p FROM public.packages WHERE id=(_data->>'packageId')::uuid AND artist_id=a.id; IF NOT FOUND THEN RAISE EXCEPTION 'Choose your own package'; END IF;
 INSERT INTO public.bids(gig_id,artist_id,package_id,proposal,amount) VALUES(g.id,a.id,p.id,_data->>'message',(_data->>'amount')::numeric) RETURNING id INTO rid;
 INSERT INTO public.message_threads(gig_id,bid_id,subject) VALUES(g.id,rid,g.title||' · '||a.stage_name) RETURNING id INTO tid;
 INSERT INTO public.thread_members(thread_id,user_id) VALUES(tid,u),(tid,g.client_id);peer:=g.client_id;
ELSIF _action='accept_bid' THEN
 SELECT * INTO d FROM public.bids WHERE id=(_data->>'bidId')::uuid; IF NOT FOUND THEN RAISE EXCEPTION 'Bid not found'; END IF;
 SELECT * INTO g FROM public.gigs WHERE id=d.gig_id FOR UPDATE;
 IF NOT isclient OR g.client_id<>u OR g.status<>'open' THEN RAISE EXCEPTION 'Only the gig owner may accept an open bid' USING ERRCODE='42501'; END IF;
 SELECT * INTO d FROM public.bids WHERE id=d.id FOR UPDATE; IF d.status<>'submitted' THEN RAISE EXCEPTION 'Bid already resolved'; END IF;
 SELECT * INTO a FROM public.artists WHERE id=d.artist_id;
 INSERT INTO public.bookings(client_id,artist_id,package_id,gig_id,event_type,event_date,guests,venue,notes,artist_rate) VALUES(u,d.artist_id,d.package_id,g.id,g.event_type,g.event_date,g.guests,g.venue,d.proposal,d.amount) RETURNING id INTO rid;
 UPDATE public.bookings SET status='quoted' WHERE id=rid; UPDATE public.bookings SET status='accepted' WHERE id=rid;
 UPDATE public.bids SET status=CASE WHEN id=d.id THEN 'accepted' ELSE 'declined' END,booking_id=CASE WHEN id=d.id THEN rid ELSE booking_id END WHERE gig_id=g.id AND status='submitted';
 UPDATE public.gigs SET status='closed' WHERE id=g.id;
 UPDATE public.message_threads SET booking_id=rid WHERE bid_id=d.id;peer:=a.user_id;
ELSIF _action='review' THEN
 SELECT * INTO b FROM public.bookings WHERE id=(_data->>'bookingId')::uuid; SELECT * INTO a FROM public.artists WHERE id=b.artist_id;
 IF b.status IS DISTINCT FROM 'completed' OR (b.client_id<>u AND a.user_id IS DISTINCT FROM u) OR a.user_id IS NULL THEN RAISE EXCEPTION 'Only completed-booking participants may review' USING ERRCODE='42501'; END IF;
 peer:=CASE WHEN b.client_id=u THEN a.user_id ELSE b.client_id END;kind:=CASE WHEN b.client_id=u THEN 'client_to_artist' ELSE 'artist_to_client' END;
 FOR item IN SELECT value FROM jsonb_each(coalesce(_data->'categoryRatings','{}')) LOOP IF (item#>>'{}')::int NOT BETWEEN 1 AND 5 THEN RAISE EXCEPTION 'Invalid category rating'; END IF; END LOOP;
 INSERT INTO public.reviews(booking_id,reviewer_id,subject_id,direction,rating,body,category_ratings) VALUES(b.id,u,peer,kind,(_data->>'rating')::int,_data->>'body',coalesce(_data->'categoryRatings','{}')) RETURNING id INTO rid;
ELSE RAISE EXCEPTION 'Unknown marketplace action'; END IF;
IF _action='request' AND peer IS NOT NULL THEN
 INSERT INTO public.message_threads(booking_id,subject) VALUES(rid,(_data->>'eventType')||' · '||a.stage_name) RETURNING id INTO tid;
 INSERT INTO public.thread_members(thread_id,user_id) VALUES(tid,u),(tid,peer);
END IF;
IF peer IS NOT NULL AND peer<>u THEN INSERT INTO public.notifications(user_id,title,body) VALUES(peer,CASE _action WHEN 'request' THEN 'New booking request' WHEN 'quote' THEN 'Your artist sent a quote' WHEN 'accept' THEN 'Quote accepted' WHEN 'bid' THEN 'New gig bid' WHEN 'accept_bid' THEN 'Your bid was accepted' WHEN 'review' THEN 'New event review' ELSE 'Booking change requested' END,'Open Encore to view the event details.'); END IF;
INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id) VALUES(u,'marketplace_'||_action,'marketplace',rid);
RETURN jsonb_build_object('id',rid);
END $$;
REVOKE ALL ON FUNCTION private.encore_marketplace(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION private.encore_marketplace(text,jsonb) TO authenticated;
CREATE FUNCTION public.encore_marketplace(_action text,_data jsonb) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_marketplace(_action,_data) $$;
REVOKE ALL ON FUNCTION public.encore_marketplace(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.encore_marketplace(text,jsonb) TO authenticated;
CREATE FUNCTION public.encore_message_notification() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.notifications(user_id,title,body) SELECT user_id,'New message','You have a new event message.' FROM public.thread_members WHERE thread_id=NEW.thread_id AND user_id<>NEW.sender_id; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.encore_message_notification() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER encore_message_notice AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.encore_message_notification();
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages,public.notifications,public.bookings,public.bids;
