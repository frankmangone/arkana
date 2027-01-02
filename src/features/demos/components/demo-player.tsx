"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArkanaStrip } from "@/components/arkana-strip";
import { HeroBand } from "@/components/hero-band";
import { Button } from "@/components/ui/button";
import { DEMOS } from "../registry";
import { isQuestion, replay, type Entry } from "../replay";
import type { Answer } from "../types";
import { NoteText, RichText } from "./rich-text";
import { StepBody } from "./step-body";
import { StepCard } from "./step-card";

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

interface EntryContentProps {
  entry: Entry;
  onAnswer: (answer: Answer) => void;
}

function EntryContent({
  entry: { step, answer },
  onAnswer,
}: EntryContentProps) {
  if (isQuestion(step) && !answer) {
    return <StepBody question={step} onAnswer={onAnswer} />;
  }
  if (isQuestion(step) && answer && step.summary) {
    return (
      <p>
        <NoteText {...step.summary(answer)} />
      </p>
    );
  }
  return step.body.map((line) => (
    <p key={line} className="mb-2 last:mb-0">
      <RichText text={line} />
    </p>
  ));
}

export function DemoPlayer({ demo }: { demo: string }) {
  const exercise = DEMOS[demo];
  // The seed is picked in the browser: the page is exported statically.
  const [seed, setSeed] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const top = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);

  useEffect(() => setSeed(newSeed()), []);

  const game = useMemo(
    () => (seed === null ? null : replay(exercise, seed, answers)),
    [exercise, seed, answers]
  );
  const steps = game?.entries.length ?? 0;
  const cards =
    game?.entries.filter(
      ({ step }, index) =>
        !step.group || game.entries[index + 1]?.step.group !== step.group
    ) ?? [];

  useEffect(() => {
    if (answers.length === 0) return;
    board.current?.lastElementChild?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [steps, answers.length]);

  const playAgain = () => {
    setSeed(newSeed());
    setAnswers([]);
    top.current?.scrollIntoView({ behavior: "smooth" });
  };

  const ending = [exercise.article, ...(exercise.related ?? [])].map(
    (link, index) => (
      <p key={link.href} className={index === 0 ? "mt-5" : "mt-2"}>
        {link.lead}{" "}
        <Link
          href={link.href}
          className="text-primary-800 underline underline-offset-4"
        >
          {link.label}
        </Link>
      </p>
    )
  );

  const card = (entry: Entry, index: number) => (
    <StepCard
      key={`${seed}-${entry.step.group ?? index}`}
      step={entry.step}
      line={index === 0 ? undefined : index === 1 ? "narrow" : "always"}
    >
      <EntryContent
        entry={entry}
        onAnswer={(answer) => setAnswers([...answers, answer])}
      />
      {game?.finished && index === cards.length - 1 && ending}
    </StepCard>
  );
  // The first card states the problem; the rest are the turns.
  const [problem, ...turns] = cards;

  return (
    <div ref={top} className="text-[1.05rem] leading-relaxed text-ink-body">
      <header className="mb-10">
        <HeroBand color="var(--primary-800)">
          <div className="mx-auto max-w-3xl px-4 pb-10 pt-12 md:px-6 md:pb-14 md:pt-16">
            <h1 className="display-title mb-2 !text-[clamp(2.25rem,5vw,3.75rem)]">
              {exercise.title}
            </h1>
            {/* The title's fingerprint, scaled to stay on one line. */}
            <ArkanaStrip
              content={exercise.title}
              lineColor="#ffffff"
              className="mb-9 !justify-start items-center [&>canvas]:h-auto [&>canvas]:w-[6.25%]"
            />
            {exercise.story.map((line) => (
              <p key={line} className="mb-4 [&_strong]:text-(--primary-900)">
                <RichText text={line} />
              </p>
            ))}
            {exercise.primer && (
              <p className="mb-4">
                {exercise.primer.lead}{" "}
                <Link
                  href={exercise.primer.href}
                  className="text-primary-800 underline underline-offset-4"
                >
                  {exercise.primer.label}
                </Link>
              </p>
            )}
          </div>
        </HeroBand>
      </header>
      {/* On wide screens the problem stays in view beside the turns. */}
      <div className="lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)] lg:items-start lg:gap-8">
        <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          {problem && card(problem, 0)}
        </div>
        <div>
          <div ref={board}>
            {turns.map((entry, index) => card(entry, index + 1))}
          </div>
          {game?.finished && (
            <div className="mt-6 flex justify-center">
              <Button type="button" variant="outline" onClick={playAgain}>
                <RotateCcw aria-hidden />
                {exercise.replayLabel}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
