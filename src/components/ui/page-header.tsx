import { Breadcrumbs } from "@/components/breadcrumbs";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  lang: string;
  title: string;
  eyebrow?: string;
  description?: string;
  className?: string;
}

/** Breadcrumbs and title block that opens the index pages. */
export function PageHeader({
  lang,
  title,
  eyebrow,
  description,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("mb-12 pb-10 pt-8", className)}>
      <Breadcrumbs lang={lang} items={[{ label: title }]} className="mb-12" />
      {eyebrow && (
        <p className="eyebrow mb-4 font-semibold text-ink-faint">{eyebrow}</p>
      )}
      <h1
        className={cn(
          "display-title !text-[clamp(2.25rem,5vw,3.75rem)] text-primary-750",
          description && "mb-5"
        )}
      >
        {title}
      </h1>
      {description && (
        <p className="max-w-[60ch] text-xl text-ink-muted">{description}</p>
      )}
    </header>
  );
}
