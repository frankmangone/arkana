import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArrowRight, SkipForward } from "lucide-react";
import { QuizResults } from "@/features/quiz/attempt/quiz-results";
import { QuestionCard } from "@/features/quiz/components/question-card";
import { TakeQuizButton } from "@/features/quiz/components/take-quiz-button";
import dictionary from "@/lib/dictionaries/en.json";

const meta = { title: "Features/Quiz" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Question: Story = {
  render: () => (
    <div className="max-w-2xl">
      <QuestionCard
        question={{
          id: "sample",
          type: "single_choice",
          difficulty: 2,
          prompt: "Which problem does RSA rely on?",
          options: [
            { id: "a", label: "Factoring large numbers" },
            { id: "b", label: "Finding discrete logarithms" },
          ],
        }}
        dictionary={dictionary.quizzes}
        checkAnswer={async () => ({ correct: true })}
        allowRetry
        leftAction={{ label: "Skip", variant: "ghost", icon: SkipForward }}
        rightAction={{ label: "Check answer", icon: ArrowRight }}
      />
    </div>
  ),
};

export const Results: Story = {
  render: () => (
    <div className="max-w-2xl">
      <QuizResults
        score={80}
        passed
        backUrl="/en/reading-lists"
        dictionary={dictionary.quizzes}
      />
    </div>
  ),
};

export const EntryButton: Story = {
  render: () => <TakeQuizButton label="Take the quiz" onClick={() => {}} />,
};
