import { useState, type FormEvent } from "react";
import { DEFAULT_CHECKLISTS, type Checklists, type FieldId, type Item } from "../config/checklists";
import { fetchChecklists, toPublished } from "../lib/remote";
import { scorePrompt } from "../lib/score";
import { supabase } from "../lib/supabase";
import FieldPicker from "./FieldPicker";
import Header from "./Header";

interface Row {
  day: string;
  event: string;
  count: number;
}

const lastSevenDays = () =>
  Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 86_400_000).toISOString().slice(0, 10));

async function fetchStats(token: string): Promise<Row[]> {
  const admins = await supabase("rest/v1/pc_admins?select=user_id", { token });
  if (!admins.length) throw new Error("This account isn't an admin.");
  return supabase(`rest/v1/pc_stats?select=day,event,count&day=gte.${lastSevenDays()[0]}`, { token });
}

function Stats({ rows, lists }: { rows: Row[]; lists: Checklists }) {
  const total = (match: (event: string) => boolean, day?: string) =>
    rows.filter((r) => match(r.event) && (!day || r.day === day)).reduce((sum, r) => sum + Number(r.count), 0);
  const is = (name: string) => (event: string) => event === name;
  const isCheck = (event: string) => event.startsWith("check_");
  const yes = total(is("helpful_yes"));
  const votes = yes + total(is("helpful_no"));
  const days = lastSevenDays().map((day) => ({ day, visits: total(is("visit"), day), checks: total(isCheck, day) }));
  const peak = Math.max(1, ...days.flatMap((d) => [d.visits, d.checks]));
  const byField = lists.map((f) => ({ name: f.name, count: total(is(`check_${f.id}`)) })).sort((a, b) => b.count - a.count);
  const most = Math.max(1, ...byField.map((f) => f.count));

  return (
    <section className="card">
      <p className="hint">Last 7 days (UTC). Approximate: based on anonymous counts.</p>
      <dl className="tiles">
        {[
          ["Visits", total(is("visit"))],
          ["Prompts checked", total(isCheck)],
          ["Prompts improved", total(is("improve"))],
          ["Copies", total(is("copy"))],
          ["Found helpful", votes ? `${Math.round((yes / votes) * 100)}%` : "–"],
        ].map(([name, value]) => (
          <div key={name} className="tile">
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="chart" aria-label="Visits and prompts checked per day">
        {days.map((d) => (
          <li key={d.day}>
            <div className="cols" aria-hidden="true">
              <i style={{ height: `${(d.visits / peak) * 100}%` }} />
              <i className="pink" style={{ height: `${(d.checks / peak) * 100}%` }} />
            </div>
            <span aria-hidden="true">{d.day.slice(5)}</span>
            <span className="sr-only">{d.day}: {d.visits} visits, {d.checks} checks</span>
          </li>
        ))}
      </ul>
      <p className="legend"><i /> Visits <i className="pink" /> Prompts checked</p>
      <h3>Checks by field</h3>
      {byField.map((f) => (
        <div key={f.name} className="fieldbar">
          <span>{f.name}</span>
          <div className="bar"><i style={{ width: `${(f.count / most) * 100}%` }} /></div>
          <b>{f.count}</b>
        </div>
      ))}
    </section>
  );
}

function Editor({ token, initial }: { token: string; initial: Checklists }) {
  const [lists, setLists] = useState(initial);
  const [fieldId, setFieldId] = useState<FieldId>("coding");
  const [open, setOpen] = useState("");
  const [sample, setSample] = useState(initial[0].example);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const field = lists.find((f) => f.id === fieldId)!;
  const sum = (items: Item[]) => items.reduce((s, i) => s + i.weight, 0);
  const invalid = lists.filter((f) => sum(f.items) !== 100);

  function edit(id: string, change: Partial<Item>) {
    setNotice("");
    setLists(lists.map((f) => (f.id === fieldId ? { ...f, items: f.items.map((i) => (i.id === id ? { ...i, ...change } : i)) } : f)));
  }

  async function publish() {
    setBusy(true);
    setNotice("");
    const tidy = lists.map((f) => ({ ...f, items: f.items.map((i) => ({ ...i, keywords: i.keywords.map((k) => k.trim()).filter(Boolean) })) }));
    try {
      await supabase("rest/v1/rpc/pc_publish", { token, body: { p_data: toPublished(tidy) } });
      setNotice("Published. Visitors get the changes on their next page load.");
    } catch (err) {
      setNotice(`Not published: ${err instanceof Error ? err.message : "request failed"}. If you've been signed in a while, sign in again.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h2>Checklists</h2>
      <section className="card">
        <FieldPicker lists={lists} value={fieldId} onChange={(id) => { setFieldId(id); setOpen(""); setSample(lists.find((f) => f.id === id)!.example); }} />
        {field.items.map((item) => (
          <div key={item.id} className="edit">
            <div className="editrow">
              <div>
                <strong>{item.label}</strong>
                <span>Keywords: {item.keywords.slice(0, 4).join(", ")}</span>
              </div>
              <input
                className="input weight"
                type="number"
                min={0}
                max={100}
                aria-label={`Weight for ${item.label}`}
                value={item.weight}
                onChange={(e) => edit(item.id, { weight: Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0))) })}
              />
              <button type="button" className="pill" aria-expanded={open === item.id} onClick={() => setOpen(open === item.id ? "" : item.id)}>
                {open === item.id ? "Close" : "Edit"}
              </button>
            </div>
            {open === item.id && (
              <div className="questions">
                {(["label", "hint", "question"] as const).map((key) => (
                  <label key={key}>
                    {{ label: "Name", hint: "Message when missing", question: "Question to ask" }[key]}
                    <input className="input" maxLength={300} value={item[key]} onChange={(e) => edit(item.id, { [key]: e.target.value })} />
                  </label>
                ))}
                <label>
                  Keywords, separated by commas
                  <textarea rows={3} value={item.keywords.join(",")} onChange={(e) => edit(item.id, { keywords: e.target.value.split(",") })} />
                </label>
              </div>
            )}
          </div>
        ))}
        <p className={sum(field.items) === 100 ? "ok" : "warn"}>Weights total {sum(field.items)}{sum(field.items) !== 100 && " (must be 100)"}</p>
      </section>

      <section className="card">
        <label htmlFor="sample">Test with a sample prompt</label>
        <textarea id="sample" rows={3} value={sample} onChange={(e) => setSample(e.target.value)} />
        <p className="hint">Score with your unsaved changes: {scorePrompt(sample, field).score} / 100</p>
        <div className="row">
          <button type="button" className="btn" disabled={busy || invalid.length > 0} onClick={publish}>Publish changes</button>
          <button type="button" className="btn alt" onClick={() => { setLists(DEFAULT_CHECKLISTS); setNotice("Defaults loaded. Publish to make them live."); }}>
            Reset to defaults
          </button>
        </div>
        {invalid.length > 0 && <p className="warn">Fix the weights in {invalid.map((f) => f.name).join(", ")} before publishing.</p>}
        <p className="hint" role="status">{notice}</p>
      </section>
    </>
  );
}

export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState<{ token: string; rows: Row[]; lists: Checklists } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const auth = await supabase("auth/v1/token?grant_type=password", { body: { email, password } });
      const token: string = auth.access_token;
      // Loading the published lists must succeed, so publishing can't overwrite them with defaults.
      const [rows, lists] = await Promise.all([fetchStats(token), fetchChecklists(token)]);
      setSession({ token, rows, lists });
      setPassword("");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header title="Prompt Checker · Admin">
        {session && <button type="button" className="pill" onClick={() => setSession(null)}>Sign out</button>}
      </Header>
      <main className="admin">
        {session ? (
          <>
            <h1>Statistics</h1>
            <Stats rows={session.rows} lists={session.lists} />
            <Editor token={session.token} initial={session.lists} />
          </>
        ) : (
          <form className="card questions signin" onSubmit={signIn}>
            <h1>Sign in</h1>
            <label>
              Email
              <input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
              Password
              <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {error && <p className="warn" role="alert">{error}</p>}
            <button type="submit" className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          </form>
        )}
      </main>
    </>
  );
}
