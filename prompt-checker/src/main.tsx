import "@fontsource-variable/geist";
import { lazy, StrictMode, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Home from "./components/Home";
import "./styles.css";

const Admin = lazy(() => import("./components/Admin"));

function savedTheme(): "dark" | "light" {
  try {
    return localStorage.getItem("pc:theme") === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

document.documentElement.dataset.theme = savedTheme();

function App() {
  const [theme, setTheme] = useState(savedTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("pc:theme", theme);
    } catch {
      // storage blocked: the choice lasts until reload
    }
  }, [theme]);

  return location.pathname.replace(/\/$/, "") === "/admin" ? (
    <Suspense fallback={null}>
      <Admin />
    </Suspense>
  ) : (
    <Home theme={theme} onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")} />
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
