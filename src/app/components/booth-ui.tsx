import { useEffect, useRef } from "react";
import { applyEffect } from "../lib/effects";
import { FILTERS, drawFiltered, applyVintage, type CameraFilter } from "../lib/filters";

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

const FACE_ICONS: Record<string, string> = {
  bunny: "🐰", puppy: "🐶", kitty: "🐱", shades: "🕶️", crown: "👑", flowercrown: "🌸", hearteyes: "😍", bigeyes: "👀",
  freckles: "🟤", visor: "🥽", butterflies: "🦋", beauty: "✨",
};

let sample: Promise<HTMLImageElement> | null = null;
function loadSample() {
  sample ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => { sample = null; reject(new Error("sample photo failed to load")); };
    img.src = "/brand/filter-sample.jpg";
  });
  return sample;
}

/** The sample face run through the filter itself, so the button shows what you'll get. */
function FilterThumb({ filter }: { filter: CameraFilter }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    loadSample().then((img) => {
      const ctx = ref.current?.getContext("2d", { willReadFrequently: true });
      if (cancelled || !ctx) return;
      drawFiltered(ctx, img, filter.css, 0, 0, img.width, img.height, 0, 0, 144, 144);
      if (filter.effect) applyEffect(filter.effect, ctx, 144, 144, 1);
      if (filter.fx) applyVintage(ctx, 144, 144, filter.fx);
    }, () => {});
    return () => { cancelled = true; };
  }, [filter]);
  return (
    <>
      <canvas ref={ref} width={144} height={144} className="w-full h-full" aria-hidden />
      {filter.face && <span className="absolute bottom-0 right-0.5 text-xl leading-tight" aria-hidden>{FACE_ICONS[filter.face]}</span>}
    </>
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
              className={`relative block w-14 h-14 lg:w-[72px] lg:h-[72px] rounded-[14px] overflow-hidden ${filterId === f.id ? "ring-[3px] ring-[#191d12]" : ""}`}
              style={{ background: f.swatch }}
            >
              <FilterThumb filter={f} />
            </span>
            <span className={`text-[11px] leading-tight text-center text-[#191d12] ${filterId === f.id ? "font-bold" : ""}`}>{f.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
