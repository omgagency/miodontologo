"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { patientLogin, patientSendCode } from "./actions";

export function PatientLogin() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [devCode, setDevCode] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="card mx-auto max-w-md space-y-3 p-6">
      <h1 className="text-xl font-bold">Mis citas</h1>
      <p className="text-sm text-slate-600">Ingresa con el celular con el que reservaste. Te enviaremos un código por WhatsApp.</p>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex">
        <span className="inline-flex items-center rounded-l-lg border border-r-0 border-slate-300 bg-slate-50 px-2 text-sm">+57</span>
        <input className="input rounded-l-none" inputMode="numeric" placeholder="300 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      {!sent ? (
        <button
          className="btn-primary w-full"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const r = await patientSendCode(phone);
              if (!r.ok) return setError(r.error ?? "Error");
              setSent(true);
              setDevCode(r.devCode);
            })
          }
        >
          Enviar código por WhatsApp
        </button>
      ) : (
        <>
          <input className="input text-center text-lg tracking-[0.5em]" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoComplete="one-time-code" />
          {devCode && <p className="text-xs text-amber-700">Modo prueba: el código es {devCode}</p>}
          <button
            className="btn-primary w-full"
            disabled={pending || code.length !== 6}
            onClick={() =>
              start(async () => {
                const r = await patientLogin(phone, code);
                if (!r.ok) return setError(r.error ?? "Error");
                router.refresh();
              })
            }
          >
            Ingresar
          </button>
        </>
      )}
    </div>
  );
}
