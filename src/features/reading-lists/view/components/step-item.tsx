import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { StepGlyph } from "./step-glyph";

interface StepItemProps {
  order: string;
  title: string;
  /** Missing while the article is upcoming: the step is then plain text. */
  url?: string;
  upcomingLabel: string;
  /** Paints the glyph solid once article-read tracking is wired up (Milestone 2). Unset/false for now. */
  read?: boolean;
  /** Draws the vertical connector down to the next step. False for a module's last step. */
  showConnector: boolean;
  /** True once the next step is also read - tints the connector primary. */
  nextRead?: boolean;
}

export function StepItem(props: StepItemProps) {
  const { order, title, url, upcomingLabel, read, showConnector, nextRead } =
    props;

  return (
    <li className="!m-0 relative pb-8 last:pb-0 before:!content-none">
      {showConnector && (
        <span
          aria-hidden="true"
          className={`absolute left-3 top-6 h-[calc(100%-1.5rem)] w-[2px] -translate-x-1/2 ${
            read && nextRead ? "bg-primary-700" : "bg-rule"
          }`}
        />
      )}
      {url ? (
        <Link
          href={url}
          className="group relative flex items-start gap-4 no-underline"
        >
          <StepGlyph
            read={read}
            className={`group-hover:text-primary-800 ${read ? "text-primary-700" : "text-ink-faint"}`}
          />
          <span className="flex items-baseline gap-2 pt-0.5 text-base text-ink-body group-hover:text-primary-800">
            <span className="eyebrow shrink-0 tabular-nums text-ink-faint">
              {order}
            </span>
            <span>{title}</span>
          </span>
        </Link>
      ) : (
        <div className="relative flex items-start gap-4">
          <StepGlyph className="text-ink-faint opacity-60" />
          <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5 pt-0.5 text-base text-ink-faint">
            <span className="flex items-baseline gap-2">
              <span className="eyebrow shrink-0 tabular-nums text-ink-faint">
                {order}
              </span>
              <span>{title}</span>
            </span>
            <Badge className="px-1.5 py-0.5 text-[10px]">{upcomingLabel}</Badge>
          </span>
        </div>
      )}
    </li>
  );
}
