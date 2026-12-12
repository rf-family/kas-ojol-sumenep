export const MONTHS = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
export const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
export const DEFAULT_AMOUNT = 5000;
export const PLATFORMS = ["gojek", "grab", "shopeefood", "lainnya"] as const;
export const PLATFORM_LABEL: Record<string, string> = { gojek: "Gojek", grab: "Grab", shopeefood: "ShopeeFood", lainnya: "Lainnya" };
export const ROLE_LABEL: Record<string, string> = { bendahara: "Bendahara", ketua: "Ketua", pengawas: "Pengawas" };

export function rupiah(n: number) {
  const neg = n < 0;
  return (neg ? "-" : "") + "Rp " + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Tanggal/bulan/tahun saat ini di zona waktu Sumenep (WIB). */
export function nowJakarta() {
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month, day, iso };
}

export function formatDateID(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function formatDateTimeID(date: Date | string) {
  const dt = new Date(date);
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta", day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(dt);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${g("day")} ${MONTHS_SHORT[Number(g("month")) - 1]} ${g("year")}, ${g("hour")}.${g("minute")}`;
}

/** Jumlah bulan yang sudah jatuh tempo pada tahun tertentu. */
export function dueMonths(year: number, nowYear: number, nowMonth: number) {
  return year < nowYear ? 12 : year === nowYear ? nowMonth : 0;
}

export function normalizeWa(raw?: string | null): string | null {
  if (!raw) return null;
  let d = raw.replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d.length >= 10 && d.length <= 15 ? d : null;
}

export function genTrxCode(prefix = "KOS") {
  const { iso } = nowJakarta();
  const rnd = crypto.randomUUID().replace(/-/g, "").slice(0, 5).toUpperCase();
  return `${prefix}-${iso.replace(/-/g, "")}-${rnd}`;
}

export type ReceiptData = {
  trxCode: string; nama: string; platform: string; whatsapp: string | null;
  year: number; months: number[]; total: number; arrears: number; date: string;
};

export function monthsLabel(months: number[], year: number) {
  return months.map((m) => MONTHS[m - 1]).join(", ") + " " + year;
}

export function buildReceiptText(r: ReceiptData) {
  return [
    "🧾 *BUKTI SETORAN KAS OJOL SUMENEP*",
    "━━━━━━━━━━━━━━━",
    `No. TRX     : ${r.trxCode}`,
    `Tanggal     : ${r.date}`,
    `Nama        : ${r.nama} (${PLATFORM_LABEL[r.platform] ?? r.platform})`,
    `Bulan Bayar : ${monthsLabel(r.months, r.year)}`,
    `Nominal     : ${rupiah(r.total)}`,
    "Status      : LUNAS",
    `Sisa Tunggakan: ${r.arrears > 0 ? r.arrears + " bulan" : "Lunas"}`,
    "Dicatat oleh: Bendahara",
    "━━━━━━━━━━━━━━━",
    "Terima kasih atas partisipasinya.",
  ].join("\n");
}

export function waLink(r: ReceiptData) {
  const text = encodeURIComponent(buildReceiptText(r));
  return r.whatsapp ? `https://wa.me/${r.whatsapp}?text=${text}` : `https://wa.me/?text=${text}`;
}
