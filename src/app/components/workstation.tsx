import { useRef, useEffect, useState, useCallback } from "react";
import { Camera, Zap, Timer, SwitchCamera, X, RefreshCw, SlidersHorizontal } from "lucide-react";
import { FILTERS, drawFiltered, applyVintage, drawDateStamp, stampText, GRAIN_URL } from "../lib/filters";
import { applyEffect, drawVideoCover } from "../lib/effects";
import { drawFaceLens, loadFaceTracker } from "../lib/face";
import { FRAMES, STRIP_STYLES, PHOTO_W, PHOTO_H, assembleStrip } from "../lib/strips";
import { CameraPicker } from "./camera-picker";
import { FilterPicker, tabOf, chip, card, buttonPrimary, type FilterTab } from "./booth-ui";
import { CustomizePanel } from "./customize-panel";
import { ShotReview } from "./shot-review";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "./ui/sheet";

export type CaptureMode = "solo" | "couple" | "family";

export interface PhotoSession {
  id: string;
  mode: CaptureMode;
  photos: string[];
  strip: string;
  timestamp: number;
  filter?: string;
  frame?: string;
  style?: string;
}

interface WorkstationProps {
  captureMode: CaptureMode;
  onCaptureModeChange: (mode: CaptureMode) => void;
  onSessionComplete: (session: PhotoSession) => void;
}

const MODE_CONFIG = {
  solo: { label: "Solo", count: 1 },
  couple: { label: "Couple · 3", count: 3 },
  family: { label: "Family · 4", count: 4 },
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Workstation({ captureMode, onCaptureModeChange, onSessionComplete }: WorkstationProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const capturedRef = useRef<string[]>([]);
  const cancelRef = useRef(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [canSwitch, setCanSwitch] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [capturedPhotos, setCapturedPhotos] = useState<string[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const [flashMode, setFlashMode] = useState<"auto" | "on" | "off">("auto");
  const [timerSeconds, setTimerSeconds] = useState(3);
  const [filterId, setFilterId] = useState("normal");
  const [frameId, setFrameId] = useState("white");
  const [styleId, setStyleId] = useState("pop");
  const [review, setReview] = useState<string[] | null>(null);
  const [customizing, setCustomizing] = useState(false);
  const [tab, setTab] = useState<FilterTab>("Vintage");
  const [lensState, setLensState] = useState<"loading" | "ready" | "failed">("loading");

  const config = MODE_CONFIG[captureMode];
  const filter = FILTERS.find((f) => f.id === filterId) ?? FILTERS[0];
  const mirrored = facing === "user";

  useEffect(() => { setTab(tabOf(filter)); }, [filter]);

  // Face lenses need the tracking model; fetch it the first time one is picked
  useEffect(() => {
    if (!filter.face) return;
    let cancelled = false;
    setLensState("loading");
    loadFaceTracker().then(
      () => !cancelled && setLensState("ready"),
      () => !cancelled && setLensState("failed"),
    );
    return () => { cancelled = true; };
  }, [filter.face]);
  const lensLoading = !!filter.face && lensState === "loading";

  // Start / restart camera
  useEffect(() => {
    let cancelled = false;
    setCameraError(null);
    setCameraReady(false);

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera isn't available here. Open the app over HTTPS (or localhost) in a modern browser.");
        return;
      }
      try {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 960 }, facingMode: facing },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (!cancelled) setCanSwitch(devices.filter((d) => d.kind === "videoinput").length > 1);
      } catch (e) {
        const name = (e as DOMException)?.name;
        setCameraError(
          name === "NotFoundError"
            ? "No camera found on this device."
            : name === "NotReadableError"
            ? "Camera is busy in another app. Close it and try again."
            : "Camera access denied. Please allow camera permissions."
        );
      }
    }
    startCamera();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [facing, retryKey]);

  // Stop an in-progress session if the user leaves the page
  useEffect(() => () => { cancelRef.current = true; }, []);

  // Live preview for pixel effects: draw the video into a small canvas and run the effect ~30fps
  useEffect(() => {
    const effect = filter.effect;
    const face = filter.face;
    const canvas = fxCanvasRef.current;
    const video = videoRef.current;
    if ((!effect && !face) || !canvas || !video) return;
    const W = 400, H = 300;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    let raf = 0, last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33 || !video.videoWidth) return;
      last = now;
      drawVideoCover(ctx, video, W, H, mirrored);
      if (effect) applyEffect(effect, ctx, W, H, now / 1000);
      if (face) drawFaceLens(face, ctx);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [filter.effect, filter.face, mirrored, cameraReady]);

  const capturePhoto = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return null;
    // Center-crop the video to 4:3 so the photo matches the viewfinder
    const vw = video.videoWidth, vh = video.videoHeight;
    const target = PHOTO_W / PHOTO_H;
    let sw = vw, sh = vh;
    if (vw / vh > target) sw = vh * target; else sh = vw / target;
    const sx = (vw - sw) / 2, sy = (vh - sh) / 2;

    const canvas = document.createElement("canvas");
    canvas.width = PHOTO_W;
    canvas.height = PHOTO_H;
    const ctx = canvas.getContext("2d")!;
    if (mirrored) {
      ctx.translate(PHOTO_W, 0);
      ctx.scale(-1, 1);
    }
    drawFiltered(ctx, video, filter.css, sx, sy, sw, sh, 0, 0, PHOTO_W, PHOTO_H);
    if (filter.effect) applyEffect(filter.effect, ctx, PHOTO_W, PHOTO_H, performance.now() / 1000);
    if (filter.face) drawFaceLens(filter.face, ctx);
    if (filter.fx) applyVintage(ctx, PHOTO_W, PHOTO_H, filter.fx);
    if (filter.dateStamp) drawDateStamp(ctx, PHOTO_W, PHOTO_H);
    return canvas.toDataURL("image/jpeg", 0.92);
  }, [filter.css, filter.fx, filter.effect, filter.face, filter.dateStamp, mirrored]);

  const triggerFlash = useCallback(() => {
    if (flashMode === "off") return;
    setFlash(true);
    setTimeout(() => setFlash(false), flashMode === "on" ? 350 : 200);
  }, [flashMode]);

  const cancelCapture = () => { cancelRef.current = true; };

  /** Count down, flash and grab one frame. Returns null if cancelled. */
  const takeShot = useCallback(async () => {
    for (let t = timerSeconds; t > 0; t--) {
      if (cancelRef.current) break;
      setCountdown(t);
      await sleep(1000);
    }
    if (cancelRef.current) { setCountdown(null); return null; }
    setCountdown(0);
    triggerFlash();
    await sleep(80);
    const photo = capturePhoto();
    setCountdown(null);
    return photo;
  }, [timerSeconds, triggerFlash, capturePhoto]);

  /** One press, one shot: between shots the booth waits so the filter or camera can be changed. */
  const startCapture = useCallback(async () => {
    if (isCapturing || !cameraReady || review || lensLoading) return;
    cancelRef.current = false;
    setIsCapturing(true);

    const photo = await takeShot();
    if (photo) {
      const shots = [...capturedRef.current, photo];
      const done = shots.length >= config.count;
      capturedRef.current = done ? [] : shots;
      setCapturedPhotos(capturedRef.current);
      if (done) setReview(shots);
    }
    setIsCapturing(false);
  }, [isCapturing, cameraReady, review, lensLoading, config.count, takeShot]);

  const startOver = () => {
    capturedRef.current = [];
    setCapturedPhotos([]);
  };

  // A different layout needs a different number of shots
  useEffect(startOver, [captureMode]);

  /** Redo a single shot; cancelling keeps the original. */
  const retake = useCallback(async (index: number) => {
    const shots = review;
    if (!shots) return;
    cancelRef.current = false;
    setReview(null);
    setIsCapturing(true);
    setCapturedPhotos(shots.slice(0, index));
    await sleep(600);
    const photo = await takeShot();
    setCapturedPhotos([]);
    setIsCapturing(false);
    setReview(photo ? shots.map((p, i) => (i === index ? photo : p)) : shots);
  }, [review, takeShot]);

  const makeStrip = useCallback(async () => {
    if (!review) return;
    const strip = await assembleStrip(review, captureMode, frameId, styleId, Date.now());
    onSessionComplete({
      id: Date.now().toString(),
      mode: captureMode,
      photos: review,
      strip,
      timestamp: Date.now(),
      filter: filter.label,
      frame: frameId,
      style: styleId,
    });
  }, [review, captureMode, frameId, styleId, filter.label, onSessionComplete]);

  // Space bar = snap
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && e.target === document.body) {
        e.preventDefault();
        startCapture();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [startCapture]);

  const cycleFlash = () => setFlashMode((f) => (f === "auto" ? "on" : f === "on" ? "off" : "auto"));
  const cycleTimer = () => setTimerSeconds((t) => (t === 3 ? 5 : t === 5 ? 10 : 3));

  const photoProgress = capturedPhotos.length;
  const paused = !isCapturing && photoProgress > 0;
  const totalPhotos = review?.length ?? config.count;
  const tool = "flex flex-col items-center justify-center gap-1 w-[76px] min-h-[56px] text-xs font-medium text-[#191d12] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";
  const flashButton = (className: string, label: React.ReactNode) => (
    <button onClick={cycleFlash} disabled={isCapturing} className={className}>{label}</button>
  );
  const panel = <CustomizePanel styleId={styleId} frameId={frameId} onStyle={setStyleId} onFrame={setFrameId} />;
  const frame = FRAMES.find((f) => f.id === frameId) ?? FRAMES[0];

  return (
    <>
      {review && (
        <ShotReview photos={review} onRetake={retake} onConfirm={makeStrip} onDiscard={() => setReview(null)} />
      )}

      {/* Stays mounted while reviewing so the camera stream isn't lost */}
      <div className={`flex-1 flex-col lg:flex-row lg:justify-center gap-3 lg:gap-8 px-4 lg:px-8 pb-4 lg:pb-6 ${review ? "hidden" : "flex"}`}>
        <div className="flex flex-col items-center gap-3 lg:gap-4 w-full lg:max-w-[880px] min-w-0">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <div className="flex gap-1 p-1 bg-white border border-[#daddcc] rounded-full" role="radiogroup" aria-label="Layout">
              {(["solo", "couple", "family"] as CaptureMode[]).map((m) => (
                <button
                  key={m}
                  role="radio"
                  aria-checked={captureMode === m}
                  disabled={isCapturing || paused}
                  onClick={() => onCaptureModeChange(m)}
                  className={`${chip(captureMode === m)} ${captureMode === m ? "" : "!border-transparent"}`}
                >
                  {MODE_CONFIG[m].label}
                </button>
              ))}
            </div>
            <CameraPicker
              filterId={filterId}
              disabled={isCapturing}
              onPick={(camera) => {
                setFilterId(camera.filterId);
                setFlashMode(camera.flash);
              }}
            />
          </div>

          {/* 4:3 matches the saved photo, so what you see is what you get */}
          <div className="bg-[#2a2f22] relative w-full aspect-[4/3] overflow-hidden rounded-[20px] lg:max-w-[calc((100dvh-300px)*4/3)]">
              {!cameraError ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  onLoadedData={() => setCameraReady(true)}
                  className="absolute inset-0 w-full h-full object-cover transition-[filter] duration-200"
                  style={{ transform: mirrored ? "scaleX(-1)" : "none", filter: filter.css, opacity: filter.effect || filter.face ? 0 : 1 }}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-[#1a1a1a] p-4">
                  <div className="text-center">
                    <Camera className="text-white/50 mx-auto mb-2" size={40} />
                    <p className="text-white/70 text-sm font-['Space_Grotesk',sans-serif] text-center mb-3">{cameraError}</p>
                    <button
                      onClick={() => setRetryKey((k) => k + 1)}
                      className="inline-flex items-center gap-2 bg-[#a3e635] text-[#191d12] border border-[#191d12] rounded-xl px-4 py-2 font-['Space_Grotesk',sans-serif] font-bold text-sm uppercase cursor-pointer"
                    >
                      <RefreshCw size={14} /> Try again
                    </button>
                  </div>
                </div>
              )}

              {(filter.effect || filter.face) && !cameraError && (
                <canvas ref={fxCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
              )}

              {filter.fx && !cameraError && (
                <>
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: `radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,${filter.fx.vignette}) 100%)` }}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none mix-blend-overlay"
                    style={{ backgroundImage: GRAIN_URL, opacity: Math.min(1, filter.fx.grain * 3) }}
                  />
                </>
              )}

              {flash && <div className="absolute inset-0 bg-white z-20 pointer-events-none" />}

              {countdown !== null && countdown > 0 && (
                <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                  <div className="bg-black/60 rounded-full w-24 h-24 sm:w-32 sm:h-32 flex items-center justify-center">
                    <span key={countdown} className="count-pop text-white font-['Lexend',sans-serif] font-black text-6xl sm:text-[80px] leading-none">{countdown}</span>
                  </div>
                </div>
              )}

              {isCapturing && (
                <div className="absolute top-3 left-0 right-0 flex justify-center gap-2 z-10">
                  {Array.from({ length: totalPhotos }).map((_, i) => (
                    <div key={i} className={`w-3 h-3 rounded-full border border-white ${i < photoProgress ? "bg-[#a3e635]" : "bg-white/40"}`} />
                  ))}
                </div>
              )}

              {filter.dateStamp && !cameraError && (
                <span className="absolute bottom-3 right-4 z-10 font-mono font-bold text-sm text-[#ff8a1f] pointer-events-none">
                  {stampText(new Date())}
                </span>
              )}

              {filter.id !== "normal" && (
                <span className="absolute bottom-3 left-3 z-10 bg-white rounded-full px-3 py-1.5 text-xs font-medium pointer-events-none">
                  {lensLoading ? "Loading lens…" : filter.face && lensState === "failed" ? "Lens could not load" : filter.label}
                </span>
              )}
              {filter.id === "normal" && !cameraError && (
                <span className="absolute bottom-3 left-3 z-10 bg-white rounded-full px-3 py-1.5 text-xs font-medium pointer-events-none">Look at the camera</span>
              )}

              {canSwitch && (
                <button
                  onClick={() => !isCapturing && setFacing((f) => (f === "user" ? "environment" : "user"))}
                  disabled={isCapturing}
                  aria-label="Switch camera"
                  className="absolute top-3 right-3 z-10 w-11 h-11 bg-white rounded-full flex items-center justify-center cursor-pointer disabled:opacity-40"
                >
                  <SwitchCamera size={18} />
                </button>
              )}
          </div>

          {/* One compact row, so the Snap button stays on screen on phones */}
          {paused && (
            <div className="flex items-center justify-center gap-2 w-full" role="status">
              {capturedPhotos.map((photo, i) => (
                <img key={i} src={photo} alt={`Photo ${i + 1}`} className="w-11 h-8 object-cover rounded border border-[#191d12]" />
              ))}
              <p className="text-xs font-bold leading-tight">
                {photoProgress} of {totalPhotos} done. Change filter or camera, then snap.
              </p>
              <button onClick={startOver} className="shrink-0 min-h-[44px] text-xs underline text-[#5f6650] cursor-pointer">Start over</button>
            </div>
          )}

          <div className="lg:hidden w-full">
            <FilterPicker tab={tab} onTabChange={setTab} filterId={filterId} onPick={setFilterId} />
          </div>

          <div className="flex items-center justify-center gap-6 lg:gap-7">
            {flashButton(`${tool} !hidden lg:!flex`, <><Zap size={22} /> Flash {flashMode}</>)}
            <button onClick={cycleTimer} disabled={isCapturing} className={`${tool} lg:hidden`}>
              <Timer size={22} /> Timer {timerSeconds}s
            </button>
            <button
              onClick={isCapturing ? cancelCapture : startCapture}
              disabled={!isCapturing && (!cameraReady || !!cameraError || lensLoading)}
              aria-label={isCapturing ? "Cancel" : "Snap photo"}
              className={`${isCapturing ? "" : "shutter-ready"} w-20 h-20 lg:w-[88px] lg:h-[88px] shrink-0 rounded-full border-2 border-[#191d12] shadow-[4px_4px_0_#191d12] flex items-center justify-center cursor-pointer active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed ${isCapturing ? "bg-white" : "bg-[#fc79bd]"}`}
            >
              {isCapturing ? <X size={34} /> : <Camera size={36} />}
            </button>
            <button onClick={cycleTimer} disabled={isCapturing} className={`${tool} !hidden lg:!flex`}>
              <Timer size={22} /> Timer {timerSeconds}s
            </button>
            <button onClick={() => setCustomizing(true)} disabled={isCapturing} className={`${tool} lg:hidden`}>
              <SlidersHorizontal size={22} /> Customize
            </button>
          </div>
        </div>

        <aside className="hidden lg:flex flex-col gap-4 w-[360px] shrink-0">
          <div className={`${card} p-5 flex flex-col gap-4`}>
            <h2 className="font-['Lexend',sans-serif] font-bold">Filters</h2>
            <FilterPicker tab={tab} onTabChange={setTab} filterId={filterId} onPick={setFilterId} />
          </div>
          <div className={`${card} p-5 flex flex-col gap-3`}>
            <h2 className="font-['Lexend',sans-serif] font-bold">Customize your strip</h2>
            {panel}
          </div>
        </aside>
      </div>

      <Sheet open={customizing} onOpenChange={setCustomizing}>
        <SheetContent side="bottom" className="bg-[#fafaf4] rounded-t-3xl max-h-[90dvh] overflow-y-auto p-5 gap-4">
          <SheetTitle className="font-['Lexend',sans-serif] font-bold">Customize your strip</SheetTitle>
          <SheetDescription className="sr-only">Strip style, color and flash</SheetDescription>
          {/* Rough preview of the strip colour and layout */}
          <div className="mx-auto w-24 border border-[#191d12] p-1.5 flex flex-col items-center gap-1" style={{ background: styleId === "pop" ? frame.bg : STRIP_STYLES.find((s) => s.id === styleId)?.swatch }} aria-hidden>
            <div className={`w-full grid gap-1 ${captureMode === "family" ? "grid-cols-2" : "grid-cols-1"}`}>
              {Array.from({ length: config.count }).map((_, i) => (
                <div key={i} className="aspect-[4/3] bg-[#2a2f22]" />
              ))}
            </div>
            <span className="text-[8px] font-black" style={{ color: styleId === "pop" ? frame.fg : ["film", "xmas", "newyear"].includes(styleId) ? "#fff7e6" : "#3b2f1e" }}>POP FRAME</span>
          </div>
          {panel}
          {flashButton(`${chip(false)} self-start`, `Flash: ${flashMode}`)}
          <button onClick={() => setCustomizing(false)} className={buttonPrimary}>Done</button>
        </SheetContent>
      </Sheet>
    </>
  );
}
