import { memo } from "react";
import { contours } from "@/lib/concepts/contours";
import { AREAS } from "@/lib/concepts/layout";
import type { Area } from "@/lib/concepts/types";

// Low and wide to high and tight; higher ground is drawn a little stronger.
const LEVELS = [0.12, 0.3, 0.6, 1];
const SPREAD = 105;
// About 6 ms a trace for the whole map, which keeps up while concepts move.
const CELL = 16;

interface MapContoursProps {
  /** Each area and where its concepts are, as `area:x,y x,y;area:…`. */
  ground: string;
}

/**
 * The lie of the land under the map. Takes its points as text, so that panning,
 * which moves none of them, does not trace the lines again.
 */
export const MapContours = memo(function MapContours({
  ground,
}: MapContoursProps) {
  const areas = ground
    .split(";")
    .filter(Boolean)
    .map((entry) => {
      const [area, spots] = entry.split(":");
      return {
        area: area as Area,
        points: spots.split(" ").map((spot) => {
          const [x, y] = spot.split(",").map(Number);
          return { x, y };
        }),
      };
    });
  const lines = contours(
    areas.map(({ points }) => points),
    { spread: SPREAD, cell: CELL, levels: LEVELS }
  );
  return areas.map(({ area }, i) => (
    <g key={area} data-contours={area}>
      {lines[i].map((d, level) => (
        <path
          key={LEVELS[level]}
          d={d}
          fill="none"
          stroke={AREAS[area].hue}
          strokeOpacity={0.16 + level * 0.05}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </g>
  ));
});
