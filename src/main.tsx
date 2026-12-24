
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import { inject } from "@vercel/analytics";
  import "./styles/index.css";

  // Visitor counts, shown in the Vercel dashboard (Analytics tab)
  inject();

  createRoot(document.getElementById("root")!).render(<App />);
  