import { Download, Share2, Trash2 } from "lucide-react";
import type { PhotoSession } from "./workstation";
import { track } from "../lib/track";
import { buttonPrimary, card, heading } from "./booth-ui";

interface PhotoGalleryProps {
  sessions: PhotoSession[];
  onViewSession: (session: PhotoSession) => void;
  onDeleteSession: (id: string) => void;
  onNewSession: () => void;
}

function timeAgo(ts: number) {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function PhotoGallery({ sessions, onViewSession, onDeleteSession, onNewSession }: PhotoGalleryProps) {
  function handleDownload(session: PhotoSession) {
    const a = document.createElement("a");
    a.href = session.strip;
    a.download = `popframe-${session.mode}-${session.id}.jpg`;
    a.click();
    track("download");
  }

  const action = "w-11 h-11 flex items-center justify-center rounded-full hover:bg-[#f0f4e0] cursor-pointer";

  return (
    <div className="flex-1 px-4 lg:px-8 py-4 lg:py-8">
      <div className="max-w-6xl mx-auto flex flex-col gap-4 sm:gap-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className={heading}>Your strips</h2>
            <p className="text-sm text-[#5f6650]">
              {sessions.length === 0 ? "No strips yet." : `${sessions.length} saved on this device`}
            </p>
          </div>
          <button onClick={onNewSession} className={buttonPrimary}>New strip</button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {[...sessions].reverse().map((session) => (
            <div key={session.id} className={`${card} p-2.5 sm:p-4 flex flex-col gap-2`}>
              <button onClick={() => onViewSession(session)} className="h-56 sm:h-96 flex items-center justify-center cursor-pointer" aria-label="View strip">
                <img src={session.strip} alt={`${session.mode} strip`} className="max-h-full max-w-full object-contain" />
              </button>
              <span className="text-xs text-[#5f6650]">{timeAgo(session.timestamp)}</span>
              <div className="flex gap-1 -ml-2">
                <button onClick={() => handleDownload(session)} className={action} aria-label="Download"><Download size={20} /></button>
                <button onClick={() => onViewSession(session)} className={action} aria-label="View and share"><Share2 size={20} /></button>
                <button onClick={() => onDeleteSession(session.id)} className={action} aria-label="Delete"><Trash2 size={20} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
