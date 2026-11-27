ALTER TABLE public.notifications ADD COLUMN kind text NOT NULL DEFAULT 'bookings', ADD COLUMN event_key text, ADD COLUMN href text NOT NULL DEFAULT '/app/notifications', ADD COLUMN email_state text NOT NULL DEFAULT 'deferred_domain';
CREATE UNIQUE INDEX notifications_event_unique ON public.notifications(user_id,event_key) WHERE event_key IS NOT NULL;
CREATE TABLE public.notification_preferences(user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, settings jsonb NOT NULL DEFAULT '{}', updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE ON public.notification_preferences TO authenticated; GRANT ALL ON public.notification_preferences TO service_role;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY notification_preferences_own ON public.notification_preferences FOR ALL TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
CREATE FUNCTION private.encore_notification_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$ DECLARE p jsonb; BEGIN
 IF NEW.event_key IS NULL AND NEW.title IN ('New booking request','Your artist sent a quote','Quote accepted','New gig bid','Your bid was accepted','New event review','Booking change requested','New message') THEN RETURN NULL; END IF;
 SELECT settings INTO p FROM public.notification_preferences WHERE user_id=NEW.user_id;
 IF coalesce((p->NEW.kind->>'inApp')::boolean,true)=false THEN RETURN NULL; END IF;
 NEW.email_state:=CASE WHEN coalesce((p->NEW.kind->>'email')::boolean,false) THEN 'deferred_domain' ELSE 'disabled_preference' END;
 RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_notification_guard() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER notification_preference_guard BEFORE INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION private.encore_notification_guard();
COMMENT ON FUNCTION private.encore_notification_guard() IS 'Legacy duplicate titles are superseded by source event triggers. email_state is a notification diagnostic, not a queue; deferred events are never replayed.';
CREATE FUNCTION private.encore_event_notify() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$ DECLARE n jsonb:=to_jsonb(NEW); o jsonb; b public.bookings; recipients uuid[]; category text; title_text text; link_text text; key_text text; artist_user uuid; gig_client uuid; BEGIN
 IF TG_OP='UPDATE' THEN o:=to_jsonb(OLD); END IF;
 key_text:=TG_TABLE_NAME||':'||n->>'id';
 IF TG_TABLE_NAME='bookings' THEN
 IF TG_OP='UPDATE' AND n->>'status'=o->>'status' THEN RETURN NEW; END IF;
 b:=NEW; SELECT user_id INTO artist_user FROM public.artists WHERE id=b.artist_id; recipients:=ARRAY[b.client_id,artist_user]; category:='bookings'; title_text:=CASE b.status WHEN 'requested' THEN 'New booking request' WHEN 'quoted' THEN 'Your artist sent a quote' WHEN 'accepted' THEN 'Quote accepted' WHEN 'contract_pending' THEN 'Booking accepted · contract preparation' WHEN 'attorney_review' THEN 'Contract ready for attorney review' WHEN 'signed' THEN 'Contract signed' WHEN 'paid_deposit' THEN 'Deposit received' WHEN 'confirmed' THEN 'Booking confirmed' WHEN 'completed' THEN 'Event completed' ELSE 'Booking cancelled' END; IF b.status IN ('paid_deposit','confirmed') THEN category:='payments'; END IF; link_text:='/app/bookings'; key_text:=key_text||':'||b.status;
 ELSIF TG_TABLE_NAME='contracts' THEN
 IF TG_OP='UPDATE' AND n->>'review_status'=o->>'review_status' AND n->>'current_version'=o->>'current_version' AND n->>'attorney_id' IS NOT DISTINCT FROM o->>'attorney_id' THEN RETURN NEW; END IF;
 SELECT * INTO b FROM public.bookings WHERE id=NEW.booking_id; SELECT user_id INTO artist_user FROM public.artists WHERE id=b.artist_id; recipients:=ARRAY[b.client_id,artist_user,NEW.attorney_id]; category:='contracts'; title_text:=CASE WHEN NEW.review_status='approved' THEN 'Contract ready to sign' WHEN NEW.review_status='changes_requested' THEN 'Contract changes requested' ELSE 'Contract ready for attorney review' END; link_text:='/app/contracts'; key_text:=key_text||':'||NEW.current_version||':'||NEW.review_status||':'||coalesce(NEW.attorney_id::text,'unassigned');
 ELSIF TG_TABLE_NAME='contract_signatures' THEN
 SELECT bk.* INTO b FROM public.bookings bk JOIN public.contracts c ON c.booking_id=bk.id WHERE c.id=NEW.contract_id; SELECT user_id INTO artist_user FROM public.artists WHERE id=b.artist_id; recipients:=ARRAY[b.client_id,artist_user]; category:='contracts'; title_text:='Contract signature received'; link_text:='/app/contracts';
 ELSIF TG_TABLE_NAME='disputes' THEN
 IF TG_OP='UPDATE' AND n->>'status'=o->>'status' AND n->>'resolution'=o->>'resolution' AND n->>'refund_status'=o->>'refund_status' THEN RETURN NEW; END IF;
 SELECT * INTO b FROM public.bookings WHERE id=NEW.booking_id; SELECT user_id INTO artist_user FROM public.artists WHERE id=b.artist_id; recipients:=ARRAY[b.client_id,artist_user]; category:='disputes'; title_text:='Dispute '||NEW.status; link_text:='/app/disputes'; key_text:=key_text||':'||NEW.status||':'||md5(NEW.resolution||NEW.refund_status);
 ELSIF TG_TABLE_NAME='reviews' THEN
 recipients:=ARRAY[NEW.subject_id]; category:='reviews'; title_text:='New event review'; link_text:='/app/bookings';
 ELSIF TG_TABLE_NAME='messages' THEN
 SELECT array_agg(user_id) INTO recipients FROM public.thread_members WHERE thread_id=NEW.thread_id AND user_id<>NEW.sender_id; category:='messages'; title_text:='New message'; link_text:='/app/messages?thread='||NEW.thread_id;
 ELSIF TG_TABLE_NAME='bids' THEN
 IF TG_OP='UPDATE' AND n->>'status'=o->>'status' THEN RETURN NEW; END IF;
 SELECT client_id INTO gig_client FROM public.gigs WHERE id=NEW.gig_id; SELECT user_id INTO artist_user FROM public.artists WHERE id=NEW.artist_id; recipients:=ARRAY[gig_client,artist_user]; category:='bookings'; title_text:='Gig bid '||NEW.status; link_text:='/app/gigs'; key_text:=key_text||':'||NEW.status;
 ELSIF TG_TABLE_NAME='booking_change_requests' THEN
 SELECT * INTO b FROM public.bookings WHERE id=NEW.booking_id; SELECT user_id INTO artist_user FROM public.artists WHERE id=b.artist_id; recipients:=ARRAY[b.client_id,artist_user]; category:='bookings'; title_text:='Booking change requested'; link_text:='/app/bookings';
 ELSIF TG_TABLE_NAME='gigs' THEN
 IF TG_OP='UPDATE' AND n->>'status'=o->>'status' THEN RETURN NEW; END IF;
 recipients:=ARRAY[NEW.client_id]; category:='bookings'; title_text:='Gig '||NEW.status; link_text:='/app/gigs'; key_text:=key_text||':'||NEW.status;
 END IF;
 IF category IS NULL THEN RETURN NEW; END IF;
 IF category<>'messages' THEN recipients:=coalesce(recipients,'{}'::uuid[])||ARRAY(SELECT user_id FROM public.user_roles WHERE role='ops'); END IF;
 INSERT INTO public.notifications(user_id,title,body,kind,event_key,href) SELECT DISTINCT u,title_text,'Open Encore to review this update.',category,key_text,link_text FROM unnest(recipients) u WHERE u IS NOT NULL AND (category<>'messages' OR u<>(n->>'sender_id')::uuid) ON CONFLICT (user_id,event_key) WHERE event_key IS NOT NULL DO NOTHING;
 RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_event_notify() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER phase4_booking_event AFTER INSERT OR UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION private.encore_event_notify();
CREATE TRIGGER phase4_contract_event AFTER INSERT OR UPDATE ON public.contracts FOR EACH ROW EXECUTE FUNCTION private.encore_event_notify();
CREATE TRIGGER phase4_signature_event AFTER INSERT ON public.contract_signatures FOR EACH ROW EXECUTE FUNCTION private.encore_event_notify();
CREATE TRIGGER phase4_dispute_event AFTER INSERT OR UPDATE ON public.disputes FOR EACH ROW EXECUTE FUNCTION private.encore_event_notify();
CREATE TRIGGER phase4_review_event AFTER INSERT ON public.reviews FOR EACH ROW EXECUTE FUNCTION private.encore_event_notify();
CREATE TRIGGER phase4_message_event AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION private.encore_event_notify();
CREATE TRIGGER phase4_bid_event AFTER INSERT OR UPDATE ON public.bids FOR EACH ROW EXECUTE FUNCTION private.encore_event_notify();
CREATE TRIGGER phase4_change_event AFTER INSERT ON public.booking_change_requests FOR EACH ROW EXECUTE FUNCTION private.encore_event_notify();
CREATE TRIGGER phase4_gig_event AFTER INSERT OR UPDATE ON public.gigs FOR EACH ROW EXECUTE FUNCTION private.encore_event_notify();
CREATE TABLE public.editorial_authors(user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, granted_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.editorial_authors TO authenticated; GRANT ALL ON public.editorial_authors TO service_role;
ALTER TABLE public.editorial_authors ENABLE ROW LEVEL SECURITY;
CREATE POLICY editorial_authors_read ON public.editorial_authors FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.has_role(auth.uid(),'ops'));
CREATE FUNCTION private.encore_is_editor(_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$ SELECT EXISTS(SELECT 1 FROM public.editorial_authors WHERE user_id=_user) OR EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user AND role='ops') $$;
REVOKE ALL ON FUNCTION private.encore_is_editor(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION private.encore_is_editor(uuid) TO authenticated,service_role;
CREATE FUNCTION public.encore_is_editor(_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public,pg_temp AS $$ SELECT private.encore_is_editor(_user) $$;
REVOKE ALL ON FUNCTION public.encore_is_editor(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.encore_is_editor(uuid) TO authenticated,service_role;
CREATE TABLE public.journal_articles(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL, author_name text NOT NULL DEFAULT 'Encore Journal', slug text UNIQUE NOT NULL CHECK(slug~'^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL, excerpt text NOT NULL DEFAULT '', content jsonb NOT NULL DEFAULT '{"type":"doc","content":[]}', content_type text NOT NULL DEFAULT 'event-planning' CHECK(content_type IN ('neighborhood','event-planning','artist-spotlight')), status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','scheduled','published')), publish_at timestamptz, cover_path text, cover_alt text NOT NULL DEFAULT '', artist_id uuid REFERENCES public.artists(id), example boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.journal_articles TO anon; GRANT SELECT,INSERT,UPDATE,DELETE ON public.journal_articles TO authenticated; GRANT ALL ON public.journal_articles TO service_role;
ALTER TABLE public.journal_articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY journal_public ON public.journal_articles FOR SELECT TO anon,authenticated USING(NOT example AND (status='published' OR status='scheduled') AND publish_at IS NOT NULL AND publish_at<=now());
CREATE POLICY journal_editor_read ON public.journal_articles FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'ops') OR (public.encore_is_editor(auth.uid()) AND author_id=auth.uid()));
CREATE POLICY journal_editor_insert ON public.journal_articles FOR INSERT TO authenticated WITH CHECK(public.encore_is_editor(auth.uid()) AND author_id=auth.uid());
CREATE POLICY journal_editor_update ON public.journal_articles FOR UPDATE TO authenticated USING(public.has_role(auth.uid(),'ops') OR (public.encore_is_editor(auth.uid()) AND author_id=auth.uid())) WITH CHECK(public.has_role(auth.uid(),'ops') OR (public.encore_is_editor(auth.uid()) AND author_id=auth.uid()));
CREATE POLICY journal_editor_delete ON public.journal_articles FOR DELETE TO authenticated USING(public.has_role(auth.uid(),'ops') OR (public.encore_is_editor(auth.uid()) AND author_id=auth.uid()));
CREATE INDEX journal_publication_idx ON public.journal_articles(status,publish_at,id);
CREATE FUNCTION private.encore_journal_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$ BEGIN
 NEW.updated_at:=now();
 IF auth.uid() IS NOT NULL AND TG_OP='UPDATE' AND NEW.author_id IS DISTINCT FROM OLD.author_id THEN RAISE EXCEPTION 'Article author cannot be changed'; END IF;
 IF length(NEW.title)>200 OR length(NEW.excerpt)>600 OR length(NEW.content::text)>100000 THEN RAISE EXCEPTION 'Article exceeds content limits'; END IF;
 IF NEW.example AND (NEW.status<>'draft' OR NEW.title NOT LIKE 'DRAFT%') THEN RAISE EXCEPTION 'Draft examples cannot be published; create a reviewed article instead'; END IF;
 IF NEW.status<>'draft' AND (NEW.publish_at IS NULL OR length(trim(NEW.title))<3 OR length(trim(NEW.excerpt))<10 OR length(NEW.content::text)<50) THEN RAISE EXCEPTION 'Publication requires title, excerpt, content and date'; END IF;
 IF NEW.status='scheduled' AND (TG_OP='INSERT' OR NEW.publish_at IS DISTINCT FROM OLD.publish_at) AND NEW.publish_at<=now() THEN RAISE EXCEPTION 'Choose a future publication date'; END IF;
 IF NEW.artist_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.artists WHERE id=NEW.artist_id AND published) THEN RAISE EXCEPTION 'Spotlight must link to a published artist'; END IF;
 IF NEW.content_type='artist-spotlight' AND NEW.status<>'draft' AND NEW.artist_id IS NULL THEN RAISE EXCEPTION 'Choose an artist for the spotlight'; END IF;
 IF NEW.cover_path IS NOT NULL AND NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='encore-journal-media' AND name=NEW.cover_path AND (auth.uid() IS NULL OR (storage.foldername(name))[1]=auth.uid()::text OR public.has_role(auth.uid(),'ops'))) THEN RAISE EXCEPTION 'Choose an uploaded Journal image'; END IF;
 RETURN NEW; END $$;
REVOKE ALL ON FUNCTION private.encore_journal_guard() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER journal_guard BEFORE INSERT OR UPDATE ON public.journal_articles FOR EACH ROW EXECUTE FUNCTION private.encore_journal_guard();
CREATE FUNCTION private.encore_journal_audit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$ BEGIN INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES(auth.uid(),'journal_'||lower(TG_OP),'journal_article',coalesce(NEW.id,OLD.id),jsonb_build_object('status',coalesce(NEW.status,OLD.status))); RETURN coalesce(NEW,OLD); END $$;
REVOKE ALL ON FUNCTION private.encore_journal_audit() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER journal_audit AFTER INSERT OR UPDATE OR DELETE ON public.journal_articles FOR EACH ROW EXECUTE FUNCTION private.encore_journal_audit();
CREATE FUNCTION private.encore_grant_editor(_user uuid,_enabled boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$ BEGIN IF NOT public.has_role(auth.uid(),'ops') THEN RAISE EXCEPTION 'Ops access required'; END IF; IF _enabled THEN INSERT INTO public.editorial_authors(user_id,granted_by) VALUES(_user,auth.uid()) ON CONFLICT(user_id) DO NOTHING; ELSE DELETE FROM public.editorial_authors WHERE user_id=_user; END IF; INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES(auth.uid(),'editor_access','profile',_user,jsonb_build_object('enabled',_enabled)); END $$;
REVOKE ALL ON FUNCTION private.encore_grant_editor(uuid,boolean) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION private.encore_grant_editor(uuid,boolean) TO authenticated;
CREATE FUNCTION public.encore_grant_editor(_user uuid,_enabled boolean) RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path=public,pg_temp AS $$ SELECT private.encore_grant_editor(_user,_enabled) $$;
REVOKE ALL ON FUNCTION public.encore_grant_editor(uuid,boolean) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.encore_grant_editor(uuid,boolean) TO authenticated;