import { createHash, timingSafeEqual } from "node:crypto";
import { db, hasStore } from "./_store.js";

const MAX_TRIES = 10;
const hash = (s: string) => createHash("sha256").update(s).digest();

/** The last 7 days of counts, for whoever knows ADMIN_PASSWORD. */
export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();

  const password = process.env.ADMIN_PASSWORD;
  if (!password) return res.status(503).json({ error: "Set ADMIN_PASSWORD in your Vercel project, then redeploy." });
  if (!hasStore()) return res.status(503).json({ error: "No database connected. Set SUPABASE_URL and SUPABASE_SECRET_KEY in Vercel, then redeploy." });

  try {
    // Lock an address out for 15 minutes after too many wrong passwords
    const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim();
    const address = hash(ip).toString("hex").slice(0, 16);
    const since = new Date(Date.now() - 15 * 60_000).toISOString();
    const fails = await db(`booth_login_fails?select=at&address=eq.${address}&at=gte.${since}&limit=${MAX_TRIES}`);
    if (fails.length >= MAX_TRIES) return res.status(429).json({ error: "Too many wrong tries. Wait 15 minutes." });

    if (!timingSafeEqual(hash(String(req.body?.password ?? "")), hash(password))) {
      await db("booth_login_fails", { method: "POST", body: { address } });
      return res.status(401).json({ error: "Wrong password." });
    }

    const dates = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 86_400_000).toISOString().slice(0, 10));
    const rows: { day: string; event: string; count: number }[] = await db(`booth_stats?select=day,event,count&day=gte.${dates[0]}`);
    const days = dates.map((date) => {
      const get = (event: string) => Number(rows.find((r) => r.day === date && r.event === event)?.count ?? 0);
      return { date, visit: get("visit"), strip: get("strip"), download: get("download") };
    });
    return res.status(200).json({ days });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: "Couldn't reach the database." });
  }
}
