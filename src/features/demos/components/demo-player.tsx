"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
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

  return (
    <div ref={top} className="text-[1.05rem] leading-relaxed text-ink-body">
      <h1 className="mb-6 text-4xl font-bold text-ink-heading">
        {exercise.title}
      </h1>
      {exercise.story.map((line) => (
        <p key={line} className="mb-4 [&_strong]:text-(--primary-900)">
          <RichText text={line} />
        </p>
      ))}
      <div ref={board}>
        {cards.map((entry, index) => (
          <StepCard
            key={`${seed}-${entry.step.group ?? index}`}
            step={entry.step}
          >
            <EntryContent
              entry={entry}
              onAnswer={(answer) => setAnswers([...answers, answer])}
            />
            {game?.finished && index === cards.length - 1 && ending}
          </StepCard>
        ))}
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
  );
}
