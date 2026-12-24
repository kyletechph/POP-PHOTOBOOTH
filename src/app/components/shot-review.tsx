import { useState } from "react";
import { buttonAccent, buttonPrimary, heading } from "./booth-ui";

interface ShotReviewProps {
  photos: string[];
  onRetake: (index: number) => void;
  onConfirm: () => void;
  onDiscard: () => void;
}

export function ShotReview({ photos, onRetake, onConfirm, onDiscard }: ShotReviewProps) {
  const [selected, setSelected] = useState(0);
  const many = photos.length > 1;

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 sm:gap-6 px-4 py-6">
      <h2 className={`${heading} text-center`}>Check your {many ? "shots" : "shot"}</h2>
      {many && <p className="text-sm text-[#5f6650]">Tap a photo to retake just that one.</p>}

      <div className="flex flex-col sm:flex-row sm:flex-wrap justify-center gap-3 sm:gap-6 w-full max-w-5xl items-center">
        {photos.map((photo, i) => (
          <button
            key={i}
            aria-pressed={selected === i}
            onClick={() => setSelected(i)}
            className={`w-full max-w-[260px] ${photos.length > 3 ? "sm:max-w-[220px]" : "sm:max-w-[300px]"} bg-white rounded-2xl p-2 flex flex-col items-center gap-2 cursor-pointer ${
              selected === i ? "border-[3px] border-[#191d12]" : "border border-[#daddcc]"
            }`}
          >
            <img src={photo} alt={`Shot ${i + 1}`} className="w-full rounded-lg" />
            <span className={`text-xs ${selected === i ? "font-bold" : ""}`}>Shot {i + 1}{selected === i && many ? " · selected" : ""}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm sm:w-auto sm:max-w-none">
        <button onClick={() => onRetake(selected)} className={buttonAccent}>Retake shot {selected + 1}</button>
        <button onClick={onConfirm} className={buttonPrimary}>Looks good — make my strip</button>
      </div>
      <button onClick={onDiscard} className="min-h-[44px] text-sm underline text-[#5f6650] cursor-pointer">Start over</button>
    </div>
  );
}
