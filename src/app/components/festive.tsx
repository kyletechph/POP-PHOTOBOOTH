import { useEffect, useMemo, useState } from "react";
import { currentSeason, greeting, type Season } from "../lib/season";

const PIECES: Record<Season, string[]> = { christmas: ["❄", "❄", "❅", "🎄"], newyear: ["🎉", "✨", "🎆", "⭐"] };

/** Falling snow or confetti. Purely decorative: never catches clicks. */
export function Falling({ season, count = 18 }: { season: Season; count?: number }) {
  const pieces = useMemo(
    () => Array.from({ length: count }, (_, i) => ({
      icon: PIECES[season][i % PIECES[season].length],
      left: (i * 97) % 100,
      size: 10 + ((i * 7) % 12),
      duration: 9 + ((i * 5) % 9),
      delay: -((i * 13) % 17),
    })),
    [season, count],
  );
  return (
    <div className="festive-fall fixed inset-0 overflow-hidden pointer-events-none z-30" aria-hidden>
      {pieces.map((p, i) => (
        <span key={i} style={{ left: `${p.left}%`, fontSize: p.size, animationDuration: `${p.duration}s`, animationDelay: `${p.delay}s` }}>
          {p.icon}
        </span>
      ))}
    </div>
  );
}

export function HolidayBanner() {
  const season = currentSeason();
  if (!season) return null;
  const christmas = season === "christmas";
  return (
    <p
      className={`text-center text-[13px] font-bold py-1.5 px-4 ${christmas ? "bg-[#b3261e] text-white" : "bg-[#191d12] text-[#ffd84d]"}`}
    >
      {christmas ? "🎄" : "🎆"} {greeting(season)} Try the holiday strip styles.
    </p>
  );
}

const SEEN = "popframe:intro";

function alreadySeen() {
  try {
    return sessionStorage.getItem(SEEN) === "1";
  } catch {
    return false;
  }
}

/** Loading screen shown once per browser tab. Click or press a key to skip. */
export function Intro() {
  const [stage, setStage] = useState<"show" | "leave" | "done">(() => (alreadySeen() ? "done" : "show"));
  const season = currentSeason();

  useEffect(() => {
    if (stage === "done") return;
    if (stage === "leave") {
      const t = setTimeout(() => {
        try { sessionStorage.setItem(SEEN, "1"); } catch { /* storage blocked */ }
        setStage("done");
      }, 400);
      return () => clearTimeout(t);
    }
    const skip = () => setStage("leave");
    const t = setTimeout(skip, 2200);
    window.addEventListener("keydown", skip);
    return () => { clearTimeout(t); window.removeEventListener("keydown", skip); };
  }, [stage]);

  if (stage === "done") return null;
  return (
    <div
      role="status"
      onClick={() => setStage("leave")}
      className={`fixed inset-0 z-[60] bg-[#fafaf4] text-[#191d12] flex flex-col items-center justify-center gap-5 cursor-pointer transition-opacity duration-400 ${stage === "leave" ? "opacity-0" : "opacity-100"}`}
    >
      {season && <Falling season={season} count={28} />}
      <img src="/brand/mark.svg" alt="" className="intro-logo w-28 h-28" />
      <p className="font-['Lexend',sans-serif] font-black text-3xl">POP FRAME</p>
      {season && <p className={`font-bold ${season === "christmas" ? "text-[#b3261e]" : "text-[#8a6d00]"}`}>{greeting(season)}</p>}
      <div className="w-44 h-2 rounded-full bg-[#e7eadb] overflow-hidden">
        <div className="intro-bar h-full bg-[#a3e635]" />
      </div>
      <span className="sr-only">Loading the booth</span>
    </div>
  );
}
