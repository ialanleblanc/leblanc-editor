# Arquitectura

Mapa de módulos: qué expone cada paquete y de qué depende. Las decisiones
de fondo que sostienen este mapa están en `docs/DECISIONES.md` (D1–D3); este
documento es el "dónde vive qué", no el "por qué".

## Regla de dependencias

El flujo va siempre de las apps hacia `packages/`, nunca al revés. Dentro de
`packages/`, todo puede depender de `core` y de `runtime`; nada dentro de
`packages/` depende de `ui` salvo `apps/studio`, que es quien monta los
controles en pantalla. `apps/api` no depende de nada que sepa razonar sobre
el árbol del documento — solo de `ai` (prompts, esquema, saneador).

```
                        ┌─────────────┐
                        │ apps/studio │  (Vite + React, el chrome)
                        └──────┬──────┘
                 ┌─────────────┼──────────────┬─────────────┐
                 ▼             ▼              ▼             ▼
          ┌───────────┐ ┌────────────┐ ┌────────────┐ ┌──────────┐
          │ packages/ │ │ packages/  │ │ packages/  │ │ packages/│
          │ ui        │ │ blocks     │ │ ai         │ │ core     │
          └─────┬─────┘ └─────┬──────┘ └─────┬──────┘ └────┬─────┘
                 │             │              │             │
                 └─────────────┴──────┬───────┘             │
                                       ▼                     ▼
                                ┌────────────┐        ┌────────────┐
                                │ packages/  │◄───────│ packages/  │
                                │ core       │        │ runtime    │
                                └────────────┘        └────────────┘

          ┌────────────┐
          │ apps/api   │──────► packages/ai  (prompts, esquema Zod, saneador)
          └────────────┘         (única dependencia de workspace del worker)
```

Flujo de datos en edición (sin apps/api de por medio):

```
HTML importado
     │  parser/htmlToDocument
     ▼
EditorDocument (árbol normalizado, packages/core/document)
     │  ejecuta Command ─────────────► historial (undo/redo, pila de comandos)
     ▼
EditorDocument nuevo + targetIds
     │  renderer/ reproyecta solo targetIds
     ▼
iframe (proyección visual — nunca la fuente de verdad)
     │  serializer/documentToHtml({ forExport: true })
     ▼
HTML limpio + runtime de animaciones inyectado (packages/runtime)
```

## Paquetes

### `packages/core`
Sin dependencias de workspace. Sin React. Es lo único que asume DOM del
navegador, y solo dentro de `renderer/` (recibe el `document` del iframe en
tiempo de ejecución; no lo importa a nivel de módulo).

- `document/` — tipos `EditorDocument`, `Node` (D1), `TokenSet`,
  `schemaVersion`.
- `parser/` — `htmlToDocument(html): EditorDocument`.
- `serializer/` — `documentToHtml(doc, { forExport }): string`.
- `commands/` — interfaz `Command` (D2), comandos base (`setText`,
  `setAttribute`, `setStyle`, `insertNode`, `removeNode`, `moveNode`,
  `replaceSubtree`), pila de historial con coalescing.
- `renderer/` — proyección incremental del documento al iframe;
  `data-node="<id>"` en cada elemento proyectado.
- `selection/` — hit-testing sobre el iframe, cálculo de rectángulos para
  overlays (el núcleo calcula coordenadas, no dibuja nada).
- `tokens/` — lectura/escritura de `TokenSet` sobre el bloque `:root`.
- `migrations/` — una migración por cambio de `schemaVersion`, encadenadas.

### `packages/runtime`
Sin dependencias de workspace. CSS y JS de animaciones que se exportan
**con** la página del cliente (equivalente a `MOTION_CSS`/`MOTION_JS` del
prototipo, pero como artefacto versionado del repo, no un string embebido).
Lo consume `core/serializer` al exportar y `apps/studio` para la vista
previa en vivo.

### `packages/blocks`
Depende de `core` (tipos `Node`, factory). Cada bloque es
`{ id, nombre, descripción, categoría, icono, tags, build(ctx): Node[] }`,
registrado en un `blockRegistry`. Ningún bloque escribe un color fijo — todos
usan `var(--c-*)` / `var(--f-*)` / `var(--r)` / `var(--wrap)`.

### `packages/ui`
Depende de `core` (tipos) y de React como *peer dependency*. Controles de
panel reutilizables (color, rango, selector, texto, segmentado, área de
texto) y el registro del inspector (reglas por predicado que deciden qué
grupos de controles se muestran según el nodo seleccionado). Sin lógica de
negocio — cada control declara cómo lee y cómo escribe, `apps/studio` los
monta y les pasa el documento/comando.

### `packages/ai`
Depende de `core` (forma de `Node`/`AIPatch`) y de Zod. No depende de
`apps/api` — es al revés.

- `prompts/v1/*.md` — prompts del sistema como archivos versionados, no
  strings escondidas en código.
- `schema.ts` — esquema Zod de la respuesta `{ css, js, html, nota }`.
- `sanitize/` — el CSS se parsea (no regex) y se reescribe acotado a
  `[data-node="<id>"]` o al prefijo `.ai-`; el JS se rechaza si contiene
  `fetch` a dominios externos, `eval`, o inyección de `<script src>`.
- `actions/` — registro de acciones de IA (generar sección, animar
  elemento, reescribir copy, ajustar paleta): añadir una es registrar un
  objeto, no tocar un `switch`.

### `apps/studio`
Depende de `core`, `blocks`, `ui`, `ai` (tipos, esquemas y el registro de
acciones para armar el modal "Pídeselo a Claude" — nunca la API key ni el
saneador, eso vive solo en el worker). React pinta y despacha comandos;
nunca contiene lógica de negocio ni muta el DOM del iframe fuera de
`core/renderer`.

### `apps/api`
Hono sobre Cloudflare Workers. Depende de `packages/ai`. `POST /ai/generate`
recibe el prompt, llama a Anthropic con la key del entorno del worker (nunca
en el cliente), valida la respuesta con el esquema de `ai/schema.ts`,
reintenta una vez si Zod falla, sanea con `ai/sanitize/` y devuelve en
streaming. Rate limiting por sesión y log estructurado de prompt/modelo/
tokens/latencia.

## Exportadores (detalle a partir de M7)

`exporterRegistry` con la misma idea que los demás registros: añadir un
exportador es registrar `{ id, nombre, export(doc): ExportResult }`, sin
tocar el núcleo. Esta sección se completa con el ejemplo concreto de
"un exportador nuevo en menos de 100 líneas" cuando se implemente M7.
