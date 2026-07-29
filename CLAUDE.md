# Leblanc Editor

Editor visual tipo Elementor para páginas HTML generadas con IA. Se importa un HTML,
se edita visualmente (copy, imágenes, colores, secciones, animaciones) y se exporta
HTML limpio. Incluye un asistente "Pídeselo a Claude" que genera CSS/JS/HTML acotado.

**Quién lo usa:** Leblanc (agencia solo-operador) para entregar páginas a clientes, y
más adelante los propios clientes para editar su página sin tocar código.

---

## Cómo trabajar en este repo

- **Planea antes de escribir.** Para cualquier tarea que toque más de un archivo, primero
  presenta el plan y espera aprobación. No empieces a codear en la misma respuesta.
- **Un hito a la vez.** Ver `docs/ROADMAP.md`. No adelantes trabajo de hitos futuros
  "porque ya que estamos". Si detectas algo fuera de alcance, anótalo en `docs/BACKLOG.md`.
- **Nada de dependencias nuevas sin preguntar.** Este proyecto tiene que poder mantenerse
  una persona sola. Si una librería resuelve algo en 40 líneas propias, se escriben las 40 líneas.
- **Tests antes de dar por cerrado un hito.** Cada hito tiene su Definition of Done.
- **Commits pequeños en español**, formato `tipo(alcance): descripción`
  (`feat(core): comando de inserción de nodo`).
- Al terminar un hito: actualiza `docs/ROADMAP.md` marcándolo y añade una entrada en `CHANGELOG.md`.

## Lo que NO se hace

- No introducir un framework de estado global "por si acaso". El estado del editor vive en `@leblanc/core`.
- No poner lógica de negocio en componentes de React. React solo pinta y despacha comandos.
- No mutar el DOM del iframe fuera de `@leblanc/core/renderer`.
- No meter la API key de Anthropic en el cliente. Nunca. Va en `apps/api`.
- No sobre-abstraer: si algo tiene una sola implementación, no lleva interfaz todavía.

---

## Stack

- **pnpm workspaces** (monorepo), **TypeScript estricto**, **Vite**
- **React 18** solo para el chrome del editor (paneles, barras, modales)
- **Zustand** para el estado de la UI del editor (selección, panel activo, modales)
- **Zod** para validar todo lo que devuelve el modelo
- **Vitest** (unitarios) + **Playwright** (canvas e interacción)
- **Hono sobre Cloudflare Workers** para la API
- **Changesets** para versionar los paquetes

## Estructura

```
apps/
  studio/        App del editor (Vite + React). Solo composición y UI.
  api/           Worker: proxy a Anthropic, validación, guardado de documentos.
packages/
  core/          Motor. Sin React, sin DOM del navegador salvo el renderer.
                 document/ (modelo), commands/ (undo/redo), renderer/ (tree→iframe),
                 parser/ (html→tree), serializer/ (tree→html), selection/, tokens/
  blocks/        Biblioteca de secciones y widgets. Datos + factory, no UI.
  ui/            Controles de panel reutilizables (color, rango, selector, etc.)
  ai/            Prompts versionados, esquemas Zod, sanitizador, cliente.
  runtime/       CSS/JS de animaciones que se exporta CON la página del cliente.
e2e/             Playwright
docs/            ARQUITECTURA.md, ROADMAP.md, BACKLOG.md, DECISIONES.md
reference/       prototipo.html — prototipo de una sola página. Es la referencia
                 funcional y visual. No es código a copiar, es el objetivo a igualar.
```

## Comandos

```bash
pnpm dev            # studio en :5173 + api en :8787
pnpm test           # vitest
pnpm test:e2e       # playwright
pnpm typecheck      # tsc --noEmit en todo el workspace
pnpm build          # build de todos los paquetes
pnpm changeset      # registrar un cambio para el release
```

---

## Reglas del núcleo (las importantes)

**1. El árbol es la fuente de verdad, no el DOM.**
`EditorDocument` contiene un árbol normalizado de nodos. El iframe es una proyección.
Toda mutación pasa por un `Command`. Nunca se lee el DOM para saber qué contiene el documento.

**2. Todo cambio es un comando reversible.**
```ts
interface Command {
  label: string;               // aparece en el historial: "Duplicar sección"
  apply(doc: EditorDocument): EditorDocument;
  invert(doc: EditorDocument): Command;   // el comando que lo deshace
}
```
Nada de snapshots de `innerHTML`. El historial es una pila de comandos.

**3. Los nodos desconocidos se preservan.**
Si el parser encuentra HTML que no entiende, lo guarda como nodo `raw` con su marcado
intacto. Importar y exportar debe ser **round-trip sin pérdida**. Hay un test que lo prueba
contra los HTML de `reference/fixtures/`.

**4. Extender = registrar, no editar.**
Bloques, controles del inspector, acciones de IA y exportadores viven en registros.
Añadir una sección nueva no debe tocar ni un archivo del núcleo.

**5. El documento tiene versión.**
`{ schemaVersion: 3, ... }`. Los cambios de forma del documento llevan una migración en
`packages/core/migrations/`. Al cargar se migra en cadena hasta la versión actual.
Nunca se rompe un documento guardado de un cliente.

**6. La marca son tokens, no colores sueltos.**
Los bloques usan `var(--c-primary)`, `var(--f-head)`, `var(--r)`, etc. Un bloque que
escriba un hex fijo es un bug.

**7. Todo lo que genera la IA se valida y se sanea.**
Respuesta → Zod → sanitizador → `AIPatch` guardado en el documento (revertible).
El CSS generado se acota siempre a `[data-node="<id>"]` o a clases con prefijo `.ai-`.
El JS generado corre en el iframe de preview con CSP; nada de `<script src>` externo.

---

## Contexto del negocio (importa para las decisiones de producto)

- El editor debe poder **embeberse** en el sitio de un cliente más adelante
  (web component + SDK), así que el núcleo no puede asumir que existe el chrome del studio.
- Los documentos de cliente son pequeños y se guardan como JSON. Un cliente = un documento
  + sus tokens. El editor se actualiza sin tocar los documentos.
- Español neutro en toda la UI y en los textos de los bloques. Sin anglicismos innecesarios.
