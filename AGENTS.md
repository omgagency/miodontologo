<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Proyecto MiOdontólogo

- Interfaz y textos en español (Colombia). Zona horaria fija America/Bogota (UTC-5): usar `src/lib/time.ts`, nunca la hora del servidor.
- Se usa el modelo de caché clásico (sin `cacheComponents`); el layout raíz es `force-dynamic`.
- Las clases utilitarias propias (`btn-primary`, `input`, `card`…) están en `src/app/globals.css` como `@utility` (Tailwind 4 no permite `@apply` de clases de `@layer components`).
- Todo acceso del panel pasa por `panelContext()` / `actionContext()` (`src/lib/panel.ts`) para que cada odontólogo solo vea sus datos (Ley 1581).
- Cambios de modelo: editar `src/db/schema.ts` y correr `npm run db:generate`.
