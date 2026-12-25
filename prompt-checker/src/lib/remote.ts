import { DEFAULT_CHECKLISTS, type Checklists, type FieldId, type Item } from "../config/checklists";
import { supabase } from "./supabase";

export type Editable = Pick<Item, "id" | "label" | "weight" | "hint" | "question" | "keywords">;
export type Published = Record<FieldId, Editable[]>;

export const toPublished = (lists: Checklists) =>
  Object.fromEntries(
    lists.map((f) => [
      f.id,
      f.items.map(({ id, label, weight, hint, question, keywords }) => ({ id, label, weight, hint, question, keywords })),
    ]),
  ) as Published;

const text = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v.slice(0, 300) : fallback);

/** Lays published edits over the built-in checklists. Anything malformed is ignored. */
export function applyPublished(data: unknown): Checklists {
  return DEFAULT_CHECKLISTS.map((field) => {
    const edits: unknown = (data as Record<string, unknown> | null | undefined)?.[field.id];
    if (!Array.isArray(edits)) return field;
    const items = field.items.map((item) => {
      const e = edits.find((x) => x?.id === item.id) as Partial<Editable> | undefined;
      if (!e) return item;
      return {
        ...item,
        label: text(e.label, item.label),
        hint: text(e.hint, item.hint),
        question: text(e.question, item.question),
        keywords: Array.isArray(e.keywords)
          ? e.keywords.filter((k): k is string => typeof k === "string" && !!k.trim()).slice(0, 200)
          : item.keywords,
        weight: Number.isInteger(e.weight) && e.weight! >= 0 ? e.weight! : item.weight,
      };
    });
    return items.reduce((sum, i) => sum + i.weight, 0) === 100 ? { ...field, items } : field;
  });
}

export async function fetchChecklists(token?: string): Promise<Checklists> {
  const rows = await supabase("rest/v1/pc_checklists?select=data&id=eq.1", { token });
  return applyPublished(rows?.[0]?.data);
}
