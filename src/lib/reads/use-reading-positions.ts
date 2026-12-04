"use client";

import { useSyncExternalStore } from "react";
import {
  readReadingPositions,
  subscribeReadingPositions,
  type ReadingPosition,
} from "./reading-positions";

const NO_POSITIONS: Record<string, ReadingPosition> = {};

/**
 * Where the reader left each partly-read post, in this browser. Empty on
 * the server, so hydration agrees.
 */
export function useReadingPositions(): Record<string, ReadingPosition> {
  return useSyncExternalStore(
    subscribeReadingPositions,
    readReadingPositions,
    () => NO_POSITIONS
  );
}
