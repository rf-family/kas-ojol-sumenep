import {
  pgTable, serial, text, boolean, integer, timestamp, date, uniqueIndex, index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  username: text("username").notNull().unique(), // selalu lowercase
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["bendahara", "ketua", "pengawas"] }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const members = pgTable(
  "members",
  {
    id: serial("id").primaryKey(),
    nomorUrut: integer("nomor_urut").notNull(),
    nama: text("nama").notNull(),
    whatsappNumber: text("whatsapp_number"), // opsional, format 628xxxx
    platform: text("platform", { enum: ["gojek", "grab", "shopeefood", "lainnya"] })
      .notNull()
      .default("lainnya"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("members_nomor_urut_uq").on(t.nomorUrut)],
);

export const monthlyPayments = pgTable(
  "monthly_payments",
  {
    id: serial("id").primaryKey(),
    memberId: integer("member_id").notNull().references(() => members.id),
    year: integer("year").notNull(),
    month: integer("month").notNull(), // 1..12
    amount: integer("amount").notNull().default(5000),
    trxCode: text("trx_code").notNull(),
    notes: text("notes"),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
    recordedByUserId: integer("recorded_by_user_id").references(() => users.id),
  },
  (t) => [
    uniqueIndex("monthly_payments_member_year_month_uq").on(t.memberId, t.year, t.month),
    index("monthly_payments_year_month_idx").on(t.year, t.month),
  ],
);

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  expenseDate: date("expense_date", { mode: "string" }).notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  amount: integer("amount").notNull(),
  trxCode: text("trx_code").notNull(),
  recordedByUserId: integer("recorded_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  actorUserId: integer("actor_user_id").references(() => users.id),
  actorUsername: text("actor_username").notNull(),
  actorRole: text("actor_role").notNull(),
  action: text("action").notNull(),
  targetTable: text("target_table").notNull(),
  targetId: text("target_id"),
  summary: text("summary").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Platform = "gojek" | "grab" | "shopeefood" | "lainnya";
export type Role = "bendahara" | "ketua" | "pengawas";
