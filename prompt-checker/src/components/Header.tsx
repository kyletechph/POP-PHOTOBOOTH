import type { ReactNode } from "react";

export default function Header({ title = "Prompt Checker", children }: { title?: string; children: ReactNode }) {
  return (
    <header className="top">
      <a className="brand" href="/">
        <img src="/logo.svg" alt="" width="30" height="30" />
        {title}
      </a>
      {children}
    </header>
  );
}
