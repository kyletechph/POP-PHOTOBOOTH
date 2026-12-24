import { useState, type FormEvent } from "react";
import { supabase } from "./lib/supabase";
import { buttonPrimary, buttonSecondary, card, heading } from "./components/booth-ui";

interface Day {
  date: string;
  visit: number;
  strip: number;
  download: number;
}

const COLUMNS = [
  ["visit", "Visitors"],
  ["strip", "Strips made"],
  ["download", "Downloads"],
] as const;

/** The last 7 days, oldest first. Rows are only returned to users listed in booth_admins. */
async function fetchDays(token: string): Promise<Day[]> {
  const admins = await supabase("rest/v1/booth_admins?select=user_id", { token });
  if (!admins.length) throw new Error("This account isn't an admin.");
  const dates = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 86_400_000).toISOString().slice(0, 10));
  const rows: { day: string; event: string; count: number }[] = await supabase(
    `rest/v1/booth_stats?select=day,event,count&day=gte.${dates[0]}`,
    { token },
  );
  return dates.map((date) => {
    const get = (event: string) => Number(rows.find((r) => r.day === date && r.event === event)?.count ?? 0);
    return { date, visit: get("visit"), strip: get("strip"), download: get("download") };
  });
}

export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [days, setDays] = useState<Day[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't load the numbers.");
    } finally {
      setBusy(false);
    }
  }

  function logIn(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      const session = await supabase("auth/v1/token?grant_type=password", { body: { email, password } });
      setDays(await fetchDays(session.access_token));
      setToken(session.access_token);
      setPassword("");
    });
  }

  const refresh = () => run(async () => setDays(await fetchDays(token)));

  function logOut() {
    setDays(null);
    setToken("");
    setError("");
  }

  const today = days?.[days.length - 1];
  const peak = Math.max(1, ...(days ?? []).map((d) => d.visit));

  return (
    <div className="min-h-[100dvh] bg-[#fafaf4] text-[#191d12] px-4 sm:px-8 py-8" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
      <div className={`max-w-4xl mx-auto flex flex-col gap-6 ${days ? "" : "min-h-[calc(100dvh-4rem)] items-center justify-center"}`}>
        <h1 className={heading}>POP FRAME Admin</h1>

        {!days ? (
          <form onSubmit={logIn} className={`${card} p-6 flex flex-col gap-3 w-full max-w-sm`}>
            <label htmlFor="email" className="font-bold text-sm">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[48px] px-4 rounded-xl border border-[#191d12] bg-white"
            />
            <label htmlFor="password" className="font-bold text-sm">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[48px] px-4 rounded-xl border border-[#191d12] bg-white"
            />
            {error && <p role="alert" className="text-sm text-[#b3261e]">{error}</p>}
            <button type="submit" disabled={busy} className={buttonPrimary}>{busy ? "Checking…" : "Log in"}</button>
          </form>
        ) : (
          <>
            <div className="flex gap-3">
              <button onClick={refresh} disabled={busy} className={buttonSecondary}>Refresh</button>
              <button onClick={logOut} className={buttonSecondary}>Log out</button>
            </div>
            {error && <p role="alert" className="text-sm text-[#b3261e]">{error}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {COLUMNS.map(([key, label]) => (
                <div key={key} className={`${card} p-5`}>
                  <p className="text-sm text-[#5f6650]">{label} today</p>
                  <p className="font-['Lexend',sans-serif] font-black text-4xl">{today?.[key] ?? 0}</p>
                </div>
              ))}
            </div>

            <div className={`${card} p-5 overflow-x-auto`}>
              <h2 className="font-bold mb-3">Last 7 days</h2>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="text-[#5f6650]">
                    <th className="py-2 pr-4">Date (UTC)</th>
                    {COLUMNS.map(([key, label]) => <th key={key} className="py-2 pr-4">{label}</th>)}
                    <th className="w-1/3" aria-hidden />
                  </tr>
                </thead>
                <tbody>
                  {days.map((d) => (
                    <tr key={d.date} className="border-t border-[#daddcc]">
                      <td className="py-2 pr-4 whitespace-nowrap">{d.date}</td>
                      {COLUMNS.map(([key]) => <td key={key} className="py-2 pr-4">{d[key]}</td>)}
                      <td aria-hidden>
                        <div className="h-2 rounded bg-[#a3e635]" style={{ width: `${(d.visit / peak) * 100}%` }} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
