"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { Delete } from "lucide-react";
import { cn } from "@/lib/utils";

const reduce = (a: number, n: number) => ((a % n) + n) % n;

/** Inverse modulo a prime, by the extended Euclidean algorithm. */
function inverse(a: number, n: number) {
  let [r, nextR, t, nextT] = [n, a, 0, 1];
  while (nextR !== 0) {
    const q = Math.floor(r / nextR);
    [r, nextR] = [nextR, r - q * nextR];
    [t, nextT] = [nextT, t - q * nextT];
  }
  return reduce(t, n);
}

type Operator = "+" | "×";

interface State {
  /** What the display shows, as typed. */
  entry: string;
  /** The left side of an operation that waits for its right side. */
  pending: { left: number; operator: Operator } | null;
  /** The entry is a result, so the next digit replaces it. */
  isResult: boolean;
  history: { text: string; result: number }[];
}

const EMPTY: State = {
  entry: "",
  pending: null,
  isResult: false,
  history: [],
};

const MAX_DIGITS = 6;
const HISTORY_LENGTH = 8;

function finish(
  state: State,
  text: string,
  value: number,
  modulus: number
): State {
  const result = reduce(value, modulus);
  return {
    ...state,
    entry: String(result),
    isResult: true,
    history: [...state.history, { text, result }].slice(-HISTORY_LENGTH),
  };
}

function equals(state: State, modulus: number): State {
  if (!state.pending || state.entry === "") return state;
  const { left, operator } = state.pending;
  const right = reduce(Number(state.entry), modulus);
  return finish(
    { ...state, pending: null },
    `${left} ${operator} ${right}`,
    operator === "+" ? left + right : left * right,
    modulus
  );
}

function operate(state: State, operator: Operator, modulus: number): State {
  // Chaining: 2 + 3 × first finishes 2 + 3.
  const done = equals(state, modulus);
  if (done.entry === "") {
    return done.pending
      ? { ...done, pending: { ...done.pending, operator } }
      : done;
  }
  const left = reduce(Number(done.entry), modulus);
  return {
    ...done,
    entry: "",
    isResult: false,
    pending: { left, operator },
  };
}

const digit = (state: State, key: string): State => {
  const entry = state.isResult ? "" : state.entry;
  if (entry.length >= MAX_DIGITS) return state;
  return { ...state, entry: entry + key, isResult: false };
};

const erase = (state: State): State => ({
  ...state,
  entry: state.isResult ? "" : state.entry.slice(0, -1),
  isResult: false,
});

interface KeyProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

function Key({ label, onClick, disabled, className, children }: KeyProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-12 cursor-pointer items-center justify-center bg-surface-raised text-lg text-ink-heading transition-colors hover:bg-surface-overlay focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--actor) active:bg-(--actor)/25 disabled:cursor-default disabled:text-ink-faint disabled:hover:bg-surface-raised",
        className
      )}
    >
      {children}
    </button>
  );
}

const DIGIT_ROWS = [
  ["7", "8", "9"],
  ["4", "5", "6"],
  ["1", "2", "3"],
];

/** A keypad for addition, products and inverses modulo a prime. */
export function ModCalculator({ modulus }: { modulus: number }) {
  const [state, setState] = useState(EMPTY);
  const { entry, pending, isResult, history } = state;
  const value = entry === "" ? null : reduce(Number(entry), modulus);

  const press = (key: string) => setState((s) => digit(s, key));
  const add = () => setState((s) => operate(s, "+", modulus));
  const multiply = () => setState((s) => operate(s, "×", modulus));
  const solve = () => setState((s) => equals(s, modulus));
  const negate = () => {
    if (value !== null) {
      setState((s) => finish(s, `−${value}`, -value, modulus));
    }
  };
  const invert = () => {
    if (value) {
      setState((s) =>
        finish(s, `${value}⁻¹`, inverse(value, modulus), modulus)
      );
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const { key, target, currentTarget } = event;
    if (/^\d$/.test(key)) press(key);
    else if (key === "+") add();
    else if (key === "*") multiply();
    else if (key === "Backspace") setState(erase);
    else if (key === "Escape") setState(EMPTY);
    // Enter on a focused key presses that key instead.
    else if (key === "=" || (key === "Enter" && target === currentTarget))
      solve();
    else return;
    event.preventDefault();
  };

  const digitKey = (key: string, className?: string) => (
    <Key
      key={key}
      label={key}
      onClick={() => press(key)}
      className={cn("font-mono font-semibold", className)}
    >
      {key}
    </Key>
  );
  const symbol = "font-mono text-(--actor)";

  return (
    <div
      role="group"
      aria-label={`Calculator modulo ${modulus}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="group @container mt-5 focus-visible:outline-none"
    >
      {/* The history sits beside the keypad if the card has room. */}
      <div className="flex flex-col gap-3 @[26rem]:flex-row @[26rem]:items-start">
        <div className="w-full max-w-xs shrink-0 @[26rem]:w-68 overflow-hidden rounded-md border border-rule-strong bg-rule group-focus-visible:border-(--actor)">
          <div className="bg-surface-page px-4 pb-3 pt-2.5">
            <div className="flex items-baseline justify-between gap-3 font-mono text-sm text-ink-muted">
              <span>mod {modulus}</span>
              <span data-testid="pending">
                {pending
                  ? `${pending.left} ${pending.operator}`
                  : isResult
                    ? `${history.at(-1)?.text} =`
                    : ""}
              </span>
            </div>
            <output className="mt-1 block text-right font-mono text-4xl font-bold tabular-nums text-ink-heading">
              {entry || <span className="text-ink-faint">0</span>}
            </output>
          </div>

          {/* The 1px gaps over the rule colour draw the keypad's lines. */}
          <div className="grid grid-cols-4 gap-px border-t border-rule-strong">
            <Key
              label="Clear"
              onClick={() => setState(EMPTY)}
              className={symbol}
            >
              C
            </Key>
            <Key
              label="Negate"
              onClick={negate}
              disabled={value === null}
              className={symbol}
            >
              −x
            </Key>
            <Key
              label="Inverse"
              onClick={invert}
              disabled={!value}
              className={symbol}
            >
              x⁻¹
            </Key>
            <Key
              label="Delete"
              onClick={() => setState(erase)}
              className={symbol}
            >
              <Delete aria-hidden className="size-5" />
            </Key>
            {DIGIT_ROWS[0].map((key) => digitKey(key))}
            <Key
              label="Multiply"
              onClick={multiply}
              className={cn(symbol, "text-2xl")}
            >
              ×
            </Key>
            {DIGIT_ROWS[1].map((key) => digitKey(key))}
            <Key label="Add" onClick={add} className={cn(symbol, "text-2xl")}>
              +
            </Key>
            {DIGIT_ROWS[2].map((key) => digitKey(key))}
            <Key
              label="Equals"
              onClick={solve}
              className="row-span-2 h-auto bg-(--actor) font-mono text-2xl font-bold text-[hsl(260,30%,8%)] hover:bg-(--actor) hover:brightness-110"
            >
              =
            </Key>
            {digitKey("0", "col-span-3")}
          </div>
        </div>

        {history.length > 0 && (
          // Newest first. The overrides undo the site's list styling.
          <ul
            aria-label="Previous results"
            className="!m-0 flex flex-wrap gap-2 !p-0 @[26rem]:flex-col @[26rem]:items-start"
          >
            {history.toReversed().map((line, index) => (
              <li
                key={history.length - index}
                className="!m-0 !p-0 before:!content-none"
              >
                <button
                  type="button"
                  aria-label={`Use ${line.result}`}
                  onClick={() =>
                    setState((s) => ({
                      ...s,
                      entry: String(line.result),
                      isResult: false,
                    }))
                  }
                  className="cursor-pointer whitespace-nowrap rounded-sm border border-rule bg-surface-raised px-2.5 py-1 font-mono text-sm text-ink-muted hover:border-(--actor)"
                >
                  {line.text} ={" "}
                  <span className="font-bold text-ink-heading">
                    {line.result}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
