import { useRouter } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useQuizAvailability } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { withLocalePath } from "@/lib/site-config";
import { TakeQuizButton } from "@/features/quiz/components/take-quiz-button";
import { StepItem } from "./step-item";
import type { ModuleData } from "./journey-stepper";

interface ModuleSectionProps {
  lang: string;
  listSlug: string;
  module: ModuleData;
  moduleNumber: number;
  moduleLabel: string;
  readLabel: string;
  takeQuizLabel: string;
  upcomingLabel: string;
  /** Per-slug read status for the reader (account or this browser). Undefined until known - no progress shown. */
  readStatuses?: Record<string, boolean>;
}

export function ModuleSection(props: ModuleSectionProps) {
  const { lang, listSlug, module, moduleNumber, moduleLabel, readLabel, takeQuizLabel, upcomingLabel, readStatuses } = props;

  const publishedPaths = module.steps.flatMap((step) => step.link?.postPath ?? []);
  const hasPublished = publishedPaths.length > 0;
  const readCount =
    readStatuses && hasPublished
      ? publishedPaths.filter((postPath) => readStatuses[postPath]).length
      : undefined;
  const allRead = readCount === publishedPaths.length;
  const isRead = (index: number) => {
    const link = module.steps[index]?.link;
    return !!link && !!readStatuses?.[link.postPath];
  };

  const { data: quizAvailability } = useQuizAvailability({
    listSlug,
    moduleSlug: module.slug,
  });
  const quizAvailable = !!quizAvailability?.available && quizAvailability.languages.includes(lang);

  const { user } = useAuth();
  const requireAuth = useRequireAuth();
  const router = useRouter();
  const quizUrl = withLocalePath(lang, `reading-lists/${listSlug}/quiz/${module.slug}`);

  const handleTakeQuiz = () => {
    if (!user) {
      requireAuth();
      return;
    }
    router.push(quizUrl);
  };

  return (
    <section className="grid gap-2 md:grid-cols-[2fr_3fr] md:gap-x-12">
      <div>
        <div className="flex items-center gap-6">
          <span className="eyebrow text-ink-faint">
            {moduleLabel} {String(moduleNumber).padStart(2, "0")}
          </span>
          {hasPublished && (
            <span className="inline-flex items-center text-xs text-ink-faint">
              <Clock className="mr-1.5 h-3.5 w-3.5" />
              {module.readingTime}
            </span>
          )}
          {readCount !== undefined && (
            <span
              className={`inline-flex items-center text-xs ${
                allRead ? "text-primary-700" : "text-ink-faint"
              }`}
            >
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              {readCount}/{publishedPaths.length} {readLabel}
            </span>
          )}
        </div>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink-heading">
          {module.title}
        </h2>
        <p className="mt-1 max-w-[65ch] text-base text-ink-muted">
          {module.description}
        </p>
        {quizAvailable && (
          <TakeQuizButton className="mx-auto mt-8" label={takeQuizLabel} onClick={handleTakeQuiz} />
        )}
      </div>

      <div>
        <ol className="!m-0 flex list-none flex-col !p-0 !pt-8">
          {module.steps.map((step, index) => (
            <StepItem
              key={step.slug}
              order={String(step.order).padStart(2, "0")}
              title={step.title}
              url={step.link?.url}
              upcomingLabel={upcomingLabel}
              read={isRead(index)}
              showConnector={index < module.steps.length - 1}
              nextRead={isRead(index + 1)}
            />
          ))}
        </ol>
      </div>
    </section>
  );
}
