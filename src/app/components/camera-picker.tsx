import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./ui/dialog";

export interface BoothCamera {
  id: string;
  label: string;
  description: string;
  /** Filter this camera loads (see lib/filters.ts). */
  filterId: string;
  flash: "auto" | "on";
}

export const CAMERAS: BoothCamera[] = [
  { id: "vintage", label: "Vintage", description: "Warm grain, faded film look", filterId: "seventies", flash: "auto" },
  { id: "disposable", label: "Disposable", description: "Flash and orange date stamp", filterId: "disposable", flash: "on" },
  { id: "instant", label: "Instant", description: "Soft Polaroid colors", filterId: "polaroid", flash: "auto" },
  { id: "digital", label: "Digital", description: "Clean and sharp, no filter", filterId: "normal", flash: "auto" },
  { id: "film", label: "35mm Film", description: "Rich, warm film color", filterId: "kodak", flash: "auto" },
  { id: "vhs", label: "VHS Camcorder", description: "Scan lines like an old tape", filterId: "vhs", flash: "auto" },
  { id: "noir", label: "Noir", description: "Moody black and white", filterId: "noir", flash: "auto" },
  { id: "golden", label: "Golden Hour", description: "Sunset glow", filterId: "golden", flash: "auto" },
  { id: "softglow", label: "Soft Glow", description: "Bright and smooth", filterId: "softglow", flash: "auto" },
  { id: "toycam", label: "Toy Cam", description: "Bold colors, dark edges", filterId: "toycam", flash: "auto" },
  { id: "studio", label: "Studio", description: "Bright, smooth portraits", filterId: "studio", flash: "auto" },
  { id: "lomo", label: "Lomo", description: "Bold color, dark corners", filterId: "lomo", flash: "auto" },
];

function Lens({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="#D9DCCB" />
      <circle cx={x} cy={y} r={r * 0.72} fill="#191D12" />
      <circle cx={x} cy={y} r={r * 0.42} fill="#35506B" />
      <circle cx={x - r * 0.18} cy={y - r * 0.18} r={r * 0.12} fill="#FFFFFF" stroke="none" />
    </>
  );
}

/** A compact camera body in any colour, for the extra cameras. */
const body = (fill: string, band: string, lensX = 100) => (
  <>
    <rect x="30" y="24" width="40" height="14" rx="3" fill={band} />
    <rect x="16" y="36" width="168" height="98" rx="14" fill={fill} />
    <rect x="16" y="60" width="168" height="20" fill={band} />
    <rect x="140" y="44" width="30" height="12" rx="3" fill="#FFFFFF" />
    <Lens x={lensX} y={90} r={34} />
  </>
);

const ART: Record<string, React.ReactNode> = {
  film: body("#D9DCCB", "#8B5A2B"),
  vhs: body("#4A4A55", "#FF2D6F", 70),
  noir: body("#2B2B2B", "#9A9A9A"),
  golden: body("#F4A63A", "#FFF1D0"),
  softglow: body("#FFD8E7", "#FC79BD"),
  lomo: body("#A23B3B", "#191D12"),
  toycam: body("#A3E635", "#FC79BD"),
  studio: body("#191D12", "#B9D4FF"),
  vintage: (
    <>
      <rect x="34" y="22" width="34" height="16" rx="3" fill="#D9DCCB" />
      <rect x="142" y="26" width="22" height="12" rx="3" fill="#FC79BD" />
      <rect x="14" y="36" width="172" height="100" rx="14" fill="#F1E6C8" />
      <rect x="14" y="62" width="172" height="52" fill="#4A3B2A" />
      <rect x="132" y="44" width="34" height="14" rx="3" fill="#B9D4FF" />
      <Lens x={92} y={88} r={38} />
    </>
  ),
  disposable: (
    <>
      <rect x="12" y="38" width="176" height="94" rx="8" fill="#F2C230" />
      <rect x="12" y="38" width="176" height="24" fill="#191D12" />
      <rect x="28" y="72" width="42" height="24" rx="3" fill="#FFF7D6" />
      <rect x="142" y="72" width="28" height="18" rx="3" fill="#D9DCCB" />
      <Lens x={108} y={96} r={27} />
    </>
  ),
  instant: (
    <>
      <rect x="30" y="16" width="140" height="120" rx="20" fill="#FFFFFF" />
      <rect x="50" y="116" width="100" height="10" rx="3" fill="#191D12" />
      <rect x="48" y="28" width="28" height="18" rx="4" fill="#B9D4FF" />
      <circle cx="145" cy="37" r="9" fill="#FC79BD" />
      <Lens x={100} y={75} r={34} />
    </>
  ),
  digital: (
    <>
      <rect x="132" y="28" width="28" height="12" rx="3" fill="#FC79BD" />
      <rect x="16" y="38" width="168" height="94" rx="16" fill="#C9CFD6" />
      <rect x="30" y="50" width="32" height="14" rx="3" fill="#FFFFFF" />
      <Lens x={118} y={88} r={34} />
    </>
  ),
};

function CameraArt({ id, className }: { id: string; className: string }) {
  return (
    <svg viewBox="0 0 200 150" className={className} stroke="#191D12" strokeWidth="4" strokeLinejoin="round" aria-hidden>
      {ART[id]}
    </svg>
  );
}

interface CameraPickerProps {
  /** Current filter, so the picker reflects what's actually applied. */
  filterId: string;
  disabled?: boolean;
  onPick: (camera: BoothCamera) => void;
}

export function CameraPicker({ filterId, disabled, onPick }: CameraPickerProps) {
  const current = CAMERAS.find((c) => c.filterId === filterId);
  const [open, setOpen] = useState(false);
  const [draftId, setDraftId] = useState(CAMERAS[0].id);
  const draft = CAMERAS.find((c) => c.id === draftId) ?? CAMERAS[0];

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (o) setDraftId(current?.id ?? CAMERAS[0].id);
        setOpen(o);
      }}
    >
      <DialogTrigger
        disabled={disabled}
        className="bg-white border border-[#daddcc] rounded-full flex items-center gap-2 px-4 min-h-[48px] cursor-pointer font-medium text-[#191d12] text-[13px] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <CameraArt id={current?.id ?? "digital"} className="w-9 h-7" />
        Camera: {current?.label ?? "Custom"}
      </DialogTrigger>

      <DialogContent className="bg-[#f7fbe8] border-[#191d12] sm:max-w-3xl max-h-[90dvh] overflow-y-auto">
        <DialogTitle className="font-['Lexend',sans-serif] font-black text-[#191d12] text-2xl sm:text-3xl text-center">
          Choose your camera
        </DialogTitle>
        <DialogDescription className="text-center text-[#424936]">Each camera gives your strip its own look.</DialogDescription>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" role="radiogroup" aria-label="Camera">
          {CAMERAS.map((c) => (
            <button
              key={c.id}
              role="radio"
              aria-checked={draftId === c.id}
              onClick={() => setDraftId(c.id)}
              className={`flex flex-col items-center gap-2 rounded-2xl p-3 cursor-pointer text-[#191d12] ${
                draftId === c.id ? "bg-[#ffd8e7] border-[3px] border-[#191d12]" : "bg-white border border-[#191d12]/20"
              }`}
            >
              <CameraArt id={c.id} className="w-full max-w-[140px]" />
              <span className="font-['Lexend',sans-serif] font-bold">{c.label}</span>
              <span className="font-['Space_Grotesk',sans-serif] text-xs opacity-70 text-center">{c.description}</span>
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            onPick(draft);
            setOpen(false);
          }}
          className="justify-self-center bg-[#191d12] text-[#a3e635] rounded-xl px-6 min-h-[48px] cursor-pointer font-['Lexend',sans-serif] font-bold text-sm"
        >
          Use {draft.label} camera
        </button>
      </DialogContent>
    </Dialog>
  );
}
