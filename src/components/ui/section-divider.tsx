import type { ReactNode } from "react";
import { ArkanaPattern } from "@/components/ui/arkana-pattern";

// A fixed, symmetric glyph - the divider mark stays identical everywhere
const DIVIDER_GLYPH = {
  left: true,
  right: true,
  top: false,
  bottom: false,
  top_left_ray: false,
  top_right_ray: false,
  bottom_left_ray: false,
  bottom_right_ray: false,
  top_left_left_side: true,
  top_top_left_side: true,
  top_top_right_side: true,
  top_right_right_side: true,
  bottom_right_right_side: true,
  bottom_bottom_right_side: true,
  bottom_bottom_left_side: true,
  bottom_left_left_side: true,
  central_diagonal_1: false,
  central_diagonal_2: false,
};

/**
 * SectionDivider component
 *
 * A centered Arkana glyph flanked by hairline rules. Pass `children` to put
 * something else in the middle instead (e.g. a button), keeping the rules.
 *
 * @returns {JSX.Element} The SectionDivider component
 */
export function SectionDivider({ children }: { children?: ReactNode }) {
  return (
    <div
      className="my-12 flex items-center justify-center gap-4 sm:gap-6"
      // Only the glyph is decorative; anything passed in must stay reachable.
      aria-hidden={children ? undefined : "true"}
    >
      <span className="h-px w-full max-w-24 bg-rule" />
      {children ?? (
        <ArkanaPattern
          elements={DIVIDER_GLYPH}
          canvasSize={24}
          lineWidth={1.5}
          lineColor="#a777ff"
          backgroundColor="transparent"
          className="opacity-70"
        />
      )}
      <span className="h-px w-full max-w-24 bg-rule" />
    </div>
  );
}
