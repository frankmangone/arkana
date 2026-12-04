"use client";

import { Fragment } from "react";
import { useReadMap } from "@/lib/reads/use-reads";
import { ModuleSection } from "./module-section";

export interface StepData {
  slug: string;
  postPath: string;
  title: string;
  url: string;
  /** Position across the whole journey, not just within this module. */
  order: number;
}

export interface ModuleData {
  slug: string;
  title: string;
  description: string;
  readingTime: string;
  steps: StepData[];
}

interface JourneyStepperProps {
  lang: string;
  listSlug: string;
  modules: ModuleData[];
  moduleLabel: string;
  readLabel: string;
  takeQuizLabel: string;
}

export function JourneyStepper({
  lang,
  listSlug,
  modules,
  moduleLabel,
  readLabel,
  takeQuizLabel,
}: JourneyStepperProps) {
  const allSlugs = modules.flatMap((module) => module.steps.map((step) => step.postPath));

  const readStatuses = useReadMap(allSlugs);

  return (
    <div className="flex flex-col">
      {modules.map((module, index) => (
        <Fragment key={module.slug}>
          {index > 0 && <hr className="my-14 border-t border-rule" />}
          <ModuleSection
            lang={lang}
            listSlug={listSlug}
            module={module}
            moduleNumber={index + 1}
            moduleLabel={moduleLabel}
            readLabel={readLabel}
            takeQuizLabel={takeQuizLabel}
            readStatuses={readStatuses}
          />
        </Fragment>
      ))}
    </div>
  );
}
