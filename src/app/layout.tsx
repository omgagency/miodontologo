import { TEMA } from "@/lib/site";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SITE_NAME, siteUrl } from "@/lib/site";

const body = Plus_Jakarta_Sans({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${SITE_NAME} · Encuentra tu odontólogo y reserva cita en línea`,
    template: `%s · ${SITE_NAME}`,
  },
  description:
    "Directorio de odontólogos y clínicas dentales en Madrid, Funza y Mosquera (Cundinamarca). Reserva tu cita en línea o encuentra urgencias odontológicas cerca de ti.",
  openGraph: { siteName: SITE_NAME, locale: "es_CO", type: "website" },
};

// Todo el sitio se renderiza por solicitud (datos siempre frescos desde la base de datos).
export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: TEMA === "teal" ? "#114f52" : "#0b4d3b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CO" data-tema={TEMA} className={`${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
