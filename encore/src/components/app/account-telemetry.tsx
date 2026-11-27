import { useSuspenseQuery } from "@tanstack/react-query";
import { integrationWorkspaceQuery } from "@/lib/app/integrations.queries";
import { ConsentedTelemetry } from "./consented-telemetry";
export function AccountTelemetry({ userId }: { userId: string }) {
  const { data } = useSuspenseQuery(integrationWorkspaceQuery(userId));
  return (
    <ConsentedTelemetry
      analytics={data.preferences.analytics_consent}
      marketing={data.preferences.marketing_consent}
    />
  );
}
