import { StrictMode } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const mockStartAttempt = vi.fn();
const mockGetNextQuestion = vi.fn();
const mockPost = vi.fn();

// completeAttempt runs for real on top of this client, so the results tests
// cover how the actual API response is handled.
vi.mock("@/lib/api/client", () => ({
  default: { post: (...args: unknown[]) => mockPost(...args) },
}));

vi.mock("@/lib/api/services/quiz", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/services/quiz")>();
  return {
    ...actual,
    startAttempt: (...args: unknown[]) => mockStartAttempt(...args),
    getNextQuestion: (...args: unknown[]) => mockGetNextQuestion(...args),
  };
});

import { QuizAttemptView } from "./quiz-attempt-view";
import type { QuizzesDictionary } from "@/features/quiz/types";

const dictionary = {
  attempt: {
    starting: "Preparing your quiz...",
    loading: "Loading question...",
    questionProgress: "Question {current} of {total}",
    continue: "Continue",
    skip: "Skip",
    error: "Something went wrong loading the quiz. Please try again.",
    results: {
      title: "Quiz complete!",
      score: "Your score: {score}%",
      passed: "passed",
      failed: "failed",
      backToReadingList: "Back",
    },
  },
  report: {
    trigger: "Report an issue with this question",
    modalTitle: "Report an issue",
    modalDescription: "Let us know what's wrong and we'll take a look.",
    reasons: {
      wrong: "Answer seems wrong",
      unclear: "Confusing wording",
      tooEasy: "Too easy",
      tooHard: "Too hard",
    },
    placeholder: "Describe the issue...",
    submit: "Send report",
    sending: "Sending...",
    cancel: "Cancel",
    success: "Thanks for the feedback!",
    error: "Failed to send report. Please try again.",
  },
  checkAnswer: "Check answer",
  tryAgain: "Try again",
  reset: "Reset",
  correct: "Correct!",
  incorrect: "Incorrect",
  singleChoiceHint: "Choose one answer.",
  difficulty: { "1": "Easy", "2": "Medium", "3": "Hard" },
  types: { single_choice: "Single choice", input: "Numeric Answer" },
} as unknown as QuizzesDictionary;

describe("QuizAttemptView", () => {
  beforeEach(() => {
    mockStartAttempt.mockReset();
    mockGetNextQuestion.mockReset();
    mockPost.mockReset();
    // jsdom has no matchMedia, which the results card's glyph rail relies on.
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts an attempt then fetches the first question", async () => {
    mockStartAttempt.mockResolvedValue({ attemptId: "att-1", totalQuestions: 8 });
    mockGetNextQuestion.mockResolvedValue({
      question: {
        uuid: "q-1",
        type: "single_choice",
        difficulty: 1,
        prompt: "What is 2 + 2?",
        content: {
          options: [
            { id: "a", label: "3" },
            { id: "b", label: "4" },
          ],
        },
      },
      position: 0,
      totalQuestions: 8,
      done: false,
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <QuizAttemptView
            lang="en"
            listSlug="cryptography-101"
            moduleSlug="asymmetric-cryptography-basics"
            backUrl="/en/reading-lists/cryptography-101"
            dictionary={dictionary}
            reviewTargets={{}}
          />
        </QueryClientProvider>
      </StrictMode>
    );

    expect(await screen.findByText("What is 2 + 2?")).toBeInTheDocument();
    expect(mockStartAttempt).toHaveBeenCalledWith(
      "cryptography-101",
      "asymmetric-cryptography-basics"
    );
    // StrictMode double-invokes mount effects - the attempt POST has side
    // effects and must still only fire once.
    expect(mockStartAttempt).toHaveBeenCalledTimes(1);

    // Both card actions render: Check answer on the left, Skip on the right
    // (Skip only becomes Continue once the question is answered).
    expect(screen.getByRole("button", { name: "Check answer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Skip" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
    expect(mockGetNextQuestion).toHaveBeenCalledWith("att-1", "en");
  });

  // Every attempt draws its own numbers for a dynamic question, so a report
  // is only useful if it says which ones the reader got.
  it("reports a question along with the text the reader saw", async () => {
    mockStartAttempt.mockResolvedValue({ attemptId: "att-1", totalQuestions: 1 });
    mockGetNextQuestion.mockResolvedValue({
      question: {
        uuid: "q-1",
        // The backend still serves this type under its old name.
        type: "range",
        difficulty: 1,
        prompt: "What is 23 mod 7?",
        content: { ranges: [{ id: "result", label: "Result" }] },
      },
      position: 0,
      totalQuestions: 1,
      done: false,
    });
    mockPost.mockResolvedValue({ data: {} });

    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <QuizAttemptView
          lang="en"
          listSlug="cryptography-101"
          moduleSlug="asymmetric-cryptography-basics"
          backUrl="/en/reading-lists/cryptography-101"
          dictionary={dictionary}
          reviewTargets={{}}
        />
      </QueryClientProvider>
    );

    expect(await screen.findByText("Numeric Answer")).toBeInTheDocument();
    expect(screen.getByLabelText("Result")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Report an issue/ }));
    await user.click(screen.getByRole("button", { name: "Answer seems wrong" }));
    await user.click(screen.getByRole("button", { name: "Send report" }));

    expect(mockPost).toHaveBeenCalledWith("/api/questions/q-1/flags", {
      reason: "Answer seems wrong",
      prompt: "What is 23 mod 7?",
    });
  });

  // A perfect run has nothing to review: the API should send an empty list,
  // but has also sent null, which used to crash the whole page.
  it.each([
    ["an empty list", []],
    ["null", null],
  ])("shows the results of a perfect run when the review posts are %s", async (_, reviewPostPaths) => {
    mockStartAttempt.mockResolvedValue({ attemptId: "att-1", totalQuestions: 1 });
    mockGetNextQuestion.mockResolvedValue({
      question: null,
      position: 1,
      totalQuestions: 1,
      done: true,
    });
    mockPost.mockResolvedValue({ data: { score: 100, passed: true, reviewPostPaths } });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <QuizAttemptView
          lang="en"
          listSlug="cryptography-101"
          moduleSlug="asymmetric-cryptography-basics"
          backUrl="/en/reading-lists/cryptography-101"
          dictionary={dictionary}
          reviewTargets={{}}
        />
      </QueryClientProvider>
    );

    expect(await screen.findByText("Quiz complete!")).toBeInTheDocument();
    expect(mockPost).toHaveBeenCalledWith("/api/quiz-attempts/att-1/complete");
  });
});
