ALTER POLICY evidence_participant_file_read ON storage.objects USING (bucket_id='encore-private-documents' AND EXISTS (SELECT 1 FROM public.dispute_evidence e JOIN public.disputes d ON d.id=e.dispute_id WHERE e.path=objects.name AND (e.user_id=auth.uid() OR public.booking_participant(d.booking_id,auth.uid()) OR public.has_role(auth.uid(),'ops'))));
ALTER POLICY pricing_public_read ON public.pricing_policy USING (id=true);
ALTER POLICY pricing_read ON public.pricing_policy USING (id=true);
-- No public direct writes are required for these surfaces.
REVOKE INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER ON public.profiles,public.pricing_policy,public.availability FROM anon;
GRANT ALL ON public.profiles,public.pricing_policy,public.availability TO service_role;