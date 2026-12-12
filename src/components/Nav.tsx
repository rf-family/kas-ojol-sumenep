"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV = [
  { href: "/dashboard", label: "Beranda", icon: "🏠" },
  { href: "/anggota", label: "Anggota", icon: "👥" },
  { href: "/kas-keluar", label: "Kas Keluar", icon: "💸" },
  { href: "/riwayat", label: "Riwayat", icon: "🧾" },
  { href: "/audit", label: "Audit", icon: "🛡️" },
  { href: "/pengaturan", label: "Akun", icon: "⚙️" },
];

export function TopNav() {
  const p = usePathname();
  return (
    <nav className="hidden md:flex gap-1">
      {NAV.map((n) => (
        <Link key={n.href} href={n.href} className={"btn !py-1.5 !px-3 " + (p.startsWith(n.href) ? "btn-primary" : "")}>{n.icon} {n.label}</Link>
      ))}
    </nav>
  );
}

export function BottomNav() {
  const p = usePathname();
  return (
    <nav className="md:hidden no-print fixed bottom-0 inset-x-0 z-40 px-3 pb-2 safe-bottom">
      <div className="glass-strong grid grid-cols-6 p-1.5 !rounded-[1.6rem]">
        {NAV.map((n) => {
          const on = p.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} className="flex flex-col items-center gap-0.5 py-1.5 rounded-2xl text-[10px] font-semibold"
              style={on ? { background: "linear-gradient(135deg,#059669,#0f766e)", color: "#fff" } : { color: "var(--muted)" }}>
              <span className="text-lg leading-none">{n.icon}</span>{n.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
