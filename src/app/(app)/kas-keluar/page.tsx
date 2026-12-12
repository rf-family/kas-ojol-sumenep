import { getSession } from "@/lib/auth";
import { getExpenses } from "@/lib/queries";
import ExpenseManager from "@/components/ExpenseManager";

export const metadata = { title: "Kas Keluar" };

export default async function KasKeluarPage() {
  const s = await getSession();
  const items = await getExpenses();
  return (
    <div>
      <h1 className="text-xl font-extrabold mb-3">Kas Keluar</h1>
      <ExpenseManager items={items} canEdit={s?.role === "bendahara"} />
    </div>
  );
}
