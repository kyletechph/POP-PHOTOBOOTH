/**
 * Face-tracking lenses (ears, shades, crown…). The artwork is drawn here; MediaPipe
 * only tells us where the faces are. Everything runs in the browser, so no camera
 * frame ever leaves the device.
 */
import type { FaceLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url";
import wasmBinaryPath from "../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url";

export type FaceLensId = "bunny" | "puppy" | "kitty" | "shades" | "crown" | "flowercrown" | "hearteyes" | "bigeyes" | "freckles" | "visor" | "butterflies" | "beauty";

let tracker: FaceLandmarker | null = null;
let loading: Promise<void> | null = null;

/** Download the face model once; safe to call repeatedly. */
export function loadFaceTracker() {
  loading ??= (async () => {
    const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
    tracker = await FaceLandmarker.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      { baseOptions: { modelAssetPath: "/models/face_landmarker.task" }, runningMode: "IMAGE", numFaces: 4 },
    );
  })().catch((e) => {
    loading = null; // let the next pick retry
    throw e;
  });
  return loading;
}

type Ctx = CanvasRenderingContext2D;
type Point = { x: number; y: number };

interface Face {
  /** Centre between the eyes; all sticker coords are relative to it, rotated with the head. */
  eyes: Point;
  angle: number;
  /** Face width in pixels — the unit every sticker is sized in. */
  size: number;
  /** Offsets from `eyes`, in units of face width. */
  top: number;
  nose: Point;
  mouth: Point;
  cheekL: Point;
  cheekR: Point;
  eyeL: Point;
  eyeR: Point;
}

function measure(points: NormalizedLandmark[], w: number, h: number): Face {
  const px = (i: number) => ({ x: points[i].x * w, y: points[i].y * h });
  let a = px(33), b = px(263);
  if (a.x > b.x) [a, b] = [b, a]; // mirrored previews swap the eyes
  const eyes = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const l = px(234), r = px(454);
  const size = Math.hypot(r.x - l.x, r.y - l.y);
  const cos = Math.cos(-angle), sin = Math.sin(-angle);
  const local = (p: Point) => {
    const dx = p.x - eyes.x, dy = p.y - eyes.y;
    return { x: (dx * cos - dy * sin) / size, y: (dx * sin + dy * cos) / size };
  };
  const mid = (i: number, j: number) => local({ x: (px(i).x + px(j).x) / 2, y: (px(i).y + px(j).y) / 2 });
  const byX = (p: Point, q: Point) => (p.x < q.x ? [p, q] : [q, p]);
  const [eyeL, eyeR] = byX(mid(33, 133), mid(362, 263));
  const [cheekL, cheekR] = byX(local(px(50)), local(px(280)));
  return { eyes, angle, size, top: local(px(10)).y, nose: local(px(1)), mouth: mid(13, 14), cheekL, cheekR, eyeL, eyeR };
}

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, rotate = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotate, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function shape(ctx: Ctx, fill: string, points: [number, number][]) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function heart(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.1, x - r * 0.8, y - r * 1.3, x, y - r * 0.4);
  ctx.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.6, y - r * 0.1, x, y + r);
  ctx.fillStyle = "#ff2d6f";
  ctx.fill();
}

function blush(ctx: Ctx, f: Face) {
  ctx.globalAlpha = 0.4;
  ellipse(ctx, f.cheekL.x, f.cheekL.y, 0.1, 0.06, "#ff5c8a");
  ellipse(ctx, f.cheekR.x, f.cheekR.y, 0.1, 0.06, "#ff5c8a");
  ctx.globalAlpha = 1;
}

/** Draw in "face units": origin between the eyes, 1 = face width. */
const LENSES: Record<Exclude<FaceLensId, "bigeyes">, (ctx: Ctx, f: Face) => void> = {
  bunny(ctx, f) {
    for (const s of [-1, 1]) {
      ellipse(ctx, s * 0.22, f.top - 0.38, 0.13, 0.42, "#ffffff", s * 0.18);
      ellipse(ctx, s * 0.22, f.top - 0.36, 0.065, 0.3, "#ff9ac8", s * 0.18);
    }
    ellipse(ctx, f.nose.x, f.nose.y, 0.06, 0.045, "#ff6fae");
    blush(ctx, f);
  },
  puppy(ctx, f) {
    for (const s of [-1, 1]) ellipse(ctx, s * 0.5, f.top + 0.12, 0.17, 0.34, "#7a4a2b", -s * 0.45);
    ellipse(ctx, f.nose.x, f.nose.y, 0.11, 0.08, "#2b1a12");
    ellipse(ctx, f.mouth.x, f.mouth.y + 0.14, 0.09, 0.14, "#ff6b81");
  },
  kitty(ctx, f) {
    for (const s of [-1, 1]) {
      shape(ctx, "#191d12", [[s * 0.14, f.top], [s * 0.44, f.top - 0.34], [s * 0.54, f.top + 0.16]]);
      shape(ctx, "#ff9ac8", [[s * 0.24, f.top], [s * 0.41, f.top - 0.2], [s * 0.46, f.top + 0.08]]);
    }
    ellipse(ctx, f.nose.x, f.nose.y, 0.05, 0.035, "#ff6fae");
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 0.012;
    for (const s of [-1, 1]) {
      for (const dy of [-0.06, 0, 0.06]) {
        ctx.beginPath();
        ctx.moveTo(f.nose.x + s * 0.14, f.nose.y + 0.03);
        ctx.lineTo(f.nose.x + s * 0.52, f.nose.y + dy);
        ctx.stroke();
      }
    }
  },
  shades(ctx, f) {
    ctx.strokeStyle = "#191d12";
    ctx.lineWidth = 0.04;
    ctx.beginPath();
    ctx.moveTo(f.eyeL.x, f.eyeL.y - 0.04);
    ctx.lineTo(f.eyeR.x, f.eyeR.y - 0.04);
    ctx.moveTo(f.eyeL.x, f.eyeL.y);
    ctx.lineTo(-0.52, -0.03);
    ctx.moveTo(f.eyeR.x, f.eyeR.y);
    ctx.lineTo(0.52, -0.03);
    ctx.stroke();
    for (const e of [f.eyeL, f.eyeR]) {
      ellipse(ctx, e.x, e.y + 0.01, 0.17, 0.13, "#191d12");
      ellipse(ctx, e.x - 0.06, e.y - 0.04, 0.05, 0.025, "rgba(255,255,255,0.65)", -0.5);
    }
  },
  crown(ctx, f) {
    const y = f.top - 0.04;
    shape(ctx, "#ffd23f", [[-0.36, y], [-0.42, y - 0.36], [-0.18, y - 0.18], [0, y - 0.46], [0.18, y - 0.18], [0.42, y - 0.36], [0.36, y]]);
    ellipse(ctx, 0, y - 0.09, 0.05, 0.05, "#ff2d6f");
    ellipse(ctx, -0.2, y - 0.07, 0.035, 0.035, "#3fc1ff");
    ellipse(ctx, 0.2, y - 0.07, 0.035, 0.035, "#3fc1ff");
  },
  flowercrown(ctx, f) {
    const colors = ["#ff7fb0", "#ffffff", "#b9d4ff", "#ffd23f"];
    for (let i = 0; i < 7; i++) {
      const x = -0.45 + i * 0.15;
      const y = f.top + 0.6 * x * x - 0.02;
      for (let p = 0; p < 5; p++) {
        const a = (p * Math.PI * 2) / 5;
        ellipse(ctx, x + Math.cos(a) * 0.055, y + Math.sin(a) * 0.055, 0.05, 0.05, colors[i % colors.length]);
      }
      ellipse(ctx, x, y, 0.035, 0.035, "#f29f05");
    }
  },
  hearteyes(ctx, f) {
    heart(ctx, f.eyeL.x, f.eyeL.y, 0.13);
    heart(ctx, f.eyeR.x, f.eyeR.y, 0.13);
    blush(ctx, f);
  },
  freckles(ctx, f) {
    for (const c of [f.cheekL, f.cheekR, { x: f.nose.x, y: f.nose.y - 0.1 }]) {
      for (const [dx, dy] of [[-0.07, 0], [-0.02, 0.035], [0.03, -0.015], [0.075, 0.025], [0, -0.04]]) {
        ellipse(ctx, c.x + dx, c.y + dy, 0.011, 0.011, "rgba(122,62,30,0.8)");
      }
    }
  },
  visor(ctx, f) {
    ctx.beginPath();
    ctx.roundRect(-0.5, -0.13, 1, 0.25, 0.12);
    ctx.fillStyle = "rgba(0,229,255,0.55)";
    ctx.fill();
    ctx.strokeStyle = "#b400ff";
    ctx.lineWidth = 0.035;
    ctx.stroke();
  },
  butterflies(ctx, f) {
    const spots: [number, number, string][] = [[-0.55, f.top + 0.1, "#b400ff"], [0.55, f.top - 0.05, "#00b8ff"], [0.1, f.top - 0.3, "#ffd23f"], [0.62, 0.35, "#fc79bd"]];
    for (const [x, y, color] of spots) {
      for (const s of [-1, 1]) {
        ellipse(ctx, x + s * 0.065, y - 0.035, 0.07, 0.085, color);
        ellipse(ctx, x + s * 0.05, y + 0.06, 0.048, 0.055, color);
      }
      ellipse(ctx, x, y, 0.014, 0.09, "#191d12");
    }
  },
  beauty(ctx, f) {
    blush(ctx, f);
    for (const [x, y] of [[-0.6, f.top + 0.15], [0.62, -0.05], [0.45, f.top - 0.1], [-0.65, 0.5]]) {
      shape(ctx, "#ffffff", [[x, y - 0.07], [x + 0.018, y - 0.018], [x + 0.07, y], [x + 0.018, y + 0.018], [x, y + 0.07], [x - 0.018, y + 0.018], [x - 0.07, y], [x - 0.018, y - 0.018]]);
    }
  },
};

/** Magnify each eye with a soft round copy of itself. */
function bigEyes(ctx: Ctx, faces: Face[]) {
  const copy = document.createElement("canvas");
  copy.width = ctx.canvas.width;
  copy.height = ctx.canvas.height;
  copy.getContext("2d")!.drawImage(ctx.canvas, 0, 0);
  for (const f of faces) {
    const cos = Math.cos(f.angle), sin = Math.sin(f.angle);
    for (const e of [f.eyeL, f.eyeR]) {
      const x = f.eyes.x + (e.x * cos - e.y * sin) * f.size;
      const y = f.eyes.y + (e.x * sin + e.y * cos) * f.size;
      const r = f.size * 0.16, src = r / 1.5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(copy, x - src, y - src, src * 2, src * 2, x - r, y - r, r * 2, r * 2);
      ctx.restore();
    }
  }
}

/** Draw a lens onto a canvas that already holds the camera frame. No-op until loaded. */
export function drawFaceLens(id: FaceLensId, ctx: Ctx) {
  if (!tracker) return;
  const { width: w, height: h } = ctx.canvas;
  const faces = tracker.detect(ctx.canvas).faceLandmarks.map((p) => measure(p, w, h));
  if (id === "bigeyes") return bigEyes(ctx, faces);
  for (const f of faces) {
    ctx.save();
    ctx.translate(f.eyes.x, f.eyes.y);
    ctx.rotate(f.angle);
    ctx.scale(f.size, f.size);
    LENSES[id](ctx, f);
    ctx.restore();
  }
}
