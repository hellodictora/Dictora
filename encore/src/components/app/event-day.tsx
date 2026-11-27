import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { getEventDay, recordEventDay } from "@/lib/app/event-day.functions";
import { eventDayKinds, canRecordEventDay } from "@/lib/app/event-day";
import { useLocale } from "@/lib/app/locale";
export function EventDay({
  bookingId,
  userId,
  isArtist,
  isClient,
  isOps,
}: {
  bookingId: string;
  userId: string;
  isArtist: boolean;
  isClient: boolean;
  isOps: boolean;
}) {
  const { locale } = useLocale(),
    es = locale === "es";
  const call = useServerFn(getEventDay),
    save = useServerFn(recordEventDay),
    cache = useQueryClient();
  const key = ["encore", userId, "event-day", bookingId];
  const query = useQuery({ queryKey: key, queryFn: () => call({ data: { bookingId } }) });
  const [busy, setBusy] = useState(false),
    [note, setNote] = useState(""),
    [error, setError] = useState("");
  const labels = es
    ? [
        "En camino",
        "He llegado",
        "Actuación iniciada",
        "Actuación terminada",
        "Confirmar actuación",
        "Informar incidente",
        "Pedir ayuda",
      ]
    : [
        "On my way",
        "I’ve arrived",
        "Performance started",
        "Performance ended",
        "Confirm performance",
        "Report incident",
        "Request help",
      ];
  return (
    <section className="mt-6 border-t border-border pt-5">
      <h3 className="font-serif text-2xl">{es ? "Día del evento" : "Event day"}</h3>
      <p className="mt-3 text-sm text-muted-foreground">
        {es
          ? "En una emergencia inmediata, llama al 911. Informar aquí no sustituye los servicios de emergencia."
          : "For an immediate emergency, call 911. Reporting here does not replace emergency services."}
      </p>
      {query.isPending && <p role="status">{es ? "Cargando…" : "Loading…"}</p>}
      {query.error && (
        <p role="alert">{es ? "Cronología no disponible." : "Timeline unavailable."}</p>
      )}
      <ol className="my-4 space-y-2">
        {query.data?.map((row) => (
          <li key={row.id} className="text-sm">
            <strong>
              {labels[eventDayKinds.indexOf(row.kind as (typeof eventDayKinds)[number])] ??
                row.kind}
            </strong>{" "}
            · {new Date(row.created_at).toLocaleString(es ? "es-US" : "en-US")}
            <p className="whitespace-pre-wrap break-words">{row.note}</p>
          </li>
        ))}
      </ol>
      <textarea
        aria-label={es ? "Nota del evento" : "Event note"}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={2000}
        className="min-h-20 w-full rounded-md border border-input bg-background p-3"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {eventDayKinds.map(
          (kind, i) =>
            canRecordEventDay(kind, "confirmed", isArtist, isClient, isOps) && (
              <Button
                key={kind}
                disabled={busy}
                variant="outline"
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    await save({ data: { bookingId, kind, note } });
                    setNote("");
                    await cache.invalidateQueries({ queryKey: key });
                  } catch {
                    setError(
                      es ? "No se pudo guardar la actualización." : "The update could not save.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {labels[i]}
              </Button>
            ),
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
