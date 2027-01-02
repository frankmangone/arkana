import type { ReactNode } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react";

interface MapDrawerProps {
  open: boolean;
  /** What is inside, for the bar to say while it is shut. */
  label: string;
  onToggle: () => void;
  children: ReactNode;
}

/**
 * The map's panel and the handle that works it. Beside the map it slides in from
 * the right; on a phone it is a bar at the foot that opens upwards over the map.
 */
export function MapDrawer({ open, label, onToggle, children }: MapDrawerProps) {
  const Sideways = open ? ChevronRight : ChevronLeft;
  const Upwards = open ? ChevronDown : ChevronUp;

  return (
    <aside
      className={`absolute inset-x-0 bottom-0 z-10 flex max-h-[75%] min-w-0 flex-col rounded-t-xl border-t border-rule-strong bg-surface-page lg:relative lg:max-h-none lg:rounded-none lg:border-rule lg:border-t-0 ${
        open ? "lg:border-l" : ""
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Hide panel" : `Show panel: ${label}`}
        onClick={onToggle}
        className={`flex w-full shrink-0 cursor-pointer ${open ? "h-10" : "h-14"} items-center justify-center gap-2 px-4 text-ink-muted transition-colors hover:text-ink-heading lg:absolute lg:right-full lg:top-1/2 lg:w-6 lg:-translate-y-1/2 lg:rounded-l-md lg:border lg:border-r-0 lg:border-rule lg:bg-surface-page lg:px-0`}
      >
        {!open && (
          <span className="mr-auto truncate font-semibold text-ink-heading lg:hidden">
            {label}
          </span>
        )}
        <Upwards aria-hidden="true" className="size-5 shrink-0 lg:hidden" />
        <Sideways
          aria-hidden="true"
          className="hidden size-4 shrink-0 lg:block"
        />
      </button>
      {open && (
        <div className="min-h-0 overflow-auto overscroll-contain px-4 pb-4 lg:h-full lg:pt-4">
          {children}
        </div>
      )}
    </aside>
  );
}
