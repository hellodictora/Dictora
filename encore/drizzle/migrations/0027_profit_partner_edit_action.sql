DO $$ DECLARE s text;BEGIN SELECT pg_get_functiondef('private.encore_profit(text,jsonb)'::regprocedure) INTO s; s:=replace(s,'ELSIF _action=''partner_save'' THEN','ELSIF _action=''partner_update'' THEN
 IF NOT isops THEN RAISE EXCEPTION ''Ops access required''; END IF;
 UPDATE public.encore_partners SET payout_percent=(_data->>''payoutPercent'')::numeric,price=(_data->>''price'')::numeric,published=(_data->>''published'')::boolean WHERE id=(_data->>''id'')::uuid RETURNING id INTO rid;
 IF rid IS NULL THEN RAISE EXCEPTION ''Partner unavailable''; END IF;
ELSIF _action=''partner_save'' THEN');EXECUTE s;END $$;