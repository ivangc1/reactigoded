# `floating/` — lo que se coloca con Floating UI

Aquí van los componentes que se colocan junto a otro elemento y buscan sitio en la ventana:
`Tooltip` y `Menu`. La regla se puede comprobar: están aquí los que importan algo de
`@/components/floating/primitives/`.

```bash
grep -rl "@/components/floating/primitives" src/components --include=*.tsx | xargs -n1 dirname | sort -u
```

De los que quedan por hacer, irán aquí `Popover`, `HoverCard`, `ContextMenu`, los submenús, `Combobox`
y los selectores de fecha, hora y color. No van los que tapan la página sin colocarse junto a nada:
`Dialog` y `AlertDialog` son un `<dialog>` del navegador, y `Toast` tiene un sitio fijo.

## `primitives/`

No se exporta nada de aquí.

- **`placement.ts`**: los doce sitios de `placement`, los `data-side` y `data-align` que se ponen en lo
  que flota, de dónde cuelga y cómo se libra de que eso lo recorte.
- **`useLayerDismiss.ts`**: cerrar con Escape o pulsando fuera. **Todo lo que flota se cierra con él, y
  nunca con el `useDismiss` de Floating UI**: dentro de un `Dialog`, la tecla o el clic que cierra un
  menú cerraría también el diálogo. `useLayerDismiss.test.tsx` falla si alguien importa `useDismiss`, y
  `useLayerDismiss.trusted.test.tsx` lo prueba con teclado y ratón de verdad.

## Dónde se monta lo que flota

En `document.body`, para que nada lo recorte. Si su botón está en algo que va por encima de la página,
dentro de ello: lo que queda fuera de un diálogo modal ni se ve ni se puede pulsar. Del `Dialog` avisa
`DialogElementContext`; otro `<dialog>`, un `popover`, un toast o algo a pantalla completa los busca
`portalRoot` al abrir. `container` les gana. Y para que nada de eso lo recorte, `escapeClipping` lo sube
a la capa de arriba del navegador. El porqué, en `docs/decisions/C-02-modal-tooltip-portal.md`.
