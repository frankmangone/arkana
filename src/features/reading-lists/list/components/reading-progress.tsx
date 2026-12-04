"use client";

import { CheckCircle2 } from "lucide-react";
import { useReadMap } from "@/lib/reads/use-reads";

interface ReadingProgressProps {
  slugs: string[];
  readLabel: string;
}

export function ReadingProgress(props: ReadingProgressProps) {
  const { slugs, readLabel } = props;
  const readStatuses = useReadMap(slugs);

  if (!readStatuses) {
    return null;
  }

  const readCount = slugs.filter((slug) => readStatuses[slug]).length;

  return (
    <span className="inline-flex items-center">
      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
      {readCount}/{slugs.length} {readLabel}
    </span>
  );
}
