import { EVENTS, db, hasStore } from "./_store.js";

/** Adds one to today's counter. Stores no personal data. */
export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).end();
  const event = req.body?.event;
  if (!EVENTS.includes(event)) return res.status(400).end();
  if (!hasStore()) return res.status(204).end();
  try {
    await db("rpc/booth_count", { method: "POST", body: { p_event: event } });
  } catch (e) {
    console.error(e);
  }
  return res.status(204).end();
}
