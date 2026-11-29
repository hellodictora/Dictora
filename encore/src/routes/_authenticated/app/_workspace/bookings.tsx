import { createFileRoute } from "@tanstack/react-router";
import { activityQuery } from "@/lib/app/queries";
import { supabasePublicConfigured } from "@/lib/app/supabase-configured";
import { appHead } from "@/lib/app/schemas";
import { BookingWorkspace } from "@/components/app/booking-workspace";
import { AppError, AppLoading } from "@/components/app/states";
export const Route = createFileRoute("/_authenticated/app/_workspace/bookings")({
  staticData: { sitemap: false },
  head: () => appHead("Bookings", "Requests, itemized quotes and your Encore event timeline."),
  loader: ({ context }) => {
    if (!supabasePublicConfigured()) return null;
    return context.queryClient.ensureQueryData(activityQuery());
  },
  component: BookingWorkspace,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: () => <p>Booking not found.</p>,
});
