CREATE OR REPLACE FUNCTION private.encore_profit_price() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE p public.pricing_policy; pct numeric; travel numeric; BEGIN
 IF TG_OP='UPDATE' AND OLD.status NOT IN ('requested','quoted') THEN NEW.artist_service_fee:=OLD.artist_service_fee;NEW.artist_net_payout:=OLD.artist_net_payout;NEW.legal_remittance:=OLD.legal_remittance;NEW.attorney_billing_snapshot:=OLD.attorney_billing_snapshot;NEW.profit_pricing:=OLD.profit_pricing;RETURN NEW;END IF;
 SELECT * INTO p FROM public.pricing_policy WHERE id=true;
 IF NOT coalesce(p.profit_enabled,false) THEN NEW.artist_service_fee:=0;NEW.artist_net_payout:=NEW.artist_rate-NEW.attorney_fee;NEW.profit_pricing:=false;RETURN NEW;END IF;
 travel:=CASE WHEN p.travel_rule ~ '^flat:[0-9]+(\.[0-9]{1,2})?$' THEN split_part(p.travel_rule,':',2)::numeric WHEN lower(p.travel_rule) IN ('none','included','no travel charge') THEN 0 ELSE NULL END;
 pct:=CASE WHEN EXISTS(SELECT 1 FROM public.encore_pro_entitlements WHERE artist_id=NEW.artist_id AND active AND expires_at>now()) AND p.pro_artist_fee_percent IS NOT NULL THEN p.pro_artist_fee_percent ELSE p.artist_fee_percent END;
 NEW.encore_fee:=CASE WHEN p.client_service_percent IS NOT NULL AND p.minimum_fee IS NOT NULL THEN greatest(round(NEW.artist_rate*p.client_service_percent/100,2),p.minimum_fee) ELSE 0 END;
 NEW.artist_service_fee:=coalesce(round(NEW.artist_rate*pct/100,2),0);NEW.travel:=coalesce(travel,0);NEW.tax:=coalesce(round((NEW.artist_rate+NEW.encore_fee+NEW.travel)*p.tax_percent/100,2),0);NEW.attorney_fee:=coalesce(p.attorney_fee,0);
 NEW.attorney_billing_snapshot:=p.attorney_billing;NEW.legal_remittance:=CASE WHEN p.attorney_billing='collect_remit' THEN NEW.attorney_fee ELSE 0 END;NEW.artist_net_payout:=NEW.artist_rate-NEW.artist_service_fee-NEW.attorney_fee;NEW.profit_pricing:=true;
 NEW.pricing_ready:=coalesce(p.confirmed AND p.client_service_percent IS NOT NULL AND p.minimum_fee IS NOT NULL AND pct IS NOT NULL AND p.tax_percent IS NOT NULL AND travel IS NOT NULL AND p.deposit_percent IS NOT NULL AND p.attorney_fee IS NOT NULL AND NEW.artist_net_payout>=0 AND (p.attorney_billing<>'collect_remit' OR p.counsel_confirmed),false);RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION private.encore_due_reminders() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ DECLARE r public.encore_reminders; n integer:=0; settings jsonb; BEGIN
FOR r IN SELECT * FROM public.encore_reminders WHERE user_id=auth.uid() AND enabled AND next_on<=current_date AND (last_sent_on IS NULL OR last_sent_on<next_on) FOR UPDATE LOOP
SELECT p.settings INTO settings FROM public.notification_preferences p WHERE p.user_id=r.user_id;
IF coalesce((settings->'bookings'->>'inApp')::boolean,true) THEN
INSERT INTO public.notifications(user_id,title,body,kind,href,event_key) VALUES(r.user_id,'Your annual event is coming around','Revisit your artists and plan your next event.','bookings','/app/bookings','annual:'||r.id||':'||r.next_on) ON CONFLICT DO NOTHING;n:=n+1;END IF;
UPDATE public.encore_reminders SET last_sent_on=current_date,next_on=(r.next_on+interval '1 year')::date WHERE id=r.id;
END LOOP;RETURN n;END $$;
CREATE FUNCTION private.encore_profit_input_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$ BEGIN
IF octet_length(row_to_json(NEW)::text)>32000 THEN RAISE EXCEPTION 'Input too large'; END IF;
IF TG_TABLE_NAME='pricing_policy' AND NEW.pro_artist_fee_percent IS NOT NULL AND NEW.artist_fee_percent IS NOT NULL AND NEW.pro_artist_fee_percent>NEW.artist_fee_percent THEN RAISE EXCEPTION 'Pro fee must not exceed standard artist fee';END IF;RETURN NEW;END $$;
REVOKE ALL ON FUNCTION private.encore_profit_input_guard() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER profit_policy_input BEFORE INSERT OR UPDATE ON public.pricing_policy FOR EACH ROW EXECUTE FUNCTION private.encore_profit_input_guard();
CREATE POLICY member_service ON public.encore_company_members FOR ALL TO service_role USING(true) WITH CHECK(true);
CREATE POLICY pro_service ON public.encore_pro_entitlements FOR ALL TO service_role USING(true) WITH CHECK(true);