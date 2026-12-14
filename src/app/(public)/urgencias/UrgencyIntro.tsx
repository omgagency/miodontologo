import { Suspense } from "react";
import { NearMeButton } from "@/components/NearMeButton";

export function UrgencyIntro({ title }: { title: string }) {
  return (
    <div className="mt-2 rounded-xl border border-red-200 bg-red-50 p-4 sm:p-6">
      <h1 className="text-2xl font-bold text-red-900 sm:text-3xl">{title}</h1>
      <p className="mt-1 text-red-900/80">
        Odontólogos que atienden urgencias, primero los que están disponibles ahora. Llama o escribe directamente por WhatsApp.
      </p>
      <div className="mt-3">
        <Suspense>
          <NearMeButton label="Ver los más cercanos a mí" className="btn-urgent" />
        </Suspense>
      </div>
      <p className="mt-3 text-xs text-red-900/70">
        Si tienes sangrado abundante que no para, dificultad para respirar o tragar, o inflamación que se extiende a la cara o el cuello, acude
        de inmediato a un servicio de urgencias hospitalario o llama al 123.
      </p>
    </div>
  );
}
