import type { Field, Item } from "../config/checklists";

/** Below this many words there isn't enough to judge. */
export const MIN_WORDS = 5;
const SHORT_CAP = 10;

export interface Result {
  status: "empty" | "short" | "ok";
  score: number;
  words: number;
  found: Item[];
  missing: Item[];
}

export const countWords = (text: string) => text.match(/[\p{L}\p{N}]+(['’.\-][\p{L}\p{N}]+)*/gu)?.length ?? 0;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whole word or phrase, so "add" doesn't match "additional". */
export function hasKeyword(text: string, keyword: string) {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escape(keyword.trim().replace(/’/g, "'"))}(?![\\p{L}\\p{N}])`, "iu").test(
    text.replace(/’/g, "'"),
  );
}

export function matches(text: string, item: Item) {
  return (
    item.keywords.some((k) => k.trim() !== "" && hasKeyword(text, k)) ||
    (item.patterns ?? []).some((p) => p.test(text)) ||
    // A line such as "Expected result: …", which is how answered questions are added.
    new RegExp(`^[\\s\\-*]*${escape(item.label)}\\s*:\\s*\\S`, "im").test(text)
  );
}

export function scorePrompt(text: string, field: Field): Result {
  const words = countWords(text);
  const items = field.items.filter((i) => i.weight > 0);
  if (!text.trim()) return { status: "empty", score: 0, words, found: [], missing: items };

  const found = items.filter((i) => matches(text, i));
  const missing = items.filter((i) => !found.includes(i));
  const total = found.reduce((sum, i) => sum + i.weight, 0);
  return words < MIN_WORDS
    ? { status: "short", score: Math.min(total, SHORT_CAP), words, found, missing }
    : { status: "ok", score: total, words, found, missing };
}
