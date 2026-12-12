import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { BottomNav, TopNav } from "@/components/Nav";
import ThemeToggle from "@/components/ThemeToggle";
import { ROLE_LABEL } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect("/login");
  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-30 px-3 pt-2" style={{ paddingTop: "max(.5rem, env(safe-area-inset-top))" }}>
        <div className="glass-strong max-w-6xl mx-auto flex items-center gap-3 px-3 py-2 !rounded-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon-192.png" alt="" width={36} height={36} className="rounded-xl" />
          <div className="leading-tight min-w-0">
            <div className="font-extrabold truncate">Kas Ojol Sumenep</div>
            <div className="text-[11px] muted truncate">{s.name} · {ROLE_LABEL[s.role]}{s.role !== "bendahara" ? " (lihat saja)" : ""}</div>
          </div>
          <div className="flex-1 flex justify-center"><TopNav /></div>
          <ThemeToggle compact />
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-3 pt-4 pb-28 md:pb-10">{children}</main>
      <BottomNav />
    </div>
  );
}
