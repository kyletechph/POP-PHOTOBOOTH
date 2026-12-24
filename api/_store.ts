/** Counter storage in Supabase (tables from supabase/setup.sql). Files starting with "_" are not routes. */
const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
// Server-only key. Never give this a VITE_ prefix: that would ship it to every visitor.
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

export const hasStore = () => !!(url && key);

/** Call the Supabase REST API. */
export async function db(path: string, init: { method?: string; body?: unknown } = {}): Promise<any> {
  const headers: Record<string, string> = { apikey: key!, "Content-Type": "application/json" };
  // Legacy service_role keys are JWTs and also go in Authorization; new sb_secret_ keys don't
  if (key!.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(`${url}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Database request failed (${res.status}): ${text}`);
  return text ? JSON.parse(text) : null;
}

export const EVENTS = ["visit", "strip", "download"] as const;
