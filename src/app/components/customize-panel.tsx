import { FRAMES, STRIP_STYLES } from "../lib/strips";
import { chip } from "./booth-ui";

interface CustomizePanelProps {
  styleId: string;
  frameId: string;
  onStyle: (id: string) => void;
  onFrame: (id: string) => void;
}

export function CustomizePanel({ styleId, frameId, onStyle, onFrame }: CustomizePanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs font-bold text-[#5f6650]">Style</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Strip style">
        {STRIP_STYLES.map((s) => (
          <button key={s.id} role="radio" aria-checked={styleId === s.id} onClick={() => onStyle(s.id)} className={chip(styleId === s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      {/* Only the Pop strip takes a custom colour */}
      {styleId === "pop" && (
        <>
          <p className="text-xs font-bold text-[#5f6650]">Color</p>
          <div className="flex gap-2.5" role="radiogroup" aria-label="Strip color">
            {FRAMES.map((f) => (
              <button
                key={f.id}
                role="radio"
                aria-checked={frameId === f.id}
                aria-label={f.label}
                title={f.label}
                onClick={() => onFrame(f.id)}
                className={`w-9 h-9 rounded-full border-[#191d12] cursor-pointer ${frameId === f.id ? "border-[3px]" : "border"}`}
                style={{ background: f.bg }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
