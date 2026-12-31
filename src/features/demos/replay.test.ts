import { describe, expect, it } from "vitest";
import { replay, seededRandom } from "./replay";
import type { Exercise, Script } from "./types";

function* play(random: () => number): Script {
  const number = Math.floor(random() * 1000);
  yield { tone: "job", label: "job", body: [`${number}`] };
  const answer = yield {
    tone: "prover",
    label: "ask",
    body: [],
    actions: [{ id: "send", label: "Send" }],
  };
  yield { tone: "good", label: answer.action, body: [] };
}

const exercise: Exercise = {
  title: "",
  story: [],
  article: { lead: "", label: "", href: "/" },
  replayLabel: "",
  play,
};

describe("replay", () => {
  it("stops at the first unanswered question", () => {
    const game = replay(exercise, 1, []);

    expect(game.finished).toBe(false);
    expect(game.entries.map((entry) => entry.step.label)).toEqual([
      "job",
      "ask",
    ]);
  });

  it("feeds answers back and runs to the end", () => {
    const game = replay(exercise, 1, [{ action: "send", values: {} }]);

    expect(game.finished).toBe(true);
    expect(game.entries.at(-1)?.step.label).toBe("send");
  });

  it("rebuilds the same game from the same seed", () => {
    expect(replay(exercise, 7, []).entries[0].step.body).toEqual(
      replay(exercise, 7, []).entries[0].step.body
    );
    expect(seededRandom(1)()).not.toBe(seededRandom(2)());
  });
});
