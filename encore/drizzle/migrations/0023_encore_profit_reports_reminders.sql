CREATE FUNCTION private.encore_profit_report() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ BEGIN
IF NOT private.has_role(auth.uid(),'ops') THEN RAISE EXCEPTION 'Ops access required'; END IF;
INSERT INTO public.audit_log(actor_id,action,entity_type) VALUES(auth.uid(),'profit_report_inspect','profit');
RETURN jsonb_build_object('flags',coalesce((SELECT jsonb_agg(jsonb_build_object('threadId',f.thread_id,'kinds',f.kinds,'at',f.created_at,'quiet',NOT EXISTS(SELECT 1 FROM public.messages m WHERE m.thread_id=f.thread_id AND m.sender_id<>f.sender_id AND m.created_at>f.created_at) AND f.created_at<now()-interval '48 hours')) FROM (SELECT * FROM public.encore_contact_flags ORDER BY created_at DESC LIMIT 200) f),'[]'::jsonb),'partners',coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'payoutPercent',p.payout_percent,'attributions',(SELECT count(*) FROM public.encore_events e WHERE e.referral_id=p.id))) FROM public.encore_partners p),'[]'::jsonb)); END $$;
REVOKE ALL ON FUNCTION private.encore_profit_report() FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION private.encore_profit_report() TO authenticated;
CREATE FUNCTION public.encore_profit_report() RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_profit_report() $$;
REVOKE ALL ON FUNCTION public.encore_profit_report() FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.encore_profit_report() TO authenticated;
CREATE FUNCTION private.encore_due_reminders() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE r public.encore_reminders; n integer:=0; settings jsonb; BEGIN
FOR r IN SELECT * FROM public.encore_reminders WHERE user_id=auth.uid() AND enabled AND next_on<=current_date AND (last_sent_on IS NULL OR last_sent_on<next_on) FOR UPDATE LOOP
SELECT p.settings INTO settings FROM public.notification_preferences p WHERE p.user_id=r.user_id;
IF coalesce((settings->'booking'->>'inApp')::boolean,true) THEN
INSERT INTO public.notifications(user_id,title,body,kind,href,event_key) VALUES(r.user_id,'Your annual event is coming around','Revisit your artists and plan your next event.','booking','/app/bookings','annual:'||r.id||':'||r.next_on) ON CONFLICT DO NOTHING;n:=n+1;
END IF;
UPDATE public.encore_reminders SET last_sent_on=current_date,next_on=(r.next_on+interval '1 year')::date WHERE id=r.id;
END LOOP; RETURN n; END $$;
REVOKE ALL ON FUNCTION private.encore_due_reminders() FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION private.encore_due_reminders() TO authenticated;
CREATE FUNCTION public.encore_due_reminders() RETURNS integer LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_due_reminders() $$;
REVOKE ALL ON FUNCTION public.encore_due_reminders() FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.encore_due_reminders() TO authenticated;
ALTER TABLE public.encore_company_members ADD COLUMN accepted boolean NOT NULL DEFAULT false;
UPDATE public.encore_company_members m SET accepted=true FROM public.encore_companies c WHERE c.id=m.company_id AND c.owner_id=m.user_id;
CREATE OR REPLACE FUNCTION private.encore_company_member(c uuid,u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,private AS $$ SELECT EXISTS(SELECT 1 FROM public.encore_company_members WHERE company_id=c AND user_id=u AND accepted) $$;
CREATE POLICY member_invitation_read ON public.encore_company_members FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE FUNCTION private.encore_accept_company(c uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ BEGIN PERFORM private.encore_require_legal();UPDATE public.encore_company_members SET accepted=true WHERE company_id=c AND user_id=auth.uid();IF NOT FOUND THEN RAISE EXCEPTION 'Invitation required';END IF;END $$;
REVOKE ALL ON FUNCTION private.encore_accept_company(uuid) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION private.encore_accept_company(uuid) TO authenticated;
CREATE FUNCTION public.encore_accept_company(c uuid) RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_accept_company(c) $$;
REVOKE ALL ON FUNCTION public.encore_accept_company(uuid) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.encore_accept_company(uuid) TO authenticated;
CREATE FUNCTION private.encore_owner_member() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ BEGIN IF EXISTS(SELECT 1 FROM public.encore_companies WHERE id=NEW.company_id AND owner_id=NEW.user_id) THEN NEW.accepted:=true; END IF; RETURN NEW;END $$;
REVOKE ALL ON FUNCTION private.encore_owner_member() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER company_owner_membership BEFORE INSERT ON public.encore_company_members FOR EACH ROW EXECUTE FUNCTION private.encore_owner_member();