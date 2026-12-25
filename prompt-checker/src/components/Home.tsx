import { useEffect, useRef, useState } from "react";
import { DEFAULT_CHECKLISTS, type FieldId } from "../config/checklists";
import { addAnswers, forAiRewrite, paraphrase } from "../lib/improve";
import { fetchChecklists } from "../lib/remote";
import { MIN_WORDS, scorePrompt } from "../lib/score";
import { track, trackVisit } from "../lib/track";
import Aurora from "../rb/Aurora";
import CountUp from "../rb/CountUp";
import FieldPicker from "./FieldPicker";
import Header from "./Header";
import Questions from "./Questions";

const AURORA = ["#8b5cf6", "#ff9ffc", "#8b5cf6"];

const rating = (score: number) =>
  score >= 80 ? ["good", "Looks complete"] : score >= 40 ? ["mid", "Getting there"] : ["low", "Needs work"];

export default function Home({ theme, onToggleTheme }: { theme: "dark" | "light"; onToggleTheme: () => void }) {
  const [lists, setLists] = useState(DEFAULT_CHECKLISTS);
  const [fieldId, setFieldId] = useState<FieldId>("coding");
  const [prompt, setPrompt] = useState("");
  // The improved text remembers which prompt it came from, so a changed prompt starts fresh.
  const [improved, setImproved] = useState<{ from: string; text: string } | null>(null);
  const [asking, setAsking] = useState(false);
  const [notice, setNotice] = useState("");
  const [fallback, setFallback] = useState("");
  const [vote, setVote] = useState(false);
  const [announce, setAnnounce] = useState("");
  const output = useRef<HTMLTextAreaElement>(null);

  const field = lists.find((f) => f.id === fieldId)!;
  const result = scorePrompt(prompt, field);
  const current = improved && improved.from === prompt ? improved.text : null;
  const source = current ?? prompt;
  const stillMissing = scorePrompt(source, field).missing;
  const [tone, label] = rating(result.score);

  useEffect(() => {
    trackVisit();
    // Offline or not set up yet: the built-in checklists stay.
    fetchChecklists().then(setLists).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (result.status === "empty") return setAnnounce("");
      setAnnounce(`Score ${result.score} out of 100. ${result.missing.length} things missing.`);
      if (result.status === "ok") track(`check_${fieldId}`);
    }, 1500);
    return () => clearTimeout(timer);
  }, [prompt, fieldId, result.score, result.status, result.missing.length]);

  function show(text: string) {
    setImproved({ from: prompt, text });
    setAsking(false);
    setNotice("");
    setFallback("");
    track("improve");
  }

  function changeField(id: FieldId) {
    setFieldId(id);
    setImproved(null);
    setAsking(false);
  }

  function fillExample() {
    const isExample = lists.some((f) => f.example === prompt);
    if (prompt.trim() && !isExample && !window.confirm("Replace your prompt with an example?")) return;
    setPrompt(field.example);
    setAsking(false);
  }

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(done);
      setFallback("");
      track("copy");
    } catch {
      setNotice("Couldn't copy automatically. The text below is selected, so press Ctrl+C or ⌘C.");
      setFallback(text);
    }
  }

  return (
    <>
      <Header>
        <button type="button" className="pill" onClick={onToggleTheme}>
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
      </Header>

      <div className="hero">
        <div className="fx" aria-hidden="true">
          <Aurora colorStops={AURORA} lightMode={theme === "light"} />
        </div>
        <h1>Is your prompt<br />ready to send?</h1>
        <p>Pick a field, paste your prompt, see what's missing.</p>
      </div>

      <main>
        <section className="card">
          <FieldPicker lists={lists} value={fieldId} onChange={changeField} />
          <div className="labelrow">
            <label htmlFor="prompt">Your prompt</label>
            <button type="button" className="pill accent" onClick={fillExample}>Try an example</button>
          </div>
          <textarea
            id="prompt"
            rows={5}
            maxLength={20000}
            placeholder="Paste or type your prompt here"
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              setAsking(false);
            }}
          />
          <p className="hint">
            {result.words} {result.words === 1 ? "word" : "words"} · Your prompt never leaves your device.
          </p>
        </section>

        <p className="sr-only" role="status">{announce}</p>

        {result.status === "empty" ? (
          <section className="card empty">Your score and what's missing will show up here.</section>
        ) : (
          <section className="card" aria-label="Score">
            <div className="scorerow">
              <p className={`num ${tone}`}>
                <span aria-hidden="true"><CountUp to={result.score} duration={0.8} trigger="load" /></span>
                <span className="sr-only">{result.score}</span>
                <small> / 100</small>
              </p>
              <div>
                <span className={`tag ${tone}`}>{label}</span>
                <p className="hint">A guide to how complete your prompt is, not a guarantee of a good result.</p>
              </div>
            </div>
            <div className="bar" aria-hidden="true"><i style={{ width: `${result.score}%` }} /></div>

            {result.status === "short" && (
              <p className="warn">That's very short. Write at least {MIN_WORDS} words for a real score.</p>
            )}

            <h2>{result.missing.length ? "What's missing" : "Nothing on the checklist is missing"}</h2>
            <ul className="missing">
              {result.missing.map((item) => (
                <li key={item.id}>
                  <b aria-hidden="true">!</b>
                  <div>
                    <strong>{item.label}</strong>
                    <span>{item.hint}</span>
                  </div>
                  <em>+{item.weight}</em>
                </li>
              ))}
            </ul>

            <div className="row">
              <button type="button" className="btn" disabled={!stillMissing.length} aria-expanded={asking} onClick={() => setAsking(true)}>
                Add what's missing
              </button>
              <button type="button" className="btn alt" onClick={() => show(paraphrase(source, field))}>
                Paraphrase
              </button>
            </div>

            {asking && (
              <Questions
                items={stillMissing}
                onCancel={() => setAsking(false)}
                onDone={(answers) => {
                  show(addAnswers(source, answers));
                  setTimeout(() => output.current?.focus());
                }}
              />
            )}

            <div className="feedback">
              {vote ? (
                <span role="status">Thanks for the feedback.</span>
              ) : (
                <>
                  <span>Was this helpful?</span>
                  {(["Yes", "No"] as const).map((answer) => (
                    <button
                      key={answer}
                      type="button"
                      className="pill accent"
                      onClick={() => {
                        track(answer === "Yes" ? "helpful_yes" : "helpful_no");
                        setVote(true);
                      }}
                    >
                      {answer}
                    </button>
                  ))}
                </>
              )}
            </div>
          </section>
        )}

        {current !== null && (
          <section className="card">
            <label htmlFor="improved">Improved prompt</label>
            <textarea id="improved" ref={output} rows={10} value={current} onChange={(e) => setImproved({ from: prompt, text: e.target.value })} />
            <div className="row">
              <button type="button" className="btn" onClick={() => copy(current, "Copied.")}>Copy</button>
              <button type="button" className="btn alt" onClick={() => copy(forAiRewrite(current), "Copied with rewrite instructions. Paste it into any AI.")}>
                Copy for AI rewrite
              </button>
            </div>
            <p className="hint" role="status">{notice}</p>
            {fallback && <textarea aria-label="Text to copy" rows={6} readOnly value={fallback} ref={(el) => el?.select()} />}
          </section>
        )}
      </main>

      <footer>Free. The checking runs entirely in your browser. We count visits and button use, never your text.</footer>
    </>
  );
}
