import { useId } from "react";

/** Gold four-point sparkle with a smaller companion star. */
export function EncoreSparkle({ className = "size-8" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 64 64" className={`${className} shrink-0`} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="32" y1="4" x2="32" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F3DC9B" />
          <stop offset="0.48" stopColor="#CE9F4C" />
          <stop offset="1" stopColor="#8E5F27" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${id})`}
        d="M32 6 L36.2 26.2 L56 32 L36.2 37.8 L32 58 L27.8 37.8 L8 32 L27.8 26.2 Z"
      />
      <path
        fill={`url(#${id})`}
        d="M50 4 L51.6 10.2 L58 12 L51.6 13.8 L50 20 L48.4 13.8 L42 12 L48.4 10.2 Z"
      />
    </svg>
  );
}

export function Brand({ tagline = false }: { tagline?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <EncoreSparkle className="size-7" />
      <span className="flex flex-col">
        <span className="encore-wordmark text-[1.35rem] leading-none text-foreground">ENCORE</span>
        {tagline && (
          <span className="mt-1 text-[9px] font-medium tracking-[0.22em] text-[var(--encore-brass)]">
            TALENT WORTH REPEATING
          </span>
        )}
      </span>
    </span>
  );
}
