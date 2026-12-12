import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// Placeholder agar `next build` tidak gagal bila DATABASE_URL belum ada saat build.
const url = process.env.DATABASE_URL || "postgresql://missing:missing@localhost/missing";
export const db = drizzle(neon(url), { schema });
