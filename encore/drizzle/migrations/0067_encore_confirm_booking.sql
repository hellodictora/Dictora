ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS event_end timestamptz,
  ADD COLUMN IF NOT EXISTS event_time_zone text NOT NULL DEFAULT 'America/Chicago';

ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_event_end_after_start;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_event_end_after_start
  CHECK (event_end IS NULL OR event_date IS NULL OR event_end > event_date);

CREATE TABLE IF NOT EXISTS public.encore_booking_confirmations (
  token uuid PRIMARY KEY,
  booking_id uuid NOT NULL REFERENCES public.bookings(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.encore_booking_confirmations TO service_role;
ALTER TABLE public.encore_booking_confirmations ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION private.encore_calendar_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
  a public.artists;
  start_time timestamptz;
  end_time timestamptz;
BEGIN
  IF TG_OP = 'INSERT' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    DELETE FROM public.availability WHERE booking_id = NEW.id;
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status = 'confirmed' AND OLD.status IS DISTINCT FROM 'confirmed' THEN
    SELECT * INTO a FROM public.artists WHERE id = NEW.artist_id FOR UPDATE;
    IF a.id IS NULL THEN RAISE EXCEPTION 'Artist unavailable'; END IF;
    IF NEW.event_date IS NULL OR NEW.event_end IS NULL OR coalesce(NEW.event_time, '') = '' THEN
      RAISE EXCEPTION 'Add the start and end time before confirming this time';
    END IF;
    start_time := NEW.event_date;
    end_time := NEW.event_end;
    IF a.buffer_minutes > 0 THEN
      start_time := start_time - make_interval(mins => a.buffer_minutes);
      end_time := end_time + make_interval(mins => a.buffer_minutes);
    END IF;
    IF EXISTS (
      SELECT 1 FROM public.availability
      WHERE artist_id = a.id
        AND state IN ('blocked', 'booked')
        AND starts_at < end_time
        AND ends_at > start_time
        AND booking_id IS DISTINCT FROM NEW.id
    ) THEN
      RAISE EXCEPTION 'This time is no longer open. Request another time.';
    END IF;
    DELETE FROM public.availability WHERE booking_id = NEW.id AND state = 'booked';
    INSERT INTO public.availability (artist_id, starts_at, ends_at, state, booking_id)
    VALUES (a.id, start_time, end_time, 'booked', NEW.id);
  END IF;
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION private.encore_calendar_guard() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.encore_confirm_booking(_data jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
  u uuid := auth.uid();
  b public.bookings;
  token uuid;
  known uuid;
  zone text;
  start_local timestamp;
  end_local timestamp;
  start_ts timestamptz;
  end_ts timestamptz;
BEGIN
  PERFORM private.encore_require_legal();
  IF u IS NULL OR NOT private.encore_account_active() THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501';
  END IF;
  IF octet_length(_data::text) > 4000 OR jsonb_typeof(_data) <> 'object' THEN
    RAISE EXCEPTION 'Invalid request';
  END IF;
  token := nullif(_data->>'token', '')::uuid;
  IF token IS NULL THEN RAISE EXCEPTION 'Confirmation token required'; END IF;
  SELECT booking_id INTO known FROM public.encore_booking_confirmations WHERE token = token;
  IF known IS NOT NULL THEN
    RETURN jsonb_build_object('id', known, 'outcome', 'same', 'message', 'This booking is already confirmed.');
  END IF;
  SELECT * INTO b FROM public.bookings WHERE id = nullif(_data->>'bookingId', '')::uuid FOR UPDATE;
  IF b.id IS NULL OR (b.client_id IS DISTINCT FROM u AND NOT private.has_role(u, 'ops')) THEN
    RAISE EXCEPTION 'Only the guest can confirm this booking' USING ERRCODE = '42501';
  END IF;
  PERFORM 1 FROM public.artists WHERE id = b.artist_id FOR UPDATE;
  IF b.status = 'confirmed' THEN
    INSERT INTO public.encore_booking_confirmations (token, booking_id) VALUES (token, b.id);
    RETURN jsonb_build_object('id', b.id, 'outcome', 'same', 'message', 'This booking is already confirmed.');
  END IF;
  IF b.status <> 'paid_deposit' THEN
    RETURN jsonb_build_object('id', b.id, 'outcome', 'not-ready', 'message', 'This booking is not ready to confirm.');
  END IF;
  zone := coalesce(nullif(_data->>'timeZone', ''), nullif(b.event_time_zone, ''), 'America/Chicago');
  IF NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = zone) THEN
    RAISE EXCEPTION 'Choose the event time zone';
  END IF;
  IF nullif(_data->>'start', '') IS NOT NULL AND nullif(_data->>'end', '') IS NOT NULL THEN
    IF _data->>'start' !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR _data->>'end' !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN
      RAISE EXCEPTION 'Add the start and end time before confirming this time';
    END IF;
    start_local := (to_char(b.event_date AT TIME ZONE zone, 'YYYY-MM-DD') || ' ' || (_data->>'start'))::timestamp;
    end_local := (to_char(b.event_date AT TIME ZONE zone, 'YYYY-MM-DD') || ' ' || (_data->>'end'))::timestamp;
    IF end_local <= start_local THEN end_local := end_local + interval '1 day'; END IF;
    start_ts := start_local AT TIME ZONE zone;
    end_ts := end_local AT TIME ZONE zone;
  ELSE
    start_ts := b.event_date;
    end_ts := b.event_end;
  END IF;
  IF start_ts IS NULL OR end_ts IS NULL OR coalesce(nullif(_data->>'start', ''), nullif(b.event_time, '')) IS NULL THEN
    RETURN jsonb_build_object(
      'id', b.id,
      'outcome', 'needs-time',
      'message', 'Add the start and end time before confirming this time.'
    );
  END IF;
  BEGIN
    UPDATE public.bookings
      SET event_date = start_ts,
          event_end = end_ts,
          event_time = coalesce(nullif(_data->>'start', ''), b.event_time),
          event_time_zone = zone,
          status = 'confirmed'
      WHERE id = b.id AND status = 'paid_deposit';
    INSERT INTO public.encore_booking_confirmations (token, booking_id) VALUES (token, b.id);
    RETURN jsonb_build_object('id', b.id, 'outcome', 'confirmed', 'message', 'Booking confirmed.');
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM LIKE 'This time is no longer open%' THEN
        RETURN jsonb_build_object(
          'id', b.id,
          'outcome', 'taken',
          'message', 'This time is no longer open. Request another time.',
          'action', 'request-another-time'
        );
      END IF;
      RAISE;
  END;
END $$;

REVOKE ALL ON FUNCTION public.encore_confirm_booking(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.encore_confirm_booking(jsonb) TO authenticated;
