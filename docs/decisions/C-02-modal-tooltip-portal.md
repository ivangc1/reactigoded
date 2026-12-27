# C-02 — Tooltip y Menu dentro de Dialog

**Fecha**: 2026-05-10
**Estado**: sustituida en rc.5 (2026-12-23) por la opción D, con el contexto sin exportar
**Origen**: gate review § VI línea 1343

## En rc.5: opción D

`Tooltip` y `Menu` funcionan dentro de un `Dialog` sin decir nada. `DialogContent` reparte su
`<dialog>` por `DialogElementContext` (`src/components/Dialog/DialogContext.ts`, interno), y ellos se
montan en él.

Se reabrió por lo tercero de la lista de abajo y porque el patrón manual no llegaba:

- Sin `container` no avisaba nadie: el menú se veía detrás del diálogo, no se podía pulsar y no estaba
  en el árbol de accesibilidad. Pulsar donde se veía cerraba el diálogo.
- Con `container={dialogRef}` el diálogo los recortaba, porque iban con `position: absolute`.

El contexto no llega a lo que no es del DS: otro `<dialog>`, un `popover` del navegador o algo a
pantalla completa, que tapan igual. Tampoco a los toasts, que van por encima de la página. Ahí se mira,
al abrir, si el botón está dentro de uno (`portalRoot`). Es la opción B de abajo sin sus pegas: el
`Dialog` sigue yendo por el contexto, que lo sabe ya mientras se abre, y donde no se encuentra nada,
como en un shadow root, todo queda como estaba.

`container` se queda para un shadow root y para un `<iframe>`, y les gana a los dos.

Lo que no cuelga de `body` va en la capa de arriba del navegador, como los toasts: el nodo del portal es
un `popover="manual"` (`escapeClipping`, con `src/utils/topLayer.ts`). Sin eso lo recortaría lo que lo
lleva, con su `overflow`, su cristal (`ig-glass`), un `clip-path`, una máscara o `content-visibility`, y
cualquiera de ellos puede llegar con el menú ya abierto. Con `position: fixed` y una lista de lo que
recorta, siempre faltaba algo. En esa capa no manda el `z-index`, sino el orden de llegada: lo último
que se abre queda encima.

Los toasts no pueden usar este contexto, porque su `ToastProvider` está fuera del diálogo. Se
enteran de cuál es el de encima por `src/components/Dialog/openDialogs.ts` y se mudan a él; y a lo que
pase a pantalla completa, por `fullscreenchange`. Se muda el nodo entero, y no el portal: así son los
mismos, con su foco y su cuenta atrás. Con `container` se quedan donde diga. Es lo que hace falta en un
`<dialog>` que no sea del DS, que no avisa al abrirse.

Lo que sigue es la decisión anterior.

## Decisión

Mantener patrón manual: el consumer pasa `container={modalRef}` explícitamente cuando un Tooltip vive dentro de un Dialog.

`container` es la misma prop en `Tooltip`, `MenuContent` y `ToastProvider`: un nodo, una `RefObject` o `null`, que quiere decir «todavía no hay nodo» y vale lo mismo que no ponerla, `document.body`.

## Por qué no resolver automáticamente ahora

**No es por preferencia ideológica de "cero magic".** Es por preservar la opción de migrar a context interno post-rc.1 sin breaking change.

### Trade-off real

- **Implementación A (manual, hoy) → migración a D con context interno post-rc.1**: backwards-compatible. La prop `container` sigue funcionando como override; el context se añade entre componentes del DS sin exportar al barrel root. Cero breaking para el consumer.

- **Implementación C o D con context público en rc.1**: el context queda firmado como API (sección V freeze decisions del review). Cualquier cambio futuro de shape, sustitución por otro mecanismo o eliminación = breaking permanente para los consumers que lo importaron.

La opción A no cierra puertas. C/D público las cierra para siempre.

## Lo que NO hacer

Documentado explícitamente para evitar trap futuro:

- **NO exportar `ModalPortalContext`** (o cualquier context equivalente) en `src/index.ts`. Si futuro Iván / futuro Claude Code mira C-02 dentro de seis meses y decide implementar la opción D pero accidentalmente exporta el context, **eso es trap permanente**.
- **NO implementar opción B** (DOM walk auto-detección): frágil contra shadow roots, debug imposible, falla silenciosa cuando `dialog` no está abierto.
- **NO marcar C-02 como "decisión final"**: es decisión por ahora con trigger explícito de re-evaluación.

## Trigger para reabrir C-02

Reabrir si ocurre cualquiera de estos:

1. **≥3 issues de consumers** reportando "Tooltip detrás del backdrop en Dialog" en los primeros 6 meses post-rc.1.
2. **≥2 PRs de proyectos consumer** pegándose con el patrón manual (workarounds explícitos en su código consumer).
3. **Decisión interna** de migrar el resto de componentes floating a un sistema de context unificado (entonces Tooltip-en-Dialog es un caso natural del sistema, no una excepción).

Si se reabre, la opción a evaluar es **D con context interno NO exportado**. Nunca C ni D con context público.

