import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import type { SessionUser } from "./auth";

export async function logAudit(u: SessionUser, action: string, targetTable: string, targetId: string | number | null, summary: string) {
  await db.insert(auditLogs).values({
    actorUserId: u.id, actorUsername: u.username, actorRole: u.role,
    action, targetTable, targetId: targetId == null ? null : String(targetId), summary,
  });
}
