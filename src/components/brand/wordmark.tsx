import { LOGO } from "@/components/brand/brand-paths";

/** The logo: p's stem runs down and becomes the first leg of m. */
export function WordmarkArt() {
  return <svg className="wm" viewBox={LOGO.box} aria-hidden="true"><path d={LOGO.d} /></svg>;
}

/** Printer's registration mark. */
export function Reg({ className = "" }: { className?: string }) {
  return (
    <svg className={`reg ${className}`} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <circle cx="12" cy="12" r="6" /><path d="M12 0V24M0 12H24" />
    </svg>
  );
}
