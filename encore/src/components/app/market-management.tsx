import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveMarket } from "@/lib/app/integrations.functions";
export function MarketManagement({
  markets,
  userId,
}: {
  markets: { id: string; city: string; currency: string; time_zone: string; active: boolean }[];
  userId: string;
}) {
  const [city, setCity] = useState("");
  const [zone, setZone] = useState("America/Chicago");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const save = useServerFn(saveMarket);
  const qc = useQueryClient();
  async function update(city: string, timeZone: string, active: boolean) {
    setBusy(true);
    try {
      await save({ data: { city, timeZone, active } });
      await qc.invalidateQueries({ queryKey: ["encore", "integrations", userId] });
      setCity("");
      setStatus("City saved. Only New Orleans is approved for launch.");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "City could not save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mt-10 border-t border-border pt-6">
      <h2 className="font-serif text-2xl">Markets & cities</h2>
      <p className="mt-3 text-sm text-muted-foreground">
        US · USD only. Additional cities remain drafts pending launch approval.
      </p>
      <ul className="my-5 divide-y divide-border">
        {markets.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span>
              {m.city} · {m.currency} · {m.active ? "Active" : "Draft"}
            </span>
            <Button
              variant="outline"
              disabled={busy || (!m.active && m.city !== "New Orleans")}
              onClick={() => void update(m.city, m.time_zone, !m.active)}
            >
              {m.active ? "Pause market" : "Activate"}
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="grid max-w-xl gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void update(city, zone, false);
        }}
      >
        <label htmlFor="market-city">City</label>
        <Input
          id="market-city"
          value={city}
          maxLength={100}
          required
          onChange={(e) => setCity(e.target.value)}
        />
        <label htmlFor="market-zone">Time zone</label>
        <Input
          id="market-zone"
          value={zone}
          maxLength={100}
          required
          onChange={(e) => setZone(e.target.value)}
        />
        <Button disabled={busy} type="submit">
          Save draft city
        </Button>
      </form>
      {status && (
        <p role="status" className="mt-3 text-sm">
          {status}
        </p>
      )}
    </section>
  );
}
