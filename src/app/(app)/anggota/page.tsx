import { getSession } from "@/lib/auth";
import { getMatrix } from "@/lib/queries";
import { nowJakarta } from "@/lib/utils";
import MatrixClient from "@/components/MatrixClient";

export const metadata = { title: "Anggota & Iuran" };

export default async function AnggotaPage({ searchParams }: { searchParams: { tahun?: string } }) {
  const s = await getSession();
  const now = nowJakarta();
  const years = Array.from({ length: Math.max(1, now.year + 1 - 2026 + 1) }, (_, i) => 2026 + i);
  const t = Number(searchParams.tahun);
  const year = years.includes(t) ? t : years.includes(now.year) ? now.year : 2026;
  const members = await getMatrix(year);
  return (
    <div>
      <h1 className="text-xl font-extrabold mb-3">Anggota & Matriks Iuran</h1>
      <MatrixClient members={members} year={year} years={years} canEdit={s?.role === "bendahara"} nowYear={now.year} nowMonth={now.month} />
    </div>
  );
}
