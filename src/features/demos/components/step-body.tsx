"use client";

import { Fragment, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Answer, Question, Values } from "../types";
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

  const submit = (action: string) => {
    const answer = { action, values };
    const problem = question.check?.(answer) ?? null;
    setError(problem);
    if (!problem) onAnswer(answer);
  };

  // Enter submits the first action.
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit(question.actions[0].id);
  };

  const actions = question.actions.map((action, index) => (
    <Button
      key={action.id}
      type={index === 0 ? "submit" : "button"}
      variant={question.choices || action.quiet ? "outline" : "actor"}
      onClick={index === 0 ? undefined : () => submit(action.id)}
    >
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
  // A form with a single input keeps its buttons beside it.
  const inline = names.length === 1;

  return (
    <form noValidate onSubmit={onSubmit}>
      {question.body.map((line) => {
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
            {/* split() alternates text and captured field names */}
            {parts.map((part, index) => (
              <Fragment key={index}>
                {index % 2 === 1 ? (
                  <Input
                    type="number"
                    aria-label={question.fields?.[part]}
                    value={inputs[part] ?? ""}
                    onChange={(event) =>
                      setInputs({ ...inputs, [part]: event.target.value })
                    }
                    className="h-9 w-28 font-mono font-semibold text-ink-heading focus-visible:border-(--actor)"
                  />
                ) : (
                  part.trim() && (
                    <span>
                      <RichText text={part.trim()} />
                    </span>
                  )
                )}
              </Fragment>
            ))}
            {inline && actions}
            {inline && helpers}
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
}
