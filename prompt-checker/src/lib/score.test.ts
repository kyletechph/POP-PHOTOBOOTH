import { describe, expect, it } from "vitest";
import { DEFAULT_CHECKLISTS, type FieldId } from "../config/checklists";
import { countWords, scorePrompt } from "./score";

const field = (id: FieldId) => DEFAULT_CHECKLISTS.find((f) => f.id === id)!;
const score = (id: FieldId, text: string) => scorePrompt(text, field(id));

const VAGUE: Record<FieldId, string> = {
  coding: "please help me with my thing it is broken",
  animation: "make something cool for my channel please",
  graphic: "I need something nice for my business soon",
  uiux: "can you make it look better for me",
};

const DETAILED: Record<FieldId, string> = {
  coding:
    "Fix the login form in React with TypeScript. Clicking Sign in should open the dashboard, but I get TypeError: cannot read properties of undefined. Do not add new libraries.",
  animation:
    "Animate our logo so it bounces in over 2 seconds with an ease-out motion, in a flat cartoon style, exported as a Lottie file.",
  graphic:
    'Design a poster to announce our coffee shop opening, aimed at students. A4 portrait, PDF for print, warm brown and cream colors, minimalist style, with the text "Now Open June 5".',
  uiux:
    "Design a mobile app screen for students where users can book a haircut. Clean, modern style with a dark mode. Include loading, empty and error states.",
};

describe("weights", () => {
  it.each(DEFAULT_CHECKLISTS)("$name adds up to 100", (f) => {
    expect(f.items.reduce((sum, i) => sum + i.weight, 0)).toBe(100);
  });
});

describe.each(DEFAULT_CHECKLISTS)("$name", (f) => {
  it("scores a vague prompt low", () => {
    expect(score(f.id, VAGUE[f.id]).score).toBeLessThanOrEqual(30);
  });
  it("scores a detailed prompt high", () => {
    const result = score(f.id, DETAILED[f.id]);
    expect(result.missing.map((i) => i.label)).toEqual([]);
    expect(result.score).toBe(100);
  });
  it("leaves room to improve on its example", () => {
    const { score: s } = score(f.id, f.example);
    expect(s).toBeGreaterThan(20);
    expect(s).toBeLessThan(80);
  });
});

describe("empty and very short input", () => {
  it("is empty for blank text", () => {
    expect(score("coding", "  \n ")).toMatchObject({ status: "empty", score: 0, words: 0 });
  });
  it("caps very short input at 10", () => {
    expect(score("coding", "fix React error")).toMatchObject({ status: "short", score: 10 });
  });
});

describe("matching", () => {
  it("counts words", () => {
    expect(countWords("Build a login form in React so users can sign in.")).toBe(11);
  });
  it("scores the sample prompt at 45", () => {
    expect(score("coding", "Build a login form in React so users can sign in.").score).toBe(45);
  });
  it("matches whole words only", () => {
    const { found } = score("coding", "the additional reactor builder mustard is nearby today");
    expect(found).toEqual([]);
  });
  it("counts an answered line that uses the item's label", () => {
    const text = "Build a login form in React for me.\n\nExpected result: the dashboard opens";
    expect(score("coding", text).found.map((i) => i.id)).toContain("result");
  });
  it("ignores items with a weight of 0", () => {
    const custom = { ...field("coding"), items: field("coding").items.map((i) => (i.id === "code" ? { ...i, weight: 0 } : i)) };
    expect(scorePrompt("Build a login form in React for me", custom).missing.map((i) => i.id)).not.toContain("code");
  });
});

describe("suggested answers", () => {
  it.each(DEFAULT_CHECKLISTS)("$name has one for every item", (f) => {
    expect(f.items.filter((i) => !i.suggestion?.trim()).map((i) => i.id)).toEqual([]);
  });
});
