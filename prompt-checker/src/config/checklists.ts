// Edit the checklists here. The weights in each field must add up to 100.
// keywords: whole words or phrases, not case sensitive.
// patterns: regular expressions for things words can't catch (sizes, durations, code).
// The admin page can publish new labels, messages, questions, keywords and weights
// on top of these; patterns always come from this file.

export type Section = "Goal" | "Details" | "Style" | "Limits";
export type FieldId = "coding" | "animation" | "graphic" | "uiux";

export interface Item {
  id: string;
  label: string;
  weight: number;
  hint: string;
  question: string;
  /** Pre-filled answer for "Add what's missing". The user can edit or clear it. */
  suggestion: string;
  section: Section;
  keywords: string[];
  patterns?: RegExp[];
}

export interface Field {
  id: FieldId;
  name: string;
  example: string;
  items: Item[];
}

export type Checklists = Field[];

export const DEFAULT_CHECKLISTS: Checklists = [
  {
    id: "coding",
    name: "Coding",
    example: "Build a login form in React so users can sign in.",
    items: [
      {
        id: "goal", label: "Goal", weight: 25, section: "Goal",
        hint: "Say what you want built, fixed or changed.",
        question: "What do you want built, fixed or changed?",
        suggestion: "Build what is described above.",
        keywords: ["build", "create", "make", "fix", "add", "write", "implement", "refactor", "debug", "update", "convert", "explain", "optimize", "remove"],
      },
      {
        id: "stack", label: "Language or framework", weight: 20, section: "Details",
        hint: "Name the language or framework you use.",
        question: "Which language or framework?",
        suggestion: "React with TypeScript.",
        keywords: ["react", "vue", "angular", "svelte", "next.js", "nextjs", "typescript", "javascript", "python", "django", "flask", "java", "kotlin", "swift", "php", "laravel", "ruby", "rails", "golang", "rust", "c#", "c++", "html", "css", "tailwind", "node", "node.js", "express", "sql", "postgresql", "mysql", "bash", "flutter", "dart"],
      },
      {
        id: "result", label: "Expected result", weight: 20, section: "Goal",
        hint: "Say what should happen when it works.",
        question: "What should happen when it works?",
        suggestion: "It works as described above, with no errors in the console.",
        keywords: ["should", "so that", "expected", "expect", "returns", "should return", "output", "result", "when i click", "when the user", "i want it to", "instead"],
      },
      {
        id: "code", label: "Code or error message", weight: 20, section: "Details",
        hint: "Paste the relevant code or the exact error, or say there is none yet.",
        question: "Paste the relevant code or the exact error (or say there's none yet).",
        suggestion: "No existing code yet.",
        keywords: ["stack trace", "here is my code", "here's my code", "no existing code", "no code yet", "from scratch", "new project"],
        patterns: [/```[\s\S]+?```/, /\b[A-Z]\w*(Error|Exception)\b/, /\berror\s*(:|code\s*\d+|\d{3})/i, /=>|\bfunction\s+\w+\s*\(|\b(const|let|var)\s+\w+\s*=|<\/\w+>|\bdef\s+\w+\(/],
      },
      {
        id: "constraints", label: "Constraints", weight: 15, section: "Limits",
        hint: "Say what to avoid or what must stay the same.",
        question: "Anything to avoid or that must stay the same?",
        suggestion: "Keep it simple and do not add libraries unless needed.",
        keywords: ["must", "must not", "avoid", "do not", "don't", "without", "only", "no more than", "at most", "keep", "never", "limit"],
      },
    ],
  },
  {
    id: "animation",
    name: "Animation",
    example: "Animate our logo bouncing in, in a flat cartoon style.",
    items: [
      {
        id: "subject", label: "Subject", weight: 25, section: "Goal",
        hint: "Say what is being animated.",
        question: "What should be animated?",
        suggestion: "The main element described above.",
        keywords: ["logo", "character", "text", "button", "icon", "title", "ball", "mascot", "loader", "spinner", "card", "background", "product", "person", "animal", "shape", "illustration", "menu", "screen", "letters"],
      },
      {
        id: "duration", label: "Duration", weight: 15, section: "Details",
        hint: "Say how long it should last.",
        question: "How long should it last?",
        suggestion: "2 seconds.",
        keywords: ["duration", "seconds", "milliseconds", "loop", "looping", "frames"],
        patterns: [/\b\d+(\.\d+)?\s*-?\s*(s|sec|secs|seconds?|ms|minutes?|frames?)\b/i],
      },
      {
        id: "movement", label: "Movement", weight: 20, section: "Details",
        hint: "Describe how it should move.",
        question: "How should it move?",
        suggestion: "Fade in while sliding up slightly.",
        keywords: ["bounce", "bounces", "bouncing", "fade", "fades", "fading", "slide", "slides", "sliding", "rotate", "rotates", "spin", "spins", "scale", "scales", "zoom", "zooms", "pop", "pops", "jump", "jumps", "walk", "walks", "wave", "waves", "morph", "drop", "drops", "move", "moves", "moving", "float", "floats", "pulse", "shake", "flip", "draw on", "reveal"],
      },
      {
        id: "easing", label: "Easing", weight: 10, section: "Details",
        hint: "Say how the motion speeds up or slows down.",
        question: "How should it speed up or slow down (for example ease-out)?",
        suggestion: "Ease-out, so it settles gently.",
        keywords: ["ease", "easing", "ease-in", "ease-out", "ease-in-out", "linear", "spring", "springy", "elastic", "overshoot", "smooth", "snappy", "slows down", "speeds up", "cubic-bezier"],
      },
      {
        id: "style", label: "Style", weight: 15, section: "Style",
        hint: "Describe the look or mood.",
        question: "What style or mood?",
        suggestion: "Clean and minimal.",
        keywords: ["style", "flat", "3d", "2d", "cartoon", "minimal", "minimalist", "realistic", "playful", "elegant", "retro", "pixel art", "hand-drawn", "cinematic", "anime", "isometric", "neon", "corporate"],
      },
      {
        id: "format", label: "Output format", weight: 15, section: "Limits",
        hint: "Name the file or code format you need.",
        question: "Which output format (for example MP4, GIF, Lottie, CSS)?",
        suggestion: "MP4.",
        keywords: ["mp4", "gif", "webm", "mov", "lottie", "json", "css", "svg", "after effects", "blender", "framer motion", "gsap", "rive", "apng", "format"],
      },
    ],
  },
  {
    id: "graphic",
    name: "Graphic Design",
    example: "Design a poster for our coffee shop opening in warm colors.",
    items: [
      {
        id: "purpose", label: "Purpose", weight: 20, section: "Goal",
        hint: "Say what the design is and what it is for.",
        question: "What is the design for?",
        suggestion: "To promote what is described above.",
        keywords: ["poster", "flyer", "banner", "logo", "thumbnail", "cover", "business card", "brochure", "infographic", "social post", "advertisement", "ad", "invitation", "menu", "label", "packaging", "sticker", "to promote", "to announce", "to sell", "promoting", "announcing", "campaign"],
      },
      {
        id: "audience", label: "Audience", weight: 15, section: "Details",
        hint: "Say who should see it.",
        question: "Who is it for?",
        suggestion: "The general public.",
        keywords: ["audience", "for students", "for parents", "for customers", "for kids", "for children", "aimed at", "targeting", "target", "students", "customers", "professionals", "teenagers", "adults", "young", "families", "gamers", "developers", "shoppers"],
      },
      {
        id: "size", label: "Size", weight: 15, section: "Details",
        hint: "Give the dimensions or paper size.",
        question: "What size?",
        suggestion: "1080 x 1350 px.",
        keywords: ["a3", "a4", "a5", "letter size", "square", "portrait", "landscape"],
        patterns: [/\b\d+(\.\d+)?\s*(px|cm|mm|in|inch(es)?)?\s*[x×]\s*\d+(\.\d+)?\s*(px|cm|mm|in|inch(es)?)?\b/i, /\b\d+:\d+\b/],
      },
      {
        id: "format", label: "Format", weight: 10, section: "Limits",
        hint: "Name the file type or whether it is for print or screen.",
        question: "Which file format, and is it for print or screen?",
        suggestion: "PNG for screen use.",
        keywords: ["png", "jpg", "jpeg", "pdf", "svg", "psd", "ai file", "figma", "canva", "print", "printed", "web", "digital", "cmyk", "rgb", "vector"],
      },
      {
        id: "colors", label: "Colors", weight: 15, section: "Style",
        hint: "Name the colors or palette.",
        question: "Which colors?",
        suggestion: "Two or three colors that suit the subject, with strong contrast.",
        keywords: ["color", "colors", "colour", "colours", "palette", "red", "blue", "green", "yellow", "orange", "purple", "pink", "black", "white", "gray", "grey", "brown", "gold", "silver", "teal", "navy", "beige", "cream", "pastel", "monochrome", "warm tones", "cool tones"],
        patterns: [/#[0-9a-f]{6}\b/i],
      },
      {
        id: "style", label: "Style", weight: 15, section: "Style",
        hint: "Describe the visual style or mood.",
        question: "What style or mood?",
        suggestion: "Clean and modern.",
        keywords: ["style", "minimal", "minimalist", "modern", "vintage", "retro", "bold", "elegant", "playful", "flat", "3d", "hand-drawn", "geometric", "luxury", "clean", "grunge", "cartoon", "corporate"],
      },
      {
        id: "text", label: "Exact text", weight: 10, section: "Limits",
        hint: "Put the exact words to show in quotation marks.",
        question: "What exact words should appear? (Write “none” if no text.)",
        suggestion: "No text unless mentioned above.",
        keywords: ["no text", "headline:", "title:", "text:", "tagline:"],
        patterns: [/"[^"\n]{2,}"|“[^”\n]{2,}”/],
      },
    ],
  },
  {
    id: "uiux",
    name: "UI/UX",
    example: "Design a mobile app screen for booking a haircut.",
    items: [
      {
        id: "product", label: "Product", weight: 20, section: "Goal",
        hint: "Say what app, site or screen this is.",
        question: "What product or screen is this?",
        suggestion: "The app or screen described above.",
        keywords: ["app", "website", "web app", "dashboard", "landing page", "screen", "page", "portal", "store", "platform", "system", "form", "checkout", "onboarding"],
      },
      {
        id: "audience", label: "Audience", weight: 15, section: "Details",
        hint: "Say who will use it.",
        question: "Who will use it?",
        suggestion: "First-time users with no training.",
        keywords: ["audience", "users are", "for students", "for customers", "for patients", "for drivers", "for admins", "aimed at", "targeting", "students", "customers", "patients", "drivers", "seniors", "professionals", "parents", "teachers", "shoppers", "beginners", "freelancers", "staff", "admins"],
      },
      {
        id: "device", label: "Device", weight: 15, section: "Details",
        hint: "Say which device or screen size.",
        question: "Which device or screen size?",
        suggestion: "Mobile first, also working on desktop.",
        keywords: ["mobile", "phone", "smartphone", "desktop", "tablet", "ipad", "iphone", "android", "ios", "laptop", "watch", "tv", "kiosk", "responsive"],
      },
      {
        id: "action", label: "Main user action", weight: 20, section: "Goal",
        hint: "Say the one thing the user should be able to do.",
        question: "What is the main thing the user should do?",
        suggestion: "Complete the main task described above.",
        keywords: ["book", "booking", "buy", "sign up", "sign in", "log in", "order", "search", "pay", "upload", "submit", "register", "subscribe", "track", "compare", "schedule", "send", "browse", "reserve", "download", "users can", "user can", "main action"],
      },
      {
        id: "style", label: "Visual style", weight: 15, section: "Style",
        hint: "Describe the look: style, colors or mood.",
        question: "What visual style?",
        suggestion: "Clean, modern and easy to read.",
        keywords: ["style", "minimal", "minimalist", "modern", "clean", "bold", "playful", "elegant", "dark mode", "light mode", "flat", "material design", "glassmorphism", "colors", "palette", "friendly", "professional"],
      },
      {
        id: "states", label: "States (loading, empty, error)", weight: 15, section: "Limits",
        hint: "Say what loading, empty and error views should look like.",
        question: "What should the loading, empty and error states show?",
        suggestion: "Show a loading indicator, a helpful empty message and a clear error with a retry button.",
        keywords: ["loading", "empty", "error", "errors", "offline", "success state", "disabled", "skeleton", "no results"],
      },
    ],
  },
];
