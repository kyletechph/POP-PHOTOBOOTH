import { createHash, timingSafeEqual } from "node:crypto";
import { dayKey, hasStore, redis } from "./_store.js";

const MAX_TRIES = 10;
const hash = (s: string) => createHash("sha256").update(s).digest();

/** The last 7 days of counts, for whoever knows ADMIN_PASSWORD. */
export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();

  const password = process.env.ADMIN_PASSWORD;
  if (!password) return res.status(503).json({ error: "Set ADMIN_PASSWORD in your Vercel project, then redeploy." });
  if (!hasStore()) return res.status(503).json({ error: "No database connected. Add Upstash Redis in Vercel → Storage, then redeploy." });

  try {
    // Lock an address out for 15 minutes after too many wrong passwords
    const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim();
    const failKey = `fail:${hash(ip).toString("hex").slice(0, 16)}`;
    const [fails] = await redis([["GET", failKey]]);
    if (Number(fails) >= MAX_TRIES) return res.status(429).json({ error: "Too many wrong tries. Wait 15 minutes." });

    if (!timingSafeEqual(hash(String(req.body?.password ?? "")), hash(password))) {
      await redis([["INCR", failKey], ["EXPIRE", failKey, 900]]);
      return res.status(401).json({ error: "Wrong password." });
    }

    const dates = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 86_400_000));
    const rows = await redis(dates.map((d) => ["HGETALL", dayKey(d)]));
    const days = dates.map((d, i) => {
      const flat: string[] = rows[i] ?? []; // [field, value, field, value…]
      const get = (name: string) => {
        const at = flat.indexOf(name);
        return at < 0 ? 0 : Number(flat[at + 1]);
      };
      return { date: d.toISOString().slice(0, 10), visit: get("visit"), strip: get("strip"), download: get("download") };
    });
    return res.status(200).json({ days });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: "Couldn't reach the database." });
  }
}
