/** The Encore curtain mark: navy proscenium and brass star, brass on a dark ground. */
export function CurtainCall({ className = "size-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      className={`${className} shrink-0 text-[#14202E] [.encore-dark_&]:text-[#C8A96A]`}
      aria-hidden="true"
    >
      <path
        d="M44 199 V100 A76 76 0 0 1 196 100 V199"
        fill="none"
        stroke="currentColor"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M58 102 A62 62 0 0 1 112 42 C104 84 94 122 74 150 C82 170 78 190 66 204 L58 204 Z"
        fill="currentColor"
      />
      <path
        d="M182 102 A62 62 0 0 0 128 42 C136 84 146 122 166 150 C158 170 162 190 174 204 L182 204 Z"
        fill="currentColor"
      />
      <path
        d="M120 117 L124.4 128.9 L137.1 129.4 L127.1 137.3 L130.6 149.6 L120 142.5 L109.4 149.6 L112.9 137.3 L102.9 129.4 L115.6 128.9 Z"
        className="fill-[#8A6D35] [.encore-dark_&]:fill-[#F4F1EA]"
      />
      <path
        d="M30 204 H210"
        fill="none"
        stroke="currentColor"
        strokeWidth="10"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Brand() {
  return (
    <span className="inline-flex items-center gap-2">
      <CurtainCall />
      <span className="font-serif text-2xl leading-none">Encore</span>
    </span>
  );
}
