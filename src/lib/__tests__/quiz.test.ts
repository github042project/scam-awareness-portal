import { describe, it, expect } from "vitest";
import { buildAttempt, shuffleOptions, scorePercent } from "../quiz";
import type { QuizQ } from "../content";

const q = (id: string, answer = 0): QuizQ =>
  ({ kind: "choice", id, q: `Q ${id}`, scenario: "", withEmail: false, options: ["a", "b", "c", "d"], answer, explain: "" } as QuizQ);

describe("quiz helpers", () => {
  it("buildAttempt honours poolSize (0 = all, over-size clamps)", () => {
    const bank = [q("1"), q("2"), q("3"), q("4"), q("5")];
    expect(buildAttempt(bank, 3)).toHaveLength(3);
    expect(buildAttempt(bank, 0)).toHaveLength(5);
    expect(buildAttempt(bank, 99)).toHaveLength(5);
  });

  it("buildAttempt keeps every chosen question's answer valid", () => {
    const bank = [q("1", 1), q("2", 3), q("3", 0)];
    for (const item of buildAttempt(bank, 0)) {
      if (item.kind === "choice") {
        expect(item.answer).toBeGreaterThanOrEqual(0);
        expect(item.answer).toBeLessThan(item.options.length);
      }
    }
  });

  it("shuffleOptions moves the answer with its option text", () => {
    const original = q("x", 2); // correct option is "c"
    for (let i = 0; i < 50; i++) {
      const s = shuffleOptions(original);
      if (s.kind === "choice") expect(s.options[s.answer]).toBe("c");
    }
  });

  it("scorePercent rounds and guards divide-by-zero", () => {
    expect(scorePercent(1, 3)).toBe(33);
    expect(scorePercent(3, 3)).toBe(100);
    expect(scorePercent(0, 0)).toBe(0);
  });
});
