
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import Admin from "./app/admin.tsx";
  import { inject } from "@vercel/analytics";
  import { trackVisit } from "./app/lib/track.ts";
  import "./styles/index.css";

  const isAdmin = window.location.pathname.replace(/\/$/, "") === "/admin";

  // Visitor counts for the Vercel dashboard and the /admin page
  if (!isAdmin) {
    inject();
    trackVisit();
  }

  createRoot(document.getElementById("root")!).render(isAdmin ? <Admin /> : <App />);
