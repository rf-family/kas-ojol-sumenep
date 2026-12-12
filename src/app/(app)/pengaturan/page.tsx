import { getSession } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/utils";
import ThemeToggle from "@/components/ThemeToggle";
import { LogoutButton, PasswordForm } from "@/components/SmallButtons";

export const metadata = { title: "Akun & Pengaturan" };

export default async function PengaturanPage() {
  const s = await getSession();
  return (
    <div className="max-w-md mx-auto space-y-4">
      <section className="glass p-4">
        <div className="text-xs muted font-semibold">Akun aktif</div>
        <div className="font-extrabold text-lg">{s?.name}</div>
        <div className="text-sm muted">@{s?.username} · {s ? ROLE_LABEL[s.role] : ""}</div>
      </section>
      <section className="glass p-4">
        <h2 className="font-bold mb-2">Tema Tampilan</h2>
        <ThemeToggle />
        <p className="text-xs muted mt-2">“Otomatis HP” mengikuti pengaturan terang/gelap perangkat Anda.</p>
      </section>
      <section className="glass p-4">
        <h2 className="font-bold mb-3">Ubah Password</h2>
        <PasswordForm />
      </section>
      <LogoutButton />
    </div>
  );
}
