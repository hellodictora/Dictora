import { useEffect, useRef, useState } from "react";
import type { CatalogArtist } from "./artist-grid";
import { neighborhoodPoint } from "@/lib/app/marketplace";
import { Button } from "@/components/ui/button";
export default function DiscoveryMap({
  artists,
  onSelect,
}: {
  artists: CatalogArtist[];
  onSelect: (slug: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [style, setStyle] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void fetch("/api/map/style", { headers: { accept: "application/json" } })
      .then((response) => {
        if (!cancelled) setStyle(response.ok ? "/api/map/style" : null);
      })
      .catch(() => {
        if (!cancelled) setStyle(null);
      })
      .finally(() => {
        if (!cancelled) setChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    if (!style) return;
    let dispose = () => {};
    let cancelled = false;
    void import("maplibre-gl")
      .then((maplibre) => {
        if (cancelled || !container.current) return;
        const map = new maplibre.Map({
          container: container.current,
          center: [-90.074, 29.96],
          zoom: 11,
          style,
          attributionControl: { compact: true },
        });
        dispose = () => map.remove();
        map.on("error", () => {
          if (!cancelled)
            setError(
              "The map is unavailable. You can still choose an artist below or return to grid view.",
            );
        });
        map.addControl(new maplibre.NavigationControl(), "top-right");
        map.on("load", () => {
          const groups = new Map<string, CatalogArtist[]>();
          for (const artist of artists) {
            const group = groups.get(artist.neighborhood) || [];
            group.push(artist);
            groups.set(artist.neighborhood, group);
          }
          for (const [name, group] of groups) {
            const point = neighborhoodPoint(name);
            if (!point) continue;
            const content = document.createElement("div");
            const title = document.createElement("strong");
            title.textContent = `${name} · ${group.length} artists`;
            content.appendChild(title);
            for (const artist of group) {
              const link = document.createElement("button");
              link.className = "encore-map-link";
              link.textContent = artist.stage_name;
              link.onclick = () => onSelect(artist.slug);
              content.appendChild(link);
            }
            new maplibre.Marker()
              .setLngLat(point)
              .setPopup(new maplibre.Popup({ maxWidth: "280px" }).setDOMContent(content))
              .addTo(map);
          }
        });
      })
      .catch(() => {
        dispose();
        if (!cancelled)
          setError(
            "The map could not load. You can still choose an artist below or return to grid view.",
          );
      });
    return () => {
      cancelled = true;
      dispose();
    };
  }, [artists, onSelect, style]);
  return (
    <section aria-label="Artist neighborhood map">
      <div
        ref={container}
        className={
          style ? "h-[560px] w-full overflow-hidden rounded-md border border-border" : "hidden"
        }
      />
      {checked && (error || !style) ? (
        <>
          <p role="alert" className="mt-3">
            {error || "Map connection pending. Browse artists by neighborhood below."}
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {artists.map((a) => (
              <li key={a.id}>
                <Button variant="link" onClick={() => onSelect(a.slug)}>
                  {a.stage_name} · {a.neighborhood}
                </Button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          Approximate neighborhoods · not artist addresses. Pins group artists by neighborhood.
        </p>
      )}
    </section>
  );
}
