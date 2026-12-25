import type { Field, Item, Section } from "../config/checklists";
import { matches } from "./score";

export function addAnswers(original: string, answers: { item: Item; answer: string }[]) {
  const lines = answers.filter((a) => a.answer.trim()).map((a) => `${a.item.label}: ${a.answer.trim()}`);
  return lines.length ? `${original.trimEnd()}\n\n${lines.join("\n")}` : original;
}

const SECTIONS: Section[] = ["Goal", "Details", "Style", "Limits"];
const CODE = /[{};]\s*$|=>|^\s{2,}\S|^\s*(const|let|var|function|def|class|import|return)\b|<\/?\w+[^>]*>/m;
const LIMIT = /(?<!\p{L})(must|must not|avoid|do not|don't|don’t|without|never|only|no more than|at most|limit)(?!\p{L})/iu;

/** Splits into sentences, keeping code blocks whole and untouched. */
function units(text: string): string[] {
  return text
    .replace(/^(Goal|Details|Style|Limits):\s*$/gm, "")
    .split(/(```[\s\S]*?```)/)
    .flatMap((chunk) => {
      if (chunk.startsWith("```")) return [chunk];
      return chunk.split(/\n\s*\n/).flatMap((block) => {
        const body = block.replace(/^\n+|\s+$/g, "");
        if (!body) return [];
        if (body.includes("\n") && !body.startsWith("- ") && CODE.test(body)) return [body];
        return body
          .split("\n")
          .flatMap((line) =>
            line.replace(/^- /, "").split(/(?<=[.!?])(?<!\b(?:e\.g|i\.e|etc|vs)\.)\s+(?=\S)/i),
          )
          .map((s) => s.trim())
          .filter(Boolean);
      });
    });
}

function sectionFor(unit: string, field: Field, first: boolean): Section {
  if (unit.startsWith("```") || unit.includes("\n")) return "Details";
  const labelled = field.items.find((i) => unit.toLowerCase().startsWith(`${i.label.toLowerCase()}:`));
  if (labelled) return labelled.section;
  if (LIMIT.test(unit)) return "Limits";
  const hit = (section: Section) => field.items.some((i) => i.section === section && matches(unit, i));
  if (first) return "Goal";
  if (hit("Style") || /(?<!\p{L})(style|colou?rs?|mood|theme)(?!\p{L})/iu.test(unit)) return "Style";
  if (hit("Limits")) return "Limits";
  return hit("Goal") && !hit("Details") ? "Goal" : "Details";
}

/** Reorganizes the writer's own sentences. Adds only the headings. */
export function paraphrase(text: string, field: Field) {
  const groups: Record<Section, string[]> = { Goal: [], Details: [], Style: [], Limits: [] };
  units(text).forEach((unit, i) => groups[sectionFor(unit, field, i === 0)].push(unit));
  return SECTIONS.filter((s) => groups[s].length)
    .map((s) => `${s}:\n${groups[s].map((u) => (u.includes("\n") ? u : `- ${u}`)).join("\n")}`)
    .join("\n\n");
}

export const forAiRewrite = (prompt: string) =>
  `Rewrite the prompt below so it is clear and well organized, without changing its meaning. Do not add requirements, facts or details that are not in it. Keep any code, quoted text and numbers exactly as written. Reply with the rewritten prompt only.

--- PROMPT ---
${prompt}
--- END OF PROMPT ---`;
