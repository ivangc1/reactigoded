# Pendiente

Lo que se ha visto y se ha dejado para después, con el motivo. Lo que ya está hecho se quita de aquí:
queda en el CHANGELOG y en el historial de este fichero.

Lo que sigue se puede añadir en una versión menor, sin romper nada, salvo donde se dice.

## Por comprobar

Todo se ha probado en Chromium, con teclado y puntero reales, leyendo el árbol de accesibilidad y
emulando los modos de contraste. Falta:

- **Oírlo con un lector de pantalla** (NVDA, VoiceOver, Narrador). Lo que más depende de él: que cada
  toast se anuncie una sola vez, también si se abre o se cierra un diálogo mientras está en pantalla,
  y que `ErrorText`, `Spinner` y `SkeletonContainer` se anuncien.
- **Firefox y Safari.** Lo más dudoso es que `Menu` recoja el foco al quitar el item que lo tenía:
  depende de que el navegador lance `focusout`.
- **Tocar en vez de pulsar**: el gesto de volver de Android con un diálogo de `closeOnEsc={false}`.
- **El contraste alto de Windows de verdad**, y no emulado.

## Por decidir

- **`secondary` e `info` en el tema oscuro** (`axis` y `kobalium`) son los dos colores más parecidos de
  la paleta: ΔE OKLab de 0,052, y el resto pasa de 0,07. Ningún componente los pone juntos, y por eso
  están en `scripts/perceptual-allowlist.json`. Separarlos cambia un color en todos los componentes:
  hay que verlo antes, y mejor antes de `1.0.0`.
- **Publicar igoded.es sola** al fusionar en `main`. Pide guardar en GitHub las credenciales del
  servidor. Hoy se sube a mano: [DEPLOY.md](./DEPLOY.md).
- **Cambiar la comprobación de `@server-safe` por una regla corta.** Hoy son 12.000 líneas de script y
  8.600 de pruebas, porque sigue el código por dentro para saber qué se ejecuta mientras se pinta.
  Medido: de los 55 módulos sin `"use client"`, ninguno de los marcados nombra un global del
  navegador, salvo en los tipos. Bastaría con prohibirlo, y dejar lo demás a las pruebas que ya
  pintan cada componente en el servidor y a la app de Next. No llega a quien instala la librería.
- **Quitar `--auto-accept-changes=main` de Chromatic** cuando `1.0.0` esté publicada, para que cada
  cambio visual lo acepte una persona.

## Componentes que no hay

Los nombres están guardados en [D13](./decisions/D13-name-reservations-pre-rc1.md): `Select`,
`Popover`, `HoverCard`, `ContextMenu`, `RadioGroup`, `CheckboxGroup`, `Form` y `Field`.

## Opciones que no hay

| Componente | Qué le falta |
|---|---|
| Toast | Cambiar uno que ya está en pantalla; saber por qué se cerró; una tecla que lleve a ellos; elegir a qué `ToastProvider` va cada uno ([C-06](./decisions/C-06-toast-multi-instance.md)) |
| Menu | Cerrarse o no según el item; submenús; no usar portal ([D2](./decisions/D2-menu-portal.md)) |
| Dialog | Elegir a dónde va el foco al cerrar |
| Tabs | Ir con las flechas sin cambiar de panel hasta pulsar Enter |
| Pagination | Pintar cada página a tu manera |
| Stepper | En vertical; pasos que son enlaces; un paso con error o deshabilitado |
| Sidebar | Plegarse sola en una pantalla estrecha; enseñar el nombre de cada opción cuando está plegada |
| Table | Ordenar por columna; cambiar la caja que la desplaza |
| Avatar | Un icono en vez de iniciales; pasar atributos a la imagen; «y 5 más» en `AvatarGroup` |
| Rating | Quitar la nota pulsando otra vez |
| Label | Otra marca de obligatorio |
| `useTheme` | Volver al tema del sistema con `setTheme("system")`: hoy se quita `data-theme` a mano |

## Estilos

- **Clases según el tamaño de la ventana** (`md:ig-flex`…), y más estados: `group-focus-visible:`,
  `peer-focus-visible:`… La lista de los que hay está en `scripts/lib/estados.mjs`.
- **Clases sueltas que faltan**: algunos pasos de `ig-px-*`, `ig-py-*`, `ig-gap-x-*` y `ig-gap-y-*`,
  `ig-bg-sunken`, `ig-hue-rotate-*`, `ig-ring-offset-*`, y volver a las cifras normales.
- **El color del texto sobre una marca propia**, calculado por el navegador con `contrast-color()`.
- **Nombres estables para las escalas** de espacio, sombra y texto, y variables por componente
  (`--ig-btn-radius`…). Hoy pueden cambiar en una versión menor.
- **Una hoja con `@layer`**. Hoy se consigue importando cada hoja en su capa.

## Paquete

- **Llevar el código fuente** (`src` y `.d.ts.map`), para que «ir a la definición» abra el `.ts` y no
  el `.d.ts`. Van los dos o ninguno: un mapa que apunta a un fichero que no está rompe el editor. A
  cambio, el paquete pesa casi el doble.
- **`attw` en la CI**: por qué no, en [known-issues.md](./known-issues.md).
