import type { Checklists, FieldId } from "../config/checklists";

/** Native radio buttons, so arrow keys work without extra code. */
export default function FieldPicker({ lists, value, onChange }: { lists: Checklists; value: FieldId; onChange: (id: FieldId) => void }) {
  return (
    <fieldset className="chips">
      <legend className="sr-only">Field</legend>
      {lists.map((f) => (
        <label key={f.id} className="chip">
          <input type="radio" name="field" checked={value === f.id} onChange={() => onChange(f.id)} />
          <span>{f.name}</span>
        </label>
      ))}
    </fieldset>
  );
}
