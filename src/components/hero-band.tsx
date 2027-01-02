import type { ReactNode } from "react";

// A diamond lattice, drawn with two sets of diagonal hairlines.
const LATTICE = [45, -45]
  .map(
    (angle) =>
      `repeating-linear-gradient(${angle}deg, var(--rule) 0 1px, transparent 1px 26px)`
  )
  .join(", ");
const FADE = "linear-gradient(to left, black, transparent 60%)";

interface HeroBandProps {
  /** Any CSS colour: the light the band is lit with. */
  color: string;
  children: ReactNode;
}

/** The full-width band that opens a page with no photo. */
export function HeroBand({ color, children }: HeroBandProps) {
  return (
    <div className="full-bleed isolate overflow-hidden border-b border-rule bg-surface-raised">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background: `radial-gradient(70% 110% at 85% 0%, color-mix(in srgb, ${color} 22%, transparent), transparent 70%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{ backgroundImage: LATTICE, maskImage: FADE }}
      />
      {children}
    </div>
  );
}
