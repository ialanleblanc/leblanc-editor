# Backlog

Cosas detectadas al trabajar en un hito que no son de ese hito ("Si detectas
algo fuera de alcance, anótalo en `docs/BACKLOG.md`", `CLAUDE.md`). No es un
plan — es una lista de recordatorios para cuando llegue el hito que
corresponda. Se añade al final; al resolverse, se tacha con la fecha y el
hito donde se resolvió, no se borra la entrada.

---

- **Elegir tecnología del adaptador de almacenamiento (R2 vs D1 vs otra).**
  Surgió en M0 al describir M6 en `docs/ARQUITECTURA.md` y `docs/ROADMAP.md`:
  ahí solo se define que existe un adaptador de almacenamiento para no atar
  el núcleo a un backend concreto. La elección concreta es de M6.
  _(2026-07-30, M0)_

- **`test:e2e` de Playwright no está enganchado a CI.** El scaffold de M0 lo
  deja como verificación manual porque hasta M3 no hay UI real que probar
  (el smoke test actual solo comprueba que el placeholder de `apps/studio`
  carga). Añadir el job de CI cuando M3 tenga el chrome del editor.
  _(2026-07-30, M0)_

- **`apps/api` no tiene secrets ni rate limiting todavía.** El worker de M0
  solo expone `GET /health` para probar el despliegue de Hono sobre
  Cloudflare Workers. La `ANTHROPIC_API_KEY`, el rate limiting por sesión y
  el log estructurado son de M5.
  _(2026-07-30, M0)_

- **Presupuesto de bundle del embebible (<200KB comprimido) sin medir en
  CI.** Es un entregable explícito de M8; no aplica hasta que exista el
  build separado del web component.
  _(2026-07-30, M0)_

- **`packages/*` se consumen como fuente TypeScript, sin paso de build.**
  Vite, Vitest y Wrangler resuelven los `.ts` de los paquetes de workspace
  directamente. El día que se necesite publicar alguno fuera del monorepo
  (o medir su tamaño para M8) hace falta decidir una herramienta de build
  (`tsup` u otra) — no antes, para no sobre-abstraer.
  _(2026-07-30, M0)_

- **`Asset.data` pasa de base64 inline a URL externa cuando M6 elija el
  adaptador de almacenamiento (R2/D1/otra).** D6 (`docs/DECISIONES.md`)
  fija `Asset.data` como data URL base64 para no depender de
  infraestructura que todavía no existe; el tipo no cambia (`data` sigue
  siendo `string`, válido como `src` en ambos casos), solo qué produce el
  flujo de subida. Revisar en M6 junto con la elección de almacenamiento.
  _(2026-08-01, M1)_
