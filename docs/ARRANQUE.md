# Arranque — por qué esta arquitectura

Documento corto para acordarte de las razones cuando el hito 5 se ponga pesado.

## El cambio de fondo

El prototipo funciona porque el DOM del iframe *es* el documento. Eso es perfecto
para validar la idea en un archivo y terrible para un producto:

| Prototipo | Producto |
|---|---|
| Historial = copia de `innerHTML` | Historial = pila de comandos reversibles |
| La IA pega HTML crudo | La IA emite un parche acotado a un `nodeId`, revertible |
| No hay nada que guardar salvo el HTML | Documento JSON con `schemaVersion` y migraciones |
| Añadir un control = editar el archivo | Añadir un control = registrarlo |
| Key de Anthropic en el cliente | Key en el worker |

El árbol normalizado es la pieza cara de cambiar después. Todo lo demás —paneles,
bloques, exportadores— se puede reescribir un martes cualquiera sin drama.

## El riesgo real del proyecto

No es la UI. Es el **round-trip**: importar HTML arbitrario que escribió Claude,
editarlo y exportarlo sin romper nada. Por eso M1 es solo eso, con fixtures y tests,
antes de que exista un solo botón. Si el round-trip no es sólido, el editor pierde
la confianza del usuario la primera vez que le desaparece un `<details>`.

Regla práctica: **lo que el parser no entienda se guarda como nodo `raw` y se devuelve
tal cual**. Es mejor un nodo que no se puede editar visualmente que un nodo que se pierde.

## Qué hace que reciba actualizaciones sin dolor

Tres cosas, en orden de importancia:

1. **`schemaVersion` + migraciones desde el primer día.** El documento de un cliente
   guardado hoy tiene que abrir dentro de dos años. Una migración por cambio, encadenadas.
2. **Registros en vez de `switch`.** Bloques, controles, acciones de IA y exportadores.
   Si añadir una sección obliga a tocar el núcleo, el núcleo está mal diseñado.
3. **Prompts como archivos versionados.** `prompts/v1/animar-elemento.md`. Cuando mejores
   un prompt subes la versión, y los parches viejos guardan con qué versión se generaron.
   Sin eso no puedes depurar por qué algo que funcionaba dejó de funcionar.

## Orden de operaciones

```
M0  scaffold + decisiones escritas        ← aquí decides tú, no el modelo
M1  modelo, parser, serializer            ← el hito que sostiene todo
M2  renderer, comandos, selección
M3  studio: chrome, inspector, tokens     ← aquí ya se ve como el prototipo
M4  bloques + arrastrar y soltar
M5  capa de IA con worker y sanitizado
M6  persistencia, versiones, migraciones
M7  exportadores
M8  editor embebible para clientes
```

M0 a M3 ya te dan un editor mejor que el prototipo. M5 en adelante es lo que lo
convierte en algo que puedes poner frente a un cliente sin supervisarlo.

## Dos trampas conocidas

- **Sobre-abstraer en M1.** Todavía no sabes qué necesita ser genérico. Interfaces
  con una sola implementación son deuda disfrazada de arquitectura.
- **Portar el prototipo en vez de reconstruir.** El prototipo dice *qué*, no *cómo*.
  Si Claude Code empieza a copiar funciones de `reference/prototipo.html`, párralo.
