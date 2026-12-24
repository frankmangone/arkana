import { beforeAll, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuestionCard } from "./question-card";
import type {
  CheckAnswer,
  MultiChoiceQuestion,
  QuizzesDictionary,
  SingleChoiceQuestion,
} from "@/features/quiz/types";

const dictionary = {
  correct: "Correct!",
  incorrect: "Incorrect",
  singleChoiceHint: "Choose one answer.",
  multiChoiceHint: "Choose all that apply, if any.",
  difficulty: { "1": "Easy", "2": "Medium", "3": "Hard" },
  types: { single_choice: "Single choice", multi_choice: "Multiple choice" },
} as unknown as QuizzesDictionary;

const options = [
  { id: "a", label: "First" },
  { id: "b", label: "Second" },
];

const multi: MultiChoiceQuestion = {
  id: "q1",
  type: "multi_choice",
  difficulty: 3,
  prompt: "Which of these are true?",
  options,
};

const single: SingleChoiceQuestion = { ...multi, type: "single_choice" };

function renderCard(question: MultiChoiceQuestion | SingleChoiceQuestion) {
  const checkAnswer = vi.fn<CheckAnswer>().mockResolvedValue({ correct: true });
  render(
    <QuestionCard
      question={question}
      dictionary={dictionary}
      checkAnswer={checkAnswer}
      rightAction={{ label: "Check answer" }}
    />
  );
  return {
    checkAnswer,
    check: () => screen.getByRole("button", { name: "Check answer" }),
  };
}

// jsdom lacks it: the card's glyph rail reads matchMedia once graded.
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
  })) as unknown as typeof window.matchMedia;
});

describe("ChoiceQuestionRenderer", () => {
  it("submits an empty selection for multi-choice without any interaction", async () => {
    const user = userEvent.setup();
    const { check, checkAnswer } = renderCard(multi);

    expect(check()).toBeEnabled();
    await user.click(check());

    expect(checkAnswer).toHaveBeenCalledWith({ selectedOptionIds: [] });
    expect(await screen.findByText("Correct!")).toBeInTheDocument();
  });

  it("still allows submitting multi-choice after deselecting everything", async () => {
    const user = userEvent.setup();
    const { check, checkAnswer } = renderCard(multi);
    const option = screen.getByRole("button", { name: "First" });

    await user.click(option);
    await user.click(option);
    expect(check()).toBeEnabled();
    await user.click(check());

    expect(checkAnswer).toHaveBeenCalledWith({ selectedOptionIds: [] });
  });

  it("requires a pick for single-choice", async () => {
    const user = userEvent.setup();
    const { check } = renderCard(single);

    expect(check()).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Second" }));
    expect(check()).toBeEnabled();
  });
});
