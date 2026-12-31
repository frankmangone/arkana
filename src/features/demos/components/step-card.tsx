import type { CSSProperties, ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { GlyphRail } from "@/features/quiz/components/glyph-rail";
import { cn } from "@/lib/utils";
import type { Step, Tone } from "../types";
import { RichText } from "./rich-text";

const ACTOR_COLOR: Record<Tone, string> = {
  job: "var(--primary-900)",
  prover: "hsl(320, 80%, 66%)",
  verifier: "hsl(174, 70%, 55%)",
  secret: "var(--ink-muted)",
  good: "hsl(140, 60%, 55%)",
  bad: "hsl(350, 85%, 65%)",
};

interface StepCardProps {
  step: Step;
  children: ReactNode;
}

export function StepCard({ step, children }: StepCardProps) {
  const isJob = step.tone === "job";
  return (
    <Card
      style={{ "--actor": ACTOR_COLOR[step.tone] } as CSSProperties}
      className={cn(
        "relative mt-8 gap-0 px-6 py-5 animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none [&_strong]:text-(--actor)",
        // The short line joining one step to the next.
        "not-first:before:absolute not-first:before:bottom-[calc(100%+1px)] not-first:before:left-6 not-first:before:h-8 not-first:before:border-l not-first:before:border-rule-strong",
        isJob
          ? "border-primary-700 bg-linear-to-b from-[hsla(260,80%,68%,0.14)] via-[hsla(260,80%,68%,0.03)] via-55% to-transparent py-6 overflow-hidden min-[52rem]:-mx-12"
          : "border-l-4 border-l-(--actor) bg-linear-to-r from-(--actor)/7 to-transparent to-50% [&_.katex]:text-inherit!"
      )}
    >
      {/* The quizzes' mosaic, as a strip across the top. */}
      {isJob && (
        <GlyphRail status="idle" layout="band" className="-mx-6 -mb-3 w-auto" />
      )}
      <span
        className={
          isJob
            ? "mb-4 block text-lg font-semibold text-ink-heading"
            : "mb-3.5 block font-mono text-xs font-bold uppercase tracking-[0.08em] text-(--actor)"
        }
      >
        {step.label}
      </span>
      {children}
      {step.privateNote && (
        <div className="mt-5 border-t border-rule pt-4">
          <span className="eyebrow mb-2.5 block">{step.privateNote.label}</span>
          <RichText text={step.privateNote.text} />
        </div>
      )}
    </Card>
  );
}
