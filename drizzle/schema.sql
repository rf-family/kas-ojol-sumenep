-- Cadangan skema (setara dengan src/db/schema.ts). Bisa ditempel di Neon SQL Editor
-- bila tidak ingin memakai `npm run db:push`.
CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  name text NOT NULL,
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS members (
  id serial PRIMARY KEY,
  nomor_urut integer NOT NULL,
  nama text NOT NULL,
  whatsapp_number text,
  platform text NOT NULL DEFAULT 'lainnya',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS members_nomor_urut_uq ON members (nomor_urut);
CREATE TABLE IF NOT EXISTS monthly_payments (
  id serial PRIMARY KEY,
  member_id integer NOT NULL REFERENCES members(id),
  year integer NOT NULL,
  month integer NOT NULL,
  amount integer NOT NULL DEFAULT 5000,
  trx_code text NOT NULL,
  notes text,
  paid_at timestamptz NOT NULL DEFAULT now(),
  recorded_by_user_id integer REFERENCES users(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS monthly_payments_member_year_month_uq ON monthly_payments (member_id, year, month);
CREATE INDEX IF NOT EXISTS monthly_payments_year_month_idx ON monthly_payments (year, month);
CREATE TABLE IF NOT EXISTS expenses (
  id serial PRIMARY KEY,
  expense_date date NOT NULL,
  category text NOT NULL,
  description text NOT NULL DEFAULT '',
  amount integer NOT NULL,
  trx_code text NOT NULL,
  recorded_by_user_id integer REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id serial PRIMARY KEY,
  actor_user_id integer REFERENCES users(id),
  actor_username text NOT NULL,
  actor_role text NOT NULL,
  action text NOT NULL,
  target_table text NOT NULL,
  target_id text,
  summary text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
