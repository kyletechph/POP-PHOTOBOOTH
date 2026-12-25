import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Item } from "../config/checklists";

interface Props {
  items: Item[];
  onDone: (answers: { item: Item; answer: string }[]) => void;
  onCancel: () => void;
}

export default function Questions({ items, onDone, onCancel }: Props) {
  const [answers, setAnswers] = useState<Record<string, string>>(() => Object.fromEntries(items.map((i) => [i.id, i.suggestion])));
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);

  function submit(e: FormEvent) {
    e.preventDefault();
    onDone(items.map((item) => ({ item, answer: answers[item.id] ?? "" })));
  }

  return (
    <form className="questions" onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <p className="hint">These are suggested answers, not facts from your prompt. Change any that are wrong, or clear a box to skip it.</p>
      {items.map((item, i) => (
        <div key={item.id}>
          <label htmlFor={`q-${item.id}`}>{item.question}</label>
          <input
            id={`q-${item.id}`}
            ref={i === 0 ? first : undefined}
            className="input"
            autoComplete="off"
            onFocus={(e) => e.target.select()}
            value={answers[item.id] ?? ""}
            onChange={(e) => setAnswers({ ...answers, [item.id]: e.target.value })}
          />
        </div>
      ))}
      <div className="row">
        <button type="submit" className="btn">Add to my prompt</button>
        <button type="button" className="btn alt" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
