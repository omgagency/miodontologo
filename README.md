# MiOdontólogo

Directorio y sistema de reservas solo para odontólogos (tipo Doctoralia). Piloto en **Madrid, Funza y Mosquera (Cundinamarca, Colombia)**.

## Qué incluye la fase 1

**Sitio público (SEO)**
- Páginas automáticas por especialidad × ciudad: `/odontologo/madrid`, `/ortodoncista/funza`, `/odontopediatra/mosquera`…
- Urgencias: `/urgencias` y `/urgencias/<ciudad>` con "atiende ahora", orden por cercanía, botón de llamada y WhatsApp.
- Filtros: calificación, tipo (odontólogo / clínica), disponibilidad (hoy, 3 días, semana), orden por distancia con "Cerca de mí" (geolocalización) y mapa.
- Perfiles de odontólogo (`/dr/<slug>`) y clínica (`/clinica/<slug>`, con sus especialistas), servicios con precio y duración, sedes con mapa, horarios disponibles y reseñas verificadas.
- Datos estructurados (schema.org `Dentist`, `BreadcrumbList`), `sitemap.xml` y `robots.txt` automáticos. Siempre se usa "Madrid, Cundinamarca".

**Reserva** (`/reservar/<slug>`): horario → motivo/servicio con precio → ¿primera visita? → datos + autorización Ley 1581 → código por WhatsApp → cuenta automática por celular. "Continúa tu reserva" guarda el avance en el navegador. **Mis citas** (`/mis-citas`): ver, cancelar y opinar después de una cita atendida.

**Panel del odontólogo** (`/panel`): agenda día/semana, confirmar / mover / cancelar / no asistió, citas manuales, registro de atenciones (servicio, nota, valor; *no es historia clínica*), pacientes con historial, horarios por bloques, bloqueo de días, urgencias con su horario, servicios, perfil y sedes, reseñas con respuesta, estadísticas, integraciones (calendario iCal para Google Calendar y sincronización directa con Google Calendar). Una clínica administra también a sus especialistas.

**Super admin** (`/admin`): resumen y métricas, cola de preregistro (formulario público `/registro-odontologo` → validación manual ReTHUS → activar con plan y credenciales), perfiles (estado, plan, pagado hasta, destacado, clínica), pagos manuales que extienden la vigencia, usuarios y contraseñas, ciudades, especialidades, planes y sus funcionalidades, citas, moderación de reseñas, borrar datos demo.

## Tecnología

- Next.js 16 (App Router, server actions) + Tailwind CSS 4
- PostgreSQL con Drizzle ORM (pensado para Supabase)
- Mapas con Leaflet + OpenStreetMap (sin llave)
- WhatsApp Business Cloud API (códigos y recordatorios)
- Despliegue en Vercel (cron de recordatorios en `vercel.json`)

## Correr en local

```bash
cp .env.example .env          # y completa DATABASE_URL, AUTH_SECRET, SEED_ADMIN_*
npm install
npm run db:migrate            # crea las tablas
npm run db:seed               # ciudades piloto, especialidades, planes y super admin
npm run db:seed:demo          # opcional: perfiles de demostración
npm run dev
```

- Super admin: el correo y la contraseña de `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
- Panel demo: `demo@miodontologo.co` / `demo1234` (clínica con 2 especialistas) y `camilo.demo@miodontologo.co` / `demo1234`.
- Sin WhatsApp configurado, el código de verificación se muestra en pantalla (solo en desarrollo) y en la consola.

Comandos: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run db:generate` (tras cambiar `src/db/schema.ts`).

## Poner en producción (pendiente de cuentas de Diego)

1. **Supabase**: crear proyecto (región São Paulo), copiar la cadena de conexión del *pooler* (modo transacción, puerto 6543) a `DATABASE_URL` y correr `npm run db:migrate && npm run db:seed`.
2. **Vercel**: importar el repo, configurar las variables de `.env.example` (`NEXT_PUBLIC_SITE_URL` con el dominio final, `AUTH_SECRET` aleatorio, `CRON_SECRET`).
3. **WhatsApp Business (Meta)**: número verificado y dos plantillas aprobadas en español:
   - `codigo_verificacion` (categoría *Autenticación*, con botón "copiar código").
   - `recordatorio_cita` (categoría *Utilidad*): `Hola {{1}}, te recordamos tu cita con {{2}} el {{3}} en {{4}}.`
4. **Google Calendar (opcional)**: credenciales OAuth en Google Cloud con la URL de retorno `https://<dominio>/api/integraciones/google/callback`. Sin esto, los odontólogos igual pueden usar la dirección iCal.
5. Revisar con un abogado `/privacidad` y `/terminos` (tienen campos por completar: razón social, NIT, correo).
6. Borrar los datos demo desde *Super admin › Ajustes*.

## Estructura

```
src/db/schema.ts          modelo de datos (comentado)
src/lib/                  lógica: disponibilidad, sesiones, OTP, WhatsApp, búsquedas, conectores
src/lib/integrations/     conectores enchufables (iCal, Google Calendar; agregar Dentalink aquí)
src/app/(public)/         sitio público y reserva
src/app/panel/            panel del odontólogo / clínica
src/app/admin/            super admin
scripts/                  datos base y demo
```

## Decisiones y supuestos (fase 1)

- **Visibilidad**: un perfil aparece si está *activo* y su "pagado hasta" no venció. Sin fecha = cortesía / piloto.
- **Confirmación**: las reservas web quedan confirmadas automáticamente; cada odontólogo puede cambiarlo en su perfil para confirmar a mano.
- **Cercanía**: se calcula con fórmula de Haversine en el servidor, suficiente para el piloto. Al crecer, activar PostGIS en Supabase.
- **Mapas**: los mosaicos públicos de OpenStreetMap sirven para el piloto; con tráfico real conviene un proveedor de mosaicos (MapTiler, Google Maps).
- **Fotos**: por ahora se pega la URL de la foto; la carga de archivos a Supabase Storage queda para la siguiente iteración.
- **Precios de planes**: en 0 hasta que se definan (se editan en *Super admin › Planes*).
- **Fase 2 / 3**: pagos en línea (tabla `payments` ya existe), más conectores (`integrations`), historia clínica con odontograma colgando de `patients`/`appointments`, facturación DIAN, RIPS e inventario.
