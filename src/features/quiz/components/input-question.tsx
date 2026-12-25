"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { LatexText } from "@/components/ui/latex-text";
import { useQuestionAnswer } from "@/features/quiz/lib/answer-context";
import { cn } from "@/lib/utils";
import type {
  InputAnswerKey,
  InputQuestion,
  QuizzesDictionary,
} from "@/features/quiz/types";

interface InputQuestionProps {
  question: InputQuestion;
  dictionary: QuizzesDictionary;
}

// Accepts a comma as the decimal separator too ("2,5"), since that's what
// es/pt readers will naturally type.
const NUMBER_PATTERN = /^[-+]?(\d+\.?\d*|\.\d+)$/;

export function parseTypedNumber(text: string): number | undefined {
  const normalized = text.trim().replace(",", ".");
  return NUMBER_PATTERN.test(normalized) ? Number(normalized) : undefined;
}

function canSubmitValues(question: InputQuestion, values: Record<string, number>): boolean {
  return question.ranges.every((item) => values[item.id] !== undefined);
}

const gradedTone = (revealed: boolean, passes: boolean | null) =>
  revealed && (passes ? "text-teal" : "text-magenta");

const styles = {
  wrapper: "flex flex-col gap-6 pb-8",
  hint: "text-xs text-ink-faint italic",
  value: (revealed: boolean, passes: boolean | null) => cn(
    "font-mono text-[15px] font-medium text-ink-heading",
    gradedTone(revealed, passes)
  ),
  // Label stacked right above its input - on opposite ends of a wide card
  // they don't read as belonging together.
  row: "flex flex-col items-start gap-2",
  label: "text-[15px] leading-snug text-ink-body",
  field: "flex items-center gap-2",
  input: (revealed: boolean, passes: boolean | null) => cn(
    "h-9 w-40 font-mono text-[15px] font-medium text-ink-heading",
    "aria-[invalid=true]:border-magenta",
    revealed && (passes ? "border-teal" : "border-magenta"),
    gradedTone(revealed, passes)
  ),
  correctValueHint: "text-xs text-ink-faint",
};

export function InputQuestionRenderer({
  question,
  dictionary,
}: InputQuestionProps) {
  const { revealed, correct, correctReveal, reportResponse } = useQuestionAnswer();
  const [values, setValues] = useState<Record<string, number>>({});
  // Raw text per input - kept apart from `values` so partial input
  // ("-", "2,") stays editable without ever being submitted.
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  // On a correct submission the backend never sends the answer key back -
  // the user's own values already pass every tolerance check.
  const correctValues = correct
    ? undefined
    : (correctReveal as InputAnswerKey | undefined)?.correctValues;

  const setDraft = (itemId: string, text: string) => {
    setDrafts((current) => ({ ...current, [itemId]: text }));
    const parsed = parseTypedNumber(text);
    const next = Object.fromEntries(
      Object.entries(values).filter(([id]) => id !== itemId)
    );
    if (parsed !== undefined) next[itemId] = parsed;
    setValues(next);
    reportResponse({
      response: { values: next },
      canSubmit: canSubmitValues(question, next),
    });
  };

  return (
    <div className={styles.wrapper}>
      <p className={styles.hint}>{dictionary.numberHint}</p>
      {question.ranges.map((item) => {
        const value = values[item.id];
        const want = correctValues?.[item.id];
        const passes = revealed
          ? correct
            ? true
            : want !== undefined &&
              value !== undefined &&
              Math.abs(value - want.value) <= want.tolerance
          : null;
        const unitSuffix = item.unit ? ` ${item.unit}` : "";
        const inputId = `${question.id}-${item.id}`;
        const draft = drafts[item.id] ?? "";
        const invalid = draft.trim() !== "" && value === undefined;

        return (
          <div key={item.id} className={styles.row}>
            <label htmlFor={inputId} className={styles.label}>
              <LatexText inline>{item.label}</LatexText>
            </label>
            <span className={styles.field}>
              <Input
                id={inputId}
                type="text"
                // iOS's decimal keypad has no minus key, so fall back to
                // the full keyboard when negative answers are possible.
                inputMode={(item.min ?? 0) < 0 ? "text" : "decimal"}
                autoComplete="off"
                spellCheck={false}
                value={draft}
                onChange={(event) => setDraft(item.id, event.target.value)}
                disabled={revealed}
                aria-invalid={invalid}
                // Locked (not dimmed) once graded, so the teal/magenta
                // grading color reads at full strength.
                style={revealed ? { opacity: 1 } : undefined}
                className={styles.input(revealed, passes)}
              />
              {item.unit && (
                <span className={styles.value(revealed, passes)}>{item.unit}</span>
              )}
            </span>
            {revealed && !passes && want && (
              <span className={styles.correctValueHint}>
                {dictionary.correctValue.replace(
                  "{value}",
                  `${want.value}${want.tolerance ? ` ± ${want.tolerance}` : ""}${unitSuffix}`
                )}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
