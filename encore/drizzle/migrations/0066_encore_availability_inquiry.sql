ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS inquiry_key uuid;
CREATE UNIQUE INDEX IF NOT EXISTS bookings_inquiry_key_unique ON public.bookings (inquiry_key) WHERE inquiry_key IS NOT NULL;

CREATE OR REPLACE FUNCTION public.encore_availability_inquiry(_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private AS $$
DECLARE
  u uuid := auth.uid();
  key uuid;
  existing uuid;
  result jsonb;
  rid uuid;
  saved_date text;
  saved_guests integer;
  saved_name text;
  notified boolean := false;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501'; END IF;
  IF octet_length(_data::text) > 16000 OR jsonb_typeof(_data) <> 'object' THEN RAISE EXCEPTION 'Invalid request'; END IF;
  key := nullif(_data->>'inquiryKey', '')::uuid;
  IF key IS NULL THEN RAISE EXCEPTION 'Inquiry key required'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(key::text));
  SELECT id INTO existing FROM public.bookings WHERE inquiry_key = key AND client_id = u;
  IF existing IS NOT NULL THEN
    SELECT to_char(b.event_date AT TIME ZONE 'America/Chicago', 'YYYY-MM-DD'), b.guests, a.stage_name
      INTO saved_date, saved_guests, saved_name
      FROM public.bookings b
      JOIN public.artists a ON a.id = b.artist_id
      WHERE b.id = existing;
    RETURN jsonb_build_object(
      'id', existing,
      'accepted', true,
      'duplicate', true,
      'notified', false,
      'artistName', saved_name,
      'date', saved_date,
      'guests', saved_guests,
      'href', '/app/bookings'
    );
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.packages p
    JOIN public.artists a ON a.id = p.artist_id
    WHERE p.id = (_data->>'packageId')::uuid
      AND a.id = (_data->>'artistId')::uuid
      AND a.published
  ) THEN RAISE EXCEPTION 'Artist unavailable'; END IF;
  result := public.encore_marketplace(
    'request',
    jsonb_build_object(
      'packageId', _data->>'packageId',
      'eventType', _data->>'eventType',
      'date', _data->>'date',
      'time', _data->>'time',
      'guests', (_data->>'guests')::int,
      'venue', _data->>'venue',
      'notes', coalesce(_data->>'notes', ''),
      'addOns', coalesce(_data->'addOns', '[]'::jsonb)
    )
  );
  rid := (result->>'id')::uuid;
  UPDATE public.bookings SET inquiry_key = key WHERE id = rid AND client_id = u;
  IF NOT FOUND THEN RAISE EXCEPTION 'Inquiry was not saved'; END IF;
  SELECT to_char(b.event_date AT TIME ZONE 'America/Chicago', 'YYYY-MM-DD'), b.guests, a.stage_name
    INTO saved_date, saved_guests, saved_name
    FROM public.bookings b
    JOIN public.artists a ON a.id = b.artist_id
    WHERE b.id = rid;
  notified := EXISTS (
    SELECT 1
    FROM public.notifications n
    JOIN public.artists a ON a.user_id = n.user_id
    JOIN public.bookings b ON b.artist_id = a.id AND b.id = rid
    WHERE n.event_key LIKE 'bookings:' || rid::text || ':%'
      AND n.email_state IN ('sent', 'delivered')
  );
  RETURN jsonb_build_object(
    'id', rid,
    'accepted', true,
    'duplicate', false,
    'notified', notified,
    'artistName', saved_name,
    'date', saved_date,
    'guests', saved_guests,
    'href', '/app/bookings'
  );
END $$;

REVOKE ALL ON FUNCTION public.encore_availability_inquiry(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.encore_availability_inquiry(jsonb) TO authenticated;
