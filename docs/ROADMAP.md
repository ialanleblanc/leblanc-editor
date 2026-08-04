# Roadmap

Un hito a la vez (regla de `CLAUDE.md`). Cada hito es una sesión de Claude
Code en modo plan, termina con su Definition of Done en verde y un commit.
El detalle de cada prompt vive en `PROMPTS.md`; aquí solo el resumen y el
estado.

---

## M0 — Arranque

**Objetivo:** decidir la arquitectura antes de escribir el motor, y dejar un
scaffold que compile, teste y buildee en verde.

**Entregables:**

- [x] Análisis funcional de `reference/prototipo.html` (alcance de producto v1).
- [x] `docs/DECISIONES.md` — D1 (modelo de documento y árbol de nodos), D2
      (comandos/historial/renderer), D3 (round-trip de HTML sin pérdida).
- [x] `docs/ARQUITECTURA.md` — mapa de módulos y diagrama de flujo de datos.
- [x] `docs/ROADMAP.md`, `docs/BACKLOG.md`, `CHANGELOG.md`.
- [x] Scaffold del monorepo: pnpm workspaces, tsconfig estricto compartido,
      Vite, Vitest, Playwright, ESLint + Prettier, GitHub Actions
      (typecheck + test + build), Changesets, paquetes vacíos.

**Definition of Done:** `pnpm typecheck`, `pnpm test` y `pnpm build` en verde
sobre el scaffold vacío. Sin lógica del editor todavía.

---

## M1 — Modelo de documento

**Objetivo:** el modelo de documento y el round-trip HTML, en `packages/core`.

**Entregables:**

- [x] `document/` — tipos `EditorDocument`, `Node`, `TokenSet`,
      `schemaVersion`, `AIPatch`/`Asset` (D6), `body` (D7).
- [x] `parser/` — `htmlToDocument(html)`: HTML arbitrario a árbol
      normalizado (lista blanca D1+D4); lo que no encaje se conserva como
      nodo `raw` intacto. `parseInlineFragment(html)` (D5), primitivo para
      el `setText` de M2.
- [x] `serializer/` — `documentToHtml(doc, { forExport })`: árbol a HTML,
      con resolución de referencias `asset:{id}` (D6). `forExport` queda
      como opción documentada; la inyección del runtime de animaciones se
      deja para el exportador de M7 (ver D1-D7 en `docs/DECISIONES.md`).
- [x] `tokens/` — lectura y escritura de los tokens de marca sobre `:root`.

**Definition of Done:**

- [x] Tests de round-trip contra `reference/fixtures/` (6 fixtures: el
      HTML del prototipo, una landing con `<details>`/`<table>`, una con
      SVG inline, una con comentarios y `<script>`, y las dos de D7 —
      atributos de `<body>` y `<style>` propio de la página), comparando
      árboles normalizados, no strings.
- [x] Cobertura de `packages/core` > 85% (branches 90.76%, statements
      99.31%, funcs 100%, lines 99.23%).
- [x] `pnpm typecheck`, `pnpm test` y `pnpm build` en verde. Sin React en
      este hito.

---

## M2 — Renderer, selección y comandos

**Objetivo:** el lienzo vivo.

**Entregables:**

- [x] `renderer/` — `createRenderer(iframeDoc)`: `mount` proyecta el
      documento completo; `update(doc, targetIds)` reconcilia solo esos
      ids (reconstruye/inserta/borra su subárbol, nunca recorre el
      documento entero). `data-node="<id>"` en cada elemento proyectado,
      vía el `onElement` de `serializer/buildDom.ts` (compartido con
      `documentToHtml`, sin duplicar la construcción de DOM).
- [x] `commands/` — interfaz `Command` de `CLAUDE.md` + comandos base
      (`setText`, `setAttribute`, `setStyle`, `insertNode`, `removeNode`,
      `moveNode`, `replaceSubtree`) sobre `document/tree.ts`. Historial
      (`createHistory`) como pila de comandos con coalescing (420 ms) por
      `coalesceKey`.
- [x] `selection/` — `nearestNodeId`/`hitTest`/`getRect`: hit-testing y
      cálculo de rectángulos en coordenadas locales al iframe (el núcleo
      calcula, no dibuja nada).

**Definition of Done:**

- [x] Todo comando aplicado y luego invertido devuelve el documento
      exactamente al estado previo (semilla fija sobre documentos y
      secuencias de comandos generados, sin dependencia nueva de
      property-testing — ver la nota en el propio test).
- [x] Test de rendimiento: documento de ~950 nodos, 100 comandos
      seguidos, sin re-render completo — 100 elementos reconstruidos en
      ~14ms (medido y dejado en
      `packages/core/src/renderer/performance.test.ts`).
- [x] `pnpm typecheck`, `pnpm test` y `pnpm build` en verde. Cobertura de
      `packages/core` sigue > 85% (branches 89.01%, statements 96.73%,
      funcs 98.92%, lines 99.06%).
- `pnpm typecheck` y `pnpm test` en verde.

---

## M3 — Studio, inspector y tokens

**Objetivo:** la app del editor con la interfaz del prototipo.

**Entregables:**

- Chrome completo en `apps/studio`: barra superior, paneles izquierdo y
  derecho, lienzo, overlays de selección con barra de acciones flotante,
  atajos de teclado, toasts, modales.
- `packages/ui/registry` — controles de panel (color, rango, selector,
  texto, segmentado, área de texto), cada uno declara cómo lee y escribe.
- Registro del inspector: reglas por predicado que deciden qué grupos de
  controles se muestran según el nodo seleccionado.
- Panel de marca conectado a `core/tokens`.

**Definition of Done:**

- Test e2e de Playwright: cargar la demo, seleccionar un título, cambiar
  texto y color, deshacer dos veces, verificar que el documento volvió al
  estado inicial.
- Sin lógica de negocio dentro de componentes React.
- Calidad visual a la altura del prototipo (chrome oscuro, filetes de 1px,
  etiquetas mono en versalitas, acento violeta, ámbar solo para IA).

---

## M4 — Bloques y arrastrar y soltar

**Objetivo:** biblioteca de bloques con drag & drop.

**Entregables:**

- `packages/blocks` — cada bloque `{ id, nombre, descripción, categoría,
icono, tags, build(ctx): Node[] }`, registrado en `blockRegistry`. Porta
  las 12 secciones y los 8 widgets del prototipo, todos con tokens (ningún
  color fijo).
- Arrastrar desde el panel al lienzo con indicador de punto de inserción en
  vivo. Reordenar nodos existentes arrastrándolos. Todo vía comandos,
  deshacible.
- Buscador de bloques por nombre y tags.

**Definition of Done:**

- Test e2e: arrastrar "Precios" entre dos secciones existentes, verificar
  posición en el documento; deshacer y verificar que desapareció.
- Test que recorre todos los bloques registrados y falla si alguno contiene
  un color hexadecimal fuera de una variable.

---

## M5 — La capa de IA

**Objetivo:** "Pídeselo a Claude", en serio.

**Entregables:**

- `apps/api` (Hono/Cloudflare Workers): `POST /ai/generate`, key de Anthropic
  solo en el worker, rate limiting por sesión, límite de tamaño de petición,
  log estructurado (prompt, modelo, tokens, latencia), respuesta en streaming.
- `packages/ai`: prompts versionados como archivos (`prompts/v1/*.md`);
  esquema Zod `{ css, js, html, nota }` con un reintento si falla la
  validación; sanitizador de CSS (parseado, no regex) acotado a
  `[data-node="<id>"]` o prefijo `.ai-`; JS rechazado si contiene `fetch`
  externo, `eval` o inyección de `<script src>`. `AIPatch` guardado en el
  documento, revertible y desactivable individualmente. Registro de acciones
  de IA (generar sección, animar elemento, reescribir copy, ajustar paleta).

**Definition of Done:**

- Tests del sanitizador con casos hostiles (CSS que escapa el scope, JS con
  fetch externo, HTML con `onerror`).
- Test del worker con la API mockeada, incluyendo el camino de reintento.
- Modo sin conexión: si la API no responde, el editor sigue funcionando
  entero y el widget lo dice con claridad.

---

## M6 — Persistencia, versiones y migraciones

**Objetivo:** que los documentos de clientes sobrevivan a las actualizaciones
del editor.

**Entregables:**

- Guardado del documento como JSON (local primero, con adaptador de
  almacenamiento para cambiar a R2/D1 sin tocar el núcleo — ver
  `docs/BACKLOG.md`).
- Autoguardado con debounce e indicador de estado en la barra superior.
- Historial de versiones: instantáneas nombradas, restaurar una anterior.
- `migrations/` — una migración por cambio de `schemaVersion`, encadenadas
  al cargar.

**Definition of Done:**

- Fixtures de documentos en cada versión histórica; test que los abre todos
  y verifica que migran sin pérdida.
- Test que compara el schema actual contra un snapshot y falla si cambió sin
  su migración correspondiente.

---

## M7 — Exportadores

**Objetivo:** registro de exportadores.

**Entregables:**

- `exporterRegistry`, misma idea que los demás registros.
- Exportador `html-estatico`: un solo archivo, CSS crítico en línea, runtime
  de animaciones incrustado, imágenes en base64 o referenciadas según opción.
- Exportador `carpeta`: `index.html` + `assets/` + `styles.css`, listo para
  Netlify.
- `docs/ARQUITECTURA.md` documenta cómo escribir un exportador nuevo en
  menos de 100 líneas (con el ejemplo concreto ya implementado).

**Definition of Done:**

- Test: la página exportada abierta en Playwright dispara animaciones al
  hacer scroll y no tiene errores de consola.
- Test de accesibilidad básico con axe sobre la página exportada.

---

## M8 — Editor embebible

**Objetivo:** que el cliente pueda editar su propia página.

**Entregables:**

- Web component `<leblanc-editor>` + SDK mínimo: cargar documento, escuchar
  cambios, guardar.
- Modo restringido: qué puede tocar el cliente (texto, imágenes, ciertos
  tokens) y qué queda bloqueado, definido por documento, no por código.
- Build separado del studio, con tamaño de bundle medido en CI.

**Definition of Done:**

- Página de ejemplo en `e2e/fixtures` que embebe el componente y pasa un
  test de flujo completo: cargar, editar un texto, guardar, recargar,
  verificar persistencia.
- El bundle embebible pesa menos de 200KB comprimido; CI falla si crece más
  de 10%.
