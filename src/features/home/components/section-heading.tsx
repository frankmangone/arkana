import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeadingProps {
  title: string;
  link?: { href: string; label: string };
}

export function SectionHeading({ title, link }: SectionHeadingProps) {
  return (
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-3">
      <h2 className="text-2xl font-semibold tracking-tight text-ink-heading">
        {title}
      </h2>
      {link && (
        <Link
          href={link.href}
          className="group inline-flex items-center gap-1.5 whitespace-nowrap text-base font-medium text-primary-800"
        >
          {link.label}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
