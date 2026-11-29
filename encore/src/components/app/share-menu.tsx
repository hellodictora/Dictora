import { useState } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { growthLink, shareDestination, type ShareChannel } from "@/lib/app/growth";
import { encoreMobile } from "@/lib/mobile-config";
import { shareEncore } from "@/lib/mobile";
import { useLocale } from "@/lib/app/locale";
export function ShareMenu({
  title,
  path,
  compact = false,
}: {
  title: string;
  path: string;
  compact?: boolean;
}) {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  async function share(channel: ShareChannel) {
    try {
      const url = growthLink(encoreMobile.origin, path, channel);
      const destination = shareDestination(channel, url, title);
      if (destination) window.open(destination, "_blank", "noopener,noreferrer");
      else setStatus(await shareEncore(title, new URL(url).pathname + new URL(url).search));
    } catch {
      setStatus("Sharing is unavailable. Please copy the page address.");
    }
  }
  return (
    <div>
      <Button
        variant="outline"
        size={compact ? "icon" : "default"}
        className={compact ? "size-11 lg:h-9 lg:w-auto lg:px-4" : undefined}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={locale === "es" ? "Compartir" : "Share"}
      >
        <Share2 />
        <span className={compact ? "max-lg:sr-only" : undefined}>
          {locale === "es" ? "Compartir" : "Share"}
        </span>
      </Button>
      {open && (
        <div className="mt-3 flex max-w-md flex-wrap gap-2">
          {(["native", "facebook", "x", "whatsapp", "sms", "instagram"] as const).map((channel) => (
            <Button key={channel} size="sm" variant="outline" onClick={() => void share(channel)}>
              {
                {
                  native: "Share or copy link",
                  facebook: "Facebook",
                  x: "X",
                  whatsapp: "WhatsApp",
                  sms: "SMS",
                  instagram: "Instagram · share link",
                }[channel]
              }
            </Button>
          ))}
        </div>
      )}
      {status && (
        <p role="status" className="mt-2 text-sm">
          {status}
        </p>
      )}
    </div>
  );
}
