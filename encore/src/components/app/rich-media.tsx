import { useState } from "react";
import { Button } from "@/components/ui/button";
import { mediaEmbedSource } from "@/lib/app/rich-media";
export function RichMedia({ url, title }: { url: string; title: string }) {
  const [consent, setConsent] = useState(false);
  const source = mediaEmbedSource(url);
  if (!source) return null;
  return (
    <section aria-label={title} className="mt-4">
      <h3 className="text-sm font-medium">{title}</h3>
      {consent ? (
        <iframe
          title={title}
          src={source}
          loading="lazy"
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-presentation"
          allow="encrypted-media; fullscreen"
          className="mt-3 aspect-video w-full border-0"
        />
      ) : (
        <Button className="mt-3" variant="outline" onClick={() => setConsent(true)}>
          Load external media
        </Button>
      )}
    </section>
  );
}
