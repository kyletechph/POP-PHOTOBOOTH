/** Counter storage in Upstash Redis (Vercel → Storage). Files starting with "_" are not routes. */
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

export const hasStore = () => !!(url && token);

export async function redis(commands: (string | number)[][]): Promise<any[]> {
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`Database request failed (${res.status})`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  const failed = out.find((o) => o.error);
  if (failed) throw new Error(failed.error);
  return out.map((o) => o.result);
}

export const EVENTS = ["visit", "strip", "download"] as const;
export const dayKey = (date: Date) => `stats:${date.toISOString().slice(0, 10)}`; // UTC days
