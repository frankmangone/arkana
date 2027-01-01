"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Action, Answer, Question, Values } from "../types";
import { ModCalculator } from "./mod-calculator";
import { NoteText, RichText } from "./rich-text";

const FIELD = /\[\[(\w+)\]\]/;

const toNumber = (raw: string | undefined) =>
  raw === undefined || raw.trim() === "" ? NaN : Number(raw);

interface StepBodyProps {
  question: Question;
  onAnswer: (answer: Answer) => void;
}

/** The unanswered form of a question: text, inputs, buttons. */
export function StepBody({ question, onAnswer }: StepBodyProps) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const names = Object.keys(question.fields ?? {});
  const values: Values = Object.fromEntries(
    names.map((name) => [name, toNumber(inputs[name])])
  );

  // The body while an action's animation runs, otherwise null.
  const [frame, setFrame] = useState<string[] | null>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const submit = (action: string) => {
    const answer = { action, values };
    const problem = question.check?.(answer) ?? null;
    setError(problem);
    if (!problem) onAnswer(answer);
  };

  const run = ({ id, animate }: Action) => {
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!animate || still?.matches) return submit(id);
    const start = Date.now();
    setFrame(animate.body(0));
    timer.current = setInterval(() => {
      const progress = (Date.now() - start) / animate.ms;
      if (progress < 1) return setFrame(animate.body(progress));
      clearInterval(timer.current);
      setFrame(null);
      submit(id);
    }, 60);
  };

  // Enter submits the first action.
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    run(question.actions[0]);
  };

  // A form with a single input keeps its buttons beside it.
  const inline = names.length === 1;

  const actions = question.actions.map((action, index) => (
    <Button
      key={action.id}
      type={index === 0 ? "submit" : "button"}
      variant={question.choices || action.quiet ? "outline" : "actor"}
      onClick={index === 0 ? undefined : () => run(action)}
      disabled={frame !== null}
    >
      {action.hint && <Lightbulb aria-hidden />}
      {action.label}
    </Button>
  ));
  const helpers = question.helpers?.map((helper) => (
    <Button
      key={helper.label}
      type="button"
      variant="outline"
      onClick={() => {
        const filled = Object.entries(helper.fill()).map(
          ([name, value]) => [name, String(value)] as const
        );
        setInputs((current) => ({ ...current, ...Object.fromEntries(filled) }));
      }}
    >
      {helper.label}
    </Button>
  ));

  const form = (
    <form noValidate onSubmit={onSubmit}>
      {(frame ?? question.body).map((line) => {
        const parts = line.split(FIELD);
        if (parts.length === 1) {
          return (
            <p key={line} className="mb-2 last:mb-0">
              <RichText text={line} />
            </p>
          );
        }
        return (
          <div key={line} className="my-3 flex flex-wrap items-center gap-2">
            {/* split() alternates text and field names. Each text wraps
                together with the input that follows it. */}
            {parts.map((text, index) => {
              if (index % 2 === 1) return null;
              const name = parts[index + 1];
              // The text after the last input is often empty.
              if (!text.trim() && !name) return null;
              return (
                <span key={index} className="inline-flex items-center gap-2">
                  {text.trim() && (
                    <span>
                      <RichText text={text.trim()} />
                    </span>
                  )}
                  {name && (
                    <Input
                      type="number"
                      aria-label={question.fields?.[name]}
                      value={inputs[name] ?? ""}
                      onChange={(event) =>
                        setInputs({ ...inputs, [name]: event.target.value })
                      }
                      className={cn(
                        "h-9 font-mono font-semibold text-ink-heading focus-visible:border-(--actor)",
                        inline ? "w-24" : "w-28"
                      )}
                    />
                  )}
                </span>
              );
            })}
            {/* The buttons wrap together, never one alone. */}
            {inline && (
              <span className="inline-flex flex-wrap gap-2">
                {actions}
                {helpers}
              </span>
            )}
          </div>
        );
      })}
      {!inline && question.preview && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <NoteText {...question.preview(values)} />
          {helpers}
        </div>
      )}
      {!inline && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          {actions}
          {!question.preview && helpers}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-[hsl(350,85%,70%)]">
          <RichText text={error} />
        </p>
      )}
    </form>
  );

  // Outside the form, so that Enter in the calculator sends nothing.
  return (
    <>
      {form}
      {question.calculator && <ModCalculator modulus={question.calculator} />}
    </>
  );
}
