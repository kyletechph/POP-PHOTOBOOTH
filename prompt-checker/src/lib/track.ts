import type { FieldId } from "../config/checklists";
import { supabase } from "./supabase";

export type Event = "visit" | "improve" | "copy" | "helpful_yes" | "helpful_no" | `check_${FieldId}`;

const sent = new Set<Event>();

/**
 * Counts an event at most once per page load. Only the event name is sent, never any text.
 * Fire-and-forget: counting must never get in the way of the page.
 */
export function track(event: Event) {
  if (sent.has(event) || !import.meta.env.PROD) return;
  sent.add(event);
  supabase("rest/v1/rpc/pc_count", { body: { p_event: event }, keepalive: true }).catch(() => {});
}

/** Count each browser once per day, so reloads don't inflate visits. */
export function trackVisit() {
  const today = new Date().toISOString().slice(0, 10);
  try {
    if (localStorage.getItem("pc:visit") === today) return;
    localStorage.setItem("pc:visit", today);
  } catch {
    // storage blocked: count the visit anyway
  }
  track("visit");
}
