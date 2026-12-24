import { useState, type FormEvent } from "react";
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

export default function Admin() {
  const [password, setPassword] = useState("");
  const [days, setDays] = useState<Day[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDays(data.days);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't load the numbers.");
    } finally {
      setBusy(false);
    }
  }

  const today = days?.[days.length - 1];
  const peak = Math.max(1, ...(days ?? []).map((d) => d.visit));

  return (
    <div className="min-h-[100dvh] bg-[#fafaf4] text-[#191d12] px-4 sm:px-8 py-8" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        <h1 className={heading}>POP FRAME Admin</h1>

        {!days ? (
          <form onSubmit={load} className={`${card} p-6 flex flex-col gap-3 w-full max-w-sm`}>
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
              <button onClick={() => load()} disabled={busy} className={buttonSecondary}>Refresh</button>
              <button onClick={() => { setDays(null); setPassword(""); setError(""); }} className={buttonSecondary}>Log out</button>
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
