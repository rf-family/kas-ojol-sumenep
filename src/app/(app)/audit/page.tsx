import { getAuditLogs } from "@/lib/queries";
import { ROLE_LABEL, formatDateTimeID } from "@/lib/utils";
import { PrintButton } from "@/components/SmallButtons";

export const metadata = { title: "Log Audit" };

export default async function AuditPage() {
  const logs = await getAuditLogs(300);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Log Audit</h1>
        <PrintButton />
      </div>
      <p className="text-xs muted">300 perubahan terakhir. Setiap tambah/ubah/hapus data kas tercatat di sini.</p>
      <div className="space-y-2">
        {logs.map((l) => (
          <div key={l.id} className="glass p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="chip">{l.action}</span>
              <span className="text-xs muted">{formatDateTimeID(l.createdAt)}</span>
            </div>
            <div className="text-sm mt-1.5">{l.summary}</div>
            <div className="text-xs muted mt-0.5">oleh @{l.actorUsername} ({ROLE_LABEL[l.actorRole] ?? l.actorRole})</div>
          </div>
        ))}
        {!logs.length && <p className="text-center muted py-8">Belum ada catatan.</p>}
      </div>
    </div>
  );
}
