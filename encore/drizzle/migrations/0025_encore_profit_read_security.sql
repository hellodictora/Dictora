CREATE FUNCTION private.encore_safe_messages() RETURNS SETOF public.messages LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,private AS $$ DECLARE m public.messages; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required';END IF;
FOR m IN SELECT * FROM public.messages WHERE private.thread_participant(thread_id,auth.uid()) OR private.has_role(auth.uid(),'ops') ORDER BY created_at LIMIT 2000 LOOP
IF NOT EXISTS(SELECT 1 FROM public.message_threads t JOIN public.bookings b ON b.id=t.booking_id WHERE t.id=m.thread_id AND b.status IN ('paid_deposit','confirmed','completed')) THEN m.body:=public.encore_mask_contact(m.body);END IF;RETURN NEXT m;END LOOP;END $$;
REVOKE ALL ON FUNCTION private.encore_safe_messages() FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION private.encore_safe_messages() TO authenticated;
CREATE FUNCTION public.encore_safe_messages() RETURNS SETOF public.messages LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public,private AS $$ SELECT * FROM private.encore_safe_messages() $$;
REVOKE ALL ON FUNCTION public.encore_safe_messages() FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.encore_safe_messages() TO authenticated;
REVOKE SELECT ON public.messages FROM authenticated;GRANT SELECT(id,thread_id,sender_id,created_at,client_token,moderated) ON public.messages TO authenticated;
CREATE FUNCTION private.encore_safe_message(_thread uuid,_token uuid,_body text) RETURNS public.messages LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE m public.messages; BEGIN
PERFORM private.encore_require_legal();
IF auth.uid() IS NULL OR NOT private.thread_participant(_thread,auth.uid()) OR length(_body) NOT BETWEEN 1 AND 16000 THEN RAISE EXCEPTION 'Participant message required';END IF;
SELECT * INTO m FROM public.messages WHERE sender_id=auth.uid() AND client_token=_token;
IF NOT FOUND THEN INSERT INTO public.messages(thread_id,sender_id,body,client_token) VALUES(_thread,auth.uid(),_body,_token) RETURNING * INTO m;END IF;
IF NOT EXISTS(SELECT 1 FROM public.message_threads t JOIN public.bookings b ON b.id=t.booking_id WHERE t.id=m.thread_id AND b.status IN ('paid_deposit','confirmed','completed')) THEN m.body:=public.encore_mask_contact(m.body);END IF;RETURN m;END $$;
REVOKE ALL ON FUNCTION private.encore_safe_message(uuid,uuid,text) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION private.encore_safe_message(uuid,uuid,text) TO authenticated;
CREATE FUNCTION public.encore_safe_message(_thread uuid,_token uuid,_body text) RETURNS public.messages LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_safe_message(_thread,_token,_body) $$;
REVOKE ALL ON FUNCTION public.encore_safe_message(uuid,uuid,text) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.encore_safe_message(uuid,uuid,text) TO authenticated;
CREATE FUNCTION private.encore_update_partner(_id uuid,_percent numeric,_price numeric,_published boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ BEGIN
PERFORM private.encore_require_legal();IF NOT private.has_role(auth.uid(),'ops') THEN RAISE EXCEPTION 'Ops access required';END IF;
UPDATE public.encore_partners SET payout_percent=_percent,price=_price,published=_published WHERE id=_id;IF NOT FOUND THEN RAISE EXCEPTION 'Partner unavailable';END IF;
INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id) VALUES(auth.uid(),'profit_partner_update','profit',_id);END $$;
REVOKE ALL ON FUNCTION private.encore_update_partner(uuid,numeric,numeric,boolean) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION private.encore_update_partner(uuid,numeric,numeric,boolean) TO authenticated;
CREATE FUNCTION public.encore_update_partner(_id uuid,_percent numeric,_price numeric,_published boolean) RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path=public,private AS $$ SELECT private.encore_update_partner(_id,_percent,_price,_published) $$;
REVOKE ALL ON FUNCTION public.encore_update_partner(uuid,numeric,numeric,boolean) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.encore_update_partner(uuid,numeric,numeric,boolean) TO authenticated;