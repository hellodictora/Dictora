/** A person's picture: a circular photo at the far left of their name. */
export function PersonFace({
  src,
  name,
  className = "size-12",
}: {
  src?: string | null | undefined;
  name: string;
  className?: string;
}) {
  if (!src) {
    return (
      <span
        aria-hidden="true"
        className={`${className} grid shrink-0 place-items-center rounded-full bg-muted text-sm font-medium`}
      >
        {name.trim().charAt(0).toUpperCase() || "?"}
      </span>
    );
  }
  return (
    <img src={src} alt="" width={48} height={48} className={`${className} shrink-0 rounded-full object-cover`} />
  );
}
