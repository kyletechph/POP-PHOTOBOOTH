import { describe, expect, it } from "vitest";
import { DEFAULT_CHECKLISTS } from "../config/checklists";
import { addAnswers, forAiRewrite, paraphrase } from "./improve";

const coding = DEFAULT_CHECKLISTS[0];
const [, stack, result] = coding.items;

describe("addAnswers", () => {
  it("keeps the original words and appends the answers", () => {
    const original = "fix my login  page pls";
    const out = addAnswers(original, [
      { item: stack, answer: " React " },
      { item: result, answer: "   " },
    ]);
    expect(out).toBe("fix my login  page pls\n\nLanguage or framework: React");
  });
  it("changes nothing when every question is skipped", () => {
    expect(addAnswers("hello there", [{ item: stack, answer: "" }])).toBe("hello there");
  });
});

describe("paraphrase", () => {
  const prompt =
    "Build a signup form. It uses React. Do not add new libraries. Use a minimal style, e.g. lots of space.";
  const out = paraphrase(prompt, coding);

  it("sorts sentences under Goal, Details, Style and Limits", () => {
    expect(out).toBe(
      [
        "Goal:\n- Build a signup form.",
        "Details:\n- It uses React.",
        "Style:\n- Use a minimal style, e.g. lots of space.",
        "Limits:\n- Do not add new libraries.",
      ].join("\n\n"),
    );
  });
  it("invents nothing and drops nothing", () => {
    const words = (s: string) => s.replace(/^(Goal|Details|Style|Limits):$|^- /gm, "").match(/\S+/g)!.sort();
    expect(words(out)).toEqual(words(prompt));
  });
  it("gives the same result when run twice", () => {
    expect(paraphrase(out, coding)).toBe(out);
  });
  it("keeps fenced code exactly as written", () => {
    const code = "```js\nconst a = 1;\n\n  if (a) go();\n```";
    expect(paraphrase(`Fix this function please.\n${code}`, coding)).toContain(code);
  });
  it("keeps unfenced code lines together", () => {
    const code = "function add(a, b) {\n  return a - b;\n}";
    expect(paraphrase(`Fix this function please.\n\n${code}`, coding)).toContain(code);
  });
  it("returns nothing for blank input", () => {
    expect(paraphrase("   ", coding)).toBe("");
  });
});

describe("forAiRewrite", () => {
  it("includes the prompt unchanged with rewrite instructions", () => {
    const out = forAiRewrite("make a logo");
    expect(out).toContain("make a logo");
    expect(out).toMatch(/rewrite/i);
    expect(out).toMatch(/without changing its meaning/i);
  });
});
