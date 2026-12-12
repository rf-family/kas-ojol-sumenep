"use client";
import { useEffect, useState } from "react";

type Mode = "auto" | "light" | "dark";
const OPTS: { v: Mode; label: string; icon: string }[] = [
  { v: "auto", label: "Otomatis HP", icon: "📱" },
  { v: "light", label: "Terang", icon: "☀️" },
  { v: "dark", label: "Gelap", icon: "🌙" },
];

function apply(mode: Mode) {
  const dark = mode === "dark" || (mode === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useState<Mode>("auto");
  useEffect(() => {
    setMode((localStorage.getItem("kos-theme") as Mode) || "auto");
  }, []);
  useEffect(() => {
    apply(mode);
    if (mode !== "auto") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const h = () => apply("auto");
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, [mode]);
  const set = (m: Mode) => { localStorage.setItem("kos-theme", m); setMode(m); };

  if (compact) {
    const next = OPTS[(OPTS.findIndex((o) => o.v === mode) + 1) % 3];
    const cur = OPTS.find((o) => o.v === mode)!;
    return (
      <button className="btn !px-3 !py-2" onClick={() => set(next.v)} title={`Tema: ${cur.label} (ketuk untuk ganti)`} aria-label="Ganti tema">
        {cur.icon}
      </button>
    );
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {OPTS.map((o) => (
        <button key={o.v} onClick={() => set(o.v)} className={"btn " + (mode === o.v ? "btn-primary" : "")}>
          {o.icon} {o.label}
        </button>
      ))}
    </div>
  );
}
