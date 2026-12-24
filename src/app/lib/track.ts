type Event = "visit" | "strip" | "download";

/** Fire-and-forget: counting must never get in the way of the booth. */
export function track(event: Event) {
  fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event }),
    keepalive: true,
  }).catch(() => {});
}

/** Count each browser once per day, so reloads don't inflate visitors. */
export function trackVisit() {
  const today = new Date().toISOString().slice(0, 10);
  try {
    if (localStorage.getItem("popframe:visit") === today) return;
    localStorage.setItem("popframe:visit", today);
  } catch {
    // storage blocked: count the visit anyway
  }
  track("visit");
}
