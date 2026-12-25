// Both values are public by design: what they can do is limited by the rules in supabase/setup.sql (in this folder).
// Never put the service_role or sb_secret_ key here.
const URL = "https://eqlmzylxdzcladdxlljt.supabase.co";
const ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxbG16eWx4ZHpjbGFkZHhsbGp0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwOTE1ODQsImV4cCI6MjExMzY2NzU4NH0.QjhWHHi4X7FhFGKv6afHYb5sZUfKAiYHTGdbmjEVm_s";

export async function supabase(
  path: string,
  { body, token = ANON_KEY, keepalive }: { body?: unknown; token?: string; keepalive?: boolean } = {},
): Promise<any> {
  const res = await fetch(`${URL}/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    keepalive,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.msg ?? data?.error_description ?? data?.message ?? `Request failed (${res.status})`);
  return data;
}
