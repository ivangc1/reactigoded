# Reglas de la paleta

Para quien toque los colores o las hojas de estilos de la librería. Cómo cambiarlos desde una aplicación está en
[Design Tokens](https://igoded.es/?path=/docs/fundamentos-design-tokens--docs).

## Dos tonos por color

La paleta son siete colores, los cardinales, y el fondo, `fundus`. Cada uno tiene un tono para el tema claro
(`--ig-{cardinal}-lux`) y otro para el oscuro (`--ig-{cardinal}-nox`), y los dos tonos de un cardinal cumplen, en OKLCH:

- el mismo matiz: ΔH ≤ 10°;
- luminosidad de 0,32 ± 0,04 en el `lux` y de 0,84 ± 0,04 en el `nox`;
- entre las dos suman 1,16 ± 0,08.

Por eso cualquiera se lee sobre el fondo de su tema, y el texto que va encima se lee en los dos. Si un cambio lo rompe,
falla `npm run test:contrast`.

| Cardinal | Matiz | Papel |
|---|---|---|
| `vitreus` | 207,5° | `brand`, entre el verde y el azul |
| `axis` | 300° | `secondary`, violeta |
| `laurus` | 140° | `success`, verde |
| `rutilus` | 55° | `warning`, cobre |
| `malum` | 8° | `danger`, granate |
| `kobalium` | 260° | `info`, azul cobalto |
| `cinis` | 267° | El texto normal, gris azulado |

- `cinis` no tiene papel con nombre ni es nunca un fondo: solo sale en `--ig-text-body`. Ese punto de azul separa el texto de
  un gris cualquiera.
- `info` es `kobalium` y no `axis`: una información no puede parecer una acción secundaria.
- Los fondos salen de `fundus` con `color-mix()`. Al cambiarlo cambian todos.
- `--ig-neutral-{50..950}` tiene un tinte en cada tema, pero no se invierte: el 100 es claro y el 900 oscuro en los dos. Para un
  gris que siga al tema están `--ig-text-body`, `--ig-bg-muted` y `--ig-border-subtle`.

## Colores que se parecen

`npm run test:contrast` mide también la distancia entre los seis colores de la interfaz (ΔE en OKLab), en cada tema:

- por debajo de 0,07, falla, si el par no está en `scripts/perceptual-allowlist.json` con su motivo;
- un par de esa lista falla si baja más de un 5 % de lo que medía al apuntarlo;
- por debajo de 0,10, avisa.

`node scripts/check-component-contrast.mjs --print-perceptual-table` los imprime todos. Los tres más justos son `malum` y
`rutilus` en el tema oscuro (0,071), `laurus` y `vitreus` en el claro (0,085) y `axis` y `kobalium` en el oscuro (0,088).
Separarlos más les quitaría contraste con el fondo o los acercaría a otro. Por eso ningún componente dice algo solo con el color.

## En las hojas

- Los componentes leen papeles (`--ig-brand`, `--ig-danger`, `--ig-bg-surface`), no cardinales, tonos ni hexadecimales: así,
  quien cambia su marca la cambia en todo.
- El texto sobre un color es siempre su `--ig-text-on-{papel}`, que cambia con el tema. Un tono fijo solo se lee en uno.
- Una transparencia se hace con `color-mix()`.
- Lo que recibe el foco del teclado entra en la regla común del anillo, al final de `igoded-components.css`.
- `igoded-reset.css` da estilo al HTML suelto y no le pone color a un `<button>`: el color lo ponen las clases.

## Qué mide `test:contrast`, y qué no

Lee las hojas con PostCSS, sin navegador. Mide cada regla que declara a la vez `color` y un fondo, estados incluidos (4,5:1 en
los dos temas), la paleta y los tonos del anillo de foco (9:1 entre ellos, que es lo que da 3:1 sobre cualquier fondo).

No ve lo que solo existe ya pintado: una transparencia sobre su fondo, un degradado, `currentColor` o un texto cuyo fondo lo pone
su padre. De eso se encargan axe, en cada historia, y las pruebas de `src/styles/*.trusted.test.tsx`.
