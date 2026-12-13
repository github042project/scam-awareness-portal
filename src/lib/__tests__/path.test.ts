import { describe, it, expect } from "vitest";
import { buildPath, courseFlow } from "../path";
import type { Lesson } from "../content";
import type { Progress } from "../progress";

const lesson = (slug: string, hidden = false): Lesson =>
  ({ slug, title: slug.toUpperCase(), summary: "", minutes: 5, takeaway: "", blocks: [], hidden } as Lesson);

const prog = (over: Partial<Progress> = {}): Progress => ({
  lessons: [],
  lessonStep: {},
  quizBest: null,
  quizPassed: false,
  quizAttempts: 0,
  preDone: false,
  postDone: false,
  preScore: null,
  postScore: null,
  ...over,
});

describe("path", () => {
  it("courseFlow skips hidden lessons and always ends with the quiz", () => {
    expect(courseFlow([lesson("a"), lesson("b", true), lesson("c")])).toEqual(["a", "c", "quiz"]);
  });

  it("respects an explicit flow order (quiz in the middle)", () => {
    const flow = ["a", "quiz", "c"];
    expect(courseFlow([lesson("a"), lesson("c")], flow)).toEqual(["a", "quiz", "c"]);
  });

  it("buildPath counts each lesson + quiz as one step, with correct statuses", () => {
    const lessons = [lesson("a"), lesson("c")];
    const p = buildPath(lessons, prog({ lessons: ["a"] }), "/t/x", { title: "Quiz", summary: "" });
    expect(p.total).toBe(3);
    expect(p.doneCount).toBe(1);
    expect(p.steps.map((s) => s.status)).toEqual(["done", "current", "locked"]);
    expect(p.next?.key).toBe("c");
  });

  it("marks everything done once the quiz is passed", () => {
    const lessons = [lesson("a"), lesson("c")];
    const p = buildPath(lessons, prog({ lessons: ["a", "c"], quizPassed: true }), "/t/x", { title: "Quiz", summary: "" });
    expect(p.doneCount).toBe(3);
    expect(p.next).toBeNull();
  });
});
