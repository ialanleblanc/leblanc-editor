# Decisiones de arquitectura

Documento vivo. Cada entrada nueva va al final, nunca se reescribe una
decisión ya tomada — si cambia, se añade una entrada que la reemplaza y se
enlaza a la anterior. Esto es lo que más cuesta corregir en producción; el
código se puede reescribir un martes cualquiera, esto no.

---

## D1 — Forma del modelo de documento y del árbol de nodos

**Fecha:** M0 · **Estado:** vigente

### Decisión

`EditorDocument` normaliza el contenido de `<body>` en un árbol de nodos con
`id` estable. El resto del documento se trata así:

```ts
interface EditorDocument {
  schemaVersion: number;
  meta: { title: string; lang: string };
  tokens: TokenSet;          // ver packages/core/tokens
  headExtras: RawHeadEntry[]; // <link>, <meta>, <script> de <head> que no
                               // sean los tokens/estilos propios del editor
  root: Node[];               // hijos directos de <body>, en orden
}

type NodeId = string;

type Node = ElementNode | TextNode | RawNode | CommentNode;

interface ElementNode {
  type: 'element';
  id: NodeId;
  tag: string;                       // de la lista blanca, ver abajo
  attrs: Record<string, string>;     // crudo, salvo `style`
  style: [string, string][];         // declaraciones CSS en orden de aparición
  children: Node[];
}

interface TextNode { type: 'text'; id: NodeId; value: string }
interface RawNode   { type: 'raw';  id: NodeId; html: string }     // outerHTML intacto
interface CommentNode { type: 'comment'; id: NodeId; value: string }

interface RawHeadEntry { id: NodeId; html: string }
```

Solo una lista corta de etiquetas se modela como `ElementNode`:
`section`, `div`, `header`, `nav`, `footer`, `main`, `article`, `aside`,
`h1`–`h6`, `p`, `span`, `a`, `img`, `ul`, `ol`, `li`, `button`. Cualquier
etiqueta fuera de esa lista (`table`, `details`, `svg`, `form`, `video`,
`iframe`, un `script`/`style` en mitad del body, etc.) se conserva íntegra
como `RawNode.html` con su propio `id`: se puede seleccionar, mover y
borrar como cualquier nodo, pero no ofrece controles visuales de estilo o
contenido — solo el editor de HTML crudo del panel Avanzado (regla del
núcleo #3 de `CLAUDE.md`).

`style` se guarda como lista ordenada de pares en vez de string crudo
porque los comandos (`setStyle`) necesitan leer y escribir una propiedad a
la vez sin depender de parsear el string cada vez; se serializa uniendo con
`;` al exportar.

### Alternativas descartadas

- **Modelar cada etiqueta HTML con su propio esquema tipado** (incluyendo
  `table`, `form`, `svg`...). Descartada: la mayoría de esas etiquetas el
  editor nunca necesita ofrecer controles visuales para ellas; construir y
  mantener un esquema por etiqueta es sobre-abstracción antes de que haga
  falta (regla #7 de `CLAUDE.md` — nada de interfaces para una sola
  implementación, y aquí serían decenas para casos que caen a `raw` en la
  práctica).
- **Adoptar un AST HTML existente** (`hast`, el árbol de `parse5`) como
  forma directa de `EditorDocument`. Descartada: añade una dependencia no
  pedida (regla "nada de dependencias nuevas sin preguntar"), no trae ids
  estables entre ediciones ni la semántica de comandos/undo que necesitamos
  — de todas formas habría que envolverlo con nuestra propia capa, así que
  no ahorra el trabajo que se supone que evita.

---

## D2 — Comandos, historial y renderer sin re-renderizar todo

**Fecha:** M0 · **Estado:** vigente

### Decisión

Se respeta tal cual la interfaz `Command` de `CLAUDE.md` y se extiende (no
se reemplaza) con un campo adicional:

```ts
interface Command {
  label: string;
  apply(doc: EditorDocument): EditorDocument;
  invert(doc: EditorDocument): Command;
  readonly targetIds: NodeId[];   // qué nodos toca estructuralmente
  readonly coalesceKey?: string;  // p.ej. `setText:${nodeId}`
}
```

El historial es una pila de comandos, no de snapshots:
`{ undoStack: Command[]; redoStack: Command[] }`. Ejecutar un comando lo
apila en `undoStack` y vacía `redoStack` (salvo cuando el propio undo/redo
está reproduciendo comandos). El renderer se suscribe al resultado de cada
`apply` y recibe `(doc, targetIds)`: solo reproyecta esos nodos al iframe
(y su nodo padre si el cambio es estructural — insertar, borrar, mover),
nunca recorre el árbol completo para averiguar qué cambió.

**Coalescing:** cuando un comando declara `coalesceKey` y el tope de
`undoStack` tiene el mismo `coalesceKey` dentro de una ventana corta
(orden de cientos de ms, como el debounce de 420ms del prototipo pero a
nivel de comando en vez de documento entero), el historial no apila una
entrada nueva: sustituye la entrada superior por el comando combinado,
conservando el `invert` original (el que vuelve al estado anterior a la
ráfaga completa). Así, escribir texto seguido o arrastrar un slider genera
una sola entrada de deshacer, no una por tecla.

### Alternativas descartadas

- **Diffear el árbol completo (antes vs. después) en cada comando** para
  que el renderer sepa qué cambió. Descartada: trabajo redundante — el
  comando ya sabe exactamente qué nodos toca al construirse; diffear un
  árbol de 500+ nodos en cada operación no aguanta el objetivo de
  rendimiento de M2 (100 comandos seguidos sin re-render completo).
- **Historial por snapshots del documento** (clonar el árbol completo, o
  peor, el `innerHTML`, en cada paso). Descartada: es exactamente el
  patrón del prototipo (`reference/prototipo.html`) que `docs/ARRANQUE.md`
  identifica como desechable — no escala y no permite razonar sobre "qué
  cambió" para renderizar de forma incremental.

---

## D3 — Round-trip de HTML arbitrario sin pérdida

**Fecha:** M0 · **Estado:** vigente

### Decisión

El parser usa un parser HTML real y estándar — `DOMParser` en navegador,
o el DOM de `jsdom` en el entorno de test de Vitest (que de todas formas
hace falta como entorno de pruebas para `renderer/`, así que no es una
dependencia nueva de parsing, es reutilizar la que ya hace falta para DOM
en Node) — y camina el DOM resultante aplicando la lista blanca de D1:
lo reconocido se normaliza a `ElementNode`/`TextNode`/`CommentNode`, lo
demás se envuelve como `RawNode` con su `outerHTML` intacto, byte a byte.

El test de round-trip **no compara strings**: parsea el fixture original a
árbol, lo serializa, vuelve a parsear el HTML resultante a un segundo
árbol, y compara los dos árboles normalizados entre sí (excluyendo `id`,
que no es determinista). Esto es literalmente lo que pide PROMPT 1 —
"compara árboles normalizados, no strings" — y evita falsos negativos por
diferencias de formato que no cambian el significado (orden de atributos,
auto-cierre de etiquetas, espacios entre nodos).

### Alternativas descartadas

- **Reescritura de HTML por expresiones regulares** (buscar/reemplazar
  etiquetas o atributos con regex en vez de un parser real). Descartada:
  frágil ante marcado anidado, atributos con comillas mixtas o HTML
  ligeramente malformado — exactamente el motivo por el que `CLAUDE.md`
  ya prohíbe este enfoque para el saneador de CSS de la IA ("parsea el
  CSS, no uses expresiones regulares"); el mismo argumento aplica a HTML
  con más razón todavía.
- **Exigir round-trip byte-idéntico** (el HTML exportado debe ser
  carácter por carácter igual al importado). Descartada: imposible de
  garantizar en general — el orden de atributos, la normalización de
  espacios en blanco y el auto-cierre de etiquetas varían legítimamente
  entre parseo y serialización sin que el documento cambie de
  significado. PROMPT 1 pide equivalencia semántica, no textual.
