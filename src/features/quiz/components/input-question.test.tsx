import { beforeAll, describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuestionCard } from "./question-card";
import { parseTypedNumber } from "./input-question";
import { localCheckAnswer } from "@/features/quiz/lib/local-grading";
import type { QuizzesDictionary, InputAnswerKey, InputQuestion } from "@/features/quiz/types";

const dictionary = {
  checkAnswer: "Check answer",
  tryAgain: "Try again",
  correct: "Correct!",
  incorrect: "Incorrect",
  correctValue: "Correct answer: {value}",
  numberHint: "Type your answer.",
  difficulty: { "1": "Easy", "2": "Medium", "3": "Hard" },
  types: { input: "Numeric Answer" },
} as unknown as QuizzesDictionary;

const typedQuestion: InputQuestion = {
  id: "q1",
  type: "input",
  difficulty: 1,
  prompt: "What does $0.5 \\cdot 4 + 2 \\cdot 3 - 1$ equal?",
  ranges: [{ id: "result", label: "Result", min: -10 }],
};

const answerKey: InputAnswerKey = {
  correctValues: { result: { value: 7, tolerance: 0 } },
};

function renderCard(question: InputQuestion) {
  render(
    <QuestionCard
      question={question}
      dictionary={dictionary}
      checkAnswer={(response) => localCheckAnswer("input", answerKey, undefined, response)}
      rightAction={{ label: "Check answer" }}
    />
  );
  return {
    check: () => screen.getByRole("button", { name: "Check answer" }),
  };
}

// jsdom lacks it: the card's glyph rail reads matchMedia (reduced motion)
// once graded.
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
  })) as unknown as typeof window.matchMedia;
});

describe("parseTypedNumber", () => {
  it("parses plain, negative and decimal numbers", () => {
    expect(parseTypedNumber("7")).toBe(7);
    expect(parseTypedNumber(" -3 ")).toBe(-3);
    expect(parseTypedNumber("2.5")).toBe(2.5);
    expect(parseTypedNumber(".5")).toBe(0.5);
  });

  it("accepts a comma as the decimal separator", () => {
    expect(parseTypedNumber("2,5")).toBe(2.5);
  });

  it("rejects empty, partial and non-numeric input", () => {
    expect(parseTypedNumber("")).toBeUndefined();
    expect(parseTypedNumber("-")).toBeUndefined();
    expect(parseTypedNumber("abc")).toBeUndefined();
    expect(parseTypedNumber("1e3")).toBeUndefined();
    expect(parseTypedNumber("1.2.3")).toBeUndefined();
  });
});

describe("InputQuestionRenderer", () => {
  it("shows its type and the typing hint", () => {
    renderCard(typedQuestion);
    expect(screen.getByText("Numeric Answer")).toBeInTheDocument();
    expect(screen.getByText("Type your answer.")).toBeInTheDocument();
  });

  it("keeps submission disabled until the input holds a valid number", async () => {
    const user = userEvent.setup();
    const { check } = renderCard(typedQuestion);
    const input = screen.getByLabelText("Result");

    expect(check()).toBeDisabled();

    await user.type(input, "-");
    expect(check()).toBeDisabled();
    expect(input).toHaveAttribute("aria-invalid", "true");

    await user.clear(input);
    await user.type(input, "7");
    expect(check()).toBeEnabled();
    expect(input).toHaveAttribute("aria-invalid", "false");
  });

  it("grades a typed answer and locks the input", async () => {
    const user = userEvent.setup();
    const { check } = renderCard(typedQuestion);
    const input = screen.getByLabelText("Result");

    await user.type(input, "7");
    await user.click(check());

    expect(await screen.findByText("Correct!")).toBeInTheDocument();
    expect(input).toBeDisabled();
  });

  it("reveals the correct value on a wrong answer", async () => {
    const user = userEvent.setup();
    const { check } = renderCard(typedQuestion);

    await user.type(screen.getByLabelText("Result"), "6,5");
    await user.click(check());

    expect(await screen.findByText("Incorrect")).toBeInTheDocument();
    expect(screen.getByText("Correct answer: 7")).toBeInTheDocument();
  });

  it("only asks phones for the full keyboard when the answer can be negative", () => {
    renderCard({
      ...typedQuestion,
      ranges: [
        { id: "a", label: "Negative", min: -1 },
        { id: "b", label: "Positive", min: 0 },
        { id: "c", label: "Unspecified" },
      ],
    });
    expect(screen.getByLabelText("Negative")).toHaveAttribute("inputmode", "text");
    expect(screen.getByLabelText("Positive")).toHaveAttribute("inputmode", "decimal");
    expect(screen.getByLabelText("Unspecified")).toHaveAttribute("inputmode", "decimal");
  });
});
