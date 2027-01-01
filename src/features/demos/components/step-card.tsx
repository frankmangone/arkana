import type { CSSProperties, ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Step, Tone } from "../types";
import { RichText } from "./rich-text";
import { StatementSheet } from "./statement-sheet";

const ACTOR_COLOR: Record<Tone, string> = {
  job: "var(--primary-900)",
  prover: "hsl(320, 80%, 66%)",
  verifier: "hsl(174, 70%, 55%)",
  secret: "var(--ink-muted)",
  neutral: "var(--ink-muted)",
  primary: "var(--primary-800)",
  good: "hsl(140, 60%, 55%)",
  bad: "hsl(350, 85%, 65%)",
};

interface StepCardProps {
  step: Step;
  children: ReactNode;
  /** The short line up to the card above; `narrow` drops it in two columns. */
  line?: "always" | "narrow";
}

export function StepCard({ step, children, line }: StepCardProps) {
  const note = step.privateNote && (
    <div className="mt-5 border-t border-rule pt-4">
      <span className="eyebrow mb-2.5 block">{step.privateNote.label}</span>
      <RichText text={step.privateNote.text} />
    </div>
  );

  // The problem statement is a sheet; turns are cards with a coloured edge.
  if (step.tone === "job") {
    return (
      <StatementSheet step={step} note={note}>
        {children}
      </StatementSheet>
    );
  }

  return (
    <Card
      style={{ "--actor": ACTOR_COLOR[step.tone] } as CSSProperties}
      className={cn(
        "relative mt-8 gap-0 px-6 py-5 animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none [&_strong]:text-(--actor)",
        line &&
          "before:absolute before:bottom-[calc(100%+1px)] before:left-6 before:h-8 before:border-l before:border-rule-strong",
        line === "narrow" && "lg:before:hidden",
        "border-l-4 border-l-(--actor) bg-linear-to-r from-(--actor)/7 to-transparent to-50%",
        "[&_.katex]:text-inherit!"
      )}
    >
      <span className="mb-3.5 block font-mono text-xs font-bold uppercase tracking-[0.08em] text-(--actor)">
        {step.label}
      </span>
      {children}
      {note}
    </Card>
  );
}
