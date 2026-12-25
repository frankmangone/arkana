import { describe, expect, it } from "vitest";
import { parseArkanaContentFile } from "./arkana-content";

const question = {
  slug: "modulo",
  type: "range",
  difficulty: 1,
  answerKey: { correctValues: { result: { value: "{{r}}", tolerance: 0 } } },
  translations: {
    en: {
      prompt: "What is ${{a}} \\bmod {{n}}$ in $\\mathbb{F}_{{{n}}}$?",
      content: {
        ranges: [{ id: "result", label: "{{r}}", min: 0, max: "{{n}}", step: 1 }],
        template: "{{blank1}}",
        explanation: "It's {{r}}",
      },
    },
  },
};

describe("parseArkanaContentFile", () => {
  it("fills in a dynamic question with its example, and updates its old type name", () => {
    const fixtures = parseArkanaContentFile({
      questions: [{ ...question, example: { a: 23, n: 7, r: 2 } }],
    });

    expect(fixtures).toEqual([
      {
        id: "modulo",
        type: "input",
        difficulty: 1,
        prompt: "What is $23 \\bmod 7$ in $\\mathbb{F}_{7}$?",
        answerKey: { correctValues: { result: { value: 2, tolerance: 0 } } },
        explanation: "It's 2",
        ranges: [{ id: "result", label: "2", min: 0, max: 7, step: 1 }],
        template: "{{blank1}}",
      },
    ]);
  });

  it("leaves static questions as they are", () => {
    const [fixture] = parseArkanaContentFile({ questions: [question] })!;
    expect(fixture.prompt).toBe(question.translations.en.prompt);
    expect(fixture.answerKey).toEqual(question.answerKey);
  });
});
