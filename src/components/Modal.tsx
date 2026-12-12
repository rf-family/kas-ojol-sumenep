"use client";
import { useEffect } from "react";

export default function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 no-print" style={{ background: "rgba(0,20,18,.45)", WebkitBackdropFilter: "blur(4px)", backdropFilter: "blur(4px)" }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="glass-strong w-full max-w-md max-h-[90vh] overflow-y-auto p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-extrabold text-lg">{title}</h3>
          <button onClick={onClose} className="btn !px-3 !py-1" aria-label="Tutup">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
