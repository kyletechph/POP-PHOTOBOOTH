import { FILTERS, type CameraFilter } from "../lib/filters";

/** Shared pill / button / card styles from the Figma redesign. */
export const chip = (on: boolean) =>
  `px-3.5 min-h-[40px] rounded-full border text-[13px] whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
    on ? "bg-[#191d12] border-[#191d12] text-[#a3e635] font-bold" : "bg-white border-[#daddcc] text-[#191d12] font-medium hover:border-[#191d12]"
  }`;

const button = "inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl border border-[#191d12] font-['Lexend',sans-serif] font-bold text-sm cursor-pointer hover:opacity-90 active:translate-y-px";
export const buttonPrimary = `${button} bg-[#191d12] text-[#a3e635]`;
export const buttonAccent = `${button} bg-[#fc79bd] text-[#191d12]`;
export const buttonSecondary = `${button} bg-white text-[#191d12]`;
export const card = "bg-white border border-[#daddcc] rounded-[20px]";
export const heading = "font-['Lexend',sans-serif] font-black text-[#191d12] text-[28px] sm:text-[44px] leading-tight";

export const FILTER_TABS = ["Vintage", "Color", "Face", "Effects", "Lenses"] as const;
export type FilterTab = (typeof FILTER_TABS)[number];

export function tabOf(f: CameraFilter): FilterTab {
  if (f.group === "face") return "Face";
  if (f.group === "booth") return "Effects";
  if (f.group === "snap") return "Lenses";
  return f.fx || f.id === "normal" ? "Vintage" : "Color";
}

function Silhouette() {
  return (
    <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden>
      <circle cx="20" cy="17" r="6" fill="#fff" opacity="0.45" />
      <path d="M8 40a12 12 0 0 1 24 0z" fill="#fff" opacity="0.45" />
    </svg>
  );
}

interface FilterPickerProps {
  tab: FilterTab;
  onTabChange: (tab: FilterTab) => void;
  filterId: string;
  onPick: (id: string) => void;
}

export function FilterPicker({ tab, onTabChange, filterId, onPick }: FilterPickerProps) {
  return (
    <div className="flex flex-col gap-3 min-w-0">
      <div className="flex gap-4 justify-center lg:justify-start" role="tablist" aria-label="Filter groups">
        {FILTER_TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => onTabChange(t)}
            className={`min-h-[36px] border-b-[3px] font-['Lexend',sans-serif] text-sm cursor-pointer ${
              tab === t ? "border-[#191d12] text-[#191d12] font-bold" : "border-transparent text-[#5f6650] font-medium"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div
        className="flex gap-2.5 overflow-x-auto p-1 lg:grid lg:grid-cols-3 lg:overflow-y-auto lg:max-h-[308px]"
        role="radiogroup"
        aria-label="Camera filters"
      >
        {FILTERS.filter((f) => tabOf(f) === tab).map((f) => (
          <button
            key={f.id}
            role="radio"
            aria-checked={filterId === f.id}
            onClick={() => onPick(f.id)}
            className="shrink-0 w-16 lg:w-auto flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <span
              className={`block w-14 h-14 lg:w-[72px] lg:h-[72px] rounded-[14px] overflow-hidden ${filterId === f.id ? "ring-[3px] ring-[#191d12]" : ""}`}
              style={{ background: f.id === "normal" ? "#c9ccb8" : f.swatch }}
            >
              <Silhouette />
            </span>
            <span className={`text-[11px] leading-tight text-center text-[#191d12] ${filterId === f.id ? "font-bold" : ""}`}>{f.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
