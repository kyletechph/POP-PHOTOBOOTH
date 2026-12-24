import type { CaptureMode } from "./workstation";
import { buttonAccent, buttonSecondary, card, heading } from "./booth-ui";

interface TemplatesGalleryProps {
  onSelectMode: (mode: CaptureMode) => void;
  onNavigate: (view: "workstation") => void;
}

const templates = [
  { mode: "solo" as CaptureMode, name: "Solo", shots: "1 photo", color: "#b9d4ff", count: 1 },
  { mode: "couple" as CaptureMode, name: "Couple strip", shots: "3 photos", color: "#fc79bd", count: 3 },
  { mode: "family" as CaptureMode, name: "Family grid", shots: "4 photos", color: "#a3e635", count: 4 },
];

function TemplatePreview({ count }: { count: number }) {
  return (
    <div className={`bg-white border border-[#191d12] p-2 flex flex-col items-center gap-1.5 ${count === 4 ? "w-24 sm:w-56" : "w-20 sm:w-40"}`}>
      <div className={`w-full grid gap-1.5 ${count === 4 ? "grid-cols-2" : "grid-cols-1"}`}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className={`bg-[#2a2f22] ${count === 1 ? "aspect-[3/4]" : count === 4 ? "aspect-square" : "aspect-[3/2]"}`} />
        ))}
      </div>
      <span className="text-[9px] sm:text-xs font-black">POP FRAME</span>
    </div>
  );
}

export function TemplatesGallery({ onSelectMode, onNavigate }: TemplatesGalleryProps) {
  return (
    <div className="flex-1 px-4 lg:px-8 py-4 lg:py-8">
      <div className="max-w-6xl mx-auto flex flex-col gap-3 sm:gap-8">
        <div>
          <h2 className={heading}>Pick a layout</h2>
          <p className="hidden sm:block text-[#5f6650]">Every layout is free, with no watermark.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6">
          {templates.map((t) => (
            <div key={t.mode} className={`${card} p-4 flex sm:flex-col items-center sm:items-stretch gap-4`}>
              <div className="w-32 sm:w-auto h-52 sm:h-[420px] shrink-0 rounded-xl flex items-center justify-center" style={{ background: t.color }}>
                <TemplatePreview count={t.count} />
              </div>
              <div className="flex flex-col gap-2 items-start sm:items-stretch">
                <h3 className="font-['Lexend',sans-serif] font-bold text-lg sm:text-[22px]">{t.name}</h3>
                <p className="text-sm text-[#5f6650]">{t.shots}</p>
                <button
                  onClick={() => { onSelectMode(t.mode); onNavigate("workstation"); }}
                  className={t.mode === "couple" ? buttonAccent : buttonSecondary}
                >
                  Use this layout
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
