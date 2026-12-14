"use server";

import { z } from "zod";
import { db } from "@/db";
import { preRegistrations } from "@/db/schema";

const Schema = z.object({
  type: z.enum(["dentist", "clinic"]),
  name: z.string().trim().min(3, "Escribe el nombre").max(200),
  email: z.string().trim().email("Correo no válido"),
  phone: z.string().trim().min(7, "Teléfono no válido").max(30),
  cityName: z.string().trim().min(2, "Escribe la ciudad").max(120),
  specialtiesText: z.string().max(500).optional(),
  rethus: z.string().max(60).optional(),
  currentSoftware: z.string().max(120).optional(),
  message: z.string().max(1000).optional(),
  consent: z.literal("on", { message: "Debes aceptar la política de datos" }),
});

export type PreRegState = { ok: boolean; error?: string } | null;

export async function submitPreRegistration(_: PreRegState, formData: FormData): Promise<PreRegState> {
  const parsed = Schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { consent: _c, ...data } = parsed.data;
  void _c;
  await db.insert(preRegistrations).values({ ...data, email: data.email.toLowerCase() });
  return { ok: true };
}
