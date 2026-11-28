DROP POLICY IF EXISTS artists_catalog ON public.artists;
CREATE POLICY artists_catalog ON public.artists FOR SELECT TO anon,authenticated USING(published);
DROP POLICY IF EXISTS packages_catalog ON public.packages;
CREATE POLICY packages_catalog ON public.packages FOR SELECT TO anon,authenticated USING(EXISTS(SELECT 1 FROM public.artists a WHERE a.id=artist_id AND a.published));
