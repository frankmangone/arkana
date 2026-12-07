"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { LatexText } from "@/components/ui/latex-text";
import { Slider } from "@/components/ui/slider";
import type { ResponseReport } from "@/features/quiz/lib/answer-context";
import { useQuestionAnswer } from "@/features/quiz/lib/answer-context";
import { cn } from "@/lib/utils";
import type {
  QuizzesDictionary,
  RangeAnswerKey,
  RangeItem,
  RangeQuestion,
} from "@/features/quiz/types";

interface RangeQuestionProps {
  question: RangeQuestion;
  dictionary: QuizzesDictionary;
}

function isTyped(range: RangeItem): boolean {
  return range.input === "number";
}

/**
 * True when every value in the question is typed rather than slid - the
 * card uses it to label the question as a calculation instead of an estimate.
 */
export function isTypedRangeQuestion(question: RangeQuestion): boolean {
  return question.ranges.every(isTyped);
}

// Accepts a comma as the decimal separator too ("2,5"), since that's what
// es/pt readers will naturally type.
const NUMBER_PATTERN = /^[-+]?(\d+\.?\d*|\.\d+)$/;

export function parseTypedNumber(text: string): number | undefined {
  const normalized = text.trim().replace(",", ".");
  return NUMBER_PATTERN.test(normalized) ? Number(normalized) : undefined;
}

/** Sliders start at their range start; typed inputs start empty (no value). */
function initialRangeValues(question: RangeQuestion): Record<string, number> {
  return Object.fromEntries(
    question.ranges.filter((range) => !isTyped(range)).map((range) => [range.id, range.min])
  );
}

function canSubmitValues(question: RangeQuestion, values: Record<string, number>): boolean {
  return question.ranges.every((range) => values[range.id] !== undefined);
}

/**
 * The card's seed for this type - sliders already have a valid
 * (range-start) value from mount, so "check answer" is enabled immediately
 * for them. Typed inputs start empty, and gate submission until they hold
 * a parseable number.
 */
export function initialRangeReport(question: RangeQuestion): ResponseReport {
  const values = initialRangeValues(question);
  return {
    response: { values },
    canSubmit: canSubmitValues(question, values),
  };
}

const gradedTone = (revealed: boolean, passes: boolean | null) =>
  revealed && (passes ? "text-teal" : "text-magenta");

const styles = {
  wrapper: "flex flex-col gap-6 pb-8",
  hint: "text-xs text-ink-faint italic",
  row: "flex flex-col gap-2",
  labelRow: "flex items-center justify-between gap-4 text-[15px] leading-snug",
  label: "text-ink-body",
  value: (revealed: boolean, passes: boolean | null) => cn(
    "font-mono text-[15px] font-medium text-ink-heading",
    gradedTone(revealed, passes)
  ),
  slider: (revealed: boolean, passes: boolean | null) => cn(
    revealed &&
      (passes
        ? "[&_[data-slot=slider-range]]:bg-teal [&_[data-slot=slider-thumb]]:border-teal"
        : "[&_[data-slot=slider-range]]:bg-magenta [&_[data-slot=slider-thumb]]:border-magenta")
  ),
  // Sits where the slider's value readout does, so typed rows keep the
  // same label-left / value-right rhythm as slider rows.
  typedField: "flex shrink-0 items-center gap-2",
  typedInput: (revealed: boolean, passes: boolean | null) => cn(
    "h-9 w-28 text-right font-mono text-[15px] font-medium text-ink-heading",
    "aria-[invalid=true]:border-magenta",
    revealed && (passes ? "border-teal" : "border-magenta"),
    gradedTone(revealed, passes)
  ),
  correctValueHint: "text-xs text-ink-faint",
};

export function RangeQuestionRenderer({
  question,
  dictionary,
}: RangeQuestionProps) {
  const { revealed, correct, correctReveal, reportResponse } = useQuestionAnswer();
  const [values, setValues] = useState<Record<string, number>>(() =>
    initialRangeValues(question)
  );
  // Raw text per typed input - kept apart from `values` so partial input
  // ("-", "2,") stays editable without ever being submitted.
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  // On a correct submission the backend never sends the answer key back -
  // the user's own values already pass every tolerance check.
  const correctValues = correct
    ? undefined
    : (correctReveal as RangeAnswerKey | undefined)?.correctValues;

  const commitValues = (next: Record<string, number>) => {
    setValues(next);
    reportResponse({
      response: { values: next },
      canSubmit: canSubmitValues(question, next),
    });
  };

  const setValue = (rangeId: string, value: number) => {
    commitValues({ ...values, [rangeId]: value });
  };

  const setDraft = (rangeId: string, text: string) => {
    setDrafts((current) => ({ ...current, [rangeId]: text }));
    const parsed = parseTypedNumber(text);
    const rest = Object.fromEntries(
      Object.entries(values).filter(([id]) => id !== rangeId)
    );
    commitValues(parsed === undefined ? rest : { ...rest, [rangeId]: parsed });
  };

  return (
    <div className={styles.wrapper}>
      <p className={styles.hint}>
        {isTypedRangeQuestion(question) ? dictionary.numberHint : dictionary.rangeHint}
      </p>
      {question.ranges.map((range) => {
        const value = values[range.id];
        const want = correctValues?.[range.id];
        const passes = revealed
          ? correct
            ? true
            : want !== undefined &&
              value !== undefined &&
              Math.abs(value - want.value) <= want.tolerance
          : null;
        const unitSuffix = range.unit ? ` ${range.unit}` : "";
        const correctValueHint = revealed && !passes && want && (
          <span className={styles.correctValueHint}>
            {dictionary.correctValue.replace(
              "{value}",
              `${want.value}${want.tolerance ? ` ± ${want.tolerance}` : ""}${unitSuffix}`
            )}
          </span>
        );

        if (isTyped(range)) {
          const inputId = `${question.id}-${range.id}`;
          const draft = drafts[range.id] ?? "";
          const invalid = draft.trim() !== "" && value === undefined;

          return (
            <div key={range.id} className={styles.row}>
              <div className={styles.labelRow}>
                <label htmlFor={inputId} className={styles.label}>
                  <LatexText inline>{range.label}</LatexText>
                </label>
                <span className={styles.typedField}>
                  <Input
                    id={inputId}
                    type="text"
                    // iOS's decimal keypad has no minus key, so fall back to
                    // the full keyboard when negative answers are possible.
                    inputMode={range.min < 0 ? "text" : "decimal"}
                    autoComplete="off"
                    spellCheck={false}
                    value={draft}
                    onChange={(event) => setDraft(range.id, event.target.value)}
                    disabled={revealed}
                    aria-invalid={invalid}
                    // Same as the slider: locked (not dimmed) once graded, so
                    // the teal/magenta grading color reads at full strength.
                    style={revealed ? { opacity: 1 } : undefined}
                    className={styles.typedInput(revealed, passes)}
                  />
                  {range.unit && (
                    <span className={styles.value(revealed, passes)}>{range.unit}</span>
                  )}
                </span>
              </div>
              {correctValueHint}
            </div>
          );
        }

        return (
          <div key={range.id} className={styles.row}>
            <div className={styles.labelRow}>
              <span className={styles.label}>
                <LatexText inline>{range.label}</LatexText>
              </span>
              <span className={styles.value(revealed, passes)}>
                {value}
                {unitSuffix}
              </span>
            </div>
            <Slider
              value={[value]}
              onValueChange={([next]) => setValue(range.id, next)}
              min={range.min}
              max={range.max}
              step={range.step}
              disabled={revealed}
              // Locked (not dimmed) once graded - Radix's own disabled
              // styling fades to 50% opacity, which muddies the teal/
              // magenta grading color; inline style beats that on specificity.
              style={revealed ? { opacity: 1 } : undefined}
              className={styles.slider(revealed, passes)}
            />
            {correctValueHint}
          </div>
        );
      })}
    </div>
  );
}
