import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { Workstation, type CaptureMode, type PhotoSession } from "./components/workstation";
import { TemplatesGallery } from "./components/templates-gallery";
import { PhotoGallery } from "./components/photo-gallery";
import { DownloadShare } from "./components/download-share";
import { Falling, HolidayBanner, Intro } from "./components/festive";
import { currentSeason } from "./lib/season";
import { track } from "./lib/track";
import { chip } from "./components/booth-ui";

type View = "workstation" | "templates" | "gallery" | "download";

const STORAGE_KEY = "popframe:sessions:v1";

function loadSessions(): PhotoSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PhotoSession[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [view, setView] = useState<View>("workstation");
  const [menuOpen, setMenuOpen] = useState(false);
  const [captureMode, setCaptureMode] = useState<CaptureMode>("solo");
  const [sessions, setSessions] = useState<PhotoSession[]>(loadSessions);
  const [activeSession, setActiveSession] = useState<PhotoSession | null>(null);

  // Persist the gallery (strips only — raw shots would blow the storage quota)
  useEffect(() => {
    let list = sessions.map((s) => ({ ...s, photos: [] as string[] }));
    while (list.length) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        return;
      } catch {
        list = list.slice(1); // quota hit: drop the oldest and retry
      }
    }
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  }, [sessions]);

  function go(v: View) {
    setView(v);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }

  function handleSessionComplete(session: PhotoSession) {
    setSessions((prev) => [...prev, session]);
    setActiveSession(session);
    track("strip");
    go("download");
  }

  function handleDeleteSession(id: string) {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }

  function handleViewSession(session: PhotoSession) {
    setActiveSession(session);
    go("download");
  }

  const navItem = (v: View, label: string, badge?: number) => (
    <button onClick={() => go(v)} aria-current={view === v ? "page" : undefined} className={chip(view === v)}>
      {label}
      {badge ? <span className="ml-1.5 bg-[#a3e635] text-[#191d12] font-bold text-xs px-1.5 py-0.5 rounded-full">{badge}</span> : null}
    </button>
  );

  const season = currentSeason();

  const links = (
    <>
      {navItem("workstation", "Booth")}
      {navItem("templates", "Templates")}
      {navItem("gallery", "Gallery", sessions.length)}
    </>
  );

  return (
    <div className="flex flex-col min-h-[100dvh] overflow-x-hidden bg-[#fafaf4] pb-[env(safe-area-inset-bottom)]" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
      <Intro />
      {season && <Falling season={season} count={12} />}
      <HolidayBanner />

      {/* Top Nav */}
      <header className="shrink-0 z-40 sticky top-0 bg-[#fafaf4]">
        <div className="flex items-center justify-between px-4 lg:px-8 h-14 lg:h-[72px]">
          <button onClick={() => go("workstation")} className="font-['Lexend',sans-serif] font-black text-[#191d12] text-lg lg:text-[22px] cursor-pointer flex items-center gap-2">
            <img src="/brand/mark.svg" alt="" className="w-8 h-8 lg:w-10 lg:h-10" />
            POP FRAME
          </button>
          <nav className="hidden md:flex gap-2" aria-label="Main">{links}</nav>
          <button
            className="md:hidden w-11 h-11 flex items-center justify-center cursor-pointer"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
        {menuOpen && <nav className="md:hidden flex justify-center gap-2 px-4 pb-3" aria-label="Mobile">{links}</nav>}
      </header>

      {/* Main content */}
      <main key={view} className="page-enter flex-1 flex flex-col">
        {view === "workstation" && (
          <Workstation
            captureMode={captureMode}
            onCaptureModeChange={setCaptureMode}
            onSessionComplete={handleSessionComplete}
          />
        )}
        {view === "templates" && (
          <TemplatesGallery onSelectMode={(mode) => setCaptureMode(mode)} onNavigate={(v) => go(v)} />
        )}
        {view === "gallery" && (
          <PhotoGallery onNewSession={() => go("workstation")} sessions={sessions} onViewSession={handleViewSession} onDeleteSession={handleDeleteSession} />
        )}
        {view === "download" && activeSession && (
          <DownloadShare session={activeSession} onClose={() => go("gallery")} onNewSession={() => go("workstation")} />
        )}
      </main>

    </div>
  );
}
