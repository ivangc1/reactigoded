# D16 — Accesibilidad y aspecto: las reglas que fija la `rc.5`

**Fecha**: 2026-12-22
**Estado**: ✅ **DECIDIDO E IMPLEMENTADO** (detalle de cada pieza en el CHANGELOG de la versión que la trae)
**Origen**: los detalles de accesibilidad y de CSS que `docs/POST_RC1_BACKLOG.md` dejaba para la auditoría final.
Varias son decisiones que se podían tomar de otra forma. Quedan aquí para que nadie las deshaga sin saber por qué
están, ni una auditoría las cuente como descuido.

## Accesibilidad

| Decisión | Por qué | Descartado |
|---|---|---|
| Un `MenuItem` o una pestaña deshabilitados llevan `aria-disabled="true"` y reciben el foco. El resto de controles sigue con `disabled` | El APG lo recomienda en menús y listas de pestañas: con `disabled` las flechas se los saltan y nadie sabe que existen. En un formulario se espera lo contrario | `disabled` en todos: no se pueden descubrir. `aria-disabled` en todos: obliga a anular a mano el clic y el envío en cada control |
| Un `Button` con `loading` lleva `aria-disabled="true"` y para su clic; con `disabled`, el atributo de siempre | Se deshabilita justo cuando lo acabas de pulsar: con `disabled` el foco cae al principio de la página, y allí sigue cuando acaba | `disabled` también al cargar. Cambiarle el `type` a `"button"`: Enter en el campo de un formulario de uno solo lo enviaría |
| El nombre de un `Avatar` va en la foto o en las iniciales, y no en el `<div>` que las contiene | Lo que hay dentro de un `role="img"` no se expone, y ahí está su punto de estado | `role="img"` y `aria-label` en el `<div>`: además, con foto se leían `aria-label` y `alt` |
| `AccordionTrigger` va dentro de un `<h3>`; `headingLevel` cambia el nivel o lo quita | El APG lo exige, y si hubiera que pedirlo casi nadie lo haría | Dejarlo opcional. Deducir el nivel de la página: en el servidor no se puede |
| Con `closeOnEsc={false}` el `<dialog>` lleva `closedby="none"` | Chromium deja cancelar `cancel` una o dos veces y después cierra sin preguntar | Cancelar la tecla Escape: también vacía un campo de búsqueda y cierra un popover nativo |
| Un `Dialog` controlado solo se cierra si el padre cambia `open`, también con Escape | Permite preguntar antes de cerrar. Antes la página y React acababan diciendo cosas distintas | Dejar que cierre el navegador y avisar después |
| Con `ThemeToggle` y `useTheme` a la vez manda el último cambio, y `ThemeToggle` lo guarda | Es lo que ve el usuario. El tema guardado solo decide al arrancar la página | Que el guardado gane siempre: el interruptor dice una cosa y la página otra. Que guarde `useTheme`: escribiría en `localStorage` sin que nadie lo pida |
| Mientras nadie elija un tema, `ThemeToggle` y `useTheme` siguen al sistema, y no se pone `data-theme` ni se guarda nada. Un `defaultTheme` se pone, pero tampoco se guarda | Es lo que ya hace el CSS, y montar un interruptor no es elegir: quien siga a su sistema debe seguir haciéndolo | Arrancar en oscuro: con el sistema en claro, montar el interruptor volteaba la página y lo dejaba guardado |
| Los toasts de `ToastProvider` se anuncian desde su contenedor, que lleva `aria-live` y ningún rol | Un lector de pantalla solo anuncia bien lo que cambia en una región que ya conocía (técnica ARIA22 del W3C) | `role="status"` en el contenedor: se cuela en los `getByRole("status")` de la app |
| En `Rating` las flechas mueven el foco y eligen; en `Stepper` cada paso es un botón y se llega con Tab ([D5](D5-stepper-defaultactive.md)) | `Rating` es un grupo de radios y hace lo que los nativos. `Stepper` es una lista de botones, como `Pagination` | Flechas en los dos: nada dice que un botón las tenga, y cada una cambiaba de paso |
| Lo que se pulsa mide 24 × 24 px o más, aunque se vea más pequeño: la × de un aviso o de un chip, una casilla, la barra de `Slider`. No, un enlace en una línea de texto | WCAG 2.5.8 da por bueno uno más pequeño si está lejos de los demás, y eso depende de la página en la que caiga | Dibujarlo todo a 24 px: engorda una fila de casillas o de chips. Agrandarlo solo en pantallas táctiles: con un ratón también se falla |

## Aspecto

| Decisión | Por qué | Descartado |
|---|---|---|
| La clase de cada parte dice todo su aspecto: se ve igual con `reset.css` y sin él, y ninguna regla de `reset.css` le gana a una clase | Es opcional, y sobra si la página ya tiene otro. Sus estados van en `:where()`, que no suma especificidad | Decir que hace falta. Subir la especificidad de cada componente: también ganaría a las clases de quien lo usa |
| El anillo de foco sale de una sola regla, después de los componentes, y es sombra y contorno a la vez | Así no lo tapa la sombra de ningún componente y, si quien usa el DS pone la suya, queda el contorno | Una regla por componente: es como estaba, y faltaba en varias. Solo contorno: no puede tener dos tonos |
| Los bordes van en dos escalones, los dos a 3:1 o más sobre los cinco fondos: `--ig-border-subtle` y `-default`, lo que separa; `--ig-border-control` y `-strong`, a 5:1, lo que se usa | El borde de un campo o de una casilla vacía es lo único que deja reconocerlos (WCAG 1.4.11). A las líneas que separan no se les pide, pero en el tema oscuro una tarjeta tiene casi el color del fondo | Dejar suaves las que separan: la tarjeta y las filas de una tabla no se ven. Todo en un escalón: los campos no destacan |
| Lo deshabilitado también llega a 3:1. Lo que tiene color propio lo conserva, atenuado al 65 %; lo neutro va en gris y sin atenuar | WCAG lo exime, pero quien no puede usar algo necesita leer qué es. Atenuar no sirve para lo neutro: el texto secundario se quedaría en 2,8:1 | Atenuarlo todo al 50 %, como estaba: los bordes se quedaban en 1,8:1 y los textos en 2,4:1. Todo en gris: en un botón se pierde qué variante es |
| Los estilos de `:hover` van en `@media (hover: hover)` | En una pantalla táctil, `:hover` se queda en lo último que se tocó: un botón de contorno parecía elegido | Deshacerlos con `hover: none`: hay que repetir el aspecto en reposo de cada variante |
| Un `Button` parte su texto solo si no cabe él solo: en una fila no se encoge (`flex-shrink: 0`), y en una tabla va en una línea | A 320 px, uno con mucho texto ensanchaba la página (WCAG 1.4.10) | Dejar que se encoja: al lado de un título largo, «Nueva entrada» sale en dos líneas. `min-width: fit-content`: le gana a un `max-width` de quien lo usa |
| `Progress` usa los colores vivos en los dos temas, sobre una pista oscura | En una franja de 8 px los colores del tema claro parecen todos iguales, y los vivos sobre una pista clara no se ven (1,1:1) | Los del tema claro sobre pista clara: se ve hasta dónde llega, pero no qué variante es |
| Con `prefers-contrast: more`, las reglas ponen el grosor y los tokens, el color. Van en `tokens.css` | Un campo inválido conserva su rojo, y llega también a quien no carga `base.css` | `currentColor` en los bordes: pisaba el color del estado y, con el alto contraste de Windows, los del sistema |
| Con colores forzados, `GrayText` es solo para lo deshabilitado y para el texto de ejemplo de los campos | Es lo que ese color significa en Windows | Usarlo para el texto secundario: parecía deshabilitado |
| `--ig-transition-*` va solo, sin otra propiedad delante | Ya lleva la suya (`all 150ms ease`); con otra, el navegador descarta la declaración | Quitarle el `all` al token: cambia lo que se anima en quien ya lo usa |

## Qué lo vigila

- `src/styles/focus-ring.trusted.test.tsx` y `src/styles/reset.trusted.test.tsx` recorren las stories de todos los
  componentes, con y sin `reset.css`. Un componente nuevo entra solo.
- `src/styles/styles.test.ts` no deja estados fuera de `:where()` en `reset.css`, ni un `:hover` fuera de su `@media`,
  ni tokens en `base.css`, ni `--ig-transition-*` combinado con otra propiedad.
- `src/styles/contrast.trusted.test.tsx` también las recorre: ningún texto, borde ni separador baja de 3:1.
  `src/styles/controls.trusted.test.tsx` mide los 5:1 de los controles, sus marcas y sus pistas, y cada uno
  deshabilitado.
- `src/styles/targets.trusted.test.tsx` mide lo que se pulsa en todas las stories, y la regla `target-size` de axe
  corre en cada una.
- `src/styles/forced-colors.trusted.test.tsx` y `src/styles/prefers-contrast.trusted.test.tsx`, los dos modos de
  contraste.
- Los tests de cada componente, su contrato ARIA y su teclado.

## Cuándo revisarla

- Safari publica `closedby` → sobra cancelar `cancel` en `DialogContent`.
- Alguien oye los toasts con un lector de pantalla y no se anuncian una sola vez → la fila de `ToastProvider`.
