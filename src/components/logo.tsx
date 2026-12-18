import Link from "next/link";

/** Blue checklist logo, matching the original TaskFlow App. */
export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-[13px] bg-accent text-white ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="m3.5 7 1.8 1.8L8.5 5.5" />
        <path d="m3.5 15 1.8 1.8 3.2-3.3" />
        <path d="M12.5 7h8" />
        <path d="M12.5 15h8" opacity="0.75" />
      </svg>
    </span>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="TaskFlow home">
      <LogoMark />
      <span className="text-xl font-extrabold tracking-tight">TaskFlow</span>
    </Link>
  );
}
