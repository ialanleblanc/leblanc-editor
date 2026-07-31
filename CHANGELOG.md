# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/),
versionado con [Changesets](https://github.com/changesets/changesets).

## [Sin publicar]

### Añadido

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
