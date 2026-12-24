import { useState, useEffect } from "react";
import { Download, Share2, Check } from "lucide-react";
import { makeStory } from "../lib/strips";
import type { PhotoSession } from "./workstation";
import { track } from "../lib/track";
import { buttonAccent, buttonPrimary, buttonSecondary, heading } from "./booth-ui";

interface DownloadShareProps {
  session: PhotoSession;
  onClose: () => void;
  onNewSession: () => void;
}

function toPng(src: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d")!.drawImage(img, 0, 0);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png");
    };
    img.onerror = reject;
    img.src = src;
  });
}

export function DownloadShare({ session, onClose, onNewSession }: DownloadShareProps) {
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (downloaded) {
      const t = setTimeout(() => setDownloaded(false), 2000);
      return () => clearTimeout(t);
    }
  }, [downloaded]);

  function handleDownload(src: string = session.strip, suffix = "") {
    const a = document.createElement("a");
    a.href = src;
    a.download = `popframe-${session.mode}-${session.id}${suffix}.jpg`;
    a.click();
    setDownloaded(true);
    track("download");
  }

  // 9:16 story: opens the phone's share sheet (Instagram, Facebook, TikTok, Messenger…)
  async function handleStory() {
    const story = await makeStory(session.strip, session.style ?? "pop");
    await handleShare(story, "-story");
  }

  async function handleShare(src: string = session.strip, suffix = "") {
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], `popframe-${session.mode}-${session.id}${suffix}.jpg`, { type: "image/jpeg" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My POP FRAME strip", text: "Snapped with POP FRAME" });
        return;
      }
      // Desktop fallback: copy the image to the clipboard if supported
      if (navigator.clipboard && "ClipboardItem" in window) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": await toPng(src) })]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      }
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return; // user closed the share sheet
    }
    handleDownload(src, suffix);
  }

  return (
    <div className="flex-1 flex flex-col md:flex-row items-center justify-center gap-4 md:gap-24 px-5 py-5">
      <img
        src={session.strip}
        alt="Your photo strip"
        className="strip-print max-h-[45dvh] md:max-h-[75dvh] max-w-full md:max-w-[420px] object-contain border border-[#191d12]"
      />
      <div className="w-full max-w-[420px] flex flex-col gap-3">
        <h2 className={heading}>Your strip is ready</h2>
        <p className="hidden md:block text-[#5f6650]">Saved to your gallery on this device. Download it to keep a copy anywhere.</p>
        <button onClick={() => handleDownload()} className={buttonPrimary}>
          {downloaded ? <Check size={16} /> : <Download size={16} />} Download high-res — free
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => handleShare()} className={buttonSecondary}>
            {copied ? <Check size={16} /> : <Share2 size={16} />} {copied ? "Copied!" : "Share"}
          </button>
          <button onClick={handleStory} className={buttonAccent}>Story 9:16</button>
        </div>
        <button onClick={onNewSession} className={buttonSecondary}>Snap again</button>
        <button onClick={onClose} className="min-h-[44px] text-sm underline text-[#5f6650] cursor-pointer">View gallery</button>
      </div>
    </div>
  );
}
