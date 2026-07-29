# Prompts para Claude Code

Cómo usar este archivo: no pegues todo de golpe. Es una secuencia. Cada hito es una
sesión (o varias) de Claude Code, y termina con tests en verde y un commit.

**Preparación antes del primer prompt:**

```bash
mkdir leblanc-editor && cd leblanc-editor && git init
mkdir -p reference docs
# copia aquí el prototipo de una sola página
cp ~/Downloads/leblanc-editor.html reference/prototipo.html
# copia CLAUDE.md y este archivo a la raíz
claude
```

---

## PROMPT 0 — Arranque (usa modo plan: `shift+tab` dos veces)

```
Vas a construir Leblanc Editor desde cero en este repositorio vacío.

CONTEXTO
En reference/prototipo.html hay un prototipo funcional de una sola página, sin
dependencias: editor visual tipo Elementor con lienzo en iframe, selección de
elementos, paneles de contenido/estilo/movimiento, biblioteca de secciones,
tokens de marca, historial, importar/exportar HTML y un widget "Pídeselo a Claude"
que llama a la API de Anthropic. Léelo completo antes de responder.

Ese prototipo es la REFERENCIA funcional y visual: define qué hace el producto y
cómo se ve. NO es el código que vamos a portar. Su arquitectura es deliberadamente
desechable (el DOM del iframe es la fuente de verdad, el historial guarda innerHTML
completo, la IA pega HTML crudo). Vamos a reconstruirlo con una arquitectura que
aguante años de cambios.

En CLAUDE.md están el stack, la estructura de carpetas y las reglas del núcleo.
Léelo y respétalo.

LO QUE QUIERO EN ESTA SESIÓN
1. Un análisis del prototipo: qué funcionalidades tiene exactamente, listadas.
   Esa lista es el alcance del producto v1.
2. Tres decisiones de arquitectura escritas, cada una con alternativa descartada
   y por qué, en docs/DECISIONES.md:
   - forma exacta del modelo de documento y del árbol de nodos
   - cómo se relacionan comandos, historial y renderer sin re-renderizar todo
   - cómo se preserva HTML arbitrario en round-trip sin pérdida
3. docs/ARQUITECTURA.md: mapa de módulos, qué expone cada paquete y qué depende
   de qué. Con un diagrama en ASCII de flujo de datos.
4. docs/ROADMAP.md: los hitos M0 a M8 con su Definition of Done.
5. El scaffold del monorepo: pnpm workspaces, tsconfig estricto compartido, Vite,
   Vitest, Playwright, ESLint + Prettier, GitHub Actions (typecheck + test + build),
   y los paquetes vacíos con su package.json y un index.ts que exporta nada todavía.

NO escribas todavía nada de la lógica del editor. Solo análisis, documentos y scaffold.

Antes de empezar: hazme las preguntas que necesites. Prefiero contestar cinco
preguntas ahora que corregir la arquitectura en el hito 4.
```

Cuando termine, corre `/init` para que genere/afine el CLAUDE.md con lo que aprendió,
y revisa `docs/DECISIONES.md` con calma. **Ahí es donde vale tu criterio, no en el código.**

---

## PROMPT 1 — M1: modelo de documento

```
Hito M1: el modelo de documento y el round-trip HTML.

Implementa en packages/core:
- document/: tipos EditorDocument, Node, TokenSet. schemaVersion incluido.
- parser/: htmlToDocument(html) — HTML arbitrario a árbol normalizado. Lo que no
  encaje en el modelo se conserva como nodo `raw` con su marcado intacto.
- serializer/: documentToHtml(doc, { forExport }) — árbol a HTML. Con forExport:true
  limpia atributos internos e inyecta el runtime de animaciones.
- tokens/: lectura y escritura de los tokens de marca sobre el bloque :root.

Definition of Done:
- Tests de round-trip: para cada archivo en reference/fixtures/, parsear y serializar
  produce HTML semánticamente equivalente al original (compara árboles normalizados,
  no strings). Mete al menos 4 fixtures: el HTML del prototipo, una landing con
  <details> y <table>, una con SVG inline, y una con comentarios y <script>.
- Cobertura del paquete core por encima de 85%.
- pnpm typecheck y pnpm test en verde.

Sin UI todavía. Nada de React en este hito.
```

---

## PROMPT 2 — M2: renderer, selección y comandos

```
Hito M2: el lienzo vivo.

- renderer/: proyecta el documento al iframe. Aplicación incremental: al ejecutar un
  comando solo se re-renderiza el subárbol afectado, nunca el documento entero.
  Cada elemento lleva data-node="<id>".
- commands/: la interfaz Command de CLAUDE.md más los comandos base: setText,
  setAttribute, setStyle, insertNode, removeNode, moveNode, replaceSubtree.
  Historial como pila de comandos con coalescing (escribir texto seguido no debe
  generar 40 entradas de historial).
- selection/: hit-testing sobre el iframe, selección, hover, y cálculo de rectángulos
  para los overlays. El núcleo expone las coordenadas; no dibuja nada.

Definition of Done:
- Tests unitarios: todo comando aplicado y luego invertido devuelve el documento
  exactamente al estado previo (property-based si puedes).
- Test de rendimiento: un documento de 500 nodos, 100 comandos seguidos, sin
  re-render completo. Mide y deja el número en el test.
- pnpm typecheck y pnpm test en verde.
```

---

## PROMPT 3 — M3: studio, inspector y tokens

```
Hito M3: la app del editor con la interfaz del prototipo.

En apps/studio, con packages/ui:
- Chrome completo: barra superior, paneles izquierdo y derecho, lienzo, overlays de
  selección con su barra de acciones flotante, atajos de teclado, toasts, modales.
- Registro de controles (packages/ui/registry): color, rango, selector, texto,
  segmentado, área de texto. Cada uno declara cómo lee y cómo escribe.
- Registro del inspector: reglas por predicado que deciden qué grupos de controles se
  muestran para el nodo seleccionado (una imagen muestra 'Reemplazar imagen', un texto
  muestra 'Contenido', etc). Añadir un control nuevo no debe tocar ningún archivo del núcleo.
- Panel de marca conectado a tokens/.

Iguala la calidad visual del prototipo: chrome oscuro, filetes de 1px, etiquetas mono
en versalitas, acento violeta, ámbar reservado solo para acciones de IA. No lo hagas
más "genérico dashboard" de lo que ya está.

Definition of Done:
- Test e2e de Playwright: cargar la página demo, seleccionar un título, cambiar su
  texto y su color, deshacer dos veces, verificar que el documento volvió al estado inicial.
- Sin lógica de negocio dentro de componentes React.
```

---

## PROMPT 4 — M4: bloques y arrastrar y soltar

```
Hito M4: biblioteca de bloques con arrastrar y soltar.

- packages/blocks: cada bloque es { id, nombre, descripción, categoría, icono, tags,
  build(ctx): Node[] }. Se registran en un blockRegistry. Porta las 12 secciones y los
  8 widgets del prototipo. Ningún bloque escribe un color fijo: todos usan tokens.
- Arrastrar desde el panel al lienzo, con indicador de punto de inserción en vivo
  (línea entre nodos, resaltado del contenedor válido). Reordenar nodos existentes
  arrastrándolos. Todo vía comandos, todo deshacible.
- Buscador de bloques por nombre y tags.

Definition of Done:
- Test e2e: arrastrar 'Precios' entre dos secciones existentes y verificar la posición
  en el documento; deshacer y verificar que desapareció.
- Un test que recorra todos los bloques registrados y falle si alguno contiene un
  color hexadecimal fuera de una variable.
```

---

## PROMPT 5 — M5: la capa de IA (la parte delicada)

```
Hito M5: "Pídeselo a Claude", pero en serio.

apps/api (Hono sobre Cloudflare Workers):
- POST /ai/generate. La API key vive en el worker, jamás en el cliente.
- Rate limiting por sesión, límite de tamaño de petición, y log estructurado de
  prompt, modelo, tokens y latencia.
- Respuesta en streaming al cliente.

packages/ai:
- Prompts versionados como archivos (prompts/v1/generar-seccion.md, etc). El prompt
  del sistema es un artefacto del repo, no una cadena escondida en el código.
- Esquema Zod de la respuesta: { css, js, html, nota }. Si no valida, se reintenta
  una vez con el error como contexto; si vuelve a fallar, se falla con mensaje claro.
- Sanitizador: el CSS se reescribe para acotarlo a [data-node="<id>"] o al prefijo
  .ai- (parsea el CSS, no uses expresiones regulares). El JS se rechaza si contiene
  fetch a dominios externos, eval, o inyección de <script src>.
- Un AIPatch se guarda en el documento con su prompt, su versión de prompt y su
  resultado, y se puede desactivar o revertir individualmente desde el panel.
- Registro de acciones de IA: generar sección, animar elemento, reescribir copy,
  ajustar paleta. Añadir una acción nueva es registrar un objeto.

Definition of Done:
- Tests del sanitizador con casos hostiles: CSS que intenta escapar el scope,
  JS con fetch externo, HTML con onerror.
- Test del worker con la API mockeada, incluyendo el camino de reintento por Zod.
- Modo sin conexión: si la API no responde, el editor sigue funcionando entero y
  el widget lo dice con claridad.
```

---

## PROMPT 6 — M6: persistencia, versiones y migraciones

```
Hito M6: que los documentos de clientes sobrevivan a las actualizaciones del editor.

- Guardado del documento como JSON (local primero, con adaptador de almacenamiento
  para poder cambiar a R2/D1 sin tocar el núcleo).
- Autoguardado con debounce e indicador de estado en la barra superior.
- Historial de versiones: instantáneas nombradas, restaurar una versión anterior.
- migrations/: una migración por cambio de schemaVersion, encadenadas al cargar.
  Un documento en la versión 1 debe poder abrirse cuando el editor vaya en la 7.

Definition of Done:
- Fixtures de documentos en cada versión histórica, con un test que los abre todos
  y verifica que migran sin pérdida.
- Está prohibido cambiar la forma del documento sin añadir su migración: escribe un
  test que compare el schema actual contra un snapshot y falle si cambió sin migración.
```

---

## PROMPT 7 — M7: exportadores

```
Hito M7: registro de exportadores.

- exporterRegistry con la misma idea que los demás registros.
- Exportador 'html-estatico': un solo archivo, CSS crítico en línea, runtime de
  animaciones incrustado, imágenes en base64 o referenciadas según opción.
- Exportador 'carpeta': index.html + assets/ + styles.css, listo para Netlify.
- Deja documentado en docs/ARQUITECTURA.md cómo se escribiría un exportador nuevo
  en menos de 100 líneas.

Definition of Done:
- Test: la página exportada abierta en Playwright dispara las animaciones al hacer
  scroll y no tiene errores de consola.
- Test de accesibilidad básico con axe sobre la página exportada.
```

---

## PROMPT 8 — M8: editor embebible

```
Hito M8: que el cliente pueda editar su propia página.

- Empaqueta el editor como web component <leblanc-editor> más un SDK mínimo:
  cargar documento, escuchar cambios, guardar.
- Modo restringido: qué puede tocar el cliente (texto, imágenes, ciertos tokens) y
  qué queda bloqueado. Se define por documento, no por código.
- Build separado del studio, con su propio tamaño de bundle medido en CI.

Definition of Done:
- Página de ejemplo en e2e/fixtures que embebe el componente y pasa un test de flujo
  completo: cargar, editar un texto, guardar, recargar y verificar persistencia.
- El bundle embebible pesa menos de 200KB comprimido, y CI falla si crece más de 10%.
```

---

## Prompts de mantenimiento (para el día a día, después)

**Añadir un bloque:**
```
Añade un bloque nuevo a packages/blocks: "<descripción>". Sigue el patrón de los
existentes, usa solo tokens de marca, y añádelo al test que verifica que ningún
bloque tiene colores fijos. No toques nada del núcleo.
```

**Revisar antes de mergear:**
```
Revisa el diff contra main como si fueras el mantenedor y yo un colaborador externo.
Busca específicamente: mutaciones del DOM fuera del renderer, lógica de negocio en
componentes React, cambios en la forma del documento sin migración, y colores fijos
en bloques. Sé duro.
```

**Cuando algo se sienta lento:**
```
Perfila <acción concreta> con un documento de 800 nodos. Dime dónde se va el tiempo
antes de proponer cambios. No optimices nada hasta que tengamos el número.
```

---

## Cómo trabajar con Claude Code en esto

- **Modo plan siempre para hitos nuevos.** `shift+tab` dos veces. Que te enseñe el plan.
- **Una rama por hito**, o `git worktree` si quieres correr dos hitos en paralelo.
- **Cuando se desvíe, no lo corrijas con parches**: `/clear`, y vuelve a arrancar con el
  prompt del hito más una línea de qué salió mal. Sale más barato que pelear el contexto.
- **Revisa `docs/DECISIONES.md` tú mismo.** El código lo puede escribir el modelo; las
  decisiones que te van a doler en seis meses no.
- **Al cerrar cada hito:** `pnpm changeset`, actualiza el CHANGELOG y etiqueta la versión.
