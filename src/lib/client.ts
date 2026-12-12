// Helper fetch untuk pemanggilan API dari komponen klien.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function callKas(body: object): Promise<any> {
  try {
    const r = await fetch("/api/kas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null);
    return j ?? { ok: false, error: `Respons tidak valid (${r.status})` };
  } catch {
    return { ok: false, error: "Tidak bisa terhubung ke server" };
  }
}
