# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/),
versionado con [Changesets](https://github.com/changesets/changesets).

## [Sin publicar]

### Corregido

- `packages/core`: el lienzo ya no deja invisible el contenido de landings
  importadas con animaciones de entrada por scroll (`opacity:0`/`transform`
  reveladas por un `IntersectionObserver` que nunca corre en modo edición).
  `renderer/neutralizeMotion.ts` fuerza a visible, solo en el DOM vivo del
  iframe, los elementos ocultos que además declaran un mecanismo de
  revelado (`transition`/`animation`/`animation-fill-mode` sobre
  `opacity`/`transform`/`visibility`) — un `opacity:0` puesto a mano sin ese
  mecanismo (p. ej. desde el control "Opacidad" del panel Estilo) se deja
  intacto, y el atributo de escape `data-le-keep-hidden` fuerza a
  mantenerlo oculto igualmente. No toca `doc` ni el HTML exportado.

### Añadido

- `packages/core`: el lienzo vivo (M2) — `renderer/` (proyección
  incremental al iframe con `data-node`, sin re-render completo),
  `commands/` (`setText`, `setAttribute`, `setStyle`, `insertNode`,
  `removeNode`, `moveNode`, `replaceSubtree` sobre `document/tree.ts`, más
  `createHistory` con coalescing) y `selection/` (`hitTest`/`getRect`).
  `serializer/documentToHtml` ahora reutiliza `serializer/buildDom.ts`
  (sin cambios de comportamiento, mismos tests de M1 en verde).
- `packages/core`: modelo de documento (`document/`), parser HTML→árbol
  (`parser/`), serializador árbol→HTML (`serializer/`) y lectura/escritura
  de tokens de marca (`tokens/`), según D1-D7. Round-trip probado contra 6
  fixtures de `reference/fixtures/` comparando árboles normalizados, sin
  UI ni React todavía (M1).
- `docs/DECISIONES.md`: D4 (lista blanca ampliada), D5 (edición de texto
  enriquecido), D6 (`aiPatches`/`assets` en el documento, con referencia
  `asset:{id}` en vez de bytes duplicados), D7 (atributos de `<body>` y
  `<style>` propio de la página en `headExtras`).
- `docs/DECISIONES.md`: D1 (modelo de documento y árbol de nodos), D2
  (comandos, historial y renderer incremental), D3 (round-trip de HTML sin
  pérdida).
- `docs/ARQUITECTURA.md`: mapa de módulos, regla de dependencias y diagrama
  de flujo de datos.
- `docs/ROADMAP.md`: hitos M0–M8 con su Definition of Done.
- `docs/BACKLOG.md`: registro de trabajo detectado fuera de alcance del
  hito en curso.
- Scaffold inicial del monorepo: pnpm workspaces, TypeScript estricto
  compartido, Vite, Vitest, Playwright, ESLint + Prettier, GitHub Actions
  (typecheck + test + build) y Changesets. Paquetes vacíos
  (`packages/core`, `packages/runtime`, `packages/blocks`, `packages/ui`,
  `packages/ai`) y apps mínimas (`apps/studio` con un placeholder de Vite +
  React, `apps/api` con un `GET /health` en Hono sobre Cloudflare Workers).
