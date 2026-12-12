import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginForm from "./LoginForm";
import ThemeToggle from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";
export const metadata = { title: "Masuk" };

export default async function LoginPage() {
  if (await getSession()) redirect("/dashboard");
  return (
    <main className="min-h-screen flex items-center justify-center p-5">
      <div className="absolute top-4 right-4"><ThemeToggle compact /></div>
      <div className="glass-strong w-full max-w-sm p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="Kas Ojol Sumenep" width={96} height={96} className="mx-auto rounded-3xl shadow-lg" />
        <h1 className="text-2xl font-extrabold text-center mt-4">Kas Ojol Sumenep</h1>
        <p className="muted text-sm text-center mb-5">Masuk dengan username / kode akses</p>
        <LoginForm />
      </div>
    </main>
  );
}
