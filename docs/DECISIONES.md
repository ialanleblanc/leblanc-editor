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

---

## D4 — Ampliar la lista blanca de elementos de D1

**Fecha:** M1 · **Estado:** vigente

### Decisión

Además de la lista de D1 (`section, div, header, nav, footer, main,
article, aside, h1-h6, p, span, a, img, ul, ol, li, button`), se modelan
como `ElementNode`:

- `details`, `summary` — usados por la sección "Preguntas" del prototipo.
- `input`, `textarea`, `select`, `option`, `label`, `form` — usados por la
  sección "Formulario". El prototipo escribe ese formulario con `div`s
  sueltos, pero una landing real importada trae un `<form>` de verdad: si
  `form` cae a `RawNode` arrastra consigo todos los `input`/`textarea`/
  `select` de adentro, y dejan de ser editables aunque estén en la lista
  blanca. El formulario de contacto es de lo primero que un cliente
  cambia. `label`/`select`/`option` viven dentro de `form`, mismo
  problema si se dejan fuera.
- `hr` — usado por el widget "Separador".
- `iframe` — usado por el widget "Video" (embed de YouTube).
- `figure`, `figcaption` — no están en el prototipo, pero son el marcado
  real de "imagen con pie de foto" para las categorías "Imagen"/
  "Galería"/"Texto e imagen": si `figure` cae a raw, el `<img>` de adentro
  (aunque esté en la lista) se vuelve inalcanzable. Mismo problema que
  `form`, aplicado a imagen en vez de formulario.
- `blockquote`, `cite` — el marcado semántico real de una cita para la
  categoría "Testimonio" (el prototipo usa `<p>` a propósito, pero una
  landing importada casi siempre trae `blockquote`).
- `picture`, `source` — la forma moderna de imagen responsiva; arrastra el
  `<img>` de adentro exactamente igual que `figure`.
- `strong`, `em`, `b`, `i`, `br`, `small` — no aparecen en `SECTIONS`/
  `WIDGETS` del prototipo (que es deliberadamente texto plano), pero son
  las etiquetas inline mínimas que cualquier HTML generado por IA o
  importado va a traer dentro de un párrafo o titular. Sin ellas en la
  lista blanca, D5 (texto enriquecido) no tendría nada que editar: caerían
  a `RawNode` y dejarían de ser seleccionables/individualmente editables.

**Justificación contra el inventario real:** recorrí `SECTIONS` y
`WIDGETS` en `reference/prototipo.html` (líneas 1287-1368). Etiquetas que
generan: `section, div, h1, h2, h3, p, a, img, span, details, summary,
input, textarea, hr, iframe, footer`. Todas cubiertas por D1 más esta
ampliación. Las adiciones de `form`/`label`/`select`/`option`/`figure`/
`figcaption`/`blockquote`/`cite`/`picture`/`source` no vienen del
inventario literal del prototipo (que es deliberadamente minimalista)
sino de aplicar la misma prueba — "¿esta etiqueta envuelve un elemento
que ya está en la lista blanca, de forma que caer a `RawNode` lo vuelve
inalcanzable?" — contra el HTML que una landing real o generada por IA
trae de verdad.

Ampliar la lista blanca no exige migración de documentos: cambia cómo se
interpreta HTML *al importarlo*, no la forma de `EditorDocument` (D1). Un
documento ya guardado no se ve afectado por que mañana se reconozca una
etiqueta más.

### Alternativas descartadas

- **Añadir `table`, `svg`, `video` (nativo), `script`, `style` a la lista
  blanca.** Descartada por ahora: ninguna aparece en `SECTIONS`/`WIDGETS`
  del prototipo, y son justo los casos que D1 ya asigna a `RawNode` a
  propósito (hay fixtures de M1 dedicadas a probarlo). `video` se revisó
  contra la misma prueba que `form`/`figure`/`blockquote` y se descarta:
  el widget "Video" del prototipo ya resuelve ese caso con `iframe`
  (incluido arriba), y no hay hoy un primitivo ya whitelisteado que un
  `<video>` nativo arrastre consigo. Se puede reabrir sin coste de
  migración cuando el editor ofrezca de verdad un widget de video nativo.

---

## D5 — Edición de texto enriquecido

**Fecha:** M1 · **Estado:** vigente

### Decisión

El prototipo resuelve la edición de texto con `el.textContent = valor`
(línea ~1011) y con `isTexty = el => !el.querySelector('*') && ...`
(línea 717): si el nodo tiene *cualquier* hijo-elemento, deja de ofrecer
edición en línea. Es el mismo patrón "el DOM es la fuente de verdad" que
D1/D2 ya rechazaron para el resto del editor; no se hereda aquí solo
porque es el caso de texto.

1. **No hay un tipo de dato especial para "texto con formato".** D1 ya
   modela `children: Node[]` como lista heterogénea (`TextNode` +
   `ElementNode` + ...). Un párrafo con negrita ya es representable hoy:
   `[TextNode, ElementNode(strong), TextNode]`. `setText` (comando de M2)
   no fija un string escalar: reemplaza el array `children` completo de
   un nodo "de texto" por una lista nueva de nodos inline.
2. **`isTexty` se redefine** (con la lista de D4): un nodo es editable en
   línea si es `ElementNode` y **todos** sus descendientes son o bien
   `TextNode`, o bien `ElementNode` cuyo `tag` está en el subconjunto
   inline de D4 (`strong, em, b, i, a, span, small, br`) — nunca
   contenedores de bloque (`div, section, ul, li`...). A diferencia del
   prototipo, un párrafo con un `<strong>` dentro **sigue siendo
   editable**.
3. **Serialización desde `contentEditable`:** al cerrar la edición
   (`blur`, igual que el prototipo), se lee `innerHTML` del nodo editado
   y se convierte a `Node[]` con la misma función de recorrido que usa el
   parser principal (`parser/htmlToDocument`), acotada al subconjunto
   inline — no es un segundo parser, es la función existente aplicada a
   un fragmento. `packages/core/parser` expone esta pieza reutilizable en
   M1 (`parseInlineFragment(html): Node[]`); el comando `setText` que la
   consume es de M2 (`commands/`), no de este hito.
4. **Pegar HTML dentro:** se intercepta el evento `paste` — no se deja
   que el navegador inserte el HTML de portapapeles directo en el DOM en
   vivo (eso reintroduce "el DOM es la fuente de verdad" por la puerta
   trasera). Se lee `clipboardData.getData('text/html')` si existe y se
   pasa por `parseInlineFragment`: las etiquetas fuera del subconjunto
   inline se desenvuelven a su texto (no se convierten en `RawNode` — un
   `RawNode` dentro de una frase no tiene sentido editable). Si no hay
   HTML en el portapapeles, se usa `text/plain` como un único `TextNode`.
5. Un solo `Command` por edición (al `blur`), no uno por tecla — mismo
   principio de coalescing que D2, aplicado aquí por diseño en vez de por
   ventana de tiempo: el documento no cambia hasta que se confirma la
   edición.

### Alternativas descartadas

- **Heredar `isTexty` del prototipo** (solo editable si no tiene ningún
  hijo-elemento). Descartada: es el caso más común de un editor de copy
  (negrita, enlace dentro de un párrafo) y el prototipo simplemente lo
  evita; no es una base aceptable para el producto real.
- **Un tipo `RichTextNode` separado con su propio formato (Markdown,
  Delta, etc.).** Descartada: D1 ya representa contenido mixto con
  `children: Node[]`; añadir un segundo formato para lo mismo duplica el
  modelo sin necesidad (regla de `CLAUDE.md` de no sobre-abstraer).
- **Dejar que el navegador pegue HTML tal cual en el `contentEditable`.**
  Descartada: reintroduce el DOM como fuente de verdad para ese nodo,
  exactamente lo que D1/D2 evitan en el resto del editor.

---

## D6 — `aiPatches` y `assets` en el documento

**Fecha:** M1 · **Estado:** vigente

### Decisión

Se amplía `EditorDocument` (D1) con dos campos:

```ts
interface EditorDocument {
  // ...campos de D1 sin cambios...
  aiPatches: AIPatch[];
  assets: Asset[];
}

interface AIPatch {
  id: NodeId;
  targetId: NodeId | null;   // null = parche de página completa (sección nueva)
  prompt: string;
  promptVersion: string;     // referencia a packages/ai/prompts/v{N}
  css: string;
  js: string;
  createdAt: string;         // ISO 8601
  active: boolean;           // desactivar sin perder el parche (revertible)
}

interface Asset {
  id: NodeId;
  name: string;
  mime: string;
  bytes: number;
  source: 'upload' | 'ai';
  data: string;               // ver peso, abajo
}
```

Vacíos (`[]`) por defecto — no hace falta migración porque ningún
documento real se ha guardado todavía (estamos en M1, antes de M6).

**Peso de `Asset.data` — base64 vs referencia:** el prototipo ya sube
imágenes con `FileReader.readAsDataURL` (data URL base64 inline). Antes
de M6 no existe adaptador de almacenamiento (R2/D1/etc. — ver
`docs/BACKLOG.md`), así que M1 fija `data` como data URL base64 inline,
igual que el prototipo: cero infraestructura nueva, documento
autocontenido. Costo real: unas pocas fotos web-optimizadas (~100-300KB
cada una) llevan un documento de unos KB de JSON a varios cientos de KB o
un par de MB — aceptable para el volumen de "un cliente = un documento"
mientras no haya galerías grandes. Tanto una data URL como una URL
`https://` sirven igual de bien como valor de `src`/`background-image` —
cuando M6 añada el adaptador de almacenamiento, `Asset.data` puede pasar
a contener una URL en vez de base64 sin cambiar la forma del tipo, solo
qué produce el flujo de subida. Se anota en `docs/BACKLOG.md` como
recordatorio para M6.

**Cómo referencia un nodo su `Asset`:** si `attrs.src` de un `img`
guardara la data URL completa, un mismo asset reusado (el logo en el
header y en el footer, por ejemplo) duplicaría los mismos bytes en el
JSON tantas veces como se use — el documento pesa el doble, el triple,
etc. Se decide que el nodo nunca guarda bytes: `attrs.src` (o el
atributo que corresponda) guarda una referencia estable `asset:{id}`;
`assets[]` es la única fuente de verdad de `data`. Esto sobrevive mejor
al cambio de M6 porque pasar de base64 a URL externa es editar un solo
campo (`Asset.data`) sin tocar ningún nodo del árbol, en vez de buscar y
reemplazar el atributo en cada nodo que use esa imagen. La resolución
`asset:{id}` → valor real ocurre en `serializer/documentToHtml` (M1); el
proyector del iframe (M2) hará la misma resolución para pintar en vivo.

Esto no afecta el round-trip de M1: el parser nunca crea entradas en
`assets[]` a partir de HTML importado — una URL externa o una data URL ya
presente en un `<img src>` importado se queda como string literal en
`attrs`, igual que hoy. `assets[]` solo lo llena el propio editor al
subir o generar una imagen (comandos de M2/M3/M5), algo que no ocurre
todavía en M1.

### Alternativas descartadas

- **Guardar la data URL completa directamente en `attrs.src`.**
  Descartada: duplica los mismos bytes tantas veces como se reuse el
  asset (mismo logo en header y footer), y el cambio de M6 a
  almacenamiento externo obligaría a buscar y reemplazar el atributo en
  cada nodo que lo use, en vez de editar un solo registro.
- **`assets[]` como inventario sin `data`, bytes solo en el atributo del
  nodo.** Descartada: no resuelve la duplicación (sigue siendo el nodo
  quien guarda los bytes) y quita a `assets[]` su función de fuente única
  de verdad, justo lo que hace falta para que M6 sea un cambio de un
  campo y no una migración del árbol.
- **Esperar a M5 para añadir `aiPatches`/`assets`.** Descartada: es
  exactamente la migración de schema que se quiere evitar — CLAUDE.md ya
  exige que los parches de IA vivan en el documento y sean revertibles, y
  el campo puede quedar vacío desde ahora sin costo.

---

## D7 — Dos fugas del round-trip de D1: atributos de `<body>` y `<style>` propio de la página

**Fecha:** M1 · **Estado:** vigente

### Decisión

**1. Atributos de `<body>`.** D1 no tiene dónde guardarlos. Se añade un
campo agrupado, con la misma forma que `meta`:

```ts
interface EditorDocument {
  // ...
  body: { attrs: Record<string, string>; style: [string, string][] };
  root: Node[];
}
```

Mismo tratamiento que `ElementNode.attrs`/`.style` (D1): `attrs` crudo
salvo `style`, que se guarda como lista ordenada de pares. El parser lee
`document.body.attributes`/`.style`; el serializador los vuelve a
escribir sobre la etiqueta `<body>` generada.

**2. Ambigüedad de `headExtras` sobre `<style>` propio de la página.** La
prosa de D1 dice "`<link>`, `<meta>`, `<script>` de `<head>` que no sean
los tokens/estilos propios del editor" y nunca nombra `<style>`
explícitamente — con esa redacción, un `<style>` con el CSS real de una
página generada por Claude (reset, utilidades, componentes) podría
leerse como "estilo propio del editor" y descartarse, perdiendo todo el
diseño de la página. Se aclara sin ambigüedad: `headExtras` captura
**todo** hijo de `<head>` excepto exactamente dos cosas — `<title>` (va a
`meta.title`) y el único `<style id="le-tokens">` (va a `tokens`,
reconocido por ese `id` exacto, nunca por heurística de contenido).
Cualquier otro `<style>` — con o sin `id`, sea un reset, utilidades o el
CSS completo de una página importada — es un `RawHeadEntry` más, igual
que un `<link>` o un `<script>`.

**Fixtures nuevas** (además de las 4 de D1/`PROMPTS.md`):

- `reference/fixtures/body-con-atributos.html` — `<body class="..."
  data-theme="..." style="...">` con contenido normal, para probar (1).
- `reference/fixtures/head-con-estilos-propios.html` — `<head>` con
  `<link>`, `<meta>` y un `<style>` propio de la página (reset + clases
  de utilidad + componentes, sin `id="le-tokens"`) mezclado con el
  bloque de tokens, para probar (2).

### Alternativas descartadas

- **Reconocer el bloque de tokens por heurística de contenido** (un
  `<style>` cuyo único contenido es una regla `:root{...}`), en vez de
  por `id="le-tokens"`. Descartada: una página importada puede traer
  legítimamente un `<style>` con solo `:root{...}` que no tiene nada que
  ver con los tokens del editor (variables CSS propias de la página); el
  `id` exacto no tiene ese falso positivo y es exactamente el que ya usa
  el propio prototipo.
- **Guardar los atributos de `<body>` dentro de `headExtras` o de un
  `RawNode` sintético.** Descartada: `headExtras` es para hijos de
  `<head>`, no de `<body>`, y envolver el `<body>` completo en un
  `RawNode` rompería la regla de D1 de que `root` son los hijos directos
  de `<body>` — perdería la capacidad de editar el contenido normalmente.
