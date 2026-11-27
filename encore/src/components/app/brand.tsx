export function CurtainCall() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="size-10 shrink-0 text-secondary"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-label="Curtain Call"
    >
      <path d="M6 42V22a18 18 0 0 1 36 0v20M6 42h36M10 20h28M10 20c0 10 4 16 8 18V20m20 0c0 10-4 16-8 18V20" />
      <path d="m24 24 1.7 3.5 3.8.6-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.6Z" />
    </svg>
  );
}
export function Brand() {
  return (
    <span className="inline-flex items-center gap-2">
      <CurtainCall />
      <span className="font-serif text-3xl">Encore</span>
    </span>
  );
}
