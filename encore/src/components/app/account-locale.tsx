import { useSuspenseQuery } from "@tanstack/react-query";
import { integrationWorkspaceQuery } from "@/lib/app/integrations.queries";
import { LocaleProvider } from "@/lib/app/locale";
import type { ReactNode } from "react";
export function AccountLocale({ userId, children }: { userId: string; children: ReactNode }) {
  const { data } = useSuspenseQuery(integrationWorkspaceQuery(userId));
  return <LocaleProvider locale={data.preferences.locale}>{children}</LocaleProvider>;
}
