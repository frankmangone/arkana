// Stand-in for the real exercise, which lives in arkana-content.
import type { Exercise } from "@/features/demos/types";

export const verifier: Exercise = {
  title: "Trust, but verify",
  story: ["A fixture exercise."],
  article: {
    lead: "Read more:",
    label: "a fixture article",
    href: "/en/blog/",
  },
  replayLabel: "Play again",
  play: function* () {
    yield { tone: "job", label: "The job", body: ["Nothing to do."] };
  },
};
