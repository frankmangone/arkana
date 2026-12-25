import { normalizeQuestionType } from "@/features/quiz/lib/enums";
import type { QuestionFixture } from "./sandbox-list";

/** A single question exactly as authored in arkana-content's questions/**\/*.json files. */
interface ArkanaContentQuestion {
  slug: string;
  type: string;
  difficulty: 1 | 2 | 3;
  answerKey: Record<string, unknown>;
  /** Dynamic questions only: one full set of values for the {{name}}
   * placeholders. The backend draws new ones for every attempt. */
  example?: Record<string, number>;
  translations: Record<
    string,
    {
      prompt: string;
      content: Record<string, unknown>;
    }
  >;
}

/** Top-level shape of an arkana-content questions file. */
interface ArkanaContentFile {
  questions: ArkanaContentQuestion[];
}

function isArkanaContentFile(value: unknown): value is ArkanaContentFile {
  return (
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as { questions?: unknown }).questions)
  );
}

const PLACEHOLDER = /\{\{([a-zA-Z][a-zA-Z0-9_]*)\}\}/g;
const NUMERIC_FIELDS = new Set(["value", "tolerance", "min", "max", "step"]);

/**
 * Fills in a dynamic question's {{name}} placeholders. Mirrors RenderJSON in
 * arkana-backend's features/quizzes/dynamic: a placeholder on its own in a
 * numeric field becomes a number, and unknown names (such as a fill_blank
 * question's blanks) are left alone.
 */
function fillIn<T>(node: T, values: Record<string, number>, field = ""): T {
  if (typeof node === "string") {
    const text = node.replace(PLACEHOLDER, (match, name: string) =>
      Object.hasOwn(values, name) ? String(values[name]) : match
    );
    const isNumber = NUMERIC_FIELDS.has(field) && text !== node && !Number.isNaN(Number(text));
    return (isNumber ? Number(text) : text) as T;
  }
  if (Array.isArray(node)) {
    return node.map((child) => fillIn(child, values, field)) as T;
  }
  if (typeof node === "object" && node !== null) {
    return Object.fromEntries(
      Object.entries(node).map(([key, child]) => [key, fillIn(child, values, key)])
    ) as T;
  }
  return node;
}

/**
 * Flattens one arkana-content question - `slug`, per-language
 * `translations.<lang>.prompt`/`content`, and a top-level `answerKey` - into
 * the flat `QuestionFixture` shape the sandbox's rendering engine expects.
 * Mirrors `toQuestion()` in `src/lib/api/services/quiz.ts`, which does the
 * same flattening for the real backend's `content`-nested wire format.
 */
function toFixture(source: ArkanaContentQuestion, lang: string): QuestionFixture | null {
  const question = source.example ? fillIn(source, source.example) : source;
  const translation = question.translations[lang];
  if (!translation) return null;

  const { explanation, ...content } = translation.content;

  return {
    id: question.slug,
    type: normalizeQuestionType(question.type),
    difficulty: question.difficulty,
    prompt: translation.prompt,
    answerKey: question.answerKey,
    explanation: explanation as string | undefined,
    ...content,
  } as unknown as QuestionFixture;
}

/**
 * Parses a single arkana-content questions file (the `{ "questions": [...] }`
 * envelope from arkana-content/questions/**\/*.json) into sandbox fixtures,
 * picking one language's translation per question. Returns `null` if the
 * parsed JSON isn't in this format, so the caller can fall back or skip it.
 */
export function parseArkanaContentFile(
  parsed: unknown,
  lang = "en"
): QuestionFixture[] | null {
  if (!isArkanaContentFile(parsed)) return null;

  return parsed.questions
    .map((question) => toFixture(question, lang))
    .filter((fixture): fixture is QuestionFixture => fixture !== null);
}
