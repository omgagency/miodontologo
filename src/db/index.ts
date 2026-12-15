import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;

declare global {
  var __mo_sql: ReturnType<typeof postgres> | undefined;
}

function client() {
  if (!url) throw new Error("Falta la variable de entorno DATABASE_URL");
  if (!globalThis.__mo_sql) {
    // prepare: false es necesario con el pooler de Supabase (modo transacción)
    globalThis.__mo_sql = postgres(url, { prepare: false, max: 5 });
  }
  return globalThis.__mo_sql;
}

export const db = drizzle({ client: client(), schema });
export { schema };
