# Changelog

Todos los cambios notables de este paquete se documentan aquí.

Formato basado en [Keep a Changelog](https://keepachangelog.com/),
versionado [SemVer](https://semver.org/lang/es/).

## [Unreleased]

## [1.0.0-rc.5] — 2026-12-24 · **la API definitiva**

Antes de que la 1.0.0 fije la API, esta versión la repasa entera. Cambian muchos nombres, para que lo
mismo se llame igual en todos los componentes; el color de marca se cambia con dos variables; un
plugin escribe solo las clases con prefijo que usas, y se corrigen fallos de accesibilidad, de
comportamiento y de aspecto en casi todos los componentes.

**Mira esto al actualizar,** además de los nombres. El detalle, en cada entrada:

- Todo se importa de `reactigoded`, y `clsx` y `@floating-ui/react` vienen con él. En Next.js con
  webpack, añade la línea de `next.config` que da el README.
- Si importabas `components.css` suelta y usabas clases como `ig-p-4`, añade `utilities.css`.
- `styles/state.css` y `styles/state/*.css` ya no están. Las clases con prefijo (`hover:ig-underline`)
  las escribe el plugin `reactigoded/vite` o `reactigoded/postcss`; en una página sin build, carga la
  hoja de ese prefijo, como `styles/prefixes/hover.css`. Unas cuantas cambian de nombre: están al
  final de la tabla de clases.
- Una clase tuya le gana ahora al DS. Si alguna no te hacía nada, empezará a hacerlo.
- Una variable que dependa del tema se cambia en `:root, [data-theme]`, y no solo en `:root`.
- En HTML escrito a mano, los estados sin prefijo (`active`, `selected`, `error`…) ya no hacen nada, y
  el color de un componente es una clase que vale para todos: `ig-btn ig-tone-danger`, y no
  `ig-btn-danger`.
- Un `MenuItem`, una pestaña o un `Button` que carga llevan `aria-disabled="true"` y no `disabled`.
  Afecta a `toBeDisabled()`, `:disabled` y `[disabled]`.
- Las cabeceras de `Accordion` son encabezados. Si las envolvías en el tuyo, quítalo o pasa
  `headingLevel={null}`. Y volver a pulsar la abierta la cierra; con `collapsible={false}`, no.
- Lo de dentro de un `Dialog` se monta al abrirlo y se quita al cerrarlo; con `keepMounted`, se queda.
  Si `open` lo llevas tú, con Escape sigue abierto hasta que lo cambias.
- `ThemeToggle` sigue el tema del sistema hasta que alguien elige uno. Para empezar en oscuro,
  `defaultTheme="dark"`. Copia otra vez el script del README, si lo usas.
- `className` y `style` van siempre a la parte de fuera: en `Slider` y en un `Chip` que se elige, a su
  caja; en `Checkbox`, `Radio` y `Switch`, a la etiqueta.
- La `Sidebar` se queda en la pantalla al bajar por la página. Si va debajo de una `Navbar` con
  `position="sticky"`, ponle `--ig-sidebar-top: var(--ig-navbar-h)` o la barra le tapará la cabecera.
- En tus tests cambian roles y nombres accesibles: los toasts ya no son `role="status"`, ni `ErrorText`,
  `role="alert"`; `Breadcrumb`, `Timeline` y `Stepper` son listas, y `NavbarMenuButton`, `SidebarToggle`
  y la × de un `Chip` se llaman de otra manera. Y un botón, o la opción de un `Menu`, se busca con
  `getByRole`: su texto va ahora en un `<span>`, que es lo que da `getByText`.
- Cambia el aspecto. Se marcan más los bordes, las líneas y el foco; lo deshabilitado se lee; los
  diálogos tienen un ancho fijo por talla; un `Button sm` mide 32 px de alto, y una casilla, un `Radio`
  y un `Slider`, 24; las estrellas de `Rating` van más juntas; `Alert` se pinta también de `brand` y de
  `secondary`; `info` es un azul más vivo en el tema oscuro; los botones de `DialogTrigger`,
  `MenuTrigger` y `SidebarToggle` son como un `Button`, y la × de cerrar, la misma en todos; con más
  contraste, todos los bordes miden 2 px; con `reset.css`, los enlaces se subrayan, y al imprimir sale
  siempre el tema claro.
- En una app hecha con Vite 8, o con Next.js y Turbopack, el cristal y el fondo de los diálogos vuelven
  a salir desenfocados.
- Los anchos de pantalla se miden en `rem`: cambian con la letra del navegador. A 16 px son los de antes.
- En una pantalla táctil no se aplican los estilos de `:hover`, tampoco los de `hover:ig-…`.
- Hacen falta Chrome o Edge 138, Firefox 152 o Safari 26.2, o más nuevos.

El paquete lleva 279 ficheros: uno por componente, con sus tipos; los plugins y la orden, y las
hojas de estilo.

### Nombres que cambian

Lo que hay que buscar y cambiar al venir de la rc.4. Lo que además cambia de comportamiento está en
las secciones que siguen.

| Componentes, tipos e imports | Ahora |
| --- | --- |
| `AccordionHeader`, `AccordionHeaderProps` | `AccordionTrigger`, `AccordionTriggerProps` |
| `Helper`, `HelperProps` | `HelperText`, `HelperTextProps` |
| `SidebarSection`, `SidebarSectionProps` | `SidebarLabel`, `SidebarLabelProps` |
| `DialogSize`, `DialogBackdrop` | `DialogContentSize`, `DialogContentBackdrop` |
| `MenuAlign`, `MenuDirection` | `MenuPlacement` |
| `MenuSeparator`, `MenuSeparatorProps` | `MenuDivider`, `MenuDividerProps` |
| `SkeletonVariant` | `SkeletonShape` |
| `ToastContextValue`, `ToastEntry` | `UseToastReturn`, `ToastOptions` |
| `cn` | [`clsx`](https://github.com/lukeed/clsx) |
| `reactigoded/server-safe` | `reactigoded` |
| `reactigoded/styles/state.css`, `reactigoded/styles/state/hover.css`… | El plugin `reactigoded/vite` o `reactigoded/postcss`, o `reactigoded/styles/prefixes/hover.css`… |

| Componente | Prop | Ahora |
| --- | --- | --- |
| `AccordionTrigger` | `hideIcon` | `icon={false}` |
| `AccordionContent` | `forceMount` | `keepMounted` |
| `Alert` | `onClose` | `onOpenChange` |
| `Avatar` | `rounded` | `shape="square"` |
| `Badge` | `outline` | `appearance="outline"` |
| `BreadcrumbItem` | `current` | `active` |
| `Button` | `icon` | es un `IconButton` |
| `Card` | `as="a"` | `asChild`, con el `<a>` dentro |
| `Card` | `appearance="filled"` | `appearance="soft"` |
| `Card` | `bordered` | nada: todas llevan borde |
| `CardImage` | `top` | nada |
| `Dialog` | `onClose` | `onOpenChange` (el de `DialogContent` sigue) |
| `Divider` | `vertical` | `orientation="vertical"` |
| `Divider` | `variant="default"` | `variant="neutral"` |
| `Menu` | `placement="left"`, `placement="right"` | `"bottom-start"`, `"bottom-end"` |
| `Menu` | `direction="up"` | `placement="top-start"`; si llevaba `placement="right"`, `"top-end"` |
| `MenuItem` | `active` | `checked` |
| `MenuItem` | `danger` | `variant="danger"` |
| `NavbarMenuButton` | `expanded`, `controlsId` | `aria-expanded`, `aria-controls` |
| `Pagination` | `prevLabel={<Flecha />}` y `prevAriaLabel` | `prevIcon={<Flecha />}` |
| `Pagination` | `nextLabel={<Flecha />}` y `nextAriaLabel` | `nextIcon={<Flecha />}` |
| `Progress` | `formatLabel` | `formatValue` |
| `Progress` | `loadingLabel` | `aria-label` |
| `SidebarToggle` | `expandLabel`, `collapseLabel` | `aria-label` |
| `Skeleton` | `variant` | `shape` |
| `Skeleton` | `variant="avatar-lg"` | `shape="avatar" size="xl"` |
| `SkeletonContainer`, `Spinner` | `label` | `aria-label` |
| `Step` | `label` | sus hijos: `<Step>Datos</Step>` |
| `Stepper` | `labeled` | nada: la etiqueta se ve siempre |
| `Table` | `compact` | `size="sm"` |
| `Tabs` | `pills` | `appearance="pills"` |
| `Textarea` | `auto` | `autoSize` |
| `ThemeToggle` | `label` | sus hijos |
| `TimelineItem` | `dotVariant="default"` | nada |
| `Toast` | `message` | sus hijos (en `toast()` sigue igual) |
| `Toast` | `onClose` | `onDismiss` |
| `Tooltip` | `text` | `content` |
| Todos los campos | `describedBy={[ayuda, error]}` | `` aria-describedby={`${ayuda} ${error}`} `` |

| Clase o variable, en HTML o en tu CSS | Ahora |
| --- | --- |
| `ig-accordion-header` | `ig-accordion-trigger` |
| `ig-alert-close`, `ig-toast-close` | `ig-close` |
| `ig-avatar-rounded` | `ig-avatar-square` |
| `ig-badge-dot` con su texto dentro | el texto, en un `<span class="ig-sr-only">` |
| `ig-break-before`, `ig-break-after` | `ig-break-before-page`, `ig-break-after-page` |
| `ig-breadcrumb-current` | `ig-breadcrumb-item ig-breadcrumb-item-active` |
| `ig-btn-link` | `ig-btn-link ig-tone-secondary` (sola es del color del texto) |
| `ig-caption-top`, `ig-caption-bottom` | `ig-table-caption ig-table-caption-top`, `…-bottom` |
| `ig-card-{color}-filled` | `ig-card-soft ig-tone-{color}` |
| `ig-chip-close` | `ig-close ig-close-sm` |
| `ig-col-span-all`, `ig-col-span-none` | `ig-column-span-all`, `ig-column-span-none` |
| `ig-decoration-slice`, `ig-decoration-clone` | `ig-box-decoration-slice`, `ig-box-decoration-clone` |
| `ig-dialog-close` | `ig-close ig-close-lg` |
| `ig-dialog-no-backdrop` | `ig-dialog-backdrop-none` |
| `ig-divider-with-text` | `ig-divider ig-divider-with-text` |
| `ig-error` | `ig-error-text` |
| `ig-flat`, `ig-preserve-3d` | `ig-transform-flat`, `ig-transform-3d` |
| `ig-focus:ring` con `ig-focus:outline-none` | `ig-focus-ring` |
| `ig-font-sans`, `--ig-font-sans` | `ig-font-base`, `--ig-font-base` |
| `ig-forced-colors-auto`, `ig-forced-colors-none` | `ig-forced-color-adjust-auto`, `ig-forced-color-adjust-none` |
| `--ig-glass-light`, `--ig-glass-dark` | `--ig-glass-bg`, que es la del tema |
| `ig-helper` | `ig-helper-text` |
| `ig-inline-size-full`, `ig-min-block-size-0`… | `ig-w-full`, `ig-min-h-0`… |
| `ig-input-invalid`, `ig-input-valid` en un textarea | `ig-textarea-invalid`, `ig-textarea-valid` |
| `ig-input-invalid`, `ig-input-valid` en un select | `ig-native-select-invalid`, `ig-native-select-valid` |
| `ig-inset-inline-0`, `ig-inset-block-0`… | `ig-inset-x-0`, `ig-inset-y-0`… |
| `ig-menu-item-active` | `ig-menu-item-checked` |
| `ig-menu-separator` | `ig-menu-divider` |
| `ig-menu-trigger` | `ig-btn` |
| `ig-navbar-menu-btn` | `ig-btn ig-btn-ghost ig-btn-icon ig-navbar-menu-button` |
| `ig-outline-1` | `ig-outline` |
| `ig-pagination-active` | `ig-pagination-item-active` |
| `ig-pi-4`, `ig-pblock-4`, `ig-mi-4`, `ig-mblock-4`… | `ig-px-4`, `ig-py-4`, `ig-mx-4`, `ig-my-4`… |
| `--ig-rounded-none` | `0` |
| `ig-sidebar-section` | `ig-sidebar-label` |
| `ig-sidebar-toggle` | `ig-btn ig-btn-outline ig-btn-block` |
| `ig-skeleton-avatar-lg` | `ig-skeleton-avatar ig-avatar-xl` |
| `--ig-space-{2xs\|xs\|sm\|md\|lg\|xl\|2xl\|3xl}` | `--ig-space-{0-5\|1\|2\|4\|6\|8\|12\|16}` |
| `ig-star`, `ig-star-filled` | `ig-rating-star`, `ig-rating-star-filled` |
| `ig-start-0`, `ig-end-0`… | `ig-inset-s-0`, `ig-inset-e-0`… |
| `ig-stepper-labeled`, `ig-step-item`, `ig-step-line`… | otra estructura: cópiala de «CSS API pública» |
| `ig-subgrid-cols`, `ig-subgrid-rows` | `ig-grid-cols-subgrid`, `ig-grid-rows-subgrid` |
| `ig-table-compact` | `ig-table-sm` |
| `ig-table-scroll-region` | `ig-table-scroll-area` |
| `ig-toast-top-right` y las otras cinco | `ig-toast-container-top-right`… |
| `ig-alert-neutral`, `ig-avatar-md`, `ig-dialog-md` | nada: es lo que sale sin ellas |
| `ig-btn-danger`, `ig-alert-danger`, `ig-menu-item-danger`… y así cada componente con cada color | `ig-tone-danger`…: `ig-btn ig-tone-danger`, `ig-alert ig-tone-danger` |
| `ig-btn-outline-danger`, `ig-btn-ghost-danger`, `ig-badge-outline-danger`… | `ig-btn-outline ig-tone-danger`, `ig-btn-ghost ig-tone-danger`, `ig-badge-outline ig-tone-danger`… |
| `ig-filter-vitreus`, `--ig-glow-vitreus`… | `ig-filter-brand`, `--ig-glow-brand`… |
| `--ig-vitreus-alpha-20`… | `color-mix(in srgb, var(--ig-brand) 20%, transparent)`… |
| `--ig-z-0`, `--ig-z-10`… | el número |
| `glow-pulse-brand`…, en un `animation` tuyo | la clase `ig-glow-pulse-brand`… |
| Con prefijo, `hover:ig-w-half`, `hover:ig-h-2thirds`, `hover:ig-top-half`… | `hover:ig-w-1/2`, `hover:ig-h-2/3`, `hover:ig-top-1/2`… |
| Con prefijo, `hover:ig-p-05`, `hover:ig-gap-15`, `hover:ig-w-25`… | `hover:ig-p-0.5`, `hover:ig-gap-1.5`, `hover:ig-w-2.5`… **Cuidado:** `hover:ig-gap-15` existe, y son 60 px |
| Con prefijo, `hover:ig-from-black10`, `hover:ig-to-white50`… | `hover:ig-from-black/10`, `hover:ig-to-white/50`… |
| Con prefijo, `hover:ig-@containercard`… | `hover:ig-@container/card`… |

Las variables de los componentes que siguen están en la documentación, en «Un solo componente». Lo
demás se cambia con tu clase en `className`, o con la suya en tu CSS (`.ig-chip { … }`):

| Variable de un componente | Ahora |
| --- | --- |
| `--ig-alert-gap`, `--ig-alert-padding`, `--ig-alert-radius` | tu clase |
| `--ig-avatar-md` | `--ig-avatar-size` |
| `--ig-avatar-{xs\|sm\|lg\|xl\|2xl}` | `--ig-avatar-size` en `.ig-avatar-{talla}` |
| `--ig-card-radius` | tu clase |
| `--ig-chip-{bg\|border\|padding\|radius\|text}` | tu clase |
| `--ig-input-*`, leídas en tu CSS | el papel: `--ig-bg-surface`, `--ig-border-control`… Se siguen poniendo igual |
| `--ig-menu-{bg\|border\|radius\|shadow}`, `--ig-menu-item-hover` | tu clase, en `MenuContent` o en `MenuItem` |
| `--ig-progress-h` | tu clase, como `ig-h-1`, o `size` |
| `--ig-rating-filled`, `--ig-rating-gap` | `--ig-warning` en el componente, tu clase |
| `--ig-sidebar-{bg\|border}` | tu clase |
| `--ig-sidebar-item-active`, `--ig-sidebar-item-hover` | `--ig-secondary` en el componente, tu clase en `SidebarItem` |
| `--ig-slider-thumb-bg` | `--ig-slider-thumb` |
| `--ig-spinner-color`, `--ig-spinner-w` | `variant`, tu clase |
| `--ig-stepper-dot-bg` | `--ig-stepper-dot` |
| `--ig-stepper-{dot-bg-active\|dot-bg-complete\|line-complete}` | `--ig-secondary` y `--ig-success` en el componente |
| `--ig-switch-bg`, `--ig-switch-bg-on` | `--ig-switch-track`, `variant` |
| `--ig-switch-thumb` | nada: sale de `--ig-switch-h` |
| `--ig-tab-*`, `--ig-tabs-gap` | tu clase; el color de la elegida, con `--ig-secondary` en el componente |
| `--ig-timeline-dot-bg`, `--ig-timeline-line` | `--ig-secondary` y `--ig-border-default` en el componente |
| `--ig-tooltip-padding`, `--ig-tooltip-radius` | `.ig-tooltip { … }` en tu CSS |

### Añadido

- **`closeLabel` en `ToastProvider`**: el nombre accesible del botón de cerrar de todos sus toasts,
  para otros idiomas. Sin la prop sigue siendo «Cerrar».
- **`MenuGroup`**: junta items de un `Menu` con `role="group"` y toma el nombre de la `MenuLabel`
  que lleve dentro, sin escribir ids; un `aria-label` o `aria-labelledby` tuyo tiene prioridad. Mete
  en uno cada conjunto de opciones (`MenuItem` con `checked`), como piden ARIA y el patrón APG. Con
  `multiple` puede haber varias elegidas a la vez (`role="menuitemcheckbox"`) y, con
  `closeOnSelect={false}` en `Menu`, el menú sigue abierto mientras se marcan.
- **`headingLevel` en `Accordion`**: el nivel del encabezado que envuelve cada cabecera, de 1 a 6 (3
  por defecto). Con `null` no hay encabezado: dentro de una navegación, o si ya lo pones tú.
- **Token `--ig-border-control`**: el borde de lo que se usa (campos, casillas, `Chip`,
  `Pagination`, botones de contorno). Llega a 5:1 sobre los fondos del DS.
- **Token `--ig-focus-ring-width`**: el grosor del anillo de foco de todos los componentes, 2 px (3
  px con `prefers-contrast: more`). Se cambia en `:root`.
- **Cómo volver al tema del sistema.** Con `localStorage.removeItem("theme")` y quitando
  `data-theme` de `<html>`, la página, `ThemeToggle` y `useTheme` lo siguen otra vez, en vivo.
- **`TableCell align` y `TableHeaderCell align`:** `"start"`, `"center"` o `"end"`, para los
  importes. `align="right"`, el atributo viejo de HTML, compilaba y no hacía nada; ya no compila. En
  HTML, `ig-table-cell-center` e `ig-table-cell-end`.
- **Una fila de `Table` con `aria-selected` se ve elegida:** `<TableRow aria-selected={elegida}>`.
  Que lo diga también una casilla, no solo el color.
- **El título de un `TimelineItem` puede ser un encabezado:** `title={<h3>Preparado</h3>}` se ve
  como los demás.
- **`Rating` tiene `disabled` y `form`**, como cualquier campo.
- **`Checkbox`, `Switch` y `Rating` se pintan como un error con `aria-invalid`.** En los radios va
  en el grupo: `<div role="radiogroup" aria-invalid>`.
- **`size="sm" | "md" | "lg"` en `NativeSelect` y `Textarea`**, con las mismas medidas que en
  `Input`. Clases nuevas: `ig-native-select-sm`, `ig-native-select-lg`, `ig-textarea-sm` e
  `ig-textarea-lg`.
- **`InputGroup` admite `NativeSelect` y `Button`**: un prefijo de teléfono, un buscador. Al lado de
  un `Input`, el desplegable mide lo que su texto y como mucho la mitad del grupo.
- **`AccordionContent` respeta tu `role`**: con más de unos seis paneles que puedan estar abiertos a
  la vez, pasa `role="group"` para no llenar la página de regiones.
- **`AccordionItem disabled`**: la sección no se puede abrir ni cerrar, y las flechas la saltan.
- **Más tipos con nombre**, para tus props: `AvatarShape`, `BadgeAppearance`, `CardAppearance`,
  `MenuItemVariant`, `MenuPlacement`, `NativeSelectSize`, `NavbarPosition`, `SkeletonShape`,
  `TableCellAlign`, `TableSize`, `TabsAppearance`, `TabsOrientation` y `TextareaSize`.
- **`Pagination getPageHref`: las páginas son enlaces**, que se abren en otra pestaña, se copian y
  los sigue un buscador. Con `onPageChange`, un clic normal solo lo llama: ahí va el `navigate` de
  tu router.
- **`Tabs` y `Accordion` admiten un `value` de tu propio tipo:** con `useState<"perfil" | "pagos">`,
  `onValueChange={setTab}` compila sin un `as`. Con `defaultValue`, `<Tabs<Seccion>
  defaultValue="perfil">`.
- **`container` de `ToastProvider` admite una `RefObject`**, como `Tooltip` y `MenuContent`.
- **`Chip onSelectedChange`**, con `selectable`: recibe si hay que elegirlo o dejarlo. `<Chip
  selectable selected={elegido} onSelectedChange={setElegido}>`.
- **`asChild` en todo lo que puede ser un enlace**: `Button`, `IconButton`, `MenuItem`,
  `NavbarLink`, `NavbarLogo`, `SidebarItem` y `BreadcrumbItem`, además de `Card`. El aspecto se lo
  lleva el elemento que pongas dentro, por ejemplo el de tu router: `<SidebarItem asChild
  icon={…}><Link href="/clientes">Clientes</Link></SidebarItem>`. Vale también un `<button>`: el que
  abre un menú desde la `Navbar` se ve como sus enlaces. Con `disabled`, el enlace se anuncia
  deshabilitado y se queda sin destino, también el de tu router: ni pulsarlo ni el menú contextual
  llevan a ningún sitio. Con `NavLink` de React Router sobra `active`: ya sabe si es la página en la
  que estás. Qué se puede poner dentro, y cuál de los dos `onClick` va primero, está en el README.
- **`variant="neutral"`, para lo que va sin color.** En `Card`, `Chip`, `MenuItem` y `Tooltip` es lo
  que ya pintaban sin `variant`, ahora con nombre. En `Badge`, `Button` e `IconButton` es nuevo: una
  insignia que solo informa, o un botón que no tiene que destacar («Cancelar»), con un relleno suave
  y borde, y también con `appearance="outline"` y `"ghost"`. No la tienen los que siempre necesitan
  un color para verse: `Checkbox`, `Pagination`, `Progress`, `Radio`, `Spinner`, `Switch`, `Tabs` y
  el punto de un `TimelineItem`.
- **`appearance="link"` de `Button` admite `variant`.** «Eliminar» puede ser un enlace rojo:
  `<Button variant="danger" appearance="link">`. En CSS, `ig-btn-link ig-tone-danger`. Sin `variant`
  sigue del color de los enlaces, y con `variant="brand"` es del de la marca.
- **`Avatar` admite una foto que puede faltar.** `<Avatar src={usuario.foto} alt={usuario.nombre}
  initials="AG" />` vale con `null` y `undefined`: salen las iniciales, y se lee el nombre.
- **`keepMounted` en `DialogContent` y `AlertDialogContent`** deja montado lo de dentro con el
  diálogo cerrado.
- **`initialFocus` en `DialogContent` y `AlertDialogContent`**: la ref de lo que recibe el foco al
  abrirse, en vez del primer control. `autoFocus` no vale para eso, porque React enfoca con el
  diálogo aún cerrado.
- **`--ig-menu-max-height`** en `.ig-menu-content`: el alto que queda libre en la ventana.
- **Cómo avisar de un fallo de seguridad, en privado:** está en [SECURITY.md](SECURITY.md).
- **Dos plugins y una orden que escriben solo las clases con prefijo que usas.** Con el de Vite 8,
  `reactigoded/vite`, o el de PostCSS, `reactigoded/postcss`, y `@reactigoded prefixes;` en tu hoja,
  detrás de `design.css`, tienes más de cien prefijos, y los que quieras a la vez: `md:ig-flex`,
  `dark:ig-hidden`, `md:hover:ig-shadow-lg`, `group-open:ig-rotate-180`, `@md:ig-grid-cols-2`. El de
  PostCSS vale en Next.js, con Turbopack y con webpack, y en todo lo que lo use. Sin ellos, `npx
  reactigoded prefixes src -o prefijos.css`. Con `@reactigoded utilities;` en lugar de
  `utilities.css` salen también las que no llevan prefijo, solo las tuyas: unos 25 KB menos. Cómo se
  ponen, y todos los prefijos, está en [CSS API pública](docs/CSSAPI.mdx).
- **Casi 1.200 clases sueltas más: ninguna familia se queda a medias.** Había `ig-pt-10` y no
  `ig-pr-10`; `ig-bg-brand` y no `ig-decoration-brand`; `ig--mt-4` y no `ig--mx-4`. Las que se
  parecen llevan ya los mismos pasos, y los que llegan a cada una están en
  [Espaciado](docs/Spacing.mdx). Entre las nuevas del todo: `ig-grid-cols-fill-64` (las columnas que
  quepan, sin `md:`), `ig-text-on-brand` (el color del texto encima de ese fondo), `ig-bg-danger/10`
  e `ig-bg-black/50` (casi transparentes), `ig-bg-clip-text` (un degradado dentro de las letras),
  `ig--space-x-2` (unos encima de otros), `ig--scale-x-100` (espejo), `ig--translate-1/2` (centrar),
  `ig-scroll-mt-16` (que una barra fija no tape el título), `ig-scrollbar-none`, `ig-wrap-anywhere`,
  `ig-delay-*`, `ig-hue-rotate-*` e `ig-justify-self-*`. `utilities.css` pasa de 21 a 28 KB con
  gzip; con el plugin pagas solo las que usas.
- **Con el plugin o la orden, cualquier paso, fracción, color u opacidad.** `ig-p-13`, `ig-w-9.25`
  (37 px), `ig-z-35`, `ig-w-5/7`, `ig-aspect-3/2`, `ig-border-neutral-300`, `ig-bg-brand/35`: si en
  la hoja está su familia, la clase sale, con prefijo y sin él. También con un color tuyo: con
  `colors: ["acme"]`, o `--color acme`, `ig-bg-acme` e `ig-text-acme/60` usan el `--ig-acme` de tu
  CSS.
- **`--ig-check-size`**: el lado de `Checkbox` y de `Radio`, con su marca y con el sitio donde se
  pulsa, que no baja de 24 px.
- **Un color tuyo en cualquier componente.** Es una clase que empieza como las demás, con el color y
  el del texto que va encima, y se pone en `className`: `<Button className="ig-tone-acme">`. Si las
  clases con prefijo te las hace el plugin o la orden, basta con nombrarlo en `colors`. Para que
  llegue a todos, `toast()` admite `className` y `Tooltip`, `contentClassName`, que va en la
  burbuja. La receta está en «Un color más», en la página de tokens.
- **El color de un componente también cambia con un prefijo**: `disabled:ig-tone-neutral`,
  `dark:ig-tone-info`, `md:ig-tone-acme`.
- **Clases sueltas del color de lo que las contiene**: `ig-bg-tone`, `ig-text-tone`,
  `ig-border-tone/50`… Una sección hecha con ellas cambia entera al cambiar su `ig-tone-warning` por
  otra.
- **`appearance="soft"` de `Card` vale también sin color**: el fondo es un poco gris.
- **El color vale también en los componentes que no tienen `variant`**: `Avatar`, `Breadcrumb`,
  `Navbar`, `Rating`, `Sidebar`, `Slider`, `Stepper` y `Table`. Va en `className`: `<Avatar
  className="ig-tone-info">`. En un `Stepper`, en la lista o en un solo `Step`. Y en cada `MenuItem`,
  que en `variant` solo tiene `"danger"`.
- **`ig-close`**, la × de cerrar, para lo tuyo: `<button type="button" class="ig-close"
  aria-label="Cerrar">×</button>`. Es del color del texto que la rodea, así que se lee en cualquier
  fondo en el que se lea él, y se pulsa en 24 × 24 px o más. Tiene dos tallas más, `ig-close-sm` e
  `ig-close-lg`, y una variable, `--ig-close-size`.
- **La altura de línea, también en pasos**: `ig-leading-3` a `ig-leading-10`, y cualquier otro con
  el plugin o la orden (`ig-leading-7.5`).
- **Token `--ig-border-width`**: el grosor de los bordes de todos los componentes, de `reset.css` y
  de las clases `ig-border` e `ig-divide-*` sin número. Vale 1 px y, con `prefers-contrast: more`,
  2: ahí engordan ahora también las líneas que separan, y un `IconButton` sigue midiendo lo que un
  `Button`. Ponlo con unidad, también para quitarlos: `0px`.
- **Variables para el desenfoque**, `--ig-blur-sm` a `--ig-blur-3xl`, con los nombres de sus clases,
  y **dos anchos más**, `--ig-container-3xs` y `--ig-container-2xs` (256 y 288 px), con
  `ig-max-w-3xs`, `ig-max-w-2xs` y los prefijos `@3xs:` y `@2xs:`.
- **Los ocho colores de la paleta valen en cualquier clase**, si te las hace el plugin o la orden:
  `ig-bg-vitreus`, `hover:ig-text-malum/60`, `ig-tone-cinis`. A dos les faltaba la variable del
  texto que va encima: `--ig-text-on-cinis` y `--ig-text-on-fundus`. `ig-tone-fundus` es el color de
  la página, para un botón encima de una banda de color.
- **Variables para lo que pinta el navegador**: los enlaces de `reset.css` (`--ig-link-color` y las
  del puntero encima y los visitados), el texto seleccionado (`--ig-selection-*`), la barra de
  desplazamiento (`--ig-scrollbar-*`) y el anillo de foco (`--ig-focus-ring*`). El CSS las leía ya;
  ahora su nombre es estable y están en la guía, en «Lo que pinta el navegador». También
  `--ig-disabled-opacity`, lo que se ve de un componente deshabilitado. `--ig-link-color` llega
  además a los trozos de la página que tienen otro tema.
- **El cristal es opaco para quien quita las transparencias de su sistema**
  (`prefers-reduced-transparency: reduce`; en Windows, «Efectos de transparencia»): `Card glass`,
  `Navbar glass` y las clases `ig-glass*`. Hoy se lo dicen a la página Chrome y Edge.

### Cambiado

- **Los `MenuItem` deshabilitados reciben el foco.** Las flechas, Inicio, Fin y la letra pasan por
  ellos, como pide el patrón APG, para que quien usa teclado o lector de pantalla sepa que están; el
  clic, Enter y Espacio no hacen nada. `disabled` vale también con `href`, y `aria-disabled` hace lo
  mismo. El aspecto apagado ya no depende de `reset.css`, y un `Tooltip` alrededor puede decir por
  qué.
  **Contrato DOM:** el item sale con `aria-disabled="true"` en lugar de `disabled`, y un enlace, sin
  `href`. Afecta a tests con `toBeDisabled()` y a CSS con `:disabled` sobre un item. Tus otros
  manejadores (`onKeyDown`, `onPointerDown`, `onDoubleClick`…) sí se ejecutan ahora: con el
  `disabled` nativo no llegaban.
- **Las cabeceras de `Accordion` son encabezados.** El botón de cada una, que ahora se llama
  `AccordionTrigger`, va dentro de un `<h3>`, como pide el APG, para que el acordeón salga al
  recorrer la página por encabezados con un lector de pantalla. El aspecto no cambia. **Si ya
  envolvías cada cabecera en tu propio encabezado, quítalo o pasa `headingLevel={null}`**: uno
  dentro de otro es HTML no válido y, si la página viene del servidor, React falla al hidratarla.
  **Contrato DOM/ARIA:** `<h3 class="ig-accordion-heading">` entre `.ig-accordion-item` y
  `.ig-accordion-trigger`; `ref`, `className` y las demás props van al botón.
- **El panel de `Tabs` solo es parada de Tab si hace falta.** Si empieza por algo que ya se enfoca
  (un botón, un enlace, un campo con su `<label>`), Tab va derecho a ello; si empieza por texto o
  por una imagen, sigue parando en el panel. El `tabIndex` que pases a `TabsContent` gana; antes se
  perdía. **Contrato DOM/ARIA:** en el primer caso el panel lleva `tabindex="-1"` y no `0`;
  `panel.focus()` sigue funcionando.
- **Las pestañas deshabilitadas de `Tabs` reciben el foco.** Las flechas, `Home` y `End` se las
  saltaban, y con teclado o lector de pantalla no se sabía que existían. Ahora pasan por ellas sin
  seleccionarlas; un `aria-disabled` puesto a mano vale lo mismo que `disabled`. Con `reset.css` ya
  no se suma su opacidad y el texto se lee algo mejor, y en alto contraste solo ellas van en gris.
  **Contrato DOM/ARIA:** `TabsTrigger disabled` lleva `aria-disabled="true"` en lugar del atributo
  `disabled`. Si las buscabas con `:disabled`, `[disabled]`, una utilidad `disabled:` o
  `toBeDisabled()`, usa `[aria-disabled="true"]`.
- **Las líneas que separan llegan a 3:1.** Las de tarjetas, tablas, acordeones, menús, diálogos,
  pestañas, `Divider`, `Stepper` y `Timeline` daban entre 1:1 y 1,7:1, y en el tema oscuro una
  tarjeta se confundía con el fondo. **Cambio visual:** `--ig-border-subtle` y `--ig-border-default`
  salen ahora de `--ig-neutral-500`; `--ig-border-strong` es tan fuerte como el borde de los
  controles, y el de las tarjetas de cristal (`--ig-glass-border`) también sube. Si las prefieres
  suaves, vuelve a poner los valores de antes: `#1f2f2f` y `#2a3f3f` en el tema oscuro, `#e8e0f0` y
  `#d0c8e0` en el claro.
- **Todo se importa de `reactigoded`, también desde un Server Component.** El paquete trae un
  fichero por componente, cada uno con su `"use client"` si lo necesita. Antes, en Next.js, un
  `import { Dialog }` desde un Server Component pasaba el typecheck y fallaba al construir. Cada
  página carga solo los componentes de cliente que usa; con webpack, añade a tu `next.config` la
  línea que da el README. El código se publica sin minificar: lo minifica tu bundler, y en las
  DevTools cada componente sale con su nombre.
- **`Breadcrumb`, `Card`, `Navbar`, `NavbarNav`, `SidebarItem`, `SidebarNav` y `Switch` ya no son
  componentes de cliente**: se pintan en el servidor sin mandar JavaScript al navegador.
  `SidebarItem`, además, ya no exige estar dentro de `Sidebar`.
- **`npm install reactigoded` lo trae todo.** `clsx` y `@floating-ui/react` ya no se instalan a
  mano: pasan de `peerDependencies` a `dependencies`. Si los tenías solo por esto, puedes quitarlos
  de tu `package.json`. React lo sigue poniendo tu app. Y si ella usa una `@floating-ui/react`
  anterior a la `0.27.20`, npm pone esa al lado, solo para `reactigoded`: con las primeras `0.27`, que
  `rc.4` admitía, en `Menu` no iban las flechas.
- **Los navegadores que hacen falta llevan ya su número: Chrome y Edge 138, Firefox 152 y Safari 26.2, o
  más nuevos.** El README solo pedía las dos últimas versiones de cada uno. Firefox 152 es el primero
  donde `Textarea autoSize` crece con lo que se escribe. Las hojas pierden los prefijos que solo pedían
  otros más antiguos (`-webkit-backdrop-filter`, `-webkit-mask-*`, `-webkit-background-clip` y
  `-webkit-print-color-adjust`). Si tu app llega a ellos, los ponen Vite, Next.js o Autoprefixer.
- **Las clases que hacen una sola cosa (`ig-flex`, `ig-p-4`…) tienen su propia hoja, y ahora sí
  hacen efecto en un componente.** `reactigoded/styles/utilities.css` va en `design.css` detrás de
  los componentes: `<Button className="ig-p-8 ig-rounded-none">` cambia el relleno y las esquinas, y
  antes no hacía nada. El anillo del foco se mantiene. Quien ya tiene sus propias utilidades
  (Tailwind…) puede importar solo `tokens.css`, `base.css` y `components.css`: 17 KB con gzip en vez
  de 45. **Si importabas `components.css` suelta y usabas estas clases, añade `utilities.css`
  detrás.**
- **Las clases con prefijo (`hover:ig-underline`, `peer-checked:ig-flex`…) se generan de las clases
  sueltas, y no falta ninguna.** Se escribían a mano: faltaban 229, 90 tenían mal el nombre
  (`hover:ig-w-half`; la clase es `ig-w-1/2`) y `hover:ig-space-x-4` movía la caja en vez de separar
  a sus hijos. Para una página sin build quedan dieciséis hojas hechas en
  `reactigoded/styles/prefixes/`, una por prefijo y con todas las clases, también del tamaño de la
  pantalla (`md.css`) y del tema (`dark.css`). Cada una pesa unos 29 KB con gzip; la de `dark`, el
  doble. El orden en que se cargan está en [CSS API pública](docs/CSSAPI.mdx). **Contrato:**
  desaparecen `styles/state.css` y `styles/state/*.css`, las versiones con prefijo de las clases de
  componentes (`hover:ig-spinner-brand`) y las de `ig-ring-offset-*`, que no tenían clase.
- **Cambiar el color de marca cambia todo lo que lo lleva.** Cambiar `--ig-brand` no hacía nada:
  los componentes leían el color de la paleta. Ahora ellos, las clases sueltas y sus estados leen
  los seis colores por su papel. Tu marca son dos tonos, uno para cada tema (`--ig-vitreus-lux` y
  `--ig-vitreus-nox`); la receta está en el README y en Design Tokens, también para sacarlos de un
  solo color o para cambiar un trozo de la página. Los tonos de la paleta y las esquinas
  (`--ig-rounded*`) pasan a ser nombres estables.
  Si no cambias nada, los componentes se ven igual. De las clases sueltas, `ig-gradient-{color}` va
  del color a transparente (en el tema claro no se veía ningún degradado), `ig-text-gradient-{color}`
  se lee en los dos temas y `ig-filter-{color}` tiñe del color que dice.
- **Una clase tuya le gana siempre al DS.** Cada regla de `components.css` pesa una sola clase, así
  que basta con que tu hoja vaya detrás. Antes no podías cambiar desde `className` el color, el
  fondo o el relleno de las celdas de `Table`, las pestañas, el título de `DialogHeader`, el botón
  con el puntero encima y otras 58 partes.
  Pesan más el anillo de foco, lo que está cerrado (`Dialog`, `TabsContent`, `AccordionContent`) y
  los modos de colores forzados, más contraste e impresión. Detalle en [CSS API
  pública](docs/CSSAPI.mdx#tu-css-encima).
  De paso, un botón deshabilitado ya no cambia con el puntero encima, el addon de un campo no gana
  un borde doble con más contraste y `<Divider variant="brand" dashed />` sale discontinuo.
- **Cada componente se ve igual con `reset.css` y sin él, también con el puntero encima, pulsado o
  deshabilitado.** Su clase dice ya todo lo que le ponían el navegador o esa hoja: el peso, el
  tamaño y el interlineado de la letra, el relleno, las esquinas y los márgenes. Vale también contra
  otras hojas: con `* { margin: 0 }`, un diálogo sigue en el centro. `reset.css` queda para el resto
  de la página. **Cambio visual:** las estrellas de `Rating` van más juntas (32 px cada una, no 56);
  la raya de la pestaña elegida y las cabeceras de `Accordion` tienen las esquinas rectas; un `Chip`
  que se elige mide de alto lo mismo que los demás; `HelperText`, `ErrorText`, `Table` y `Slider` no
  dejan margen alrededor: el hueco lo pone quien los coloca. Solo `Button`
  se encoge un poco al pulsarlo.
- **`design.css` ya no cambia tu página, solo sus componentes.** Al imprimir ponía todo en negro y
  sin fondo, escondía cualquier `<nav>` y añadía su dirección a cada enlace; con `prefers-contrast:
  more` subrayaba todos los enlaces, y en pantalla suavizaba cualquier desplazamiento, también el de
  un router al cambiar de página. La dirección de los enlaces en papel pasa a `reset.css`. Si
  quieres el desplazamiento suave: `html { scroll-behavior: smooth; }`. **Al imprimir, los
  componentes salen con los colores del tema claro,** también en una página oscura, y conservan su
  fondo los que no se entienden sin él: `Avatar`, `Badge`, `Checkbox`, `Chip`, `Divider`,
  `Progress`, `Radio`, `Slider`, `Stepper`, `Switch`, `Timeline` y la pestaña elegida. Tampoco salen
  ya los botones de cerrar ni los `Tooltip`.
- **Cada clase CSS lleva el nombre de su componente**, y la que cambia algo se suma a la suya en vez
  de sustituirla: `ig-btn ig-btn-outline`, `ig-divider ig-divider-vertical`,
  `ig-breadcrumb-item ig-breadcrumb-item-active`. La talla normal no lleva clase. Si solo usas React
  no cambia nada; en HTML escrito a mano o en tu CSS, los nombres nuevos están en la tabla.
- **`Stepper` es una lista, y cada paso que se puede pulsar, un `<button>`.** La etiqueta va dentro
  del paso y se ve siempre: `<Step>Datos</Step>`. A cada paso se llega con Tab y se elige con Intro,
  con Espacio o con un clic, también en la etiqueta; un `<fieldset disabled>` los bloquea. Las
  flechas ya no hacen nada: cada pulsación cambiaba de paso y nada avisaba de que existían. Con
  `active` igual al número de pasos salen todos completados. `getStepLabel` ya no recibe `label`: la
  etiqueta se lee aparte. **Contrato DOM/ARIA:** es un `<ol>` con sus `<li>`, y eso reciben los
  `ref`; también cuando solo informa se oye qué pasos están completados. En HTML, `ig-step` es ahora
  el paso entero, con su `ig-step-active` o `ig-step-complete`, e `ig-step-dot`, su círculo; el paso
  pinta su línea y desaparecen `ig-step-item*`, `ig-step-line*`, `ig-stepper-labeled` e
  `ig-step-interactive`.
- **`ThemeToggle` con `theme` solo avisa.** Llama a `onThemeChange` y ya no pone `data-theme` ni
  escribe en `localStorage`: antes le cambiaba a next-themes su «system» guardado. Si contabas con
  que cambiara la página, no le pases `theme`, o pásale el de `useTheme()` con su `setTheme`.
- **`ThemeToggle` sigue el tema del sistema hasta que alguien elige uno.** Antes arrancaba en
  oscuro: con el sistema en claro, montarlo volteaba la página y lo dejaba guardado. Para lo de
  antes, `<ThemeToggle defaultTheme="dark" />`; `defaultTheme` ya no se guarda. Si usas el script
  del README para el `<head>`, cópialo otra vez: ahora solo pone un tema que esté guardado.
- **`ThemeToggle` dice «Tema oscuro»**, y no «Dark» o «Light» según el tema. Otro texto va dentro,
  como en `Switch`: `<ThemeToggle>Modo noche</ThemeToggle>`, y es también su nombre para un lector
  de pantalla. Con solo un icono: `<ThemeToggle aria-label="Tema oscuro"><Luna /></ThemeToggle>`. Ya
  no admite una función: si el icono cambia, lee el tema con `useTheme()`.
- **`Progress` se llama «Progreso» por defecto**, y ya no «40 por ciento completado»: di qué mide
  con `aria-label`. El porcentaje lo dice el lector de pantalla. Si lo que se lee no es un
  porcentaje, `formatValue` recibe el valor y el máximo: `` formatValue={(v, max) => `${v} de
  ${max}`} ``.
- **El avatar de `Skeleton` tiene los tamaños de `Avatar`:** `<Skeleton shape="avatar" size="lg"
  />`. El `"avatar-lg"` de antes medía 64 px y salía cuadrado; lo que mide eso es `size="xl"`. En
  CSS, el tamaño es la misma clase del avatar: `ig-skeleton-avatar ig-avatar-lg`.
- **Los `children` de `TimelineItem` van debajo de `date`, `title` y `description`,** y ya no los
  sustituyen: `<TimelineItem date="3 dic" title="Enviado"><Button>Seguir el
  envío</Button></TimelineItem>`.
- **`Timeline` es una `<ol>` y `TimelineItem`, un `<li>`.** Solo lo nota quien tipa el `ref`:
  `useRef<HTMLOListElement>` y `useRef<HTMLLIElement>`.
- **`Slider` solo admite números** en `value`, `defaultValue`, `min` y `max`; `step` admite además
  `"any"`. Si tienes el valor en texto, pásalo por `Number()`.
- **`Slider` va siempre en una caja, y `className` y `style` van a ella**; antes iban al `<input>`.
  Lo demás, también `ref`, sigue en el `<input>`. Poner o quitar `showValue` ya no lo vuelve a
  crear: se puede enseñar el número solo mientras se arrastra. **Cambio visual:** mide 24 px de
  alto, y el tirador ya no pisa lo que tenga encima o debajo.
- **Un `Rating` sin nota no envía nada**; antes enviaba `"0"`. Donde leías `datos.get("nota") ===
  "0"`, ahora es `null`, igual que con un grupo de radios sin marcar.
- **Los tipos ya no admiten lo que no hacía nada**, y TypeScript te lo dice. Se perdían, o las pisaba
  el componente:
  - `Accordion`: `id` y `type` del botón, e `id` del panel.
  - `Avatar`, `Pagination`, `Progress`, `Rating`, `Skeleton` y `Spinner`: `children`.
  - `Chip` con `selectable`: `type` y `onChange`.
  - `Menu`: `role` en todas sus partes, y `tabIndex` y `onSelect` en `MenuItem`.
  - `Progress`, `Rating`, `Skeleton`, `SkeletonContainer` y `Spinner`: `role`.
  - `Rating`, `Slider`, `Stepper` y `Tabs`: `onChange`. El suyo es `onValueChange` u
    `onActiveChange`.
  - `Slider`: lo que un rango no tiene, como `required`, `readOnly` o `placeholder`.
  - `Tabs`: `id`, `role`, `type` y `tabIndex` de `TabsTrigger`; `id`, `role` y `hidden` de
    `TabsContent`, y `role` de `TabsList`. Para encontrarlos en un test, el rol y el nombre, o un
    `data-testid`.
  - `ThemeToggle`: `name`, `value`, `defaultValue`, `form`, `required` y `readOnly`.
  - `Tooltip`: lo que no es suyo, también lo mal escrito. `ref`, `onClick` y `className` van en su
    hijo; `data-*` y `aria-*` siguen valiendo.
  - Los `aria-*` que ya pone el componente: `aria-expanded` y `aria-controls` en `AccordionTrigger` y
    `SidebarToggle`; `aria-selected` y `aria-controls` en `TabsTrigger`; `aria-labelledby` en
    `AccordionContent` y `TabsContent`; `aria-orientation` en `TabsList`; `aria-pressed` en un `Chip`
    con `selectable`, y `aria-valuenow`, `aria-valuemin` y `aria-valuemax` en `Progress`. En JSX,
    TypeScript no avisa de estos: no mira los nombres con guion.
- **En `Checkbox`, `Radio` y `Switch`, `style` va a la etiqueta, con `className`.** Antes caía en el
  `<input>`, que no se ve. Lo demás sigue yendo al `<input>`.
- **`ErrorText` ya no lleva `role="alert"`**: anuncia el mensaje sin interrumpir, con
  `aria-live="polite"`. Si lo buscabas en un test con `getByRole("alert")`, búscalo por su texto.
  Para varios errores a la vez, mejor un resumen en un solo `Alert`.
- En `NativeSelect`, `size` es la talla y ya no el número de filas de HTML, que no se veía bien.
  Para una lista abierta, `multiple`, o un `<select size={4}>` tuyo.
- Las piezas de un `InputGroup` son sus hijos directos. Un `Input` dentro de un `<div>` tuyo se ve
  como uno suelto.
- **En `Accordion`, volver a pulsar la sección abierta la cierra**: `collapsible` es `true` por
  defecto. Si quieres que solo se cierre al abrir otra, `collapsible={false}`.
- **`AccordionTrigger` recibe el `onClick` nativo**, que se llama antes de abrir o cerrar; con
  `preventDefault()` no cambia nada. Su `onOpenChange` desaparece: no avisaba si la sección la
  cerraba otra. Para saber qué está abierto, `onValueChange` en `Accordion`.
- **`selected` y `disabled` de `Chip` solo existen con `selectable`**.
- **La × de un `<Toast>` suelto sale solo si le pasas `onDismiss`**: antes salía siempre, aunque no
  hiciera nada.
- **`<ToastProvider container={null}>` pinta en `document.body`**, igual que sin la prop. Antes
  pintaba los toasts donde estuviera el provider; si lo usabas en tus tests, búscalos con `screen` y
  no dentro de tu `container`.
- **`.ig-badge` sin color** es del color del texto de la página: el gris que tenía no llegaba al
  contraste de los demás.
- **La × de un `Chip` se llama «Eliminar Madrid»**, con el texto del chip. Los tests que la busquen
  por «Eliminar» tienen que cambiar el nombre. Si ese texto lo pinta un componente, no se sabe:
  dilo con `removeLabel`, que sigue mandando.
- **`Badge` y `Chip` no se estiran** dentro de un `flex` o un `grid`: miden lo que su texto, también
  en una columna o al lado de un título grande.
- **`reset.css` le quita a `<fieldset>` el marco y el relleno del navegador.** Tampoco ensancha ya
  la página en una pantalla estrecha. Si lo usas para agrupar campos, puedes borrar los `ig-m-0
  ig-p-0 ig-border-0` que le pusieras.
- **Un elemento con la clase `ig-btn` y `aria-disabled="true"` se ve deshabilitado y no se puede
  pulsar con el ratón.** Antes se veía y se pulsaba como los demás.
- **`Card` usa `asChild` en vez de `as`**: `<Card as="a" href="/curso">…</Card>` pasa a ser `<Card
  asChild><a href="/curso">…</a></Card>`. Vale cualquier elemento o componente, como el `Link` de tu
  router.
- **`Card interactive` es solo aspecto.** Una card que se pulsa es un `<button>` o un enlace: `<Card
  asChild interactive><button type="button" onClick={abrir}>…</button></Card>`. Con `role="button"`
  y `onClick` en el `<div>` ya no entra en el tabulador ni responde a Enter y Espacio.
- **`Card` lleva `position: relative`**, para que un enlace de dentro la ocupe entera y siga
  habiendo sitio para otros botones: hay un ejemplo en su página. Si dentro de una card tienes
  algo con `position: absolute` que se colocaba respecto a un elemento de fuera, ahora se coloca
  respecto a la card.
- **`ig-btn` sola es el botón neutro.** Antes no tenía fondo, borde ni color propios. Si la usabas
  de base para un botón tuyo, da esos tres valores en tu clase.
- **`ig-btn-outline` e `ig-btn-ghost`, sin color detrás, se rellenan más al pasar por encima**, para
  que se note en el tema oscuro.
- **`alt` da nombre al `Avatar` también cuando solo se ven las iniciales**, y con él ya no hace
  falta `aria-label`. El nombre va en la foto o en las iniciales, y no en el `<div>`: si lo buscas
  en un test, `getByRole("img", { name })` vale para los dos.
- **Un `Button` no se encoge en una fila.** Si le dabas `width: 100%` al lado de otro elemento,
  ahora se sale: usa `block`, y se reparten el ancho.
- **El `Dialog` aparece con un fundido**, sin crecer ni bajar.
- **`size` de `Dialog` da el ancho**: 24, 32, 48 o 64rem, sin pasar del 90 % de la ventana y haya lo
  que haya dentro. Antes era un máximo y la caja medía lo que su contenido; para eso, `style={{
  width: "fit-content" }}`.
- **Lo de dentro de un `Dialog` o un `AlertDialog` se monta al abrirlo y se quita al cerrarlo**:
  cada vez se empieza de cero. Antes estaba siempre montado, y al volver a abrir seguía lo escrito.
  Para que siga, `keepMounted`; si reiniciabas el formulario a mano al cerrar, ya no hace falta.
- **`placement` de `Menu` admite los doce valores de `Tooltip`** y dice por dónde se abre y con qué
  borde del botón se alinea; por defecto, `"bottom-start"`. **Cuidado**: `"left"` y `"right"` siguen
  compilando, y ahora abren al lado del botón.
- **`role="tooltip"` va en la burbuja, que solo está mientras se ve.** Si en tus pruebas buscabas
  con `getByRole("tooltip")` una ayuda cerrada, mira la descripción del botón:
  `toHaveAccessibleDescription("…")`.
- **`children` de `Tooltip` admite cualquier `ReactElement`**: ya compila pasarle el que recibe un
  componente tuyo.
- **La ayuda que sale en el editor**, revisada en todos los componentes: corta, con lo que hacen hoy
  y con ejemplos que se pueden copiar.
- **La página en la que estás puede ser un enlace en `Breadcrumb`**: un `BreadcrumbItem` con
  `active` admite `href` y lleva `aria-current="page"`. Sin `href`, un `BreadcrumbItem` es un
  `<span>`, y no un `<a>` que no lleva a ningún sitio.
- **`NavbarMenuButton` se llama «Menú»**, no «Abrir menú», que con el menú abierto decía lo
  contrario. Si le pones texto, se llama como el texto.
- **`Breadcrumb` es una lista**: dentro del `<nav>` hay un `<ol>`, y cada nivel es un `<li>` con su
  separador. En React se ve igual; si escribes las clases en HTML, copia la estructura nueva de
  Storybook → «CSS API pública».
- **`SidebarToggle` se llama «Barra lateral»**, plegada o no; cómo está lo dice `aria-expanded`. Si
  le pones texto, se llama como el texto.
- **`SidebarNav` se llama «Menú lateral»**, para no llamarse como el `NavbarNav` de la misma página.
  `NavbarNav` sigue siendo «Principal».
- **El README, escrito de nuevo**: solo lo que hace falta para usar la librería. Es también la
  portada de igoded.es, y la página de npm lleva allí. Cómo cambiar la librería está en
  `CONTRIBUTING.md`.
- **La web de documentación, igoded.es, revisada entera.** Las páginas salen en el tema elegido, con
  las letras y los colores del sistema (eran siempre blancas), y sus tablas se ven como tablas. La
  de cada componente enseña también las props de sus partes, con ejemplos que tienen el nombre y los
  textos en español. Los colores, el contraste, el espaciado, las variantes y la «CSS API pública»
  están escritos de nuevo: dicen qué nombres son estables, y sus recetas y sus cifras las comprueba
  un test. El catálogo va por orden alfabético, y hay una página entera de ejemplo con `Navbar` y
  `Sidebar`. Los enlaces a un ejemplo suelto cambian de dirección.
- **La caja de una `Table` con `scrollable` se llama «Tabla con desplazamiento horizontal»** si la
  tabla no tiene nombre. Decía «scroll», que una voz en español lee mal.
- **Anillo de foco para un elemento tuyo**: la clase `ig-focus-ring` le pone el de los componentes,
  que sale al llegar con el teclado. Sustituye a `ig-focus:ring` e `ig-focus:outline-none`, que
  había que poner juntas: con la segunda sola, el foco dejaba de verse.
- **Con `reset.css`, los enlaces que escribes a mano van subrayados.** Dentro de un párrafo solo los
  distinguía el color, y entre el suyo y el del texto hay 1,06:1 en el tema claro y 1,02:1 en el
  oscuro: quien no ve bien los colores no los encontraba. **Cambio visual.** Los de los componentes
  siguen igual. A uno suelto se lo quita `ig-no-underline`; a todos, `a { text-decoration: none }`.
- **`Button size="sm"` mide 32 px de alto, como los campos de esa talla.** Medía 35, y en una fila o
  en un `InputGroup` con un `Input size="sm"` no casaban. La letra no cambia. Y el botón que abre un
  `Dialog` o un `Menu`, cuando es el del DS, mide lo que un `Button`: 39 px, en vez de lo que diera
  la fuente de la página.
- **`info` ya no se confunde con `secondary` en el tema oscuro.** Eran casi el mismo color: ΔE de
  0,052 en OKLab, cuando todas las demás parejas pasan de 0,07. Ahora es un azul más vivo, `#8bc3ff`
  en vez de `#b1ccf7`, a 0,088, y se lee de sobra: más de 8,5:1 sobre cualquier fondo. `Progress` y
  los degradados con dirección usan ese tono en los dos temas, así que cambian también en el claro.
  **Cambio visual.**
- **Pide React 19, y no cualquier versión posterior.** El rango pasa de `>=19.0.0` a `^19.0.0`: con
  el otro, npm instalaría el paquete junto a un React 20 que nadie ha probado, sin avisar. Cuando
  salga, se prueba y se amplía. Los tipos de React (`@types/react`) van también, como opcionales,
  para que el paquete use los de tu aplicación y no los de otra del mismo repositorio.
- **Un solo nombre para cada clase suelta.** Cuarenta y dos repetían a otra (`ig-pi-4`, a `ig-px-4`;
  `ig-inline-size-full`, a `ig-w-full`), y otras no decían qué cambian: `ig-flat` es ahora
  `ig-transform-flat`. Las parejas están en la tabla del principio. Las de dos lados (`ig-px-4`,
  `ig-my-2`, `ig-inset-x-0`, `ig-border-y`…) se escriben con la propiedad lógica: en horizontal no
  cambia nada, y en una escritura vertical siguen al texto.
- **Las variables de un componente hacen efecto en toda la página, en un trozo o en uno solo**, con
  `style`, y le ganan a la talla y a la variante: `<Avatar size="lg" style={{ "--ig-avatar-size":
  "6rem" }} />`. Antes, muchas solo funcionaban en `:root`. Son las que hacen falta para
  llegar a donde no llega una clase, y sus nombres son estables.
- **Un papel cambiado en un componente llega a todas sus partes.** Con `--ig-secondary` en un
  `Stepper`, un `Timeline`, un `Slider` o unas pestañas cambiaba el texto y no el relleno. Lo mismo
  con las esquinas y el espaciado: `--ig-rounded-lg: 0` en un trozo de la página no llegaba a `Card`
  ni a `Alert`.
- **El color de un componente es la misma clase en todos.** Va con la que le da nombre: `ig-btn
  ig-tone-danger`, `ig-alert ig-tone-danger`, `ig-badge ig-badge-outline ig-tone-danger`. Antes cada
  uno tenía las suyas: eran 120 nombres y son 7, contando `ig-tone-neutral`, que lo quita. Si solo
  usas React no cambia nada; en HTML escrito a mano o en tu CSS, los nombres nuevos están en la
  tabla.
- **La × de cerrar es la misma en `Alert`, `Toast`, `Dialog` y `Chip`.** Es del color del texto que
  tiene al lado, también en un `Chip` de color, y con el puntero encima lleva un fondo suave en los
  cuatro.
- **`DialogClose` con texto es un `Button` pequeño con `appearance="ghost"`**, lleve o no `aria-label`.
- **Los botones que traen los componentes son como los de `Button`.** `DialogTrigger`,
  `AlertDialogTrigger` y `MenuTrigger` sin `asChild` son un botón neutro, y no el gris del navegador
  ni uno sin fondo. En `className` admiten las clases de un botón: `<MenuTrigger
  className="ig-btn-outline ig-tone-brand">`. `SidebarToggle` es uno de contorno y
  `NavbarMenuButton`, uno cuadrado sin borde. **Cambio visual:** miden de alto lo que un `Button`,
  su texto pesa lo mismo y en una fila no se encogen por lo que tienen al lado.
- **Las duraciones, las curvas y los filtros de estado se cambian desde sus variables.**
  `--ig-duration-*`, `--ig-ease*` y `--ig-filter-hover` llegan ahora a las transiciones ya hechas
  (`--ig-transition-fast`…), a las animaciones de entrada, a las clases `ig-transition-*` e
  `ig-delay-*`, a los diálogos y a los botones: muchos tenían el número escrito. Lo que un botón se
  oscurece al pulsarlo es `--ig-filter-active`, nueva, con su clase `ig-filter-active`.
- **Los anchos de pantalla se miden en `rem`.** `md:` y los demás prefijos, `ig-container`, `Navbar`
  y `--ig-screen-*` cambian en los mismos anchos de antes, y con una ventana más ancha para quien ha
  agrandado la letra de su navegador, al que le cabe menos. En tu CSS, lo mismo que `md:` es `@media
  (width >= 48rem)`.
- **El hueco de un botón mide de alto lo que un `Button`.** `<Skeleton shape="button" />` se quedaba en
  36 px, 3 menos, y la página daba un salto al cargar. Tampoco se encoge ya en una fila. **Cambio
  visual.**

### Corregido

- **`ThemeToggle` no se enteraba de los cambios de `useTheme`.** Con los dos en la página,
  `setTheme("light")` la dejaba en claro y el interruptor seguía en «Dark»; después de un clic
  tampoco llegaba el cambio hecho en otra pestaña, y al montarse más tarde (unos ajustes que se
  abren) devolvía la página al tema guardado. Ahora manda el último cambio, lo haga quien lo haga: el
  interruptor lo sigue y, con `storageKey`, lo guarda. `useTheme` sigue sin guardar nada y
  `onThemeChange` sigue siendo solo para la acción del usuario en el interruptor.
  **Qué cambia:** con un `ThemeToggle` montado, un cambio de `useTheme` o de `data-theme` queda
  guardado. Si no lo quieres, `storageKey={null}`.
- **Cerrar un `Dialog` o un `AlertDialog` cerraba también el que lo contiene.** Una confirmación
  abierta desde un formulario se llevaba el formulario por delante, con su botón o con Escape. Ahora
  se cierra solo la de dentro. El `onClose` de `DialogContent` tampoco se llama ya al cerrarse un
  diálogo que está dentro, igual que el evento `close` del navegador.
- **Un `Dialog` que se volvía a abrir nada más cerrarlo se cerraba solo.** El navegador avisa del
  cierre un poco después, y el aviso llegaba con el diálogo ya abierto otra vez. Ahora no cuenta, ni
  llama a `onClose`. En tests, un `close` simulado sobre un diálogo abierto ya no hace nada: llama a
  su método `close()`.
- **Los `Dialog` anidados que se abrían a la vez salían en el orden contrario.** Pasaba, por ejemplo,
  con `defaultOpen` en los dos: el de dentro quedaba tapado por el que lo contiene, y sin responder.
- **Un diálogo con `closeOnEsc={false}` se cerraba al insistir con Escape.** Chromium deja cancelar
  el cierre una o dos veces y después cierra sin preguntar. Ahora Escape no lo cierra por mucho que
  se pulse: deja siempre un botón para salir. Tampoco se cierran ya dos diálogos con un solo Escape,
  que pasaba si se abrían por código, sin un clic de por medio: se cierra el de encima.
  **Contrato DOM:** llevan `closedby="none"` ese `<dialog>` y todos los que tengan otro encima,
  mientras lo tengan. En los demás casos se respeta el `closedby` que pongas. Como el navegador ya no
  intenta cerrarlo, con `closeOnEsc={false}` Escape tampoco llama a `onCancel`.
- **Escape cerraba un `Dialog` controlado aunque el padre no lo aceptara.** Si no se cambiaba `open`,
  quedaba cerrado en la página y abierto para React. Ahora Escape lo pide por `onOpenChange`, como el
  botón y el fondo, y hasta que no cambies `open` sigue abierto: ya se puede preguntar antes de
  cerrar. `onOpenChange` llega ahora antes que `onClose`, y el `onCancel` de `DialogContent` es solo
  el de ese diálogo, no el de los que lleve dentro.
- **Las flechas de `Rating` paraban en los extremos.** Ahora de la última estrella pasan a la primera
  y al revés, como el ejemplo de valoración del APG y los radios del navegador.
- **`Rating` con decimales no se podía alcanzar con el teclado.** Con una nota media, `value={3.5}`,
  ninguna estrella era la marcada: ni entraba el foco ni se anunciaba nada. Ahora lo es la última que
  está llena, la tercera. El valor que va al formulario no se redondea.
- **Los toasts de `ToastProvider` podían quedarse sin anunciar.** Cada uno era su propia región viva
  y entraba en la página con el texto puesto, y un lector de pantalla solo anuncia bien lo que cambia
  en una región que ya conocía. Ahora la región es el contenedor, que está desde el principio.
  **Contrato ARIA:** el contenedor gana `aria-live="polite"`; dentro, los toasts que eran
  `role="status"` pierden el rol y el `aria-live`. Los `danger` y `warning` de `Toast` y de `Alert`,
  también sueltos, siguen con `role="alert"` y pierden `aria-live="assertive"`, que VoiceOver de iOS
  podía leer dos veces. Si en tus tests los buscas con `getByRole("status")`, búscalos por su texto.
- **`Menu`: Shift+Tab dejaba el menú abierto.** Ahora lo cierra y deja el foco en su botón. Un
  `preventDefault()` en el `onKeyDown` de `MenuItem` o de `MenuContent` lo evita. Tab no cambia.
- **El `aria-controls` de `MenuTrigger` apuntaba a un menú que no estaba.** Ahora sale solo con el
  menú abierto, con y sin `asChild`. Afecta a tests que lo busquen con el menú cerrado.
- **`Menu`: al irse el item que tenía el foco, el teclado dejaba de responder.** El foco caía en la
  página (por ejemplo, con `closeOnSelect={false}` y un item que se quita al pulsarlo). Ahora lo
  recoge el menú y las flechas y las letras siguen, también si lo que pasa es que lo esconde tu CSS.
- **`Menu`: con un icono delante del texto, la letra no encontraba el item.** Un emoji, o las letras de
  una fuente de iconos (`<span aria-hidden="true">delete</span>`), contaban como el principio. Ahora lo
  encuentra por la primera letra de lo que se lee.
- **`Menu`: abierto con el ratón, Inicio y Fin movían la página.** Ahora llevan a la primera opción y a
  la última, como cuando se abre con el teclado.
- **`Menu`: si su botón desaparecía con el menú abierto, el menú seguía ahí solo**, en la esquina de la
  página o donde estuviera, y se podían elegir sus opciones. Por ejemplo, con un botón que solo sale
  en el móvil, al girarlo. Ahora se cierra, lo quite tu CSS o React.
- **`Tooltip`: si React quitaba su botón con la ayuda a la vista, la burbuja se quedaba en la página
  para siempre.** Por ejemplo, con un componente tuyo que deja de pintarlo al pulsarlo.
- **La cabecera de `Accordion` que no se puede cerrar no lo decía.** Es la abierta con
  `collapsible={false}`. **Contrato DOM/ARIA:** lleva `aria-disabled="true"`, como pide el APG, y el
  cursor normal; sigue recibiendo el foco.
- **Las flechas de un `Accordion` entraban en el que hubiera dentro de uno de sus paneles.** Ahora
  cada uno recorre solo sus cabeceras.
- **«Abrir todo» en un `Accordion` con `type="multiple"` solo abría la última sección**, si lo hacías
  pulsando las cabeceras desde tu código: cada clic partía de lo que estaba abierto antes del primero.
  Con `value` la lista la llevas tú: para abrirlas todas, pásala entera.
- **Las flechas se quedaban atascadas en lo que esconde tu CSS.** Con un `MenuItem`, un `TabsTrigger`
  o un `AccordionItem` que solo se ve en el móvil, en una pantalla ancha no pasaban de él, y `Tabs`
  elegía una pestaña que no se veía. Ahora se lo saltan. Y si en `Pagination` escondes los números,
  al llegar a un extremo el foco ya no se pierde: pasa al otro botón.
- **Con la pestaña elegida escondida por tu CSS, Tab se saltaba la lista entera de `Tabs`.** Ahora
  entra por la primera que se ve; la elegida sigue siendo la misma.
- **El `aria-controls` de las pestañas sin seleccionar apuntaba a paneles que no existen.**
  **Contrato DOM/ARIA:** ahora lo lleva solo la seleccionada, también con `keepMounted`.
- **`Tabs` podía empezar en una pestaña deshabilitada.** Sin `value` ni `defaultValue`, o con un
  `defaultValue` que no existe, se selecciona la primera que no lo esté; si lo están todas, la
  primera.
- **`Rating`, `Tabs` y `Accordion` se quedaban con atajos del navegador.** Con el foco en
  uno de ellos, Alt+← no volvía a la página anterior ni Ctrl+Fin iba al final. Ahora dejan pasar las
  flechas, Inicio y Fin que lleven Alt, Ctrl o Meta.
- **Se ejecuta la limpieza que devuelve tu `ref` (React 19).** En `Checkbox`, `Switch`, `Input`,
  `Textarea`, `NativeSelect`, `Navbar`, `Stepper`, `AccordionTrigger` y `DialogContent`, si tu `ref`
  era una función que devolvía otra para limpiar, esa no se llamaba nunca, y a la tuya le llegaba un
  `null` que React ya no manda en ese caso. Además, `AccordionTrigger` y `DialogContent` llamaban a
  tu `ref` en cada render; ahora, solo al montar y al desmontar.
- **Un `Input` inválido o válido perdía el color de su borde con el foco.** Pasaba a violeta, con el
  anillo rojo o verde alrededor. Ahora lo conserva, como `Textarea` y `NativeSelect`. Sin cambios de
  API ni de DOM.
- **Cinco transiciones no se veían.** `--ig-transition-fast` ya lleva la propiedad (`all 150ms
  ease`), y con otra delante el navegador descarta la declaración entera. Ahora la burbuja de
  `Tooltip` aparece con un fundido, las estrellas de `Rating` cambian de color con transición y, con
  `reset.css`, también los enlaces, botones y campos. Con `prefers-reduced-motion` sigue sin moverse
  nada. Si usas esos tokens en tu CSS, van solos: `transition: var(--ig-transition-fast)`; para una
  sola propiedad, `transition: color var(--ig-duration-150) var(--ig-ease)`.
- **Un componente que se acababa de hacer visible no recibía el foco.** Si un panel se muestra con
  `visibility` y se enfoca en el acto su `Button`, su `Input` o su pestaña, el foco no llegaba, y al
  ocultarlo los botones tardaban 150 ms más que el panel en irse. Ahora cambian a la vez que lo
  demás.
- **Varias partes enseñaban el contorno del navegador en lugar del anillo de foco del DS**: el paso
  interactivo de `Stepper`, una `Card` que es un botón, el panel de `Tabs`, la región con scroll de
  `Table`, el menú abierto, un `Dialog` sin nada que enfocar y las zonas con scroll de `Dialog` y
  `Sidebar`. Sin `reset.css`, también los enlaces y casi todos los botones que no son `Button`.
  Ahora lo llevan todas, con o sin `reset.css`, y por dentro donde su contenedor lo recortaría. Si
  les pones tu propia sombra, el foco se sigue viendo. Además, con `reset.css`, una `Card` que es un
  enlace, un `NavbarLink` o un `SidebarItem` ya no encogen sus esquinas al recibir el foco. **Cambio
  visual, sin cambios de API:** con el foco, el anillo sustituye a la sombra de la tarjeta elevada,
  del menú, del diálogo y del paso activo.
- **Las utilidades `.ig-ring-*` mezclaban su color al 50 %.** En el tema claro, `brand`, `success`,
  `warning` e `info` no llegaban a 3:1 con la página (WCAG 1.4.11). Ahora llevan el color entero,
  con el mismo grosor, y todas pasan de 10:1. Se ven más intensas.
- **`prefers-contrast: more` casi no se notaba.** Sus reglas iban antes que las de los componentes,
  que las pisaban. Ahora, en ese modo, botones, campos, tarjetas, alertas, diálogos y menús llevan
  un borde de 2 px que se distingue de lo que lo rodea (3:1 o más), sin perder el color de su estado
  o su variante; todas las sombras pasan a una línea, los botones `link` se subrayan y el anillo de
  foco mide 3 px. Con el alto contraste de Windows, que suele activar los dos modos, vuelven a verse
  los separadores y las líneas de `Stepper`, que salían del color del fondo. **Cambio visual, solo
  en ese modo:** esos componentes crecen 1 o 2 px por lado. Los tokens del modo pasan de `base.css`
  y `components.css` a `tokens.css`.
- **El texto de los `Tooltip` de color no se leía en el tema oscuro.** Las seis variantes cambiaban
  el fondo y dejaban el texto claro de la burbuja neutra: 1,2 a 1,4:1. Ahora cada una lleva el texto
  que le corresponde, por encima de 4,5:1 en los dos temas.
- **El indicador de `Button loading` no se veía en 18 de sus 24 variantes.** En `outline`, `ghost` y
  `link` era transparente, y en las rellenas apenas se distinguía en el tema oscuro (1,4:1). Ahora
  lleva el color del texto de su variante y pasa de 3:1 en todas. **Cambio visual:** un botón que
  carga se ve algo menos apagado que uno deshabilitado.
- **`reset.css` ya no le cambia el aspecto a los componentes.** Un enlace con aspecto de botón
  (`.ig-btn`) perdía el texto al pasar el puntero, con un contraste de 1:1, y una vez visitado se
  quedaba con el color de los enlaces visitados, también en `Navbar`, `Sidebar` y `Menu`. La barra
  de `Slider` medía 18 px en vez de 6 y con el foco llevaba dos anillos. **Cambio visual:** ninguna
  regla de `reset.css` le gana ya a una clase, tampoco a las tuyas: si una clase tuya da color a un
  enlace, lo conserva con el puntero encima.
- **Los componentes que son un `<button>` ya no necesitan `reset.css` para verse bien.** Sin él, las
  opciones de `Menu` y de `Sidebar` y las estrellas de `Rating` salían con el fondo gris y el borde
  del navegador; `Chip`, `Pagination` y los botones de cerrar, con su letra; y un `Chip`, una
  cabecera de `Accordion` o una «×» deshabilitados parecían activos.
  **Cambio visual, con y sin `reset.css`:** una opción de
  `Menu` o de `Sidebar` se ve igual si es un enlace que si es un botón. Los botones ocupan ahora
  todo el ancho, no solo el de su texto, y dejan la negrita; los de `Sidebar` pasan de 14 a 16 px.
- **Una `Card` que es un enlace o un botón se ve como una card.** Como enlace no tenía caja: el
  fondo y el borde se quedaban en dos rayas sueltas, salvo dentro de un `flex` o un `grid`, y su
  texto era del color de los enlaces y, sin `reset.css`, subrayado. Como botón se encogía a su
  contenido, lo centraba y sumaba un relleno de más.
- **`CardImage` ocupa el ancho de la card.** Una imagen más pequeña se quedaba a la izquierda con el
  resto vacío y, sin `reset.css`, una más grande se salía y se veía cortada.
- **Un `Accordion` dentro de otro.** Con el de fuera abierto, las cabeceras cerradas del de dentro
  tenían la flecha de las abiertas y, con `keepMounted`, se veía su contenido.
- **El número o el icono del punto de `TimelineItem` (`dotContent`) se ve.** Salía fuera del punto,
  que mide 8 px, y casi de su mismo color. Con contenido, el punto crece ahora hasta 24 px, lo
  centra y le da el color que se lee encima. **Cambio visual en todas las `Timeline`:** los puntos
  vacíos se mueven 1 px a la derecha, al centro de la línea.
- **La «×» de `Toast` se ve en reposo.** Iba atenuada al 60 % y no llegaba a 3:1 de contraste en
  ningún tema.
- **El punto de estado de `Avatar` sale entero.** El círculo del avatar lo recortaba y solo asomaba
  una esquina; en los tamaños pequeños casi no se veía.
- **Se ven los bordes de los controles y las pistas de `Slider` y `Switch`.** Son lo que deja
  reconocer un campo o una casilla vacíos, un interruptor apagado y un deslizador, y daban entre 1:1
  y 2,7:1 según el fondo. Ahora las pistas pasan de 3:1 (WCAG 1.4.11) y los bordes, de 5:1, sobre
  los cinco fondos del DS y en los dos temas. También los de `Chip`, `Pagination`, `SidebarToggle` y
  `ig-btn-outline`. **Cambio visual en todos los formularios.** Esos bordes salen de
  `--ig-border-control`: si cambiabas `--ig-border-default` o `--ig-border-subtle` para tus
  controles, cambia ahora ese.
- **En el tema oscuro se ven la marca de `Checkbox`, el punto de `Radio` y el tirador de `Switch`.**
  Eran casi blancos sobre un color vivo (1,45:1 en el peor caso). Ahora son del color del fondo de la
  página, oscuros, como el texto de los botones.
- **En el tema claro se ve hasta dónde llega `Progress`.** Usa los colores vivos en los dos temas, para
  que se distingan las variantes, y estaban sobre una pista clara (1,1:1 en el peor caso). La pista es
  ahora oscura en los dos, y la barra lleva un contorno que la separa del fondo de la página. Si
  cambiabas `--ig-progress-track` en el tema claro, comprueba que el relleno se siga distinguiendo.
- **Lo deshabilitado se lee.** WCAG no le pide contraste, pero se quedaba en 1,8:1 en los bordes y en
  1,9:1 en algunos textos. Ahora llega a 3:1 sobre los cinco fondos del DS, en los dos temas. **Cambio
  visual:**
  - Lo que tiene color propio (botones, chips de color, casillas marcadas, items de `Menu`) lo conserva
    atenuado al 65 %, y no al 50 %. Lo dice `--ig-disabled-opacity`, también en `reset.css`.
  - Lo neutro va en gris y sin atenuar: campos, chips sin color, `Pagination`, `SidebarToggle` y
    `ig-btn-outline`. Una casilla sin marcar adelgaza y se rellena, y un `Switch` apagado queda hueco.
  - El gris, `--ig-text-disabled`, sale de `--ig-neutral-500`: es más claro en el tema oscuro y más
    oscuro en el claro. La etiqueta de `Checkbox`, `Radio` y `Switch` también lo toma; antes no
    cambiaba.
  - Un botón cargando se atenúa al 80 %, y el contenido de un diálogo cargando, al 70 %.
- **La barra de `Breadcrumb` y la «×» de `Alert` se ven mejor.** Daban 1,9:1 y 3:1 en el peor caso.
  Ahora, 3,2:1 y 4,1:1.
- **Con el alto contraste de Windows, un campo con error lleva una línea más.** Solo se distinguía
  por el color del borde, y ahí todos son iguales. También las casillas, los radios y `Rating`.
- **Con el alto contraste de Windows, el texto secundario ya no parece deshabilitado.** Las fechas,
  los textos de ayuda, los pasos pendientes, las migas y las «×» salían en el gris que Windows
  reserva para lo deshabilitado; ahora van en el color del texto, y ese gris queda para lo que lo
  está y para los textos de ejemplo de los campos. También se ven la barra de `Slider`, el círculo de
  un paso pendiente de `Stepper`, el contorno de `Avatar` y su punto de «sin conexión», que se perdían
  en el fondo.
- **`info` es azul cobalto en todas partes.** Su color es `kobalium` desde la beta.3, pero su halo,
  su cristal, su degradado, `ig-caret-info` e `ig-accent-info` seguían en `axis`, el violeta de
  `secondary`, y `ig-glow-pulse-info` iba de uno a otro en cada latido.
- **`AlertDialogContent` encuentra su `AlertDialogBody` esté donde esté**, también dentro de un
  componente propio, y lo usa de descripción. Antes solo miraba entre sus hijos directos y el lector
  de pantalla no leía el mensaje. El nombre y la descripción están ya puestos cuando el diálogo se abre.
- **`asChild` con un hijo que viene de un Server Component** ya no desaparece: en Next, según cómo
  llegaran los datos, `<DialogTrigger asChild>` podía no pintar nada. También junta bien las clases con
  un enlace que las da como función, como `NavLink` de React Router.
- **`Switch` se restablece con su formulario**, también para un lector de pantalla: se quedaba
  anunciando el estado de antes. Ya no escribe `aria-checked`, que en un `<input>` sobra: en un test
  usa `toBeChecked()`.
- **Los avisos de desarrollo llegan a tu app.** Se perdían al construir la librería. Ahora salen en
  desarrollo y en los tests, y en producción no viajan. Avisan de un valor que se intenta cambiar y
  nadie guarda («`<Tabs value>` no ha cambiado: falta `onValueChange`…»), de un campo, un diálogo o
  un `MenuTrigger` sin nombre, de un diálogo que se llama como sus botones, de dos pestañas con el
  mismo `value` o un `value` sin pestaña, de una página que no existe en `Pagination`, de un
  `Tooltip` que no puede funcionar y de un `asChild` que no ha recibido un solo elemento: dicen qué
  ha llegado y cómo se arregla.
- **`data-theme` vale en cualquier elemento, no solo en `<html>`**: un trozo de la página con otro
  tema se ve entero con ese tema. Antes 166 tokens se quedaban con los colores de fuera y el texto de una
  `Card` clara dentro de una página oscura no llegaba a leerse (1,3:1). Si cambias un color que
  depende del tema (`--ig-brand`, `--ig-card-bg`…), decláralo en `:root, [data-theme]` para que
  llegue también a esos trozos.
- **Con `dir="rtl"` los componentes se reflejan enteros.** Antes la barra de color de `Alert` y
  `Card`, la flecha de `NativeSelect`, las esquinas de `InputGroup`, la línea de `Stepper` y el
  tirador de `Switch`, entre otros, se quedaban en el lado de siempre. La posición de los toasts no
  cambia: `top-right` es arriba a la derecha.
- **Con `reset.css`, cambiar `--ig-text-base` contaba dos veces.** Un 12,5 % más de letra salía un
  26 % más, y crecían también los rellenos y los huecos, porque la hoja lo ponía en `html` y
  cambiaba el valor de `rem`. Ahora va en `body`.
- `TableCaption` tiene su clase, `ig-table-caption`: el título sale alineado con la tabla, con aire
  y en su color. Antes salía centrado, pegado a la cabecera y con el color de la página.
- **`Divider dashed` solo era discontinuo en horizontal.** En vertical se quedaba en un punto, y con
  texto pintaba una línea de más y dejaba continuas las de los lados. Además, `<Divider>{hay &&
  "o"}</Divider>` sin nada que pintar es una línea entera, y el vertical admite
  `role="presentation"` si solo es un adorno.
- **Clases sueltas que no hacían lo que dicen.** `ig-transition-all` no duraba nada si no llevaba al
  lado otra con la duración: ahora 150 ms, como las de su familia. `ig-space-x-*` e `ig-divide-x-*`
  separan por el lado en el que empieza el texto, también con `dir="rtl"`. Un degradado `ig-from-*
  ig-to-*` se quedaba en el primer color hasta la mitad; ahora cambia desde el principio.
- **Con `dir="rtl"`, las flechas de `Tabs` y `Rating` iban al revés**: la de la izquierda
  volvía atrás aunque el siguiente estuviera a la izquierda. Ahora van hacia donde señalan.
- **`Stepper` contaba como uno solo los pasos de un Fragment** y no daba su número a uno que fuera
  dentro de un componente tuyo. En una pantalla estrecha, además, se salía, y pegaba las etiquetas
  unas a otras. Ahora cabe con los pasos que sean: los que no entran en una fila bajan a otra, y con
  etiquetas, si son muchos o la letra es muy grande, van uno debajo de otro.
- **Dos clases sueltas de una misma familia se suman.** Con `ig-rotate-3 ig-scale-95`, `ig-blur-sm
  ig-grayscale`, `ig-ring-2 ig-ring-danger` o `ig-glass-brand ig-glass-heavy` solo valía la última
  de la hoja. Ahora van juntas las de girar, escalar, mover e inclinar; los filtros, también
  `ig-backdrop-*`; el anillo, el halo y la sombra; el color y la intensidad del cristal; las cifras;
  los gestos táctiles, y la línea entre columnas. **Contrato:** `ig-rotate-*`, `ig-scale-*` e
  `ig-translate-*` usan las propiedades `rotate`, `scale` y `translate` en vez de `transform`: si
  las animas con CSS tuyo, nombra esas. `ig-gradient-*` ya no borra el color de `ig-bg-*`. El
  relieve con color (`ig-neuo-brand ig-neuo-raised`) lleva la misma sombra que el normal: la suya
  deslumbraba en el tema oscuro.
- **`ig-border` no pintaba nada.** Las clases de ancho no decían que la línea fuera continua, y sin
  eso no se ve; con `ig-border-dashed` detrás, `ig-border-t` salía por los cuatro lados y con otro
  grosor. Ahora cada una pinta su lado y solo ese. Lo mismo entre los hijos: `ig-divide-dashed` e
  `ig-divide-danger` cambian la línea que los separa y ya no sus propios bordes. Sin un ancho al
  lado, `ig-border-dashed` no pinta nada, salvo en un componente que ya tiene borde.
- **Entre dos clases sueltas gana siempre la más concreta**, la que decide menos cosas, estén en el
  orden que estén en `className`. Antes dependía de su sitio en la hoja: `ig-container ig-px-8` se
  quedaba con el relleno del contenedor, `ig-center ig-hidden` se seguía viendo e `ig-size-8
  ig-w-full` no llenaba el ancho. `ig-text-fluid-xs` a `ig-text-fluid-2xl` ponen también el alto de
  la línea, como las más grandes y las que no son fluidas.
- **`useTheme` decía `dark` con la página en claro.** Mientras `<html>` no lleva `data-theme` manda
  el sistema, y el hook no lo miraba: un botón de tema enseñaba el icono equivocado y su primer clic
  no hacía nada. Ahora dice el tema que se ve y sigue al sistema en vivo. Además, dos
  `toggleTheme()` seguidos ya no cuentan como uno.
- **`ThemeToggle` dentro de un formulario** ya no se mueve al vaciarlo, ni se envía con él.
- **`Progress` ya no se llena antes de tiempo.** Con un 99,6 % la barra se veía completa; ahora se
  queda en el 99 % hasta llegar a `max`.
- **`<Progress indeterminate>` con movimiento reducido** se veía como un 30 % parado. Ahora, si la
  barra no se puede mover, y también al imprimir, sale entera y a rayas.
- **Con menos movimiento, lo que se acaba de mostrar recibe el foco en el acto.** `base.css` deja las
  transiciones en una duración que no se nota, también en lo que no tiene ninguna, y durante ella
  contaba el valor de antes: `focus()` no hacía nada en algo recién hecho visible. Ahora cuenta ya el
  nuevo, y `transitionend` sigue llegando a quien lo espera.
- **Dentro de un shadow root o de un `<iframe>`, `Pagination` y los toasts perdían el foco** al llegar
  a la última página o al cerrar dos avisos seguidos con el teclado. Y en un shadow root, la ayuda de
  un `Tooltip` se cerraba al irse el puntero aunque su botón tuviera el foco. Ahora hacen lo mismo que
  en la página.
- **`Spinner` y `SkeletonContainer` llevan dentro el texto de la carga.** Eran zonas de aviso
  vacías, con el mensaje solo en `aria-label`, y `SkeletonContainer` tenía `aria-busy`, que hace
  esperar al lector de pantalla. En tus tests, busca el texto y no el nombre:
  `expect(getByRole("status")).toHaveTextContent("Cargando…")`.
- **`Table striped hover` destaca la fila del puntero.** Tomaba el mismo color que las rayas.
- **La cabecera de una fila de `Table` (`scope="row"`) y la del pie llevan el fondo de su fila,** no
  el de la cabecera de la tabla.
- **La caja de `Table scrollable` se llama como su tabla,** por su `aria-label` o `aria-labelledby`:
  dos tablas eran dos zonas con el mismo nombre.
- **Una `<ol class="ig-timeline">` escrita en HTML** ya no pinta los números.
- **Una palabra larga se parte si no cabe en `Timeline` ni en `Table layout="fixed"`.** Se salía de
  la caja o pisaba la celda de al lado.
- **`Slider` vuelve a su valor inicial con el formulario, y el número con él**, también tras cada
  `<form action>` de React 19. Antes el campo volvía y el número se quedaba en el de antes.
- **El número de `showValue` y lo que oye un lector de pantalla son el valor que se envía.** Con
  `value={150}` y máximo 100 decía 150; con `defaultValue={33} step={10}`, 33. También se corrige al
  bajar `max` y al volver atrás en el historial.
- El `aria-valuetext` que le pasas a `Slider` gana al de `formatValue`.
- **`Rating` vuelve a su nota inicial con el formulario**, también tras cada `<form action>` de
  React 19. Antes se quedaba con la anterior y la volvía a enviar.
- **`Rating`: con el puntero quieto encima, las flechas cambiaban la nota pero no las estrellas
  pintadas.**
- `Rating` llama al `onMouseLeave` que le pases. Antes se lo quedaba.
- En una pantalla estrecha, las estrellas de un `Rating` largo pasan a otra línea en vez de salirse.
- `Rating` con `NaN` en `value` o en `max` se podía quedar sin estrellas o fuera del alcance de Tab,
  y enviaba «NaN».
- **Al llegar con el teclado a un `Checkbox`, un `Radio` o un `Switch` que está fuera de la vista,
  la página se desplaza hasta él.** Su `<input>` medía 0×0; ahora está encima de la marca,
  transparente. Por lo mismo, Playwright y Testing Library en el navegador ya pueden pulsarlos por
  su rol, y un `Tooltip` sale al pasar el puntero por la marca.
- Marcar un `Checkbox` o un `Radio` ya no mueve lo que tiene alrededor. Los dos, y `Switch`, van
  centrados con el texto de su línea.
- **`aria-invalid` llega a `Input`, `Textarea` y `NativeSelect`, y pinta el borde de error.** Antes
  se perdía sin avisar. Si pasas también `state`, manda el atributo: con `false`, el campo no se ve
  en rojo aunque `state` sea `"invalid"`.
- `Checkbox` con `checked` y sin `onChange`: avisa React, como en cualquier campo, y con `readOnly`
  ya no avisa nadie.
- `Checkbox` con `indeterminate` ya no lleva `aria-checked`, que «ARIA in HTML» no admite en una
  casilla. Un lector de pantalla sigue diciendo que está a medias.
- `ErrorText` respeta el `role` y el `aria-live` que le pases. Antes los pisaba.
- **`Textarea` hace caso a `rows` también con 1, 2 y 3 líneas**; antes medían todas 100 px. Si
  pasabas `rows={3}`, ahora mide 81.
- `<NativeSelect multiple>` ya no lleva la flecha del desplegable ni corta una fila.
- En `<Input type="color">` se ve el color: antes era una raya de 2 px. Mide lo mismo que los demás
  campos.
- **El botón de `<Input type="file">` lleva la letra y los colores del campo**, como un `InputAddon`,
  y no los grises del navegador. El campo mide lo mismo que los demás.
- Un `InputGroup` mide lo mismo que su campo en cada talla: con `size="sm"` se quedaba en 39 px, y
  ahora son 32.
- En un `InputGroup`, el anillo de foco se ve entero, y la última pieza conserva sus esquinas aunque
  lleve un `Tooltip`.
- Un `<legend className="ig-label">` queda alineado con lo que titula. En un `<fieldset>`, es la
  forma de poner título a un grupo de `Radio` o de `Checkbox`.
- `<Input type="date">`, y los demás de fecha y hora, cuadran con un campo de texto: en Chrome y
  Edge eran 2 px más altos.
- Un `ErrorText` vacío no deja hueco debajo del campo. Déjalo puesto: así un lector de pantalla
  anuncia el error cuando aparece.
- **`Tabs` en vertical, con píldoras y color, no enseñaba el texto de la pestaña elegida**: salía
  del color de su relleno. Esa combinación tampoco lleva ya la línea ni la marca de las pestañas
  subrayadas.
- **La marca de la pestaña elegida en `Tabs orientation="vertical"` va sobre la línea**, como en
  horizontal, y no 16 px antes. Con `prefers-contrast: more` mide 3 px también en vertical.
- **Una cabecera de `Accordion` con `aria-disabled` se abría igual.** Ahora no se abre y se ve
  apagada; con `disabled`, además, no recibe el foco. Con la sección cerrada ya no lleva un
  `aria-controls` hacia un panel que no existe.
- **En `Pagination`, «Siguiente» se movía de debajo del puntero** al avanzar por las primeras
  páginas, y una elipsis podía tapar una sola. Ahora siempre se ven los mismos huecos.
- **`Pagination` con `totalPages={Infinity}`**, lo que da `Math.ceil(total / 0)`, pintaba un botón
  «Infinity». Ahora es una sola página y avisa en desarrollo, como con `NaN`.
- **`Pagination` con `variant` escribía la página actual con el texto de `secondary`.** Con una
  marca propia podía no leerse; ahora usa `--ig-text-on-{variant}`, como los demás.
- **Al quitar la pestaña elegida de unas `Tabs`, se elige la de al lado** y no la primera, se llama
  a `onValueChange` y el foco no se pierde.
- **`Tabs defaultValue` espera a su pestaña** si llega más tarde. Antes se quedaba en la primera.
- **Un `value` con espacios en `Tabs` o `Accordion`** (`"datos personales"`) dejaba el panel sin
  nombre y su botón sin panel, para el lector de pantalla.
- **`Tabs`, `Pagination` y `Accordion` se salían de una pantalla de 320 px.** Ahora las pestañas y
  las páginas siguen en otra línea, y una palabra larga no saca la flecha del acordeón. También con
  el texto al 200 %. Con `orientation="vertical"`, el panel va debajo de la lista si a su lado no le
  quedan 8rem.
- **Al agrandar la letra con `--ig-text-base`, la altura de línea de `ig-text-xs`… `ig-text-4xl`
  crece con ella.** Era fija: con la letra a 20 px, las líneas de `ig-text-3xl` se pisaban. Con la
  de siempre se ven igual, y ahora lo de dentro con otra talla lleva una altura de línea a su
  medida.
- **Unas `Tabs`, una `Table` o un `Timeline` dentro de otro igual se ven como si estuvieran solos.**
  Heredaban su aspecto: unas pestañas normales dentro de otras verticales salían en columna, y la
  tabla del detalle de una fila, con las rayas, los bordes y el tamaño de la de fuera.
- **Un `Chip` que se elige y además se quita son dos botones**, uno para cada cosa: antes la × iba
  dentro del botón, y con lector de pantalla no se podía saber qué hacía cada uno. `disabled` apaga
  los dos; antes la × seguía quitándolo. **Contrato DOM:** con `selectable`, `.ig-chip` ya no es el
  botón, sino un `<span>` que lo lleva dentro, `.ig-chip-action`, y a su lado la ×, `.ig-close`.
  `className` y `style` van al `<span>`; la `ref`, el `id`, los `aria-*` y los eventos, al botón.
- **Lo que se pulsa mide 24 × 24 px o más**, el mínimo de la WCAG 2.2, aunque se vea más pequeño: la
  × de `Alert` y `Toast` (se pulsaba en 12 × 20) y la de `Chip` (16 × 16), las casillas y los radios
  (18 × 18) y la barra de `Slider`, que solo respondía en sus 6 px de alto. **Cambio visual:** una
  casilla suelta mide 24 px de alto en vez de 21.
- **`Slider` se ve en Firefox y en un iPhone como en Chrome.** En Firefox el tirador medía 22 px en
  vez de 18 y no crecía con el puntero encima; en un iPhone, uno deshabilitado salía atenuado al
  40 %.
- **Los toasts caben en la pantalla del móvil.** A 320 px se salían por un lado, y con una palabra
  larga (un fichero, una URL) en cualquier ancho. Ahora el texto se parte.
- **Con muchos toasts a la vez, se llega a todos.** Los que no cabían quedaban fuera de la ventana,
  también al llegar con el teclado. Ahora la cola se desplaza y deja a la vista el último que entra,
  salvo que el puntero o el foco estén en otro.
- **`toast()` con un objeto que ya trae `id`** devolvía un id con el que `dismiss()` no cerraba
  nada.
- **Un `duration` de más de 24 días** cerraba el toast al instante. Ahora no se cierra solo.
- **`role` y `aria-live` llegan a `Alert` y `Toast`.** Antes se ignoraban. Un aviso que está siempre
  en la página no tiene que anunciarse: `<Alert role="note">`.
- **Lo que React no pinta no deja un hueco**: `false`, `null`, `""`, un `<></>` o una lista en la que
  no hay otra cosa, como la que llega con `{a && …}{b && …}`. Vale para las partes de `Alert`, `Toast`,
  `Step` y los demás, y para el texto de `Checkbox`, `Radio` y `Switch`; un `0` sí sale, con el aspecto
  de su parte. `DialogClose`, `NavbarMenuButton` y `SidebarToggle` se quedan entonces con su icono, y un
  `Tooltip` con el `content` así no sale.
- **Un icono o una negrita no se pegan al texto** en `Badge`, `InputAddon` y los botones de
  `Pagination`: `<Badge>Stock <b>3</b></Badge>` se leía «Stock3».
- **Un icono no se aplasta al lado de un texto largo** en `DialogClose`, `DialogHeader`, `Divider`,
  `InputAddon`, `MenuItem`, `NavbarLogo`, `Pagination` y `SidebarHeader`: un `<svg>` de 16 px se
  quedaba en 4, en 2 o en nada.
- **`<Badge dot>{n} avisos</Badge>`** se lee: antes solo se leían los hijos si eran una sola cadena.
  Los tests que lo busquen por `role="img"` tienen que buscar el texto.
- **`size` cambia el punto de `Badge`**: 6, 8 o 12 px. Antes medía siempre 8.
- **Los textos largos en `Badge`, `Chip` y `Alert`** se parten en vez de salirse de su caja y de la
  pantalla.
- **`toast()` no cambia de identidad.** Con `dedupeBy` escrito en línea, cada render de la app
  repetía los efectos que dependían de ella.
- **`Alert` y `Toast` con solo el título** tenían 4 px de más por debajo.
- **Al tocar un `Rating` con el dedo, se quedaban llenas las estrellas hasta la última tocada**,
  aunque la nota fuera otra: un padre que no la acepta, o que la cambia después.
- **`hidden` esconde también los componentes y las clases del DS**, con prefijo o sin él. `<Button
  hidden>` o `<div hidden className="ig-flex">` se seguían viendo: una clase con `display` le gana
  al `hidden` del navegador. En `Checkbox`, `Radio`, `Switch`, `ThemeToggle`, `Slider` y una
  `Table scrollable` solo llegaba a la parte de dentro; ahora va a la de fuera, como `className`.
  Con `reset.css`, tampoco se escondía un `<img hidden>`.
- **Los controles dentro de una `Card` que se pulsaba respondían mal al teclado**: un campo no
  admitía espacios, y Enter en un botón o un enlace pulsaba también la card.
- **Una card que es un `<button disabled>` se veía y se levantaba como las demás.**
- **`Card elevated` y `Card glass` borraban el color de `variant`.** Ahora se suman: una card
  `danger` elevada tiene su franja roja y su sombra, y una de cristal, su color y su transparencia.
- **Un `Button` con `loading` perdía el foco**: quien lo pulsaba con el teclado volvía al principio
  de la página. Ahora lo conserva. Se anuncia con `aria-disabled="true"` en vez de llevar
  `disabled`: si tus tests lo buscan con `toBeDisabled()` o tu CSS con `:disabled`, cámbialo.
- **`Button` borraba tu `aria-busy`.**
- **`IconButton` no era cuadrado ni medía lo que el `Button` de al lado.** Ahora los dos tienen el
  mismo alto en todas las tallas: 28, 32, 39, 50 y 61 px.
- **Un `Button` con aspecto de enlace no lleva relleno en ninguna talla.** Con `size` se separaba
  del texto de al lado, y sin él medía 23 px de alto: ahora mide 24 px o más.
- **El estado de un `Avatar` se lee aparte de su nombre**, también sin foto. Y con `alt` y
  `aria-label` ya no se leen los dos: gana `aria-label`.
- **Con SSR, `Avatar` enseña las iniciales aunque la foto falle antes de hidratar.** Se quedaba el
  icono de imagen rota.
- **`AvatarGroup` se ve en el orden en que se escribe**, que es en el que lo lee un lector de
  pantalla: el «+5» del final sale el último. Si dabas la vuelta a la lista para que saliera bien,
  ya no hace falta.
- **Un `Tooltip` en cada `Avatar` de un `AvatarGroup` no los descoloca.** Y con la letra del navegador
  al doble, los que no caben en un móvil bajan de línea: con cinco ya se salía.
- **Un texto largo no se sale de un `Button`, ni una palabra larga se corta en una `Card`.** Se
  parten. El botón, solo si no cabe en el ancho que tiene. **Contrato DOM:** el texto de `Button`,
  `DialogTrigger`, `DialogClose`, `Divider`, `MenuItem`, `MenuTrigger`, `NavbarMenuButton` y
  `SidebarToggle`, y el que pases como `icon` de `SidebarHeader`, va en un `<span>`. En un test,
  `getByText("Guardar")` da ese `<span>`; el botón lo da `getByRole("button", { name: "Guardar" })`.
- **`Menu` y `Tooltip` dentro de un `Dialog`** funcionan sin pasar `container`: salen por encima,
  enteros, y se pueden pulsar, tenga el diálogo el CSS que tenga (`ig-glass`, un `clip-path`…). Si les
  pasabas `container={dialogRef}`, puedes quitarlo.
- **`Menu` y `Tooltip` dentro de otro `<dialog>`, de un `popover` del navegador o de algo a pantalla
  completa** (`requestFullscreen()`) salen también por encima. Se abrían detrás.
- **Tu `container` no recorta un `Menu` ni un `Tooltip`**, como hacía si llevaba `overflow: hidden`.
  Con él van en la capa de arriba del navegador, por encima de toda la página: ahí su `z-index` no
  cuenta.
- **`Menu` y `Tooltip` dentro de un toast** salen por encima de él. Salían detrás: la ayuda no se
  veía, y del menú, solo lo que asomaba.
- **Abrir un `Menu` o un `Tooltip` no mueve lo demás** si tu `<body>` es una rejilla o una fila con
  `gap`. La página daba un salto, y la ayuda se cerraba sola: su botón se iba de debajo del puntero.
- **Un `Dialog` más alto que la ventana** deja llegar a todo: con un `<form>` que lleva dentro el
  cuerpo y el pie, sin `DialogBody` y en ventanas bajas, el final quedaba cortado.
- **Los botones de `DialogFooter`** que no caben pasan a otra línea. En un móvil, el primero se
  salía por la izquierda.
- **Con un `Dialog` abierto, la página de detrás no se desplaza** con la rueda ni con el teclado. Si
  tu `body` lleva `overflow-x: hidden` y tienes algo con `position: sticky`, cámbialo por
  `overflow-x: clip`.
- **Al cerrar un `Dialog`, el foco vuelve a lo que lo abrió** también si lo abrió una opción de un
  `Menu`, si cerrarlo lo desmonta (`{abierto && <Dialog open>}`), si se cierran dos a la vez o si al
  cerrarse uno se abre otro. Antes se perdía.
- **Un `Menu` no le quita el foco a un campo que se enfoca al montarse**: en «Renombrar», el campo
  se queda con él.
- **Un `Dialog` dentro de un `<Suspense>` que vuelve a esperar** ya no se queda abierto sin verse:
  se cierra y, al llegar los datos, sale otra vez, sin llamar a `onOpenChange` ni a `onClose`.
- **Un `Dialog` abierto que tu CSS escondía dejaba la página bloqueada.** Por ejemplo, con uno que
  solo sale en el móvil, al girarlo: no se veía nada, nada se podía pulsar y en un móvil no hay
  Escape. Ahora, mientras no se vea, la página se puede usar. El diálogo sigue abierto y, en cuanto
  pueda verse, sale otra vez con lo que llevaba escrito. Y uno para el móvil y otro para el
  escritorio pueden llevar el mismo estado: manda el que se ve.
- **Con un `Menu` abierto dentro de un `Dialog`, pulsar fuera cierra solo el menú.** El diálogo se
  cierra con el clic siguiente, como ya pasaba con Escape. Antes se cerraban los dos.
- **Pulsar en un hueco de dentro de un `Dialog`** (su relleno, el margen entre dos párrafos) **ya no
  lo cierra.**
- **`loading` en `DialogContent` para también el teclado**: Enter en un campo volvía a enviar el
  formulario, y Enter o Espacio pulsaban cualquier botón de dentro.
- **Un `Dialog` abierto desde dentro de otro con `loading` se puede usar con el ratón.**
- **`<DialogClose>Cancelar</DialogClose>` se llama «Cancelar» y se ve entero**, y lo mismo
  `AlertDialogClose`. Se llamaba «Cerrar» para un lector de pantalla y salía cortado, en los 32 px
  de la ×. Para los botones del pie sigue siendo mejor `asChild` con un `Button`.
- **Un título que no cabe en una línea ya no encoge la × de `DialogClose` ni se pega a ella.** Tampoco
  a lo demás que lleve la cabecera: un icono, un `Badge`.
- **Un diálogo se llamaba también como los botones de su cabecera**, «Editar a Ana Cerrar», si el
  título iba en un Fragment (`{nuevo ? "Crear" : <>Editar a <b>Ana</b></>}`), si los botones iban en
  un `<div>` o eran un `<span role="button">`, o si el `<h2>` iba con ellos en un `<div>`.
- **Un título oculto se leía también** si en la cabecera había un botón: con dos `<h2>`, uno de ellos
  con `hidden`, el diálogo se llamaba como los dos. Y de dos `DialogHeader`, uno por paso, le daba el
  nombre el último, aunque se viera el otro. Lo oculto solo cuenta ya si no se ve nada más, y si con
  él abierto pasa a verse otro, porque cambia el ancho de la ventana o se marca una casilla, se
  llama como ese.
- **La × de un diálogo perdía el foco si el título llegaba después**, como con `{cargando ?
  <Skeleton /> : <h2>…</h2>}`.
- **El título de un diálogo con texto y negrita salía partido** si no iba en un `<h2>`: con
  `<DialogHeader>Editar a <b>Ana</b></DialogHeader>`, «Ana» se iba a la otra punta.
- **Un `Menu` abierto desde una `Navbar` fija se ve entero, por encima de ella.** Va en la capa
  `--ig-z-popover`; antes, en `--ig-z-dropdown`.
- **Un `Menu` con más opciones de las que caben en la ventana se desplaza por dentro**, en vez de
  hacer crecer la página. Con menos alto, basta un `max-height` tuyo en `MenuContent`. En un móvil,
  las opciones largas saltan de línea.
- **El `id` de `MenuTrigger`, el del botón que lleve dentro con `asChild` y el de `MenuContent` se
  respetan.** Antes se cambiaban por uno propio.
- **`MenuTrigger asChild` con un botón que llega de un Server Component**: el menú se llama siempre
  como él.
- **Ir a una opción de `Menu` tecleando su nombre** funciona también cuando el texto lo pone un
  componente (`<Trans/>`), y cuando lleva espacios y la opción es un enlace.
- **`Tooltip` con un componente en `content`** (`<Trans/>`) dejaba sin descripción a lo que
  envuelve. Ahora el lector de pantalla oye lo mismo que se ve.
- **La ayuda de un `Tooltip` cerrado ya no se lee suelta detrás de su botón, ni se copia con él.**
  En el HTML va en un `<span hidden>`; antes, con la clase `ig-sr-only`.
- **Un `Tooltip` largo se lee entero, también en un móvil**: va en varias líneas, de hasta 20rem.
  Uno corto no cambia.
- **`Tooltip` con un botón que llega de un Server Component** podía tirar la página: `Cannot read
  properties of undefined (reading 'ref')`.
- **`aria-label` en `DialogContent` y `MenuContent`** no hacía nada: ganaban el título de la
  cabecera y el nombre del botón. Ahora gana el tuyo.
- **`Dialog` y `AlertDialog` se pueden probar en jsdom**, el entorno habitual de Jest y Vitest:
  abrirlos lanzaba `showModal is not a function`. Si rellenabas `showModal` a mano, ya no hace
  falta.
- **Los toasts se ven y se pueden pulsar con un `Dialog` abierto o con algo a pantalla completa.**
  Quedaban detrás, y un lector de pantalla no los anunciaba. Los que ya había pasan ahí y luego
  vuelven a la página, sin perder el foco ni empezar de nuevo su cuenta atrás. Si le das un
  `container`, se quedan en él.
- **Un `Dialog` que va en un toast ya no se cierra solo.** Si un botón suyo se deshabilitaba al
  pulsarlo, como «Guardar» mientras guarda, la cuenta atrás del toast seguía y, al acabar, se
  cerraban los dos. Ahora espera a que lo cierres.
- **Con `asChild`, un enlace o un campo ya no recibe el `type="button"` del componente.** En un
  enlace no era HTML válido, y `<MenuTrigger asChild><input /></MenuTrigger>` convertía el campo en
  un botón. Un `<button>` lo lleva siempre, para no enviar el formulario: si tiene que enviarlo,
  ponle `type="submit"`.
- **`disabled` no hacía nada en `DialogTrigger`, `DialogClose` ni `MenuTrigger` con `asChild` y un
  enlace dentro:** se podía pulsar y no se anunciaba. Ahora el enlace sale sin destino y con
  `aria-disabled="true"`, y no abre ni cierra nada.
- **El `aria-current` que escribías en `NavbarLink` y `SidebarItem` se perdía.** Ahora llega al
  enlace y gana al de `active`: con `false`, el enlace ni se anuncia ni se ve como el de la página.
- **Un enlace con las clases de `Navbar`, `Sidebar` o `Breadcrumb` y `aria-current` se ve como la
  página en la que estás**, sin añadir la clase `-active`.
- **Con la `Sidebar` plegada, un `SidebarItem` con algo más que texto se quedaba sin nombre para un
  lector de pantalla.** Ahora se oye siempre lo que lleva dentro, también una insignia o un
  componente tuyo.
- **El `icon` de `SidebarHeader` desaparecía al plegar si era un `<span>`.** Si escribes la barra en
  HTML, pon `ig-sidebar-text` en el título de `ig-sidebar-header` para que se esconda.
- **Con la letra del navegador al 200 %, los enlaces y los botones de la `Navbar` se salían de
  ella.** Ahora la barra crece; con la letra normal mide lo mismo, `--ig-navbar-h`. Y si los enlaces
  no caben en una línea, van en dos: en una tableta se salía de la pantalla.
- **Con la letra del navegador más grande, al botón de una `Sidebar` plegada no le quedaba sitio**, y
  su icono se salía: la barra medía 64 px siempre, y su relleno crecía. Ahora crecen también ella,
  `--ig-navbar-h`, `Menu`, los toasts, `Textarea`, `Slider` y `Timeline`: miden en `rem`, como lo
  demás. Con la letra normal, lo mismo que antes.
- **Un logo apaisado se encogía o se metía debajo de los enlaces de la `Navbar`** cuando iban justos,
  si tenías `reset.css`. Ahora mide siempre lo mismo y ceden los enlaces.
- **En una pantalla pequeña no se podía llegar a los enlaces de la `Navbar`.** `NavbarMenuButton`
  los saca bajo la barra mientras lleve `aria-expanded={true}`; ponlo justo delante de `NavbarNav`.
  Una `Navbar` sin ese botón ya no los esconde.
- **Los `BreadcrumbItem` dentro de un Fragment salían sin separador entre ellos.**
- **La `Sidebar` se queda en la pantalla al bajar por la página**, y no se encoge al lado de un
  contenido ancho. Debajo de una `Navbar` con `position="sticky"`, pon `--ig-sidebar-top:
  var(--ig-navbar-h)`.
- **El `aria-label` que le dabas a `SidebarToggle` se perdía.**
- **El `role` que le dabas a `SidebarDivider` se perdía**, y un `<hr class="ig-sidebar-divider">`
  sin `reset.css` salía con el borde del navegador.
- **Una `Navbar` con `position="fixed"` podía quedar debajo de algo pegado con `--ig-z-sticky`.**
  Ahora va en la capa `--ig-z-fixed`.
- **`<DialogContent aria-busy>` llega al diálogo.** Sin `loading`, se perdía.
- **axe ya no da `aria-hidden-focus` con un `Menu` abierto** y los estilos puestos. Eran los topes
  con los que Floating UI lleva el foco, no un fallo de tu página.
- **`Tooltip` en el tema oscuro**: la burbuja sin color se distingue de la página. Era casi del
  mismo color (1,03:1) y solo se veía el texto; ahora lleva una línea alrededor, como los menús y
  los avisos.
- **Un `Alert` `brand` o `secondary` se ve como los otros cuatro colores**: el texto, del suyo, y el
  fondo, al 20 %. Salían con el texto de la página y la mitad de color, que en el tema oscuro casi
  no se veía. **Cambio visual.**
- **Las clases `ig-select-*` no hacían nada en Safari**, que no entiende `user-select` sin prefijo
  hasta la 27.3. Por lo mismo, al pulsar dos veces un `Button`, una casilla o un interruptor se
  seleccionaba su texto. Ahora van con prefijo y sin él.
- **Los campos se ven y se usan bien en Safari y en un iPhone.** Un `<Input type="search">`
  conservaba allí su aspecto propio; los de fecha y hora medían 10 px más que los demás en un Mac, y
  en un iPhone se salían de su caja, con el texto centrado, y vacíos se quedaban sin alto. Y al
  tocar un campo, un iPhone acercaba la página, porque la letra medía menos de 16 px: ahora allí
  mide 16 o más, y los campos de una línea conservan su alto. El mínimo es
  `--ig-input-min-text-size`. Los campos sin clase, con `reset.css`, llevan los mismos arreglos.
- **En una pantalla táctil, lo último que tocas ya no se queda marcado.** Un móvil deja puesto
  `:hover` hasta que tocas otra cosa: un botón de contorno se quedaba relleno, un `Chip` que acabas
  de quitar seguía gris y una tarjeta, levantada. Los estilos de `:hover`, también los de
  `reset.css` y las clases `hover:`, `group-hover:` y `peer-hover:`, solo valen ahora donde hay un
  puntero que pueda estar encima (`@media (hover: hover)`). Si algo tuyo solo aparece con
  `hover:ig-block`, en un móvil ya no sale.
- **Lo que ocupa toda la pantalla cabe en un móvil.** `ig-h-screen`, `ig-min-h-screen`,
  `ig-max-h-screen`, las dos `-screen-safe` y el `body` de `reset.css` miden lo que se ve. Antes
  contaban también lo que tapa la barra del navegador: el final quedaba debajo, y una página corta
  se desplazaba.
- Con `reset.css`, un iPhone en horizontal ya no agranda por su cuenta la letra de algunos bloques.
- **`ig-glass-light`, `ig-glass-medium` e `ig-glass-heavy` siguen al fondo de la página.** Leían el
  color de la paleta: al cambiar `--ig-bg-base` se quedaban con el de antes.
- **Autoprefixer usa tus navegadores también con las hojas de `reactigoded`.** El paquete llevaba su
  propia lista (`browserslist`), y para esas hojas ganaba a la tuya: si la necesitas para
  navegadores más antiguos, se quedaban sin prefijos.
- **Otras cinco familias de clases sueltas que no hacían lo que dicen.** `ig-outline-2` no pintaba
  nada, tampoco con `ig-outline-brand`, e `ig-outline` salía de 3 px: ahora basta con el grosor, e
  `ig-outline` es 1 px. `ig-selection-brand` no llegaba al texto de dentro, e `ig-marker-brand` solo
  valía en cada `<li>`: ahora se ponen en el contenedor (o en el `<body>`, o en la lista) y, si hay
  dos, manda la más cercana. `ig-print-only` ponía `display: block`, que descolocaba una fila de
  tabla o un `ig-flex`: ahora solo se esconde en pantalla. `ig-mask-squircle` era un círculo.
- **Con tu color de marca se ven la marca de `Checkbox`, el punto de `Radio` y el tirador de
  `Switch`.** Iban del color del fondo de la página, y con un `--ig-brand` oscuro no se distinguían
  en el tema oscuro. Ahora van de `--ig-text-on-brand`, como el texto de un `Button`, y lo mismo con
  cada variante.
- **`ig-leading-*`, `ig-duration-*` e `ig-ease-*` mandan también cuando lo demás lleva prefijo.** En
  `ig-leading-loose md:ig-text-6xl`, la segunda volvía a poner su altura de línea, y en
  `ig-duration-700 motion-safe:ig-transition-transform`, su duración y su curva.
- **Con otro `--ig-text-base` crecen ya todas las letras.** Se quedaban igual las fluidas
  (`ig-text-fluid-*`), la de `ig-badge-sm`, la × y la flecha de `Accordion`. También se quedaban
  igual `ig-translate-z-*`, al cambiar `--ig-space-unit`.
- **Un `data-theme` que no es `light` ni `dark` cuenta como si no estuviera.** En una página clara,
  `Tooltip`, `Spinner`, `Skeleton`, el cristal y la barra de desplazamiento salían ahí con los
  colores del tema oscuro. Lo mismo pasaba al imprimir una página oscura, que en lo demás ya sale
  clara.
- **Con más contraste, el anillo de foco a tu medida llega a toda la página.** En los trozos con
  otro tema, `--ig-focus-ring-width` volvía a 3 px. Con colores forzados, el anillo pasa también a 3
  px.
- **Con 768 px justos de ancho, `Navbar` ya no se pliega.** Lo hacía en un ancho que para `md:` y
  para `ig-container` es ya el de una pantalla mediana.
- **En una app hecha con Vite 8 o con Next, `Card glass`, `Navbar glass` y el fondo de los diálogos
  salían sin desenfoque** en Chrome, Edge y Firefox. Al compilarla, Lightning CSS se quedaba solo
  con la propiedad de Safari.
- **Un `Spinner` se aplastaba al lado de un texto largo.** En una fila con `display: flex`, el texto
  le quitaba sitio, y el aro de 24 px se quedaba en 8 de ancho. Ahora conserva su tamaño.
- **Un correo, una URL o un nombre de fichero largos ya no se salen de su componente.** En un móvil,
  a un `Dialog` le salía una barra de desplazamiento horizontal. Pasaba también en `Accordion`,
  `Breadcrumb`, `Checkbox`, `Divider`, `ErrorText`, `HelperText`, `Label`, `Radio`, `Sidebar`,
  `Switch` y `Tabs`. Ahora la palabra se parte, solo si no cabe en su línea.
- **`Alert`, `Breadcrumb`, `Tabs` y `Timeline` ya no ensanchan un `ig-grid`.** Una palabra larga
  estiraba la columna y, en un móvil, la página. Con `Tabs` lo hacía también una
  `Table scrollable` ancha, que ahora se desplaza en su caja.
- **Una `Card` y un `Accordion` ya no se aplastan en una columna con scroll.** En un `ig-flex
  ig-flex-col` con menos alto que su contenido, encogían y lo cortaban; ahora la columna se desplaza.
  Para que una `Card` encoja hasta el hueco que quede y se desplace por dentro, ponle `ig-min-h-0`.
- **Un `position: sticky` dentro de una `Card` se pega a la página,** y no a la tarjeta, que se iba
  con ella.
- **Lo que se abre se ve igual se abra desde donde se abra.** Un `Dialog` está en el HTML al lado de
  su botón: dentro de la celda de una tabla salía con su letra, más pequeña, alineado como ella y, si
  la celda no parte sus líneas, tampoco él; dentro de un `Alert`, un título o un rótulo en mayúsculas
  pasaba lo mismo. Con la `Sidebar` plegada, sus botones se quedaban sin relleno; y desde un
  `AvatarGroup`, un `Breadcrumb` o la cabecera de otro `Dialog`, sus avatares, sus listas o sus
  títulos cogían el aspecto de los de allí. Un `Dialog`, un `Menu`, un `Tooltip` y un toast llevan
  ahora la letra del sistema: `--ig-text-base`, `--ig-leading-normal`, `--ig-tracking-normal` y
  `--ig-text-body`.
- **`Card`, `Sidebar` y `Navbar` se leen también en una franja de otro color.** Tenían su propio
  fondo, pero heredaban el color del texto: en una franja oscura con la letra blanca, el cuerpo de
  una `Card` salía blanco sobre blanco.
- **En un móvil, la barra de gestos tapaba lo que llega al borde de abajo**: los toasts, los botones
  de un `Dialog` a pantalla completa, el pie de una `Sidebar` y los últimos enlaces de una `Navbar`
  abierta. Chrome dibuja en Android la página hasta ese borde desde la versión 135. Con
  `viewport-fit=cover`, los toasts y ese `Dialog` se apartan también de la muesca.

### Eliminado

- **`reactigoded/server-safe`, `reactigoded/cn` y `reactigoded/styles/all.css`**, que juntaba todas
  las hojas en más de 800 KB con gzip. Todo se importa de `reactigoded`, y las hojas, una a una.
- **`useControllableState`, sus tipos, `cn` y `FloatingTreeRoot`.** Los primeros eran piezas para
  escribir los componentes; el último no hacía nada: quita el envoltorio de la raíz de tu app y deja
  lo de dentro.
- **`Switch indeterminate`** (y, con él, `ThemeToggle indeterminate`): un interruptor no puede estar «en
  parte» y con esa prop dejaba de anunciarse como interruptor. Usa `<Checkbox indeterminate>`.
- **Los efectos con el nombre de la paleta**, que estaban repetidos. Usa el del papel:
  `--ig-glow-brand` por `--ig-glow-vitreus`, y lo mismo con `--ig-gradient-*`,
  `--ig-filter-*` y las clases `ig-filter-*`. Salen también las transparencias
  (`--ig-vitreus-alpha-20`), que son `color-mix(in srgb, var(--ig-brand) 20%, transparent)`, y
  `--ig-gradient-vitreus-axis` y los otros dos de dos colores, que son clases
  (`ig-gradient-brand-secondary`).
- Los nombres de estado sin `ig-` que el CSS aceptaba además de los suyos: `.active`, `.selected`,
  `.filled`, `.error`, `.success` y `.disabled`. No estaban en la documentación, y chocaban con las
  clases de la aplicación. En HTML a mano usa `ig-tabs-trigger-active`, `ig-chip-selected`,
  `ig-input-invalid`…
- Las clases `ig-tooltip-place-*`, que decían dónde se pidió el tooltip y no dónde quedaba. La
  burbuja lleva ahora `data-side` y `data-align`, como el menú, con la posición final. También se
  van los atributos `data-tooltip-content` y `data-toast-container`, que no hacían nada: usa
  `.ig-tooltip` y `.ig-toast-container`.
- Las clases sueltas `ig-space-{x,y}-reverse` e `ig-divide-{x,y}-reverse`, que solo valían para una
  medida (con el orden invertido, `ig-gap-*`), e `ig-contain-intrinsic-auto`, que ningún navegador
  entendía.
- **Las variables que no leía nadie**, más de setenta: las de fusión (`--ig-blend-*`), las de
  contenedor (`--ig-cq-*`, que en `@container` no pueden funcionar), los segundos nombres del
  espaciado (`--ig-space-md` es `--ig-space-4`), las capas con número (`--ig-z-10`), las
  transparencias del blanco y del negro, `--ig-glass-brand` y las de los otros colores (la clase
  `ig-glass-brand` sigue), `--ig-transition-opacity`, `-shadow` y `-transform` (siguen sus clases),
  `--ig-ease-bounce`, `--ig-state-*`, `--ig-theme-transition`, `--ig-navbar-shadow`,
  `--ig-slider-fill` y las que solo repetían una palabra de CSS o un valor de una línea
  (`--ig-ease-linear`, `--ig-rounded-none`, `--ig-container-full`…). Escribe su valor en tu CSS.
  Tampoco están las de los colores de `Alert` (`--ig-alert-info-bg`…): cambia el del papel
  (`--ig-info`) o el de la clase.
- **`ThemeToggle attribute`.** El CSS solo mira `data-theme`, y con `attribute="class"` se borraban
  las clases de `<html>`. En lugar de `attribute={null}`, lleva tú el tema: `<ThemeToggle
  theme={tema} onThemeChange={setTema} />`.
- El atributo `data-disabled` de la etiqueta de `Checkbox`, `Radio` y `Switch` (en CSS, `label:has(>
  input:disabled)`, que además funciona dentro de un `<fieldset disabled>`) y el `data-step-index`
  de `Stepper`.
- **`Card bordered` y `CardImage top`**, con sus clases: todas las cards tienen ya ese borde (con un
  `variant`, la prop se lo quitaba), y la imagen que va la primera se ve igual sin ella.
- **`IconButton block`**, que daba un cuadrado del ancho de la página.

### Interno

- **El paquete ya no lleva seis `.d.ts` internos** (los contextos de `Accordion`, `Dialog`, `Menu`,
  `Sidebar` y `Tabs`, y `useFloatingNode`), que `exports` no dejaba importar. `npm run build` deja
  solo los que se alcanzan desde `exports`, sin una lista a mano.
- **La CI prueba toda la tabla de TypeScript del README.** `test:consumer-pack` tipa el paquete
  instalado también con `Node16` y desde CommonJS (`import type`, `import … = require()` y el
  atributo `resolution-mode`), y después lo carga con `require()` en Node. Antes esas filas se
  habían mirado una vez, a mano.
- Los comentarios del código, de las hojas, de la CI, de los scripts y de las pruebas dicen qué hace
  cada cosa y por qué, sin códigos internos ni la historia de cada cambio. `SKILL.md`,
  `CONTRIBUTING.md` y las guías de `docs/`, igual. Los nombres de los jobs de la CI no cambian: son
  los checks obligatorios.
- **Ninguna prop ni ningún tipo publicado cambia sin que se vea** (`test:public-api-signatures`).
  Solo se guardaban los nombres; ahora también las firmas y lo que vale cada prop si no se dice, y lo
  que cambie sale en el PR.
- **La documentación se comprueba.** Las clases, las variables, las páginas y los ficheros que
  nombran el README, `docs/` y los comentarios del código tienen que existir, y no puede faltar
  ninguna clase publicada ni ningún componente. Los ejemplos se compilan contra los tipos publicados
  (`npm run test:examples`).
- **Un control que se salta algo, falla.** Varios daban por bueno lo que no miraban o no sabían leer:
  un color, un ejemplo mal escrito, un menú abierto o un paso de la CI. Ahora hay pruebas que les
  plantan un fallo de los suyos, y tienen que verlo.
- Lo marcado para el servidor no puede llamar a un hook de React, y todos los componentes se pintan
  igual dos veces en el servidor, también los que usan `useId`.
- **Los ejemplos del catálogo solo usan clases que se publican.** Se colocaban con unas propias de
  Storybook, y el código copiado de un ejemplo no se veía igual en tu página.
- **Las pruebas de navegador dan lo mismo en cualquier equipo**, también en uno con las animaciones
  quitadas. Su Chromium arranca siempre así, y lo que se pide en cada una se simula.
- **El PR de una versión, desde una rama `release/…`, fotografía todas las stories en Chromatic.** En
  los demás, solo aquellas a las que llega el cambio.
- **Storybook 11.1.0** (antes 11.0.8). Da por estable la lectura de tipos con TypeScript 7.1, la que
  este repo ya usaba. Solo sirve para desarrollar: `dist` sale idéntico con las dos versiones. En la
  documentación, el control de `headingLevel` de `Accordion` pasa a ser una lista que incluye
  `null`.
- **Vite 8.4.6** (antes 8.4.5), con Rolldown 1.6.0. En `dist` solo cambia el orden de los nombres en
  el `export` de `index.js`.

## [1.0.0-rc.4] — 2026-12-22 · **herramientas nuevas y accesibilidad**

Un solo cambio de API en runtime, aditivo: la prop `getStepLabel` de `Stepper`. Otros cambios
visibles para el consumer: los subpaths CSS declaran `types` (ver «Añadido»), correcciones de
accesibilidad de teclado, foco y nombres accesibles, algunas con cambio del contrato ARIA o DOM,
marcado en su entrada; tres correcciones visuales, el anillo de foco, el `Chip` seleccionado y el
alto contraste de Windows; y una en la cola de toasts (ver «Corregido»). El paquete publica 173
ficheros, tantos como `rc.3`: entra el stub `dist/styles/css-side-effect.d.ts` y sale un `.d.ts`
interno que no se podía importar (ver «Eliminado»). Fuera de esa prop, de esas correcciones y de su
documentación, en `dist` solo cambia la forma: los `.d.ts` los emite ahora `tsc` (129 de 129
semánticamente idénticos a los de `rc.3`) e `index.js` sale del Rolldown del lockfile refrescado
(−104 B, −43 B gzip). En el árbol de desarrollo, `typescript@7.1.2` es el único TypeScript.

### Añadido

- **`getStepLabel` en `Stepper`**: localiza el nombre accesible de los pasos interactivos, como
  `getPageLabel` en `Pagination` y `getStarLabel` en `Rating`. Recibe el número de paso (1-based) y
  un objeto `{ label, completed, current }`, y sustituye el nombre entero; `label` es el texto de
  la etiqueta visible (`undefined` sin `labeled` o si no tiene texto). Sin la prop, el nombre es el
  de por defecto, en español. Hasta ahora ese «Paso N» no se podía traducir.
- **Tipos para los subpaths CSS.** Los 9 `exports` CSS (las 8 entradas `reactigoded/styles/*.css` y
  el wildcard `state/*.css`) pasan de string a `{ "types": "./dist/styles/css-side-effect.d.ts",
  "default": <el mismo .css> }`. El stub es un solo fichero sin bindings (`export {}`) que escribe el
  build. Desde TypeScript 6, `noUncheckedSideEffectImports` vale `true` por defecto, y
  `import "reactigoded/styles/design.css"` daba `TS2882` a quien tipa con `tsc` sin los tipos de
  cliente de su bundler (los de `vite/client` y los de Next.js sí declaran `*.css`). Ahora tipa sin
  `declare module "*.css"` con TypeScript 5.9, 6.0 y 7.1 en `Bundler`, `NodeNext` y `Node16`. El
  runtime no cambia: Node y los bundlers ignoran la condición `types` y resuelven el mismo `.css`
  (con Vite 8.4.4, `vite build` y el dev server dan una salida idéntica con y sin el stub).
  `attw --pack . --profile esm-only` pasa de exit 1 a exit 0, y `publint --strict` sigue limpio.
  - **Atención, `TS1192`:** un default import (`import estilos from "reactigoded/styles/design.css"`)
    es ahora un error de tipos («Module … has no default export»), también si el proyecto declara
    `*.css`, a mano (`declare module "*.css";`) o con los tipos de `vite/client` o de Next.js. Antes
    esas declaraciones comodín lo tipaban (como `any` la abreviada, como `{}` el
    `declare module '*.css' {}` de Vite y de Next); ahora los tipos del paquete tienen prioridad. Es
    lo correcto: una hoja global no exporta nada, y Vite 8 tampoco lo construye (`MISSING_EXPORT`),
    así que el error aparece antes, no es nuevo. Para el CSS como texto, `?inline` con los tipos de
    `vite/client`.
  - Guardas: `fixtures/consumer-pack/styles.ts` importa los 9 sin declaración ambient en todas las
    celdas de `test:consumer-pack`. Sin la condición `types`, o sin el stub en `dist`, las celdas
    de 6.0 y 7.1 fallan con 9 × `TS2882` en `Bundler` y otros 9 en `NodeNext` (la config
    `react-server` no importa CSS). `test:pack-files` congela el stub.
  - `docs/known-issues.md` (`A-CSS-01`) cierra la decisión que lo aplazaba a 1.1.0, y el README
    sustituye la nota de `declare module "*.css"` por la explicación de los tipos CSS.
- **Gate `test:pack-files`**: lista congelada de lo que publica `npm pack`
  (`scripts/pack-files.json`, 173 rutas, chunks con hash normalizados). Con `tsc` como emisor, la
  lista negra de `clean-internal-dist` es lo único que deja fuera los `.d.ts` internos; este gate
  falla si se cuela uno, si falta uno público o si se publica un fragmento CSS generado obsoleto.
  Corre al final de `verify:unit` y en CI; regenerarla es un acto deliberado (`--seed`).
- **CI: `chromatic --skip` por etiqueta, con motivo escrito.** Política de cuota del plan gratuito
  (5.000 snapshots/mes, unos 8 builds completos): un PR sin cambio visual lleva la etiqueta
  `chromatic-skip` y una línea `chromatic-skip: <motivo>` en su cuerpo; Chromatic marca el commit
  como pasado sin construir ni fotografiar nada, y `Run Chromatic`/`UI Tests` salen verdes. Sin la
  línea, el job falla; el merge a main de ese PR también se salta; si la API de GitHub no responde,
  se construye normal. El camino normal (TurboSnap) no cambia. Lo decide
  `scripts/chromatic-skip.mjs`, con tests. La etiqueta y el motivo se leen al ejecutar: puestos
  después de abrir el PR, cuentan al relanzar el job o con el siguiente push. `chromatic.yml` no se
  dispara con eventos de etiqueta a propósito: una ejecución saltada por `if:` cuenta como éxito
  del check requerido y podía tapar un build fallido del mismo commit.
- **Gate `test:lint-probes`**: `fixtures/lint-probes/` (78 sondas: 58 que deben disparar su regla
  en su línea y 20 que deben callar) se lintea con la config del repo y se compara con su salida
  congelada. Caza lo que `npm run lint` con 0 hallazgos no distingue: una regla apagada por error,
  un plugin JS que pierde las suyas o un cambio de semántica al subir oxlint, oxlint-tsgolint o un
  plugin. El día que Oxlint corrija el falso positivo de `preserve-manual-memoization`, también
  dice qué directivas quitar de `Stepper.tsx` (hoy, 3). Corre justo después de `lint`
  en `verify:unit` y en CI; re-sembrar (`--seed`) es un acto deliberado.
- **CI: ensayo del release** (`release-rehearsal.yml`, solo `workflow_dispatch`, sin secretos ni
  `id-token`). Un tag `v*` no se puede borrar ni mover, así que un fallo determinista en su run
  quema el número de versión. `scripts/rehearse-release.mjs` lee `release.yml` del mismo commit y
  ejecuta sus pasos `npm-minimo`, `reltag`, `guard`, `readme` y `disttag` con su `run:` y su
  `env:`, sin copiarlos; lo que no sabe reproducir (un `id` que falta, otra expresión, otro `if:`)
  es un fallo. El tag se simula en un clon temporal: en el repo no se crea ninguno. Después,
  Playwright y `npm publish --dry-run` con el dist-tag derivado. Lo que no puede ensayar (OIDC,
  procedencia y los pasos tras publicar) solo corre de verdad al publicar RC4.

### Cambiado

- **Suelo de Node: `>=24.24.0`** (antes `>=22.22.2`). 24.24.0 es la LTS 24 del 2026-12-07, una
  release de seguridad que trae npm 11.21.3. Node 22 sale de CI: la matriz de `verify.yml` corre
  ubuntu y windows × {24.24.0 exacto, 26 LTS flotante con `check-latest`}, y Storybook, el consumer
  de Next, Chromatic y `release.yml` usan 24.24.0 exacto (el release tomaba el `24` que hubiera en
  la caché del runner: rc.3 salió con 24.18.0). Los checks requeridos `unit (…, Node 22.22.2)`
  pasan a `unit (…, Node 26)`. README: requisitos (Node y solo ESM) en la Instalación.
  - **Para el consumer**, medido con npm 11.13.0 y 10.9.9 contra el registro real más una `1.0.0`
    simulada con este suelo: con Node anterior a 24.24.0, `npm install reactigoded` y `^1.0.0` dan
    la versión nueva con un aviso `EBADENGINE`, pero un rango que admite prereleases
    (`^1.0.0-beta.26`, `^1.0.0-rc.1`) resuelve **en silencio** a la más alta que admite su Node:
    `rc.3` en Node 22.22.2–24.23.x (medido en 22.22.2 y 24.16.0) y `rc.1` en 22.12–22.22.1.
    Deprecar las prereleases no cambia esa elección; solo añade un `npm warn deprecated` con el
    mensaje. Con la estable publicada: `^1.0.0` y Node `>=24.24.0`.
- **Build: los `.d.ts` los emite `tsc`, sin `vite-plugin-dts`.** Orden nuevo: `vite build → tsc -p
  tsconfig.build.json → tsc-alias → clean-internal-dist → fix-dts-esm-extensions` (Vite vacía
  `dist/` al escribir). `tsc-alias` solo toca los `.d.ts`: el JS sale tal cual lo escribe Vite.
  `vite-plugin-dts` arrastraba `@volar/typescript`, con peer `typescript <7`.
- **Lint: Oxlint 1.99 type-aware en lugar de ESLint + typescript-eslint.** `npm run lint` es
  `oxlint` con `.oxlintrc.json`: las 229 reglas del perfil anterior quedan cubiertas (180
  nativas, 42 de ellas type-aware vía `oxlint-tsgolint` sobre typescript-go 7.1.2; 3 nursery; 42
  de los plugins JS storybook, testing-library y jest-dom) salvo 4 sin equivalente que aquí no
  disparan (`no-dupe-args`, `no-octal`, `react-hooks/config`, `react-hooks/gating`). Una
  directiva de supresión que ya no suprime nada es error. `eslint` sigue instalado sin ejecutarse
  porque lo importan los plugins JS; su `@typescript-eslint/utils` se alinea con TypeScript 7.1 con
  un `overrides` acotado. Fuera los 8 `void _x;` (`ignoreRestSiblings`) y `rollupOptions` pasa a
  `rolldownOptions`.
- **Los gates AST corren sobre la API de TypeScript 7.1.** Queda resuelta la mitad de la condición
  que en `1.0.0-rc.2` dejaba `typescript` en `6.0.3` —la de los gates—: 7.1 publica su API
  (`typescript/ast` en proceso, `typescript/sync` contra `tsc --api`). `check-server-safe-markers`,
  `check-dist-dts`, `check-public-api-exports`, `check-emitted-classes` y `server-safe-gate.test.ts`
  pasan por un único adaptador, `scripts/lib/ts-api.mjs`: una instancia de `tsc --api` por proceso,
  cerrada al salir; error `[ts-api] …` si el binario de plataforma falta; y las tres factories cuya
  firma cambió (`createPropertyAssignment`, `createStringLiteral`, `createNumericLiteral`)
  envueltas y con tests, porque con la firma vieja **no lanzan: construyen nodos rotos**.
  - Salida idéntica a TS 6.0.3 en los cuatro gates y en un diferencial de 2.606 entradas
    (todo lo que la suite le da al gate + todo `src/`). Tres formas del AST cambiaron y la suite
    heredada no cubría ninguna; ahora hay tests con el veredicto medido en TS 6.0.3:
    - el hueco de un array-binding (`const [, x] = …`) es un `BindingElement` sin `name`, no un
      `OmittedExpression` (dos colectores de alias lanzaban `TypeError`);
    - `isTypeAssertionExpression` pasa a `isTypeAssertion`: con la feature-detection de antes el
      gate dejaba de desenvolver `<T>x` y `(<any>WebAssembly).compile(…)` pasaba en silencio;
    - `ImportClause` ya no declara `isTypeOnly`; el gate pregunta por `phaseModifier`.
  - **El parser JSDoc de 7.1 trata ``` como un bloque de código que dura entre líneas**: un
    `@server-safe` en línea propia dentro de un fence del JSDoc, o tras un ``` sin cerrar (también en
    prosa), dejaba de emitirse como tag y el fichero se saltaba sin auditar ni avisar. TS 6.0.3 lo
    marcaba. Ahora es un near-miss y `test:server-safe-markers` falla (12 variantes con el desenlace
    de cada versión en `server-safe-gate.test.ts`). En el diferencial de 2.606 entradas el near-miss
    añade líneas en 79, todas marcadas o con un marker que ya lanza: ahí el CLI no lo consulta y
    ninguna decisión cambia.
  - `scripts/lib/ts-api.mjs` exige TypeScript 7.1.x (`VALIDATED_TS_MAJOR_MINOR`) y da un error
    `[ts-api] …` si falta `typescript` o uno de sus subpaths, en vez del `ERR_MODULE_NOT_FOUND` crudo.
    Aceptar otra versión pasa por el corpus de paridad `src/_audit/server-safe-ts-parity.test.ts`:
    366 entradas con el veredicto del gate original (8dc07b5) sobre TS 6.0.3, re-congelable con
    `node scripts/audit/ts-parity-corpus.mjs --freeze <checkout-de-8dc07b5>`.
  - `check-public-api-exports` falla si un export **no resuelve** (antes un re-export roto contaba
    como valor) y `check-dist-dts` suma los diagnósticos globales y de opciones.
- **Consumidores con TypeScript 5.9, 6.0 y 7.1, protegidos en CI.** `test:consumer-pack` tipa el
  tarball con 5.9.3, 6.0.3 y 7.1.2 (`Bundler`, `NodeNext` y `Bundler` con la condición
  `react-server`, una sandbox por versión) y con los peers en su suelo; `test:next-consumer` pasa a
  Next 16.5.3 y construye con las tres versiones, con una sonda de tipos que tiene que fallar. La
  config `react-server` afirma que la raíz es `reactigoded/server-safe` y que no trae `Dialog` ni
  `useToast`, algo que `test:rsc-fixture` no ve (llega al `.d.ts` por `paths`, sin `exports`).
  README: sección «TypeScript» (resoluciones soportadas, CommonJS con `Node16`, Next 16.2 frente a
  16.3+), sin `index.cjs` y con `clsx` en los peers.
- **Dependencias de desarrollo en su última versión estable** (resolución del 2026-12-21).
  Primero un refresco dentro de rango (`npm update` sin tocar rangos: entre otros vite 8.4.5, React
  19.3.1 (dev), playwright 1.66.1 y axe-core 4.14.1) y después las mayores: Vitest 5.1.2 con
  `@testing-library/jest-dom` 8.0.0, happy-dom 21.0.4, size-limit 14.3.0, chromatic 19.0.3 y
  esbuild 0.28.2. La excepción es `@types/node`, que sigue la línea del suelo de Node y no la
  última (ver «Interno»): `npm outdated` la lista a propósito. `npm audit` del árbol de desarrollo
  pasa de 31 avisos a 0 (los dos últimos, `glob` y el `minimatch` que cuelga de él, llegaban con el
  plugin de docgen de Storybook 10); `npm audit --omit=dev` sigue en 0. La única prerelease del
  lockfile es transitiva y el repo no la elige (`@polka/url`, vía `sirv` de Vitest 5). Rangos: `^`
  por defecto con el suelo en la versión probada, `~7.1.x` para `typescript` y `oxlint-tsgolint`, y
  exactas la familia Storybook y esbuild (razones en `_comment_dependencies`).
- Fuera `@typescript/native-preview`, `typecheck:native` y `_comment_typecheck_native`: el `tsc` de
  `typescript@7.1.2` ya es el compilador nativo y `verify:fast` usa `typecheck`.

### Corregido

**Accesibilidad** (cada caso tiene un test con teclado o puntero reales en Chromium,
`*.trusted.test.tsx`, o en la suite unit cuando basta):

- **Escape dentro de un `Dialog` cerraba también el diálogo.** Con un `Menu` abierto o un `Tooltip`
  visible dentro de un `Dialog` o un `AlertDialog`, un solo Escape cerraba la capa flotante y el
  diálogo a la vez: Floating UI cerraba la capa sin cancelar la tecla, y el navegador ejecutaba
  además la petición de cierre del `<dialog>`. Ahora cada Escape cierra solo la capa de arriba (el
  menú devuelve el foco a su botón; el tooltip se oculta y el foco no se mueve) y el siguiente
  cierra el diálogo, con o sin `FloatingTreeRoot` y también con `closeOnEsc={false}` (ahí el
  diálogo sigue sin cerrarse con Escape). Lo hace una primitiva interna que comparten todas las
  capas flotantes del DS, así que los `Popover`/`Combobox` futuros lo heredan. Para quien escuche
  `keydown` por su cuenta: el Escape que cierra una capa llega ya cancelado
  (`defaultPrevented === true`) a los listeners que corren después de Floating UI (los de
  `window`). Sin cambios de API ni de DOM.
- **El nombre accesible de `Dialog` y `AlertDialog` incluía los controles de la cabecera.** El
  `aria-labelledby` del `<dialog>` apuntaba al `DialogHeader` entero, así que con
  `<DialogClose />` dentro el lector anunciaba «Confirmar acción Cerrar». Ahora apunta al título:
  si la cabecera tiene controles (`DialogClose`, botones, `Tooltip` u otros componentes), a sus
  hijos directos `h1`–`h6` o, si no hay, a su texto suelto y sus elementos HTML no interactivos;
  si no tiene controles, a la cabecera como hasta ahora. Las dos composiciones documentadas
  (`<DialogHeader>Título <DialogClose /></DialogHeader>` y `<h2>` + `<DialogClose />`) quedan
  bien sin tocar nada; un `aria-labelledby` propio en `DialogContent` sigue ganando. Si la
  cabecera solo tiene componentes, se mantiene la cabecera entera y un aviso de desarrollo pide
  el título como texto o en un `<h2>`.
  **Contrato DOM/ARIA:** en una cabecera con controles, el texto suelto pasa a ir dentro de un
  `<span>` con `id` (sin clase; en el flex de la cabecera ocupa el mismo hueco), un `h1`–`h6`
  sin `id` recibe uno generado, y el `aria-labelledby` del `<dialog>` apunta a esos elementos
  en lugar de al `div.ig-dialog-header`. Afecta a quien seleccione el texto de la cabecera por
  CSS como hijo directo o lea `aria-labelledby` esperando el id de la cabecera.
- **`AlertDialog` no tenía descripción accesible.** El patrón APG de `alertdialog` pide
  `aria-describedby` al elemento con el mensaje; sin él, el lector anunciaba el título al abrir
  pero no el mensaje. `AlertDialogContent` lo apunta ahora al primer `AlertDialogBody` hijo
  directo (le da un `id` si no trae uno); un `aria-describedby` propio gana. `Dialog` no cambia:
  su cuerpo puede ser un formulario entero, y el patrón lo deja opcional.
  **Contrato DOM/ARIA:** el `<dialog role="alertdialog">` gana `aria-describedby` y su
  `AlertDialogBody` un `id` generado cuando no tenía.
- **`MenuItem active` solo se veía.** `active` («la opción elegida»: un orden, una vista) era una
  clase de color; el lector anunciaba un `menuitem` más. Ahora un `MenuItem` con `active` definido
  es `role="menuitemradio"` con `aria-checked` (`true` o `false`), el rol que el patrón APG de
  menú da a una opción de un grupo excluyente. Para que el grupo se entienda, pasa `active` a todas
  sus opciones (`active={orden === "asc"}`); un item sin `active` sigue siendo un `menuitem` de
  acción. Se descartó `aria-current`: ARIA lo reserva para el elemento actual de un conjunto
  (página, paso) y no como sustituto de un estado de selección.
  **Contrato ARIA:** un `MenuItem` con `active={true}` o `active={false}` cambia de
  `role="menuitem"` a `role="menuitemradio"` y gana `aria-checked`. Afecta a tests y selectores
  que busquen esos items por rol (`getByRole("menuitem", …)` → `getByRole("menuitemradio", …)`) o
  por `[role="menuitem"]`. La clase `.ig-menu-item-active` no cambia.
- **Los pasos interactivos de `Stepper` no decían su etiqueta ni si estaban completados.** El
  `aria-label="Paso N"` del botón de cada paso pisaba el ✓ y dejaba fuera la etiqueta visible: el
  lector decía «Paso 1» donde se lee «✓ Datos». Ahora el nombre es «Paso 1: Datos, completado»: la
  etiqueta entra cuando se ve (`labeled`; si es un nodo, su texto) y «, completado» marca los
  pasos anteriores al activo, que sigue llevando `aria-current="step"`. El modo presentacional
  (sin `onActiveChange` en controlled) no cambia. Para otros idiomas, `getStepLabel` (ver
  «Añadido»).
  **Contrato ARIA:** cambia el `aria-label` de los pasos interactivos (`"Paso 2"` →
  `"Paso 2: Pago, completado"`). Afecta a quien los busque por nombre exacto en tests o
  automatizaciones (`getByRole("button", { name: "Paso 2" })`).
- **Los toasts de `ToastProvider` se cerraban mientras se leían, y al cerrarse perdían el foco.** La
  cuenta atrás corría aunque el puntero estuviera sobre el toast o el foco dentro (WCAG 2.2.1), y al
  desaparecer el toast enfocado el foco caía en `<body>`: con teclado había que empezar otra vez
  (WCAG 2.4.3). Ahora el puntero sobre un toast, o el foco dentro, pausa las cuentas atrás de toda la
  cola; al salir, cada una sigue con lo que le quedaba, y un toast lanzado durante la pausa empieza a
  contar cuando acaba. Al cerrar el toast que tenía el foco (con «Cerrar», `dismiss`, `dismissAll` o
  por `maxToasts`), el foco pasa al «Cerrar» del toast vecino si se va con teclado; si no lo hay, o
  si se cierra con el puntero, vuelve al elemento que lo tenía antes de entrar en los toasts. Si al
  cerrar ya se lo ha llevado otro (`onDismiss`, un diálogo que se abre), se respeta. Sin cambios de
  API ni de DOM.
- **`Pagination` perdía el foco al llegar a la primera o a la última página.** «Anterior» y
  «Siguiente» se deshabilitan en los extremos, y el que se acababa de pulsar soltaba el foco en
  `<body>`: el siguiente Tab empezaba por el principio de la página (WCAG 2.4.3). Ahora, si el botón
  que se deshabilita tiene el foco, el foco pasa al de la página actual. Siguen siendo botones
  `disabled` nativos: sin cambios de API ni de DOM.
- **`Menu`: la primera flecha fallaba si los items cambiaban con el menú abierto.** Al aparecer o
  irse un item por encima del enfocado, al irse el siguiente o al cambiar el orden, la primera
  flecha (o letra) partía del puesto de antes: se saltaba un item o no se movía. Ahora parte siempre
  de lo que hay en pantalla. Sin cambios de API ni de DOM.
- **La burbuja de `Tooltip` desaparecía al llevar el puntero a ella.** Quien usa zoom tiene que mover
  el puntero para leerla entera (WCAG 1.4.13), y se cerraba al salir del botón. Ahora el puntero
  puede ir del botón a la burbuja y quedarse en ella. También se cerraba al pasar el puntero y
  quitarlo aunque el botón tuviera el foco del teclado; ahora sigue abierta hasta que el foco se va.
  Escape la cierra como antes. Mientras está abierta, la burbuja ya no deja pasar los clics a lo que
  tapa.
  **Contrato DOM:** el contenido de `.ig-tooltip` va dentro de un
  `<span inert style="display: contents">`, y la burbuja pierde su `inert` y su `tabindex="-1"`; ni
  una ni otro reciben el foco. Afecta a quien busque la burbuja por su texto (`getByText` devuelve el
  `<span>` de dentro; la burbuja es `.ig-tooltip`, y `[data-tooltip-content]` si el texto es un
  string) y al CSS con `.ig-tooltip > …`.
- **El anillo de foco se distinguía poco, y en algunos controles no se veía.** Era el violeta del
  tema al 50 %: 3,6:1 sobre la página en oscuro y 3,08:1 en claro (WCAG 1.4.11 pide 3:1), menos de
  3:1 en claro en menús, diálogos y barra de navegación, 2:1 en los campos válidos e inválidos y nada
  sobre un relleno de su mismo color. Ahora son dos tonos opacos: 2 px de separación con el fondo de
  la página y 2 px del violeta del tema (el color del estado en los campos válidos e inválidos).
  Sobre los fondos del DS da al menos 9,3:1 en oscuro y 10:1 en claro, y sobre cualquier otro color
  uno de los dos tonos llega a 3:1. Además, las × de `Alert`, `Toast` y `Chip` ya no lo atenúan;
  `Accordion`, que lo recortaba, lo lleva por dentro de la cabecera; `Slider`, que sin `reset.css` no
  tenía ninguno en Firefox, lo lleva en el tirador; y ya no lo tapan la sombra de la pestaña activa
  de `Tabs pills` (con `reset.css` no se veía ninguno) ni la de una `Card` interactiva con el puntero
  encima.
  **Cambio visual, sin cambios de API ni de DOM:** el anillo ocupa 4 px alrededor del control, uno
  más que antes: un contenedor tuyo con `overflow: hidden` y menos aire que ese lo recorta. Cambian
  los valores de `--ig-focus-ring` y `--ig-input-ring`, y `--ig-focus-ring-offset`, que no se usaba,
  es ahora la separación; si los sobrescribes, mandan los tuyos. Con una paleta propia, mantén ≥ 9:1
  entre `--ig-bg-base` y `--ig-axis`.
- **Con el alto contraste de Windows (`forced-colors`) no se veía el foco ni se leían varios textos.**
  Las reglas para ese modo iban antes que las de los componentes, que las pisaban. El foco del teclado
  no se veía en casi ningún control; el número de la página y del paso actuales, los badges con
  relleno y los botones deshabilitados quedaban ilegibles; `Progress` con `variant` no enseñaba la
  barra; y no se distinguían el `Chip` seleccionado, el visto de `Checkbox` en `success`, `warning` y
  `danger` ni el botón de `Switch` apagado. Ahora el foco es un contorno del color de realce del
  sistema, lo seleccionado va relleno con ese color y lo que solo se distinguía por el fondo o la
  sombra lleva borde.
  **Cambio visual, solo con ese modo activo.**

**Otros**

- **Un `Chip` con `variant` se veía igual seleccionado que sin seleccionar.** El color de la variante
  tapaba al de la selección: solo la decía `aria-pressed`, y la × se quedaba en 1,3:1. Sin `variant`
  sí se veía, pero con el puntero encima el texto bajaba a 1,05:1 en oscuro y 1,17:1 en claro. Ahora
  el seleccionado se rellena con el color de su variante (violeta si no tiene) y lo conserva con el
  puntero encima.
- **Un `toast()` lanzado desde `onDismiss` no se veía, o agotaba la pila.** El provider llamaba a
  `onDismiss` antes de guardar la cola nueva: al cerrar a mano, por tiempo o con `dismissAll`, el
  toast lanzado ahí se perdía, y si el cierre venía de `maxToasts`, la llamada se repetía hasta el
  `RangeError`. Ahora `onDismiss` corre con la cola ya actualizada. Sin cambios de API.
- **Los ejemplos de `container` de `Tooltip` y `ToastProvider` no compilaban** (están en el JSDoc,
  que viaja en los `.d.ts`). Ponían el `ref` en `Dialog`, que es solo el provider y no lo acepta: va
  en `DialogContent`. El de `ToastProvider` leía además `ref.current` durante el render.

**Tooling y release**

- **`check-emitted-classes` pasaba en vacío en Windows.** Comparaba rutas del compilador (`/`)
  con `join(root, "src")` (`\`): 0 ficheros escaneados, «0 clases», exit 0 — también en el leg
  `windows-latest` de CI. Ahora compara rutas normalizadas (348 clases + 1 custom-prop en 138
  ficheros) y falla si escanea 0 ficheros o encuentra 0 clases.
- **Flake de `useTheme.test.tsx`.** happy-dom 20.11.1 guardaba el callback de `MutationObserver`
  solo en un `WeakRef` y un GC podía soltarlo; 20.14.6 lo retiene, y 21.0.4 también.
- **Stories de Card interactiva** (`Interactiva`, `Focus Visible Interactive`): su `aria-label` no
  contenía el texto visible, y axe-core 4.14 activa por defecto `label-content-name-mismatch`
  (WCAG 2.5.3). Ahora el nombre accesible sale del texto visible.
- **Fragmentos de `styles/state` obsoletos desde un árbol sucio.** `build-state-css-fragments`
  vacía `src/styles/state` antes de escribir; un fragmento que ya no se genera llegaba a `dist`
  desde un checkout con restos de un build anterior (lo paraba `test:pack-files`).
- **Camino de release** (`release.yml` y sus scripts; nada de esto viaja en `dist`):
  - `verify-provenance` lee el registro también en Windows (antes, `spawnSync npm ENOENT`), con
    `cmd.exe /d /s /c` y una lista blanca de argumentos; el camino de Linux no cambia.
  - Las dos lecturas del registro que hace el job tras publicar (`npm view reactigoded@<versión>` y
    sus `dist-tags`) pasan por `scripts/registry-snapshot.mjs`, con una sola espera acotada para
    las dos (600 s al publicar, 0 al reconciliar) que reintenta el `E404` y el dist-tag que aún no
    apunta a la versión. El script no decide: si la espera se agota, el guard de siempre falla
    cerrado. La segunda llamada a `verify-provenance` pasa `--wait-for-publish 600`. Antes, una
    copia del registro con un segundo de retraso ponía el job en rojo tras publicar, y el registro
    las sirve de hasta 5 minutos.
  - La primera lectura tras publicar espera hasta 30 minutos, no 3, y lo va diciendo en el log.
    Desde el 28 de julio de 2026 npm analiza cada versión antes de mostrarla (unos 5 minutos, 15 o
    más en horas punta) y hasta entonces da el mismo `E404` que una versión que no existe: con 3
    minutos, un release bien publicado podía acabar en rojo. Se sigue en cuanto aparece; si se
    agota la espera, el mensaje dice que basta con relanzar el job, sin gastar otra versión.
  - Relanzar un release ya publicado no falla si la primera lectura aún no ve la versión. Cuando
    `npm publish` falla, el job pregunta al registro si la versión ya está (180 s; en un re-run,
    los mismos 30 minutos): si está, sigue; si no, sale con el código de `npm publish`. Un primer
    publish no espera nada. Que la versión exista no la da por buena: el paso siguiente verifica
    siempre su procedencia contra el commit del tag, y una publicada desde otro commit o a mano
    falla ahí.
  - Una prerelease ya no puede derivar el dist-tag `latest` (`1.0.0-latest.1` falla antes de
    instalar nada; las demás derivaciones no cambian).
  - Los releases van de uno en uno y los que esperan no se cancelan (`concurrency` con
    `queue: max`). Dos tags seguidos del mismo canal corrían a la vez, y si el más viejo publicaba
    el último devolvía el dist-tag a su versión.
  - Solo se publica lo que está en `main`, que es donde se exigen los checks. Un tag `v*` puesto en
    una rama sin fusionar se publicaba igual; ahora el job falla antes de `npm publish`.
  - Lo que corre en un PR solo tiene permiso de lectura: el job de Chromatic podía escribir en los
    PRs y no lo usaba.
  - Todos los jobs tienen tope de tiempo (`timeout-minutes`): 20 minutos los de `verify.yml`, 30
    Chromatic y el ensayo, y 100 el release. Sin él, uno colgado seguía 6 horas en marcha.
  - `check-readme-version` caza una estable que se presenta como prerelease en español. En
    cualquier versión exige la línea `> **Estado**:` y que lo primero tras el marcador de versión
    sea el banner, una cita `>`. En una estable, la primera palabra del Estado es `estable`, y ni
    esa cita ni el banner dicen `pre-1.0`, «candidata», «pre-lanzamiento», «preliminar»,
    `prerelease` o «release candidate» (`versión candidata` y `pre-lanzamiento`, en todo el README).

### Eliminado

- **`scripts/eopt-{classify,codemod,presence-check-grep,verify-class2}.mjs`.** Herramientas
  one-shot de #114/#155, sin invocador (ni `package.json` ni CI) y atadas a la API de TS 6: un
  port mecánico a 7.1 las dejaba silenciosamente mal (`PropertySignature` usa `postfixToken`, no
  `questionToken`). Sus resultados siguen congelados abajo (`1.0.0-rc.1` §`exactOptionalPropertyTypes`,
  `1.0.0-beta.26` §EOPT); para re-ejecutarlas, `git show 8dc07b5:scripts/eopt-classify.mjs` con
  `typescript@6.0.3`.
- **`menuSelectors.ts`, de `Menu`.** Tenía el selector con el que `MenuTrigger` y `MenuItem` buscaban
  los ítems navegables. Desde que `Menu` usa Floating UI (`1.0.0-beta.23`) no lo importaba nadie, y
  el paquete seguía publicando su `.d.ts`, que `exports` no deja importar.

### Interno (tooling; `dist` no cambia)

- **`@types/node` sigue el suelo de Node: `^24.19.5`** (antes `^26.1.2`), la última 24.x. Con los
  tipos de Node 26, una API que solo existe en Node 26 pasaría el typecheck y fallaría en la celda
  24.24.0 de CI. Es una excepción escrita a «todo en su última versión» (`_comment_dependencies`):
  `npm outdated` la lista a propósito (latest 26.x). `ci-workflows.test.ts` ata su major a la de
  `engines.node`.
- **npm 11.21 y los scripts de instalación.** npm 11.21 (el de Node 24.24.0) no ejecuta los scripts
  de instalación de las dependencias que `allowScripts` no aprueba, y avisa de cada uno en cada
  `npm ci`. `package.json` aprueba el `postinstall` de esbuild para su versión exacta
  (`esbuild@0.28.2`, escrito con `npm install-scripts approve esbuild`): `npm ci` con npm 11.21.3 lo
  ejecuta sin avisar, y npm 11.13 ignora el campo. `src/_audit/install-scripts.test.ts` falla si al
  subir esbuild no se vuelve a aprobar.
- **Storybook 11.0.8** (los 6 paquetes `storybook`/`@storybook/*`, versión
  exacta). Docgen de servidor (el default de 11) sobre la API nativa de
  TypeScript 7.1: fuera `typescript.reactDocgen`,
  `reactDocgenTypescriptOptions` y el `propFilter` de `.storybook/main.ts`
  (config muerta con `docgenServer`); `react-docgen-typescript` y
  `@joshwooding/vite-plugin-react-docgen-typescript` salen del árbol. La
  heurística `hideBulkProps` oculta las props de `@types/react`.
- Paridad Docs/Controls medida contra rc.3 (239 stories, 1744 filas): ninguna
  prop perdida ni añadida. argTypes explícitos en Chip (`children` texto,
  `ref` sin control), ThemeToggle (`label` texto), Accordion
  (descripciones de los dos modos) e IconButton (`ref`). Queda cosmético:
  `| undefined` en algunos tipos, uniones en orden de declaración y
  defaults de texto entre comillas.
- `chromatic` 19.0.3 (TurboSnap con Vite en Storybook 11 pide ≥ 18.13.1).
  TurboSnap pasa a estar activo por defecto: CI ya pasaba `--only-changed`,
  y los scripts locales `chromatic` y `chromatic:ci` pasan a TurboSnap (un
  build completo se pide con `--no-only-changed`). Un flag desconocido
  ahora aborta con exit 254; los del repo se parsean igual que en 18.
- Vitest 5: jest-dom 8 tipa sus matchers como `void`, así que dos
  `forEach((x) => expect(x)…)` pasan a cuerpo con llaves
  (`no-confusing-void-expression`); `.vitest/`, donde Vitest 5 deja sus
  artefactos, entra en `.gitignore`.
- `core.disableProjectJson`: en Windows, `storybook build` con TypeScript
  7.1 podía no terminar nunca (ver el comentario en `.storybook/main.ts`).
- `.storybook/storybook.lock` se versiona: Storybook lo crea una vez
  (cualquier `vitest run`, `storybook build` o `storybook dev` fuera de CI,
  si falta) y nunca lo reescribe. Dice 10.6.11 a propósito: es la primera
  versión que lo escribió aquí, no la instalada, y no se edita a mano.
- **Tests con entrada de confianza: proyecto Vitest `trusted`** (`npm run test:trusted`,
  ficheros `*.trusted.test.tsx`). Monta los componentes en Chromium y los maneja con `userEvent`
  de `vitest/browser`, que pulsa teclas y mueve el puntero por CDP (`isTrusted === true`): así se
  prueba el comportamiento nativo que los `play()` y happy-dom no ven, como la petición de cierre
  de un `<dialog>` modal con Escape. Un canario lo garantiza: Escape de confianza cierra un
  `<dialog>` abierto con `showModal()` y el de `@testing-library/user-event` (el de
  `storybook/test`) no. Va en `verify:unit` tras `test:unit:ci` y en las cuatro celdas de la
  matriz de CI (ubuntu y windows), que ahora instalan el Chromium de Playwright.

## [1.0.0-rc.3] — 2026-08-03 · **el camino de release, ejecutado entero**

Sin cambios de API ni de contenido del paquete: `dist` es byte-a-byte el de `rc.2`. Esta versión
existe para **ejecutar** el camino de publicación completo, porque el arreglo que lo cierra nunca
había corrido.

`rc.2` fue el primer release real por push de tag y **murió después de publicar**: el gate de
evidencia consultaba el registro el mismo segundo en que terminaba `npm publish`, y npm respondía
`E404` sobre un paquete que ya estaba bien subido. El paquete quedó en npm sin registro durable
ni GitHub Release; la evidencia se reconstruyó luego con el modo reconcile.

El arreglo (`--wait-for-publish`) se mergeó **después** de tagear `rc.2`, y en `push: tags` Actions
ejecuta el workflow *del commit del tag* — así que sobre `rc.2` no puede correr ni re-lanzándolo.
El reconcile tampoco lo ejercita: allí la versión llevaba horas publicada y `npm view` responde a
la primera. Quedaba, por tanto, como código que viaja sin ejecutarse en el único camino que
importa.

`rc.3` cierra eso: es la primera vez que **publish → verificar provenance → registrar → verificar
el registro** completa sola en una única ejecución. Se hace ahora y no en el `1.0.0` estable
porque ese release no admite repetición.

### Corregido

- El gate de evidencia esperaba a que la versión fuera visible en el registro antes de fallar
  (`--wait-for-publish`, opt-in y acotado a `[0, 3600]`; solo reintenta el `E404` de npm,
  discriminado por su línea estructurada y contra `stderr` únicamente).
- El registro durable verifica ahora el **dist-tag**, que era su razón de ser y el único campo que
  nadie comprobaba: la provenance prueba paquete, commit y workflow, pero no dice nada del canal.
- El modo reconcile ya no hace checkout del árbol del tag —donde no existen las herramientas que
  lo auditan— y deriva el dist-tag del tag, no del manifiesto de la rama.
- Chromatic atribuía cada build de PR al merge commit efímero, lo que rompía la cadena de líneas
  base de TurboSnap y dejaba `UI Review` sin resolver.

## [1.0.0-rc.2] — 2026-07-28 · **cierre del gate 1.0.0 estable**

Cierra los **28 hallazgos** de la auditoría cruzada A+B sobre `1.0.0-rc.1` (0 BLOCKER, 4 HIGH,
11 MEDIUM, 13 LOW), cuyo veredicto consolidado era **NO-GO reabrible**. Nada de esto cambia la
API pública ni el contenido del paquete: es la **cadena de evidencia** del release, los gates que
la protegen, y las premisas escritas que no se sostenían al medirlas.

Este release es además la **canary del camino OIDC**. El publish de `rc.1` nunca llegó a ocurrir
por push de tag —el run murió con `E404` y se salvó con un `workflow_dispatch` que acabó firmando
la provenance del commit equivocado—, así que `rc.2` es la primera vez que se ejercita el camino
real con el guard puesto. Si `verify-provenance` sale verde aquí, `v1.0.0` puede taggearse
sabiendo exactamente qué va a pasar.

### Corregido — HIGH

- **La provenance firmaba el commit equivocado** (`A-REL-01`). En `rc.1` la attestation SLSA
  quedó firmando `refs/heads/main` + el commit de main, mientras el tarball, el `gitHead` y
  el tag eran `318e159`. Causa: npm deriva la provenance de las variables del **evento** de
  Actions, no del `actions/checkout` — y aquel publish salió por `workflow_dispatch` desde
  main con checkout del tag. El tarball era correcto; la evidencia apuntaba a otro árbol, que
  es peor que no tenerla porque parece correcta.
  - `release.yml` gana un **guard de evento pre-publish**: solo un `push` de tag cuyo
    `GITHUB_REF`/`GITHUB_SHA` coincidan con el tag puede publicar. Es pre-publish porque una
    versión de npm es inmutable: después solo se puede negar el registro, no arreglar la firma.
  - `workflow_dispatch` **ya no publica**. Queda reducido a re-verificar la evidencia de algo
    ya publicado y regenerar su registro. Si el workflow del tag está roto y el publish nunca
    ocurrió, la salida es un tag nuevo — cuesta un número de versión, y ese es el precio de
    que la evidencia sea cierta.
- **El guard de provenance no comprobaba lo que decía comprobar.** Vivía embebido en el
  workflow, seleccionaba la attestation **por índice** (`attestations[0]`, que es siempre el
  predicado `npm-publish`, no el SLSA), y decodificaba el sobre DSSE **sin verificar la
  firma** — o sea solo probaba «el registro me devolvió este JSON». Además solo existía en la
  rama de re-run, así que nunca llegó a ejecutarse sobre una publicación real.
  Sustituido por `scripts/verify-provenance.mjs`, que selecciona por `predicateType`
  (0 y >1 son ambos fallo), verifica la firma SLSA contra Fulcio y la del registro contra las
  claves publicadas de npm, y compara digest, `gitHead`, ref, commit y evento. Corre en el
  release y es post-hoc: se puede lanzar contra cualquier versión ya publicada.

- **`ThemeToggle` rompía la hidratación siguiendo el patrón anti-flash del propio README**
  (`SSR-01`). Leía `<html data-theme>` **durante** el render de hidratación, así que con un
  script anti-flash que resolviera un tema distinto de `defaultTheme` producía o un mismatch
  recuperable (React descarta el árbol del servidor y lo regenera) o —en producción— un
  desync silencioso: el control decía "Dark" con la página ya en claro, no se autocorregía, y
  el primer click cambiaba el tema **sin mover `aria-checked`**. Un `role="switch"` cuyo
  estado programático no cambia al activarlo es además un fallo WCAG 4.1.2.
  Ahora el DOM y el `localStorage` entran por `useSyncExternalStore` con snapshot de servidor
  estable, y el effect **re-resuelve contra las fuentes vivas** en vez de escribir el valor
  del render de hidratación. Esa segunda mitad es la que evita convertir el fix en una
  regresión peor: sin ella se elimina el mismatch pero se sobrescribe el `data-theme` del
  script anti-flash **y la preferencia guardada del usuario** — medido, un visitante con tema
  claro entraba y salía con `"dark"` persistido.
  El claim del README que prometía lo contrario queda corregido, y `ThemeToggle` entra en los
  casos de hidratación de `__ssr__.test.tsx`, de los que estaba excluido con una premisa
  escrita que era falsa. Los 3 casos nuevos fallan tanto con el bug original como con el fix
  naive: es la diferencia entre un test que acompaña al fix y uno que lo defiende.
- **`ThemeToggle` sigue ahora a los escritores externos de `<html data-theme>`.** Antes solo
  leía el atributo en render, así que si otro código lo cambiaba —`useTheme()`, el script
  anti-flash, la propia app— el switch se quedaba anunciando el tema anterior. Es la misma
  clase de defecto que el anterior, un `role="switch"` cuyo estado no describe la realidad,
  alcanzable sin SSR. El observador **filtra las escrituras del propio componente**: si no,
  se despertaría a sí mismo en cada montaje para renderizar exactamente lo mismo. Y el effect
  ya no reescribe el atributo cuando su valor es el correcto, porque `setAttribute` encola una
  mutación aunque el valor no cambie y eso despertaría también a los observadores del consumer.
  *Límite conocido, medido y anotado en `POST_RC1_BACKLOG.md`*: con `storageKey` activo el
  orden de resolución hace que el storage gane al atributo, así que un `ThemeToggle` con
  persistencia sigue sin converger con `useTheme`. Cambiar ese orden es un breaking que exige
  decidir antes qué significa "preferencia del usuario"; no se hace en un fix de hidratación.

### Migración desde `1.0.0-beta.26` — lee esto antes, hay DOS beta.26

El identificador `1.0.0-beta.26` apunta a **dos árboles distintos e incompatibles**, así que una
sola guía de migración describiría mal a la mitad de la gente. Medido:

| De dónde lo instalaste | Árbol real | ¿Cruza los renames de rc.1? |
|---|---|---|
| `npm install reactigoded@1.0.0-beta.26` | `95c374e` | **No.** Ese tarball ya venía con los nombres nuevos |
| tag git `v1.0.0-beta.26` | `d3f2328` | **Sí.** Ese árbol es anterior a los renames |

Los dos commits distan **24 commits**. El publish de npm salió de un árbol de `main` posterior al
tag, a mano y antes del workflow de release — por eso `gitHead` en el registro dice `95c374e` y no
el commit del tag.

> **Corrección de registro (2026-12-21).** «24 commits» no sale de ninguna medida. Entre `d3f2328`
> y `95c374e` hay **321** commits (`git rev-list --count d3f2328..95c374e`): **13** de primer
> padre, de ellos 12 merges de PR, y **309** sin merges. El resto del párrafo se sostiene:
> `d3f2328` es ancestro de `95c374e`.

**Si vienes de npm**: no tienes que hacer nada por los renames; ya los tenías.

**Si vienes del tag git**, cruzas los renames de rc.1 y hay una trampa: los imports y las props
rompen ruidosamente (TypeScript te lo dice), pero **las clases CSS desaparecen en silencio** — tu
hoja de estilos sigue siendo válida, simplemente deja de aplicar. Son estas 9:

```
ig-input-error          → ig-input-invalid
ig-input-success        → ig-input-valid
ig-navbar-brand         → ig-navbar-logo
ig-tooltip-color-brand      → ig-tooltip-brand
ig-tooltip-color-danger     → ig-tooltip-danger
ig-tooltip-color-info       → ig-tooltip-info
ig-tooltip-color-secondary  → ig-tooltip-secondary
ig-tooltip-color-success    → ig-tooltip-success
ig-tooltip-color-warning    → ig-tooltip-warning
```

Grep de migración, pegable tal cual:

```bash
rg "ig-input-(error|success)|ig-navbar-brand|ig-tooltip-color-"
rg "state=\"(error|success)\""
```
### Corrección de registro

- La entrada **`[1.0.0-beta.26]`** lleva fecha **2026-05-29**, que es la del tag. El publish real a
  npm fue el **2026-07-18**, siete semanas después y desde otro árbol (`95c374e`, no el commit del
  tag). La entrada describe lo que se tageó, no lo que se publicó.
- La misma entrada atribuye a `rc.1` los renames BREAKING. En npm **ya habían shippeado dentro de
  beta.26**: el tarball publicado sale de `95c374e`, que es post-rename. Para quien instaló de npm,
  el salto `beta.26 → rc.1` es de **0 cambios** — los dos publishes tienen el `dist/` byte a byte.
- La descripción de la capa utility la sitúa en `state.css`, y sus tres clases de ejemplo
  (`ig-flex`, `ig-gap-*`, `ig-bg-*`) están en `igoded-components.css` (`E31-F5`). La capa utility
  se reparte entre los dos ficheros; decir «la capa utility de state.css» describe mal dónde vive.
- El header de `server-safe.d.ts` decía que cada componente del subset «garantiza» las 4
  propiedades, y citaba un script que **no viaja en el tarball** (`E33-F1`). Un consumer no puede
  ejecutar la comprobación que se le ofrece como aval. Reescrito: dice qué verifica el gate del
  repo, y que su alcance son sus fronteras declaradas, no una garantía absoluta.
- El workaround de `process.env` en `server-safe-limitations.md` ofrecía «leer el entorno vía
  `import.meta.env`» (`PR-2`). Para un consumer eso no lee nada: Vite lo **hornea** en build con los
  valores del build del DS. Medido — `import.meta.env` aparece **0 veces** en `dist/index.js`,
  frente a 21 guards en el source.

- La entrada de `beta.25` afirma que Chromatic quedó con **revisión visual humana obligatoria**
  al quitarle `--auto-accept-changes=main` y `--exit-zero-on-changes` (`[H-02]`). Era falso, y lo
  medido fue peor que lo que el propio `A-CI-01` describía.
  - El informe decía «el check acredita el upload, no la revisión». Cierto, pero incompleto:
    **la revisión visual no se estaba ejecutando en absoluto** desde el 2026-07-19. El log del
    build lo decía literal — «Snapshot quota reached» y «No UI tests or UI review enabled»—, así
    que no había snapshots que comparar ni, por tanto, nada que aprobar en la UI.
  - **Cerrado el 2026-07-28**: instalada la GitHub App de Chromatic, restablecida la cuota y
    `UI Tests` añadido a `required_status_checks`. El build 621 pasó con 239 stories y 560
    snapshots. Un drift visual ya no se mergea en verde.
  - Queda un modo de fallo que conviene tener a la vista: `UI Tests` es un check **requerido**,
    así que si la cuota se agota vuelve a `pending` y **bloquea todos los PRs** hasta el
    siguiente ciclo. Un build completo son **560** snapshots sobre 5.000/mes — unos 9 al mes, no
    los ~20 que estimé antes de medirlo.
  - El contexto va **pineado** a la GitHub App de Chromatic (`integration_id: 47100`), igual que
    los otros seis van pineados a github-actions. Sin pinear, cualquier fuente con permiso de
    statuses podría publicar un `UI Tests` verde y satisfacer el check.

> **Corrección de registro (2026-12-22).** Una afirmación de este bloque es falsa y otra solo se
> cumplió a medias:
> - «El contexto va **pineado** a la GitHub App de Chromatic (`integration_id: 47100`)»: falso.
>   El ruleset 16867823 lleva `UI Tests` **sin** `integration_id`; los otros siete contextos
>   sí van a github-actions (15368). Medido con `gh api repos/ivangc1/reactigoded/rulesets/16867823`
>   el 2026-12-20 y el 2026-12-21. El comentario de `chromatic.yml` ya lo había corregido.
> - «Un drift visual ya no se mergea en verde»: se cumplió en los PRs #146 y #147, y no en #148 y
>   #149. En Chromatic, los builds de los dos primeros (630 y 636) compararon 280 tests sin cambios.
>   Los de los otros dos (638 y 640) y los de sus merges a `main` (639 y 641) no corrieron, porque la
>   cuota del mes estaba agotada: esos dos PRs se mergearon sin comparación visual. Por eso rc.3 no
>   tiene línea base visual; la de 1.0.0 será el build completo de la última rc, una vez aceptado.
>   Medido el 2026-12-22 en el historial de builds de Chromatic. Los statuses de GitHub ya no sirven
>   para verlo: desde el 2026-10-01 se borran al pasar la retención de Actions (aquí, 90 días).
>   Sí es cierto que `UI Tests` está en `required_status_checks`.

### Cambiado

- **Bump de 27 devDependencies** — 23 minor/patch y 4 majors: `sigstore` 4→5, `size-limit` y
  `@size-limit/file` 12→13, `@testing-library/jest-dom` 6→7. Ninguna toca runtime ni peers, así
  que el consumer no ve nada de esto.
  - **`typescript` se queda en `6.0.3` a propósito.** TS 7 nativo **no expone la Compiler API de
    JS**, y de ella dependen cinco gates de este repo (`check-server-safe-markers`,
    `check-emitted-classes`, `check-public-api-exports`, `check-dist-dts`, `eopt-classify`) además
    de `typescript-eslint`. **Condición de desbloqueo**: que 7.1 publique esa API y
    `typescript-eslint` la soporte (upstream #10940). Está anotado en `_comment_typecheck_native`
    del `package.json`, que es donde vive el rationale completo.
  - Fallout real: **0 regresiones funcionales**. Lo único que salió fueron 12 violaciones de
    reglas nuevas de los linters actualizados, todas atendidas en código salvo una (ver abajo).
- **Se retiran `patch-package`, la carpeta `patches/` y el hook `prepare`.** El patch existía
  porque `eslint-plugin-jest-dom@5.5.0` usaba `context.getSourceCode()`, retirado en ESLint 9+.
  La 5.10.1 ya no lo usa —verificado: 0 ocurrencias en `dist/rules/`— y `patch-package` de hecho
  rechazaba aplicar el patch por desajuste de versión. Se cumplió la condición de salida que el
  propio `eslint.config.js` tenía escrita.
  - **Esto disuelve `SYM-1` de raíz**: sin `prepare` en el manifest publicado no hay hook que se
    ejecute al instalar desde un directorio o un symlink, así que `npm link` y
    `npm install file:<dir>` no tienen nada que romper. El guard que se había añadido para ello
    deja de hacer falta.
- **Ref callbacks explícitos en `Menu` y `Tooltip`.** Los setters de Floating UI se pasaban
  sueltos (`refs.setReference`), y FUI los **tipa** como métodos aunque los **implementa** como
  funciones estables sin `this`. Ahora van envueltos en `useCallback` sobre `[refs]` —identidad
  igual de estable, `refs` lo es— y `MenuContext` declara `(node: HTMLElement | null) => void` en
  vez de arrastrar el tipo interno de la librería. Además `allowIncidentalConsoleError` hace
  `.bind(console)`: ahí el receptor perdido **no** era falso positivo, y el guard se re-invoca
  desde dentro de un mock, así que habría sido un fallo silencioso justo en el camino que existe
  para no perder mensajes.
- **El engine floor sube a `>=22.22.2`** (`C-5`, decisión de floor). Sale del principio ya
  ratificado en este mismo CHANGELOG —«floor alineado al peor caso del ecosistema»— re-derivado con
  el tooling de hoy: con 22.12, `pnpm` ≥11 rechaza el install y `npm ci --engine-strict` falla con
  10 `EBADENGINE` de la familia ESLint 10; y con el bump de devDeps de este release, `sigstore@5`
  pide `^22.22.2`.
  - **Por qué 22.22.2 y no 22.13**: es una decisión explícita del mantenedor, no la aplicación
    mecánica del principio. Hoy el paquete no tiene consumers reales —`latest` sigue apuntando a
    `beta.26`— y las máquinas del único consumer van por encima de esa versión. Pre-1.0 subirlo es
    gratis; después de 1.0.0 costaría un MAJOR. Y relajarlo más adelante **no** es breaking, así
    que la decisión no es irreversible en la dirección peligrosa.
  - Matiz medido que conviene no perder: ESLint 10.7 **funciona** en 22.12 pese a declararse fuera
    de rango, así que la celda CI del floor anterior pasaba **por suerte, no por contrato**.
  - La matriz de CI y los contextos requeridos del ruleset pasan a `22.22.2`. Los dos: un job
    renombrado sin actualizar el ruleset deja checks requeridos que no aparecen nunca y bloquea
    todos los PRs.

- El **registro durable** del release pasa del cuerpo de la GitHub Release a un asset
  `release-record.json`. El cuerpo es a la vez notas para humanos y registro de máquina, así
  que se pisan en las dos direcciones: en `rc.1` una edición manual borró la tabla que el
  workflow había escrito. El asset se verifica además contra npm y contra la attestation.

- **El freeze de API pública pasa a `336 clases + 13 hooks + 41 tokens Tier-2 + 8 data-attrs +
  1 custom property de componente`** (desde `332 + 13 + 37 + 6 + —`). Todo lo que entra ya
  shippeaba: se congela lo que estaba emitido y sin ancla, no se añade superficie nueva.
  - Las **4 clases** que la semilla del freeze perdió: `ig-caption-bottom`, `ig-table-auto`,
    `ig-skeleton-container`, `ig-table-scroll-region`. La semilla fue `prosa de CSSAPI.mdx ∩
    dist`, y la doc documenta solo la mitad de cada par (`ig-caption-top` sí, `-bottom` no;
    `ig-table-fixed` sí, `-auto` no), así que el freeze heredó la omisión de la doc. Tres
    métodos independientes —derivación del tarball, render real desde exports públicos y
    derivación AST sobre el ensamblaje JS— dan exactamente estas 4 y ninguna más.
  - Los **4 tokens de theming** `--ig-space-unit` y `--ig-font-{base,heading,mono}`, que la doc
    ya enseñaba a sobrescribir sin que nada los protegiera. `--ig-space-unit` gobierna 32
    tokens derivados: su rename no daría ningún error, solo degradaría el spacing entero de la
    app del consumer.
  - Los **2 data-attrs** de portal `data-toast-container` y `data-tooltip-content`, que estaban
    excluidos por silencio en vez de por declaración.

- **`dist/components/Slot/` deja de viajar en el tarball.** Su barrel shippeaba con 3×TS2305:
  el doc-block del fichero termina en `@internal` y TS adhiere esa etiqueta solo al primer
  statement, así que `stripInternal` vació los tres hermanos a `export {}` mientras el barrel
  seguía re-exportando de ellos. No era alcanzable desde ninguna entry (0 referencias
  entrantes, ausente del `exports` map), y el propio fichero declaraba no ser API — así que se
  saca entero en vez de etiquetar statement a statement.

### Añadido

- **Categoría de freeze `componentCustomProperties`** — custom properties que el JS escribe
  como estilo inline y el CSS lee con `var()`. `--ig-progress-percent` no cabía en
  `tokensTier2` porque el predicado de esa categoría lee *declaraciones* de
  `igoded-tokens.css` y esta no se declara en ningún CSS: meterla ahí habría hecho **fallar**
  el gate. El predicado nuevo comprueba las dos mitades del contrato (la emite el JS ∧ la lee
  el CSS), porque cualquiera de las dos ausencias rompe al consumer. Medido: es la única
  custom property que el bundle emite desde JS, así que la categoría está completa por
  medición y no por enumeración.
- `sigstore` como **devDependency** (no viaja en el paquete), para verificar la firma de la
  attestation SLSA. Se fija en la línea `4.x` a propósito: `5.x` exige Node `^22.22.2`, por
  encima del floor del repo. Y `yaml`, que ya se usaba de forma transitiva, pasa a estar
  declarada: un gate que depende de una transitiva se rompe el día que su padre la suelte.
- **Gate `test:dist-dts`** — compila los `.d.ts` del tarball como programa, en Bundler y
  NodeNext, con `skipLibCheck:false` y `types:[]`. Las fixtures de consumer solo cubren lo
  alcanzable desde una entry pública; este gate cubre lo que *viaja*. Es el `[MUST]` que
  `CLAUDEGATE6-RC1-GATE.md:282` daba por cumplido sin haberlo ejecutado.
- **La taxonomía de tokens ahora particiona, y el sembrador del freeze deja de ser ciego**
  (`E31-F4`). Tres defectos medidos, los tres cerrados:
  - `DesignTokens.mdx` decía que los tres tiers *organizan* los tokens del DS. Cubren **116**
    de **553**: son el vocabulario del color, no del sistema entero. Ahora la doc lo dice, y
    enumera las 437 restantes en una tabla que **suma exacto** — partición, no muestra.
  - El patrón Tier-3 documentado era `--ig-{cardinal}-glow`, que matchea **0** tokens: el
    real tiene el segmento invertido, `--ig-glow-{cardinal}` (33 tokens con `-sm`/`-lg`).
  - El checker del freeze derivaba los tokens existentes leyendo **solo** `igoded-tokens.css`,
    así que 6 declarados en otros CSS eran invisibles y por tanto imposibles de congelar
    (`--ig-gradient-{from,via,to}`, `--ig-snap-strictness`, `--ig-ring-offset-{width,color}`).
    Un sembrador que mira un solo fichero hereda su recorte — la misma causa raíz que C-1,
    donde la semilla heredó las omisiones de la prosa de `CSSAPI.mdx`.
- **`Chip` rompía con `exactOptionalPropertyTypes`** (`A-TYPES-02`). Sus props condicionales
  daban 2×TS2375, y una de ellas es `selectable={undefined}` — el idioma que el propio DS
  bendice y blinda con fixtures para `href` en `MenuItem`, `SidebarItem` y `NavbarLogo`. Chip
  rompía una convención de contrato del DS, no solo un tipo.
  - **No es una tercera frontera EOPT**: el CHANGELOG sigue listando **dos**. Era un falso
    negativo del clasificador, que no atravesaba `ParenthesizedTypeNode` — la forma AST de
    cualquier union discriminado con intersecciones, o sea de `ChipProps` entero. Medido: con
    el fix, las props sin ensanchar pasan de 11 a 14; sin el fix, 11. Las 3 que faltaban.
  - La matriz EOPT del gate anterior salió 14/14 verde porque `Chip' **no estaba en el
    fixture**. Cobertura de fixture, no ausencia de defecto. Ahora está.
- **`scripts.prepare` deja de romper `npm link` y `npm install file:<dir>`** (`SYM-1`). El hook
  viaja en el manifest publicado y npm lo ejecuta al instalar desde un directorio o symlink, así
  que el consumer moría porque `patch-package` no está en su `node_modules` — y
  `--ignore-scripts` no lo evita en el npm del engine floor. Ahora el hook se autoguarda: solo
  invoca `patch-package` si existe `patches/`. Medido en un consumer real: antes falla, ahora
  pasa. No se mueve a `prepack` porque ya se intentó (`3cc9249`) y hubo que revertirlo
  (`7d62faf`): `prepack` no corre en `npm ci`, que es donde el repo necesita el patch.
- El gate `test:dist-dts` añade la resolución **Node16**, que no cubría ningún gate (`T5`). Hoy
  da lo mismo que NodeNext —el paquete es ESM puro— pero eso pasa a ser un resultado medido en
  cada build en vez de una premisa.
- **Gate `test:public-api-exports`** — inventario nominal de los **346** nombres de export
  (valores y tipos, por entry: `.`, `./server-safe`, `./cn`). Los nombres de export son lo
  PRIMERO que rompe a un consumer y no tenían ancla: 75 de los 97 valores la tenían solo de
  forma **incidental** —alguna fixture los importa— y los otros 22 valores más 133 de los 142
  tipos no tenían ninguna. 155 nombres.
  - Probado por mutación, no inferido: retirando `export type { NavbarLogoProps }` las dos
    fixtures de consumer siguen pasando con **exit 0** mientras un consumer real rompe con
    TS2724. Una fixture congela lo que usa, no la superficie.
  - La separación **valor/tipo** no es cosmética: convertir un valor en type-only lo borra del
    runtime aunque el nombre siga en el `.d.ts`. Detectarlo exige mirar la marca type-only del
    re-export ANTES de resolver el alias —`getAliasedSymbol` la atraviesa y devuelve los flags
    del símbolo original—. La primera versión del gate no lo hacía y daba la mutación por
    buena; lo cazó su propio control.
  - Un export que desaparece o cambia de clase es **fallo** (exige MAJOR); uno nuevo es un
    **aviso**, porque añadir superficie es una minor legítima y convertirlo en error obligaría
    a tocar el freeze en cada feature.
- **Gate `test:emitted-classes`** — el freeze, en la dirección que faltaba. `test:public-api`
  comprueba `freeze ⊆ dist`: caza el nombre congelado que desaparece. Este comprueba
  **`emitido ⊆ freeze ∪ exclusiones con razón escrita`**: caza el nombre que el DS empieza a
  emitir y que nadie congela — el hueco por el que pasaron las 4 clases de C-1, que llevaban
  años emitidas fuera del contrato y las encontró una auditoría en vez de CI.
  - Deriva los nombres del **AST de `src`** con el checker de TypeScript, no del CSS. El
    espacio CSS **no es decidible**, y está medido: ~2.600 clases `ig-*` en `dist/styles`
    frente a 336 congeladas, la exclusión de la capa utility que documenta `CSSAPI.mdx` es una
    lista abierta que deja ~1.800 sin cubrir, y no hay discriminador estructural (0 `@layer`;
    1.696 de esas ~1.800 conviven con las congeladas en el mismo fichero). El espacio de
    **emisión** sí lo es: ~350 nombres, cada uno con su `file:line`.
  - Las clases ensambladas (`` `ig-table-${layout}` ``) se expanden por el tipo de la
    expresión. Si el tipo no es una unión finita de literales, el gate **falla** en vez de
    saltarse el sitio: no se puede congelar lo que no se puede enumerar. Es cierre
    por-espacio, no por-casos.
  - Verificado con tres controles: quitando las 4 clases de C-1 del freeze las caza
    exactamente a esas cuatro; una clase nueva emitida la caza; y un ensamblaje ensanchado a
    `string` falla como no-derivable en vez de colarse.
- **Gate `test:next-consumer`** — consumer Next.js App Router real (job propio en CI, no en
  `verify:unit`: instala Next y corre cuatro builds). Cierra `A-RSC-01`, que ninguna fixture de
  tipos podía cazar: `tsc` resuelve por `dist/index.d.ts` (97 exports) mientras el grafo RSC
  resuelve por la condición `react-server` → `dist/server-safe.js` (44). Los 53 que faltan no
  dan error de tipos, dan error de build — verde en el editor, rojo en el CI del consumer.
  `fixtures/rsc/` era ciega a esto **por construcción**: fuerza `customConditions:
  ["react-server"]` y `paths` al subset, o sea exactamente la mitad opuesta del fallo.
  El gate mide cuatro celdas en Webpack **y** Turbopack, y la que lo convierte en gate es el
  **control negativo**: un Server Component importando un export client-only debe FALLAR. Sin
  él, el job quedaría verde aunque la frontera server-safe dejara de discriminar. Verificado
  por mutación: exportando `Accordion` desde `server-safe` el gate se pone rojo en las cuatro.
  Y comprueba que el error **nombra el export** — un control negativo que falla por otra causa
  daría un verde falso, que es la trampa que este tipo de test suele tener.
- **Gate `test:ci-covers-verify`** — compara la cadena de `npm run verify` con los steps de
  `verify.yml` y falla si alguno no corre en CI. `test:public-api` llevaba fuera de los checks
  requeridos (`A-CI-02`): una mutación del JSON de freeze pasaba CI y solo habría muerto en
  `prepublishOnly`, con el tag protegido ya creado. Es la **segunda** vez que este repo sufre
  ese drift; la primera se cerró por-caso, y por eso volvió. Ahora se cierra el espacio: lo
  que no se cubre exige una exención con razón escrita, y un `run:` que el gate no sepa
  parsear es fallo, no pase.

## [1.0.0-rc.1] — 2026-07-19 · **API pública congelada**

Primer release candidate. **La superficie pública de 1.0 queda congelada**: a partir de
aquí, cambiarla exige un bump MAJOR. Cierra el gate `claudegate6` (auditoría con cruce de
dos auditores independientes A+B sobre `beta.26`) — 2 BLOCKER, 3 HIGH, 6 MEDIUM y 4 LOW.

Este documento declara también **lo que NO se hizo y por qué**: en un release de freeze,
los residuales declarados valen más que una lista solo de logros.

### Cambiado — BREAKING (última ventana antes de 1.0)

Renombres de API pública para eliminar colisiones de nombre antes de congelar. Se hacen
ahora porque el paquete tenía **0 consumidores en npm**; después de 1.0 costarían un major.

- Clases `.ig-tooltip-color-*` → `.ig-tooltip-*` (el infijo `-color-` era dialecto local; la doc ya prometía la forma sin él).
- Clase `.ig-navbar-brand` → `.ig-navbar-logo` y componente `NavbarBrand` → **`NavbarLogo`** (`brand` colisionaba con el eje de rol de color; el slot es el logo).
- Clases `.ig-input-error`/`.ig-input-success` → `.ig-input-invalid`/`.ig-input-valid` y valores del prop `state` (`"invalid"`/`"valid"`), alineados con `aria-invalid`.
  > **Modo de fallo si no migras y no usas TypeScript** (medido en el gate 1.0.0, `E32-F2`):
  > el valor viejo **no cae a un error visible, cae a silencio**. Sin clase de estado, sin
  > `aria-invalid` y sin warning en ningún canal — build, SSR y consola incluidos: el
  > `<input>` queda idéntico a no pasar `state`. Aplica a `Input`, `Textarea` y
  > `NativeSelect`. Greps de migración:
  > `rg 'state="(error|success)"'` y `rg 'ig-input-(error|success)'`.

Además, 4 correcciones de documentación de clases que **se documentaban pero no shippean**:
`ig-btn-md`, `ig-timeline-dot-default`, `ig-step-interactive`, `ig-text-on-cinis`.

### Añadido

- **Freeze de API pública (§5.13)**. La superficie estable de 1.0 se congela en
  `src/_audit/public-api-names.json`: **332 clases** de componente, **2 classHooks**,
  **6 data-attributes** de estado y **37 tokens Tier-2**. Protegido por el gate
  `scripts/check-public-api-names.mjs` (verifica `JSON ⊆ dist`, encadenado en `verify:unit`
  **post-build**). Editar el freeze exige **bump MAJOR** + entrada aquí.
  **Alcance declarado del gate: solo integridad.** Caza el rename *accidental* que olvida
  actualizar el contrato; **no** impide el rename deliberado — así es exactamente como se
  renombra, a propósito y con major.
  **Fuera del freeze por declaración explícita** (no por silencio): la **capa utility** de
  `state.css` (`ig-bg-*`, `ig-text-*`, `ig-flex`, `ig-gap-*`…), por ser opt-in y
  **experimental** — su vocabulario puede evolucionar sin major hasta que se declare estable
  aquí; y los **tokens Tier-1 y Tier-3**, porque una escala conserva la libertad de perder un
  escalón sin major. Documentado en `docs/CSSAPI.mdx` y `docs/DesignTokens.mdx`.
- **Publicación en npm.** El paquete existe en el registro (`reactigoded`). Ver
  *Limitaciones conocidas* para el estado de los dist-tags.
- **Pipeline de release automatizado** vía **Trusted Publishing (OIDC)**: sin tokens
  almacenados, sin 2FA/OTP, con **provenance firmada** automáticamente. Se dispara al
  pushear un tag `v*` y publica tras el `verify` completo, registrando versión, dist-tag y
  commit en la GitHub Release.

### Corregido

**BLOCKER**

- **Gate `@server-safe`: de denylist frágil a fail-closed.** `CLIENT_GLOBALS` era una
  **denylist de ~46 nombres**, pero `lib.dom.d.ts` declara ~826 globals client-only que
  lanzan `ReferenceError` en Node: **~780 pasaban en silencio** (`HTMLElement`, `self`,
  `CSS`, `instanceof Element`…), incluso por ruta transitiva. Reemplazado por una
  **whitelist fail-closed** (`SAFE_GLOBALS` = builtins ES ∪ globals de Node, menos
  denegaciones intencionales y overclaims verificados), anclada al engine mínimo (Node
  22.12) mediante la matriz CI. Ahora un global DOM nuevo **se caza solo**: un falso
  positivo es ruido corregible, no un crash en producción SSR.
- **Marcador `@server-safe` anidado = fail-open silencioso.** La detección solo miraba los
  statements top-level, así que un marcador en posición anidada no marcaba **y no avisaba**.
  Ahora recorre el AST completo y **lanza** en posición no soportada (fail-loud).

**HIGH**

- **`Slot` descartaba children en silencio.** Con más de un hijo renderizaba solo el
  primero, borrando CTAs y nodos accesibles sin aviso. Ahora devuelve `null`: fallo
  observable en vez de pérdida silenciosa.
- **`composeRefs` descartaba los cleanups de refs de React 19.** Un callback ref que
  devuelve función de limpieza nunca la ejecutaba al desmontar (y recibía un `ref(null)`
  inesperado), **fugando observers**. Retorno ensanchado a `void | (() => void)` con
  recolección y combinación de cleanups.
- **`ContrastPairs` con aserción unidireccional.** Solo comprobaba el límite inferior, así
  que un drift **hacia arriba** (cardinales separándose) pasaba silencioso. Ahora es una
  banda de dos lados, más un assert fail-loud de que todo cardinal del allowlist esté
  mapeado a variante.

**MEDIUM**

- `clsx` faltaba en el **comando de install del README**: quien lo siguiera y lo omitiera se
  encontraba `reactigoded/cn` reventando con `ERR_MODULE_NOT_FOUND`. *(El packaging no se
  toca: `clsx` es peer externalizada por decisión cerrada de beta.24.)*
- **133 `.d.ts.map` colgantes**: apuntaban a `../src/*.ts`, que **no se publica** (`files` no
  incluye `src`), rompiendo el go-to-definition del consumer y engordando el tarball.
  `declarationMap: false` — **decisión final**.
- **`consumer-pack` validaba 2 de 36 exports** server-safe desde el tarball; el bug que
  motivó el gate (259 errores TS2834 bajo NodeNext) seguía latente en los otros 34. Ahora
  materializa los 36 en ambas resoluciones (Bundler y NodeNext).
- **Rutas UNC** (`//host/share`) colapsaban a `/` en el gate, rompiendo la ejecución en esos
  paths. Fix simétrico al del drive-letter.
- **Crash de `attw` en ARM64** — resuelto upstream y verificado en vivo.
- **~106 líneas de warnings en stderr** durante los tests. Política nueva: solo se permiten
  los dev-warnings propios del DS; cualquier otro `console` **falla el test**. stderr = 0.

**LOW**

- **ERESOLVE en `npm ci` plano** (eslint 10 vs plugins con peer `^9`): cerrado con
  `overrides` quirúrgico. `--legacy-peer-deps` **eliminado de los 3 jobs de CI**.
- **`npm run verify` ≠ CI**: `test:no-dev-warns` corría en CI pero no en `verify`, así que
  `prepublishOnly` podía saltárselo. Encadenado.
- **`build-storybook` pasaba con warnings**: glob `.mdx` vacío eliminado y umbral de chunk
  ajustado. *(Ver Diferido para el tercer warning, que no se toca a propósito.)*
- **`npm publish --dry-run` inutilizable**: npm propaga `npm_config_dry_run` a los comandos
  anidados, así que el `npm pack` del gate anunciaba el tarball **sin escribirlo** →
  el ensayo previo a una operación irreversible fallaba siempre. Neutralizada la herencia.

### Garantía `@server-safe` validada contra Vercel Edge **real**

El catálogo de globals permitidos se derivaba de `@edge-runtime/vm`, un sandbox sobre Node
que **filtra globals Node-shared** (~95% fiel). Un probe desplegado a Vercel Edge de
producción cerró ese ~5%:

- **3 falsos negativos cazados** — `WeakRef`, `FinalizationRegistry` y `DOMException`
  aparecían como presentes por la fuga de Node, pero **no existen en Vercel Edge**. Restados
  de `SAFE_GLOBALS` (set nuevo `EDGE_MISSING_REAL`). Cierra un fallo latente que habría
  dejado pasar un `new WeakRef(...)` que crashea en producción.
- **Premisas confirmadas** (`createObjectURL`/`revokeObjectURL` lanzan, `WebAssembly.compile`
  lanza `CompileError`, `new Function` lanza `EvalError`, `performance.eventLoopUtilization`
  ausente) y **0 fail-opens** en los 22 guards browser-only.
- **Validado cross-región**: `lhr1` vs `iad1`, **0 diferencias en 1489 puntos** medidos → lo
  pineado es propiedad del *runtime*, no de una región.

Medición reproducible en `scripts/runtime-oracle/vercel/`.

### `exactOptionalPropertyTypes` — las 2 fronteras

307 props públicas se ensancharon a `?: T | undefined` para consumers con
`exactOptionalPropertyTypes: true`. **Dos clases quedan fuera a propósito**, porque
ensancharlas rompería su semántica:

1. **Discriminantes con literal `?: undefined`** (3): `NavbarLogo`, `SidebarItem` y
   `MenuItem` — el `undefined` literal *es* lo que activa la rama `button`/`div` del
   discriminated union.
2. **Exclusiones con `?: never`** (8): en `Accordion`, `Avatar` (×3), `BreadcrumbItem` y
   `useControllableState` (×3) — `never` *es* el mecanismo de exclusión de variantes.

Inventario completo: `node scripts/eopt-classify.mjs`.

### Limitaciones conocidas

- **Paquete ESM-only.** Desde CJS hay que usar `import()` dinámico. El engine mínimo es Node
  `>=22.12`.
- **`npm install reactigoded` devuelve `1.0.0-beta.26`, no el rc.1.** El dist-tag `latest`
  quedó apuntando a la beta en la primera publicación y **npm no permite retirarlo**
  (responde 400). `--tag rc` no lo mueve. Para el rc.1: `npm install reactigoded@rc`. Se
  corrige solo al publicar `1.0.0` final.
- **Go-to-definition aterriza en los `.d.ts`**, no en el `.ts` original (consecuencia de
  `declarationMap: false`). Shippear `src` + maps es aditivo y se evalúa post-1.0.
- **Falsos positivos conocidos del gate `@server-safe`** — todos *fail-closed*, ninguno
  oculta código ejecutable: `process.env` con guard `typeof` se flagea (workaround:
  `import.meta.env`); 10 globals de streams/eventos presentes en Edge real siguen flageados
  por sobre-estrictez deliberada; `console.clear` se flagea aunque funciona.
- **El marcador `@server-safe` debe ir en su propia línea.** Prosa *antes* del marcador en la
  misma línea no marca **y no avisa** (residual declarado abajo).
- **Contraste `axis` vs `kobalium` en tema oscuro**: ΔE `0.0522`, allowlisteado
  conscientemente. Pueden confundirse si quedan adyacentes.
- **CSP estricta con el Storybook del DS**: el script propio está 100% externalizado, pero
  Storybook inyecta upstream un `<script>` inline. Requiere `'unsafe-inline'` o un nonce.

### Diferido y residual — con su razón

**No hecho a propósito** (no es deuda olvidada):

- **Coverage de `perceptual-allowlist.json?import`** — *verificado no-issue*. Lo excluido es
  un JSON de **datos, no código**; coverage **no es gate**; y en vitest 4
  `coverageConfigDefaults.exclude` viene vacío, así que setearlo habría borrado los excludes
  built-in y **deflactado** el número. Arreglarlo era un falso arreglo.
- **Tercer warning de `build-storybook`** (`Skipping docgen for preview.tsx`) — es Storybook
  informando de que saltó **correctamente** un fichero de configuración. Silenciarlo exigiría
  parchear un plugin minificado.

**Residual por diseño** (fronteras declaradas, no huecos):

- **Data-flow / provenance** — el gate no sigue valores a través de llamadas, parámetros,
  fronteras cross-módulo ni round-trips de representación. Cazar solo el subconjunto
  sintáctico obvio sería **falsa cobertura**.
- **Frontera del eval-sink** — se caza el *token presente en su sitio*; el **token
  ensamblado** (`"a"+"b"`, `fromCharCode`, `join`) es residual: hay infinitas escrituras
  equivalentes y cazar una sería teatro. Con cláusula de caducidad si `@server-safe` pasara a
  ser frontera de confianza sobre código no auditado.
- **Prosa antes del marcador en la misma línea** — se tolera en silencio porque el
  discriminador intención-vs-mención dentro de prosa es genuinamente ambiguo
  (`/** not yet @server-safe */` es una mención legítima que no debe lanzar).

**Diferido a releases posteriores**: `process.env` con guard (rc.2); derivación sistemática
de globals Edge con las patas **workerd** y **Deno** (la de Vercel Edge ya está cerrada);
re-derivar `EDGE_MISSING_GLOBALS` desde Edge real para retirar la receta basada en
`@edge-runtime/vm`; `typescript@7` como autoritativo (bloqueado por `typescript-eslint` y
porque el port nativo no expone la Compiler API que usan los gates AST); `attw` como gate de
CI; go-to-definition al source.

## [1.0.0-beta.26] — 2026-05-29 (bloque claudegate5 / beta.27 cerrado)

Cierra el bloque **claudegate5 / beta.27** (25 PRs entre #105 y
#129) con 3 ejes principales:

- **Slot pattern DS-wide (D14)**: refactor `asChild` en las 4
  familias con triggers (Dialog / AlertDialog / Tooltip / Menu).
  Patrón canónico Radix/shadcn habilitado en todo el DS.
- **EOPT widening completo (#155)**: 307 props públicas opcionales
  ensanchadas a `?: T | undefined` para consumers con
  `exactOptionalPropertyTypes: true`. 2 fronteras documentadas
  explícitamente (sección final del bloque).
- **Red de seguridad cross-platform (#151)**: matriz CI 4 combos
  (ubuntu/windows × Node 22.12/24), test catálogo `CLIENT_GLOBALS`
  vs Node runtime (#150), gates de payload reales (#160), peer
  `@floating-ui/react ^0.27` pre-1.0 documentado (#156).

Tras este release queda el gate review claudegate6 (auditoría AI con
cruce A+B de dos auditores independientes) antes de tagear
`1.0.0-rc.1` (API congelada para 1.x). beta.26 puede aún recibir bug
fixes o ajustes pre-rc.1 si el gate identifica blockers.


### BREAKING (D14 Bloque B beta.27)

- **`DialogAction` ELIMINADO**. El patrón canónico para CTAs del footer
  ahora es `<DialogClose asChild>` con un `<Button>` del consumer como
  child. Migración:

  ```diff
   <DialogFooter>
  -  <DialogAction className="ig-btn ig-btn-secondary">Cancelar</DialogAction>
  -  <DialogAction className="ig-btn ig-btn-brand">Aceptar</DialogAction>
  +  <DialogClose asChild>
  +    <Button variant="secondary">Cancelar</Button>
  +  </DialogClose>
  +  <DialogClose asChild>
  +    <Button variant="brand">Aceptar</Button>
  +  </DialogClose>
   </DialogFooter>
  ```

  Cierra la asimetría léxica `DialogClose styled / DialogAction unstyled /
  AlertDialogClose clónico` identificada en el cruce reviews beta.25.

- **`AlertDialogClose` cambia default render** a icon-button "×" styled
  (coherente con `DialogClose`). Antes era unstyled `<button>` para usar
  con `className="ig-btn ig-btn-*"`. Migración para CTAs del footer:

  ```diff
   <AlertDialogFooter>
  -  <AlertDialogClose className="ig-btn ig-btn-secondary">Cancelar</AlertDialogClose>
  -  <AlertDialogClose className="ig-btn ig-btn-danger">Sí, borrar</AlertDialogClose>
  +  <AlertDialogClose asChild>
  +    <Button variant="secondary">Cancelar</Button>
  +  </AlertDialogClose>
  +  <AlertDialogClose asChild>
  +    <Button variant="danger">Sí, borrar</Button>
  +  </AlertDialogClose>
   </AlertDialogFooter>
  ```

### Added (D14 Bloque B beta.27)

- **`asChild` prop en `DialogTrigger`, `DialogClose`, `AlertDialogClose`**.
  Cuando `asChild={true}`, el componente clona el child del consumer y le
  inyecta semantics (aria + onClick handler) sin renderizar wrapper
  propio. Patrón canónico Radix/shadcn. Internamente usa el primitive
  `<Slot>` de D14 Bloque A (PR #110).

  ```tsx
  <DialogTrigger asChild>
    <Button variant="brand">Abrir modal</Button>
  </DialogTrigger>
  ```

  `AlertDialogTrigger` es alias de `DialogTrigger`, así que también
  obtiene `asChild` automáticamente.

  Sin `asChild`, comportamiento idéntico a 1.0.0-beta.25 (backwards-compat
  para DialogTrigger y DialogClose; AlertDialogClose es BREAKING — ver arriba).

- **`<Slot>` primitive interno** en `src/components/Slot/` — no exportado
  al consumer, solo usado por components del DS via `asChild` opt-in.
  Ver D14 + PR #110 para diseño completo.

- **`asChild` prop en `MenuTrigger`** (D14 Bloque D beta.27).
  Misma semántica que `DialogTrigger`/`DialogClose`/`AlertDialogClose`: si
  `true`, clona el child del consumer y le aplica id + ARIA (haspopup,
  expanded, controls) + handlers FUI (click + keyboard) sin renderizar
  un `<button>` propio ni aplicar `ig-menu-trigger`. Permite usar
  cualquier elemento como trigger:

  ```tsx
  <Menu>
    <MenuTrigger asChild>
      <Button variant="brand">Abrir menú</Button>
    </MenuTrigger>
    <MenuContent>
      <MenuItem>Editar</MenuItem>
    </MenuContent>
  </Menu>
  ```

  Sin `asChild`, comportamiento idéntico a 1.0.0-beta.25 (backwards-compat).

  **Cierra el refactor Slot DS-wide** (D14): 4 familias migradas (Dialog,
  AlertDialog, Tooltip, Menu) — todas las que existen con triggers en
  1.0. Las 13 familias futuras del roadmap `floating/README.md`
  (Popover, HoverCard, ContextMenu, Combobox, etc.) se diseñarán ya
  nativas con Slot en 1.1.0+.

- **`Tooltip` forwardea outer Slot props al child final** (D14 Bloque C beta.27).
  `TooltipProps` admite ahora un index signature (cualquier prop adicional
  no consumida por Tooltip — `text`, `placement`, `variant`, `children`,
  delays, `container` — se forwardea via Slot interno al elemento child
  clonado). Habilita el patrón nested asChild:

  ```tsx
  <DialogClose asChild>
    <Tooltip text="Cancela y cierra">
      <Button variant="danger">×</Button>
    </Tooltip>
  </DialogClose>
  ```

  El outer Slot de `DialogClose` clona Tooltip pasando close `onClick` +
  ref; Tooltip los recibe en su nuevo `...rest` y los forwardea al
  `<Button>` final via `<Slot>` interno. Pre-Bloque C, esos props se
  dropeaban silenciosamente (codex P2 round 2 sobre PR #109 cazó el bug en el
  doc-only plan).

  API público de Tooltip preservado: `text`, `placement`, `variant`,
  `children` (ReactElement), delays, `container` siguen igual.

### Added (resto del bloque beta.27)

- **EOPT widening — 307 props opcionales ensanchadas a `?: T | undefined`** (#155, PR #114). Habilita el patrón consumer `<Comp prop={cond ? val : undefined}>` bajo `exactOptionalPropertyTypes: true`. Reparto:
  - 271 CLASE 1 (codemod AST mecánico).
  - 36 CLASE 2 (widening + tests runtime sobre los 12 componentes con `useControllableState`).
  - 11 OUT OF SCOPE (3 discriminadores `?: undefined` literal + 8 exclusiones `?: never`).

  Inventario AST: `scripts/eopt-classify.mjs`. Verifier: `scripts/eopt-verify-class2.mjs`. Codemod: `scripts/eopt-codemod.mjs`. Tests runtime: `src/__tests__/eopt-undefined-uncontrolled.test.tsx`. Fronteras NO cubiertas documentadas más abajo.

- **Rating form-value bridge nativo (#153, PR #117)**. `Rating` añade `name?: string`. Cuando se proporciona, renderiza `<input type="hidden" name={name} value={value}>` adyacente al `role="radiogroup"`. El valor espeja el efectivo (controlled o uncontrolled). Mantiene el canal-de-forma WCAG (#102 — buttons en `radiogroup`).

  ```tsx
  <form action="/rate" method="post">
    <Rating name="score" defaultValue={3} max={5} />
    <button type="submit">Enviar</button>
  </form>
  ```

  Cierra la asimetría con los otros 5 inputs del DS (`Checkbox`, `Switch`, `Radio`, `Slider`, `NativeSelect`) que serializan vía `<input>` nativo heredado.

- **CI matriz Windows + Node [22.12, 24]** (#151, PR #121). `.github/workflows/verify.yml` corre 4 combos: ubuntu/windows × Node 22.12/24. Cross-OS gates: `scripts/check-no-dev-warns.mjs` (reemplaza el step inline `grep -cF` POSIX-only), helpers `crossOsResolve/crossOsRelative/crossOsDirname` en `scripts/check-server-safe-markers.mjs` que preservan Windows drive letters (codex P1).

- **Test catálogo `CLIENT_GLOBALS` vs Node runtime cross-version** (#150, PR #122). `src/__tests__/server-safe-catalog-vs-node.test.ts` verifica en runtime real (Node 22.12 + 24, ubuntu + windows) que el catálogo del gate `@server-safe` no tiene falsos positivos sobre globals que Node provee. 4 overlaps documentados (`globalThis`/`process`/`Buffer`/`navigator`) con rationale multi-runtime.

- **Server-safe marker AST** (#158, PR #118). El gate `check-server-safe-markers.mjs` detecta el marker `@server-safe` vía TypeScript Compiler API (JSDoc tag), no via substring. Cierra 3 vectores de falsos positivos: string literals, line comments en prosa, block comments no-JSDoc. Tests: `src/__tests__/server-safe-marker-ast-detection.test.ts`.

- **Consumer-pack tarball-real-install gate** (PR #108). `scripts/test-consumer-pack.mjs` hace `npm pack` → instala en sandbox → corre `tsc --noEmit` con bundler + NodeNext. Caza issues que solo emergen con el flow end-to-end real: exports field interpretado por node/npm, peer deps resueltos, `.d.ts` paths bajo NodeNext.

- **Smuggling cross-módulo gate (HIGH-2)** (PR #106). El gate `@server-safe` ahora sigue imports transitivos (depth-first) para cazar bypasses que importan un util sucio desde un archivo `@server-safe`. Inventario completo en `scripts/check-server-safe-markers.mjs` (orquestador `checkFileWithImports`).

- **NodeNext + CLIENT_GLOBALS ampliado + JSDoc Menu (HIGH bloque)** (PR #105). El gate detecta acceso bare a 46 client globals (catálogo ampliado vs los 6 originales). `CLIENT_GLOBALS` exportado para uso en tests. Resolución alias en NodeNext robustecida con cascada de extensiones `.ts`/`.tsx`/`/index.ts`/`/index.tsx`.

- **D13 — name reservations pre-rc.1** (PR #107). Reservas léxicas para los componentes/props que el roadmap 1.1+ va a añadir (Popover/HoverCard/ContextMenu/Combobox y subsystem `Form`/`Field`/`FormError`). Documentadas en `docs/decisions/D13-name-reservations-pre-rc1.md`.

- **Fixture Playwright contraste pares componente** (#152, PR #129). `src/stories/ContrastPairs.stories.tsx` mide ΔE OKLab sobre DOM real (Chromium vía vitest-browser-playwright + Storybook) y asserta vs `deltaE_at_decision` con drift_tolerance 5%. Complementa el gate `check-component-contrast.mjs` (CSS resolver) con cobertura runtime DOM — caza regresiones de cascade/specificity.

- **Audit fixtures `navigator` wholesale denylist** (#164, PR #125). 10 tests en `src/_audit/server-safe-gate.test.ts` que prueban el wholesale denylist de `navigator.X` (sin allowlist por property name). Blindaje del invariante para que una regresión que saque `navigator` del catálogo salte por dos lados (catálogo + audit).

### Changed

- **ΔE error_threshold blindado 0.05 → 0.07 + axis-kobalium dark ratificado** (#154, PR #115). `scripts/perceptual-allowlist.json` v2: `error_threshold` subido a 0.07 sin recalibrar tokens. `axis-kobalium dark` (ΔE 0.0522) ratificado como excepción consciente vía allowlist (drift gate sigue activo). Cualquier par nuevo bajo 0.07 sin allowlist explícita rompe CI. SKILL.md alineado (PRs #115, #116).

- **DialogContext marcado `@internal`** (#162, PR #120). Los 4 exports del módulo (`DialogContextValue`, `DialogContext`, `useDialogContextOptional`, `useDialogContextRequired`) son `@internal`. `stripInternal: true` borra todo el `.d.ts` publicado (`export {}`). El bundle JS runtime sigue intacto. Verificado vía consumer-pack con `skipLibCheck: false`. El deep-import `AlertDialogClose → @/components/Dialog/DialogContext` es arquitectura D8 documentada (no deuda).

- **StepProps internal split completado** (#161, PR #119). Las 4 props que el `Stepper` inyecta vía `cloneElement` (`index`/`active`/`complete`/`labeled`) movidas de `StepProps` (público) a `StepInternalProps` (`@internal`). Justo con las 3 que ya estaban (`interactive`/`onActivate`/`onStepKeyDown`), `StepInternalProps` agrupa las 7 props internas. `StepProps` publicado queda con `label?: ReactNode` + `ref` + `extends HTMLAttributes`.

- **Size-budget mide payload real (no shim)** (#160, PR #126). `package.json` `size-limit` entries para JS bundles ahora incluyen el lazy chunk vía glob `dist/!(index|server-safe|cn).js` (extglob) — captura cualquier chunk transitivo que Rollup emita. Limits ajustados al payload real: `JS bundle ESM` 18.11 KB gz / 20 KB limit; `JS bundle server-safe ESM` 4.42 KB gz / 8 KB limit (vs 16 KB anterior cosmético).

- **Toast container JSDoc alineado con Tooltip/MenuContent** (#165, PR #127). `ToastProvider.container` documenta el patrón Dialog-nesting (top-layer del browser) + ejemplo Dialog-ref + referencia a `docs/decisions/C-02-modal-tooltip-portal.md`. Cierra la asimetría documental entre los 3 componentes que aceptan `container`.

### Fixed

- **`dist/cn.d.ts` huérfano eliminado del tarball** (#159, PR #123). El `vite-plugin-dts` emite un `.d.ts` por cada entry, pero `exports` field apunta a `./dist/utils/cn.d.ts` (tsc-emitted, con sourcemap). Helper `rmFile` añadido a `scripts/clean-internal-dist.mjs`.

- **Dev-vulns devDep cero** (#163, PR #124). `npm audit` reportaba 3 vulns (`brace-expansion`, `tmp`, `ws`) en devDeps. Verificado `npm audit --omit=dev` = 0 vulns pre/post-fix (runtime nunca afectado). Bumps: brace-expansion 5.0.5 → 5.0.6, tmp 0.2.5 → 0.2.7, ws 8.20.0 → 8.21.0. 0 cambios en `package.json` (solo lockfile).

### Documentation

- **Peer `@floating-ui/react ^0.27` pre-1.0 risk** (#156, PR #128). Sección nueva en README sobre la semántica especial del caret (^) en versiones 0.x: `^0.27.0` matchea SOLO `0.27.x` (NO `0.28.0`). Documenta la política del DS (mantener `^0.27.0` cerrado hasta verify FUI 0.28 compat) + recomendación al consumer (pinear `~0.27.0` si usa FUI directamente). Alineado con `docs/decisions/D10-fui-peer-dep-verify.md`.

### EOPT widening — fronteras (consumer-facing)

El widening `?: T | undefined` de #155 cubre **307 props del DS**. Hay 2 clases NO cubiertas que el consumer EOPT debe conocer.

#### 1. Discriminantes con literal `?: undefined`

`MenuItem.href`, `SidebarItem.href`, `NavbarBrand.AsDiv.href`. NO ensanchadas porque rompería el discriminated union — son los literal `undefined` que activan la rama `button`/`div`:

```tsx
<MenuItem href={undefined}>Acción button</MenuItem>
<MenuItem href="/perfil">Acción anchor</MenuItem>
```

#### 2. Exclusiones con `?: never`

8 props del inventory `scripts/eopt-classify.mjs --json` marcadas `OUT_OF_SCOPE_NEVER`. NO ensanchadas porque `never` es el mecanismo de exclusión de variantes en discriminated unions.

Inventario completo + clasificación AST en `scripts/eopt-classify.mjs`. Ver PR #114 / commit `9bdaf9a` del widening.

## [1.0.0-beta.25] — 2026-05-25 (gate review cruce cycle complete)

Plan **claudegate4** + cruce de gate reviews independientes (GPT Codex +
Claude Opus 4.7 v2 + Opus 4.7 genérico) cierra los 5 blockers + 2 HIGH del
cruce sobre `1.0.0-beta.24`. 8 PRs mergeados (#96–#101 + #103), 2 fallos
WCAG cerrados (1.4.11 AA + 1.4.1 A), 2 codex P1/P2 cazados sobre mis
propios fixes, 1 hallazgo nuevo (alias `@/` en `.d.ts`) descubierto y
resuelto durante el ciclo, 1 decision doc nuevo (D12 i18n).

### Added

- **`Rating.getStarLabel` prop**: override del aria-label por estrella
  individual (`(n: number) => string`). Cierra el hueco i18n
  detectado en el gate review beta.25 — el label del grupo ya era
  overrideable vía `aria-label`, los hijos no lo eran. Default ES
  permanece (`"1 estrella"` / `"N estrellas"`). Additive, no breaking.

### Changed

- **i18n formalización (D12)**: defaults ES quedan registrados como
  decisión arquitectónica en `docs/decisions/D12-es-defaults-i18n.md`.
  Tabla de overrides en `docs/CSSAPI.mdx` ampliada con Avatar,
  SkeletonContainer y Rating (faltaban). Comments
  `// i18n: ES default deliberado (D12). Override: {prop}.` añadidos
  junto a cada string ES default en código (Alert, Chip, DialogClose,
  Pagination, Progress, Stepper, Toast, Avatar, Skeleton, Rating).
  No cambia comportamiento — solo descubribilidad para auditorías
  futuras.
- **Rating contraste empty (gate review beta.25 HIGH)**: el estado
  empty se comunicaba via `opacity: 0.32` sobre el color filled. Codex
  midió en igoded.es 1.885:1 light / 2.165:1 dark — ambos `< 3:1`
  (WCAG 1.4.11 para UI components). La opacity también atenuaba el
  focus-ring del button focusable. Reemplazo: capa semántica de
  foreground atenuado (`.ig-star { color: var(--ig-text-muted) }`),
  que pasa ≥3:1 en ambos temas (light 6.67:1, dark 5.90:1) y deja el
  focus-ring intacto al 100% contraste.
- **Rating canal de forma (issue #102, WCAG 1.4.1 nivel A)**: la
  diferenciación filled/empty viajaba solo por hue (rutilus cálido vs
  text-muted purple-gray, luminancia casi idéntica → 1.85:1 light /
  1.88:1 dark). En daltonismo, escala de grises o `forced-colors:
  active`, las 5 estrellas se ven iguales — el rating deja de
  comunicar su valor. Reemplazo: glifo state-driven via `::before
  { content }` — filled `★` (U+2605 BLACK STAR), empty `☆` (U+2606
  WHITE STAR). Dos canales independientes (forma + color),
  ortogonales: sobrevive a forced-colors por code point distinto.
  Cambio sintáctico de la API CSS-only: el consumer ya NO escribe el
  carácter dentro del `<span class="ig-star">` (queda vacío + recomendado
  `aria-hidden="true"`); el glifo lo aporta CSS. Markup React JSX no
  cambia (Rating sigue rendering el button, ahora sin children).

### Removed

- **`--ig-rating-empty` (token público)**: muerto desde beta.24 (la
  implementación lo abandonó por opacity-based). Sin consumers reales
  pre-1.0.0, lo eliminamos para reducir surface API. La asimetría con
  `--ig-rating-filled` (que sí queda público porque permite override
  del cardinal `rutilus`) es deliberada: el empty consume la capa
  semántica de foreground atenuado (`--ig-text-muted`) por ser un
  color flat sin justificación de customización individual.

## [1.0.0-beta.24] — 2026-05-19 (D1 server-safe infrastructure complete)

Plan **claudegate3** (post-RC1 gate review) cierra el bloque D1 con
4 sub-tasks. Pre-tag de `1.0.0-rc.1` queda únicamente FREEZE-CHECK.

### Added

**`DialogAction` — botón unstyled para CTAs del footer del Dialog**:

Mirror exacto de `AlertDialogClose` para la familia Dialog. Cierra el
modal via contexto (`setOpen(false)`) pero NO aplica ninguna clase
base. Diseñado para botones de acción del `DialogFooter` (Cancelar,
Aceptar, Entendido, etc.) donde el consumer pasa `className="ig-btn
ig-btn-..."` y espera que esa sea la única clase visual.

**Por qué se añade ahora**: usar `<DialogClose className="ig-btn
ig-btn-brand">Aceptar</DialogClose>` mezclaba la clase base de
`DialogClose` (`ig-dialog-close`, que fuerza `2rem × 2rem`, `padding: 0`
para la "×" del header) con la clase del Button del DS → footer
descuadrado. `AlertDialogClose` ya tenía esta forma desde D8 (codex P1
sobre PR #87) pero el Dialog quedó sin el equivalente, así que el
patrón natural del consumer producía un visual roto.

Migración consumer (no breaking, paralelo a DialogClose):

```tsx
// Antes (footer descuadrado por clases en conflicto):
<DialogFooter>
  <DialogClose className="ig-btn ig-btn-secondary">Cancelar</DialogClose>
  <DialogClose className="ig-btn ig-btn-brand">Aceptar</DialogClose>
</DialogFooter>

// Ahora (sizing del Button respetado):
<DialogFooter>
  <DialogAction className="ig-btn ig-btn-secondary">Cancelar</DialogAction>
  <DialogAction className="ig-btn ig-btn-brand">Aceptar</DialogAction>
</DialogFooter>
```

`<DialogClose />` queda como el botón "×" del header (sigue intocado).
Stories actualizadas (Default + Information). Tests añadidos: cierre
via context, no aplica `ig-dialog-close`, `onClick.preventDefault()`
bloquea el cierre.

### Fixed

**Rating — distinción visual filled/empty robusta + contraste light mode**:

Patrón canónico Material UI / Mantine / shadcn: ambos estados usan
el mismo glifo `★` solid; la diferenciación es por **opacity** sobre
el mismo color base (`--ig-rating-filled`):

- Vacía: ★ a opacity 0.32 sobre `--ig-rating-filled`.
- Llena: ★ a opacity 1.

Por qué este patrón:

- El glifo solid (`★`) tiene antialiasing más visible que el outline
  (`☆`) sobre fondos near-white. En light mode el ☆ outline en
  `--ig-rating-empty` (#685080 sobre #faf9fc) leía casi como bg.
- Mantener el mismo color base preserva el matiz coherente (cobre
  rutilus) en ambos estados. La opacity baja conserva el hue sin
  desaturarlo, evitando blend con el fondo.
- La diferencia visual filled vs empty es ahora ratio 3:1 (1.0 vs
  0.32), independiente del tema activo.

Limpieza adicional: removidas reglas CSS-only que duplicaban el hover
preview (`.ig-rating:not(.ig-rating-readonly):hover .ig-star` y
`.ig-rating:not(.ig-rating-readonly) .ig-star:hover ~ .ig-star`).
Eran redundantes — `setHover` en JSX ya aplica `ig-star-filled` a las
estrellas en el preview. La regla con sibling combinator `~` tenía
specificity (0,5,0) que sobreescribía el estado, produciendo
visual inconsistente cuando el cursor permanecía sobre el rating
tras el click. Ahora el `ig-star-filled` class (estado JSX) es la
única fuente de verdad.

`--ig-rating-empty` token mantenido en `igoded-tokens.css` por
backward-compat con consumers que lo extendieran, pero el CSS del
componente ya no lo referencia.

### Added (beta.24)

**D1-P3 — `reactigoded/server-safe` entry + `react-server` conditional export**:

Nuevo subpath export `reactigoded/server-safe` + condicional automático
`"react-server"` en `package.json#exports["."]` que re-exporta solo los
36 componentes marcados `@server-safe` (verificados por el gate
`test:server-safe-markers`).

Consumer pattern (Next.js App Router Server Component, Astro server
island, Remix loader, etc.):

```tsx
// app/page.tsx (server, sin "use client")
import { Button, CardBody, CardHeader } from "reactigoded";
// → resuelve a dist/server-safe.js via react-server condition
```

Componentes interactivos (Dialog/Menu/Toast Provider/Tooltip/Switch/
ThemeToggle) siguen importables desde el barrel root cuando el
consumer está en Client Component (`"use client"`).

CI gates añadidos:

- `test:publint`: validador de exports config (sustituye attw temporalmente
  por bug fflate en ARM64 — ver `docs/known-issues.md`).
- `test:rsc-fixture`: `tsc -p fixtures/rsc/tsconfig.json --noEmit` con
  `customConditions: ["react-server"]` + paths a `dist/server-safe.d.ts`.
  Cubre regresiones del subset server-safe.
- `test:server-safe-markers` (retroactivo de D1-P1): añadido al
  workflow `verify.yml` que antes solo lo corría localmente.

Sin cambios breaking — el barrel root sigue exportando todos los componentes.

### Changed (BREAKING — pre-RC1, beta.24)

**D1-P4 — ESM-only package**:

reactigoded ahora es **ESM-only**. La rama CJS de `package.json#exports`
queda eliminada, junto con los emits `dist/*.cjs` y los campos `main`
+ `module` del manifest. El paquete sigue declarando `"type": "module"`
(introducido en beta.22).

Migración consumer:

```js
// Antes (CJS, ya no soportado):
const { Button } = require("reactigoded");

// Ahora (ESM):
import { Button } from "reactigoded";

// Si necesitas usarlo desde un CJS file legacy, Node ≥22 soporta
// require() sincrónico de ESM nativamente:
const { Button } = require("reactigoded");

// O dynamic import:
const { Button } = await import("reactigoded");
```

`package.json#exports` simplificado:

```json
{
  ".": {
    "react-server": {
      "types": "./dist/server-safe.d.ts",
      "default": "./dist/server-safe.js"
    },
    "default": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    }
  },
  "./server-safe": { "types": "...", "default": "./dist/server-safe.js" },
  "./cn":          { "types": "...", "default": "./dist/cn.js" }
}
```

Razones técnicas:

- **Coherencia**: el DS ya era ESM-first (`"type": "module"` desde beta.22),
  el output CJS era un fallback que pocos consumers usaban.
- **publint clean**: el warning `pkg.exports["."].require.types` sobre
  types ESM interpretadas en condición require queda eliminado (no más
  rama `require`).
- **Bundle output**: menos artefactos en `dist/` (no `*.cjs`), tamaño
  total del paquete publicado más ligero.
- **Tooling moderno**: Vite, Next.js > 13, Astro, Remix, Bun, Deno
  soportan ESM nativamente. Node 22 LTS (mínimo del DS desde
  `"engines": { "node": ">=22.12.0" }`) soporta `require()` sincrónico
  de ESM.

CI workflow actualizado: `dist/index.cjs` removido del check de
"Bundle has no dev warns".

---

**D1-P2 — clsx promoted from dependency to peerDependency**:

`clsx` (^2.1.0) ahora es **peer-dependency obligatoria**. Antes era una
dep regular bundleada — el consumer tenía `clsx` instalada de forma
implícita. A partir de beta.24, el consumer debe instalarla
explícitamente en su árbol de deps.

Migración:

```bash
npm install clsx@^2.1.0
# o
pnpm add clsx@^2.1.0
# o
yarn add clsx@^2.1.0
```

Razones técnicas:

- **Deduplicación**: la mayoría de consumers (apps con Tailwind, shadcn/ui,
  proyectos existentes que ya combinan classNames) ya tienen `clsx` en su
  árbol. Bundle-arla en reactigoded duplica el módulo en runtime sin valor
  funcional.
- **Bundle size**: el ESM principal pierde ~500B gz, el CJS un poco más.
- **Coherencia D1 server-safe**: con `@server-safe` enforced en beta.24,
  los chunks publicados están auditados — externalizar peer-deps refuerza
  que el árbol de bundling sea predecible para SSR/RSC consumers.

Decisión documentada inline en `package.json#peerDependencies` y
`vite.lib.config.ts#rollupOptions.external`. La decisión previa
(beta.20 "clsx bundleado permanente") queda invalidada por el plan D1.

---

**D2 + D7 — Menu Full FUI portal + namespace reorg** (B1-PR3):

- **Menu file move**: `src/components/Menu/` → `src/components/floating/Menu/`.
  Public API root barrel `reactigoded` sin cambio (símbolo `Menu` se
  exporta idéntico). Internal cross-component imports actualizados.
- **Menu Full FUI portal**: `<FloatingPortal>` + `floatingStyles` inline +
  `data-side` / `data-align` / `data-state` attributes (split Radix-style).
  Unmount-on-close (no más CSS-hidden).
- **Modifier classes eliminadas**: `.ig-menu-right`, `.ig-menu-up`,
  `.ig-menu-open`, `:focus-within` JS-less fallback. Consumers que las
  stylizaban en su CSS deben migrar a `[data-side]` / `[data-align]`
  attribute selectors en MenuContent.
- **Menu requires JS**: alineado con Tooltip/Dialog/Accordion. No más
  CSS-only fallback `:focus-within`.
- **floating/ namespace agrupado**: `src/components/floating/index.ts`
  nuevo barrel re-exporta `./primitives + ./Tooltip + ./Menu`. En
  `src/components/index.ts` los 3 wildcards floating sueltos se colapsan
  a uno (`export * from "./floating"`). Sin cambio para consumer.
- **useFloatingNode internal definitive**: retirado del wildcard
  re-export de `floating/primitives/index.ts`. JSDoc declaraba @example
  interno pero export * lo exponía. Internal consumers ya importan via
  path directo `@/components/floating/primitives/useFloatingNode`.
  Consumers que (accidentalmente) lo importaban desde `"reactigoded"`
  deben removerlo — uso público era unintended.

Decision docs: `docs/decisions/D2-menu-portal.md`,
`docs/decisions/D7-floating-namespace.md`,
`src/components/floating/README.md`. C-03 doc status actualizado
"diferida a 1.1.0" → "DONE en beta.24".

---

C.2 DS-wide rename pattern: callbacks aligned al prop name local cuando
el prop tiene nombre de dominio (no "value" arbitrario). Sub-patrón DS
articulado en `docs/decisions/D3-callback-rename-cw.md` y
`docs/decisions/D4-sidebar-api.md`.

**Pagination** — prop rename + callback rename:
- `currentPage?: number` → `page?: number`.
- `defaultPage` queda.
- `onValueChange?: (page: number) => void` →
  `onPageChange?: (page: number) => void`.
- Param signature `(page: number)` queda.

Migration consumer:
```diff
- <Pagination currentPage={p} onValueChange={setP} totalPages={N} />
+ <Pagination page={p} onPageChange={setP} totalPages={N} />
```

**Stepper** — callback rename solo:
- Prop `active` queda. Callback `onValueChange` → `onActiveChange`.
- Param signature `(next: number)` queda.

```diff
- <Stepper active={s} onValueChange={setS}>...</Stepper>
+ <Stepper active={s} onActiveChange={setS}>...</Stepper>
```

**ThemeToggle** — callback rename solo:
- Props `theme` + `defaultTheme` quedan. Callback `onValueChange` →
  `onThemeChange`.

```diff
- <ThemeToggle theme={t} onValueChange={setT} />
+ <ThemeToggle theme={t} onThemeChange={setT} />
```

**Sidebar** — callback rename + SidebarItem a11y refactor:
- Props `collapsed` + `defaultCollapsed` quedan. Callback `onValueChange`
  → `onCollapsedChange`.
- CSS class `.ig-sidebar-collapsed` queda. ARIA `aria-expanded={!collapsed}`
  queda (encapsulado en SidebarToggle).
- **SidebarItem** ahora consume `useSidebar()` context para aplicar
  `aria-label` condicionalmente: aplicado solo en estado collapsed
  (ARIA APG fix — eliminado anti-pattern de nombre accesible duplicado
  en estado expanded).
- **SidebarItem pasa a `"use client"`** (consume context). Sale de
  candidatos `@server-safe` D1 P1.
- **SidebarItem REQUIERE estar dentro de `<Sidebar>`** (D11.4 regla
  DS-wide: hooks que requieren ancestor lanzan).

`useSidebar` JSDoc reescrito eliminando `@example PersistSidebar`
(anti-pattern declaraba uso público mientras bundle no expone el hook
desde B-04 RC1). Pointer a README sección "Persisting Sidebar state"
(a añadir en B1-PR1 sweep) para patrón consumer-facing con controlled
mode external + guard SSR-safe en localStorage.

**Componentes aligned (sin cambios)**: Accordion, Rating, Slider, Tabs
— sus props se llaman `value`, callbacks `onValueChange` son aligned
localmente.

---

**D6 — Dialog Full compound refactor** (B2-PR2):

**BREAKING**. `Dialog` pasa de ser un componente monolítico (era el
`<dialog>` HTML nativo con children directos) a Provider compound
Radix-style. La lógica del modal real vive en el nuevo `<DialogContent>`;
`<DialogTrigger>` (nuevo) abre el modal con ARIA disclosure correcto.

API nueva:

```tsx
<Dialog
  open?={x}                    // controlled (opcional, era obligatorio)
  defaultOpen?={false}         // uncontrolled (nuevo)
  onOpenChange?={fn}
>
  <DialogTrigger>Abrir</DialogTrigger>   // nuevo, aria-haspopup/-controls/-expanded
  <DialogContent                          // nuevo, el <dialog> real
    size? backdrop? closeOnBackdrop?
    closeOnEsc? loading? ref? className?
  >
    <DialogHeader />
    <DialogBody />
    <DialogClose />                       // ahora auto-cierra via contexto
  </DialogContent>
</Dialog>
```

**Migration mecánica** consumer:

```diff
- <Dialog open={x} onOpenChange={fn} size="md">
-   <DialogHeader />
-   <DialogBody>texto</DialogBody>
-   <DialogClose onClick={() => setOpen(false)} />
- </Dialog>
+ <Dialog open={x} onOpenChange={fn}>
+   <DialogContent size="md">
+     <DialogHeader />
+     <DialogBody>texto</DialogBody>
+     <DialogClose />
+   </DialogContent>
+ </Dialog>
```

Opcional: para casos sencillos, eliminar `useState` externo + `Button`
+ `onClick` y usar `<DialogTrigger>` + `defaultOpen`:

```diff
- const [open, setOpen] = useState(false);
- <Button onClick={() => setOpen(true)}>Abrir</Button>
- <Dialog open={open} onOpenChange={setOpen}>
-   <DialogHeader />
- </Dialog>
+ <Dialog defaultOpen={false}>
+   <DialogTrigger className="ig-btn ig-btn-brand">Abrir</DialogTrigger>
+   <DialogContent>
+     <DialogHeader />
+   </DialogContent>
+ </Dialog>
```

Cambios técnicos:
- `Dialog` ahora es Provider puro (sin DOM). `useControllableState`
  interno con `SUPPRESS_NO_HANDLER_WARN` en modo controlled-presentational
  (`active` sin callback, decisión consciente del consumer).
- `DialogContent` hereda TODAS las props visuales antiguas de `Dialog`:
  `size`, `backdrop`, `closeOnBackdrop`, `closeOnEsc`, `loading`, `ref`,
  `className`, `onPointerDown`/`onClick` chained. H-02 drag-out parity
  preservado.
- `DialogTrigger` es `<button>` plano con `aria-haspopup="dialog"` +
  `aria-controls={contentId}` + `aria-expanded={open}` automáticos.
  Chainea `onClick` consumer; `preventDefault` bloquea apertura.
- `DialogClose` consume el contexto y llama `setOpen(false)` automático.
  Sigue siendo tolerante fuera de `<Dialog>` (no rompe, simplemente no
  cierra nada — responsabilidad del consumer via `onClick`).
- Alias backward-compat de tipos: `DialogSize` y `DialogBackdrop` ahora
  son alias de `DialogContentSize` / `DialogContentBackdrop`. Consumers
  que importaban los tipos del barrel siguen funcionando.
- Prop `onClose` (deprecated en B-02 RC1) sigue disparando en cierres
  via wrapper en setOpen; eliminada en 2.0.

Decision doc: `docs/decisions/D6-dialog-compound.md`.

---

**D1-P1 — `@server-safe` JSDoc marker + suite SSR ejecutable** (D1 server-safe, parte 1/4):

Establece la infraestructura declarativa + ejecutable para SSR / React
Server Components compatibility. Sin breaking — solo añade marker
JSDoc + gate script + double-render test.

- **JSDoc `@server-safe`** en 36 componentes — todos los archivos sin
  `"use client"` directive en `src/components/`. Includes:
  `Avatar/AvatarGroup`, `Badge`, `Breadcrumb/BreadcrumbItem`,
  `Button`/`IconButton`, `Card`+subcomponentes, `Chip`, `Divider`,
  `Dialog/DialogBody/DialogFooter`, `Input`+`Label`/`Helper`/etc.,
  `Navbar`+subcomponentes, `Progress`, `Radio`, `Sidebar` (subs
  presentacionales), `Skeleton`, `Spinner`, `Stepper`/`Step`, `Table`,
  `Timeline`/`TimelineItem`, `Toast` (item; el Provider es client).
- **Gate** `scripts/check-server-safe-markers.mjs` +
  `npm run test:server-safe-markers` (encadenado en `verify:unit`):
  enforza que archivos `@server-safe` NO declaren `"use client"` y NO
  accedan a `document.X`/`window.X`/`navigator.X`/`process.X`/`Buffer.X`
  sin guard `typeof X !== "undefined"`.
- **Test double-render idempotence** en `__ssr__.test.tsx`: dos
  invocaciones de `renderToString(jsx)` con el mismo JSX producen el
  mismo HTML. Skip components con `useId` (Accordion, Dialog, Menu,
  Sidebar, Tabs, Tooltip, Toast) por semántica de `useId` entre
  invocaciones independientes.
- Decision doc: `docs/decisions/D1-P1-server-safe-marker.md`.

Componentes adicionales se marcarán incrementalmente post-RC1 conforme
se audite cada uno.

---

**MEDIUMs consolidados beta.24** (B3-PR1):

Batch de fixes individuales identificados en el gate review claudegate3
sección IV (EXC-A1/A2). Atómicos para bisect-friendliness — un commit
por finding:

- **M-04 (Tooltip.extractText)**: investigado y descartado tras
  análisis (codex P2 round 2 sobre PR #89). El finding original asumía
  que `join("")` rompía spacing en `<>Hello <b>World</b>!</>`, pero
  JSX YA preserva los espacios en los strings literales adyacentes
  (`children = ["Hello ", <b>"World"</b>, "!"]`). Inyectar `" "` rompía
  casos legítimos de tokens contiguos (`<>v<code>1</code>.<code>2</code></>`
  → "v 1 . 2" en lugar de "v1.2"). El behavior actual `join("")` es
  correcto — el consumer es dueño de los espacios. Añadido test
  regression guard "preserva adjacencia de tokens".
- **M-05 (Label required)**: el asterisco usaba `style={{ marginLeft: 4 }}`
  inline (CSP issue). Migrado a CSS class `ig-label-required-mark` con
  margin + color del token `--ig-malum`. **Bonus fix**: el CSS
  `.ig-label-required::after` también renderizaba un asterisco — junto
  al `<span>*</span>` del JSX producía DOBLE asterisco visible. Fix
  inicial (eliminar `::after`) rompía el caso CSS-only API (HTML
  estático sin React perdía el marker — codex P2 round 2). Fix final:
  `:has(.ig-label-required-mark)` condiciona el `::after` a aplicar
  SOLO cuando el span React no está, preservando ambas APIs (React +
  CSS-only) sin doble asterisco.
- **M-07 (landmark registries)**: `useLandmarkRegistry` +
  `useTopLevelLandmarkCheck` mantienen estado module-level (Map y
  contador). Sin reset entre tests acumulaban entries. Los helpers
  `__reset*ForTests` existían pero solo se invocaban manualmente en
  sus tests dedicados. Centralizados en `src/test/setup.ts` `afterEach`
  para que todos los tests hereden el cleanup.
- **M-10 (D-02 doc grep)**: `docs/decisions/D-02-forwardref-migration-done.md`
  afirmaba `grep -rn "forwardRef" → vacío esperado` pero realidad
  muestra 11 matches (dev-warn references + test fixtures, no DS-side
  usage). Refinado al call-form `grep -rn "forwardRef("` que sí
  retorna 0 y captura el invariante real ("ningún componente del DS
  INVOCA forwardRef").

Findings descartados sin cambio (audit confirmó OK):
- **M-06 (useA11yWarnInput)**: hook ya robusto.
- **M-08 (Toast timers)**: cleanup ya correcto via `afterEach`.
- **M-09 (Twin act() warning)**: no encontrado en logs.
- **M-11 (C-03 doc DONE)**: ya marcado tras D2/D7 beta.24.
- **M-13 (Switch indeterminate)**: ya conforme H-15 WAI-ARIA 1.2.
- **M-14 (Stepper test consolidation)**: refactor cosmético; deferido
  a iteración futura — los tests cubren regresiones reales (codex P1+P2
  históricos) y consolidar pierde trazabilidad por marginal LOC saving.

Verify cold: 836/836 sin regresión.

---

**README sweep masivo post-beta.24** (B1-PR1):

`README.md` y `docs/CSSAPI.mdx` tenían drift acumulado de los renames
y refactors de beta.24. Sweep sistemático:

- **Pagination API** (D3): `currentPage`/`onValueChange` → `page`/
  `onPageChange` en README sección "Controlled vs uncontrolled" y
  CSSAPI.mdx § Pagination.
- **Dialog compound** (D6): tabla de componentes, ejemplos de uso,
  sección SSR/hydration, CSS API. `Modal*` → `Dialog*` / `DialogContent`
  / `DialogTrigger` / etc. La línea "Modal es controlled-only" eliminada
  (ya no aplica: Dialog soporta uncontrolled con DialogTrigger).
- **AlertDialog family** (D8): añadido a tabla de componentes + tabla
  CSS API + sección SSR (`role="alertdialog"` + `closeOnBackdrop=false`
  default mencionado).
- **Menu rename** (D2/D7): `OptionsMenu*` → `Menu*` (refactor Full FUI
  beta.24 + namespace reorg).
- **Tabs subcomponentes**: `TabList`/`Tab`/`TabPanel` → `TabsList`/
  `TabsTrigger`/`TabsContent` (alineado con exports reales del barrel).
- **D9 budget claim**: "~14 KB gz" → "~16 KB gz (budget 20 KB ESM con
  headroom)".
- **Tabla controlled/uncontrolled DS-wide** añadida bajo § Patrones
  recurrentes, listando los 10 componentes con la convención
  `{prop}?` + `default{Prop}?` + `on{Prop}Change` cerrada en beta.24.
- **D11 hooks disposition**: sección "Hooks públicos del DS" ya
  existía; el bloque B-04 sobre context hooks privados se renombró a
  D11 para reflejar la disposición canónica beta.24.

Solo cambios docs. Cero runtime. Verify cold 836/836 sin regresión.

---

**D8 — AlertDialog family** (B2-PR3):

Nueva familia para confirmaciones destructivas / acciones que demandan
atención consciente. Hereda toda la infraestructura compound de Dialog
(D6); el único componente con comportamiento propio es
`<AlertDialogContent>`. Los demás (`AlertDialog`, `AlertDialogTrigger`,
`AlertDialogHeader/Body/Footer/Close`) son aliases directos de los
equivalentes Dialog — cero overhead, cero divergence.

```tsx
<AlertDialog defaultOpen={false}>
  <AlertDialogTrigger className="ig-btn ig-btn-danger">
    Borrar permanentemente
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <h2>Confirmar borrado</h2>
    </AlertDialogHeader>
    <AlertDialogBody>Esta acción es irreversible.</AlertDialogBody>
    <AlertDialogFooter>
      <AlertDialogClose className="ig-btn ig-btn-secondary">
        Cancelar
      </AlertDialogClose>
      <AlertDialogClose className="ig-btn ig-btn-danger">
        Sí, borrar
      </AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

Diferencias de `AlertDialogContent` vs `DialogContent`:

1. **`role="alertdialog"`** (override del `role="dialog"` automático del
   `<dialog>` HTML). WAI-ARIA APG: indica que el modal demanda atención
   consciente del usuario.
2. **`closeOnBackdrop={false}` por defecto** (vs `true` en
   `DialogContent`). Click outside NO cierra — el usuario debe pulsar
   Cancel o Confirm explícitamente. Override por consumer si su caso
   es más suave: `<AlertDialogContent closeOnBackdrop />`.

`closeOnEsc` sigue `true` (atajo ergonómico universal).

7 tests cubren las diferencias D8 + composición end-to-end. Decision
doc: `docs/decisions/D8-alert-dialog.md`. No breaking — D8 es API
nueva pura.

---

### Fixed (non-breaking, beta.24)

**H-03 — Progress CSP-friendly via CSS custom property** (B2-PR5):

Pre-fix, `Progress.tsx` emitía el porcentaje runtime como propiedad
CSS arbitraria en el style attribute:

```html
<div class="ig-progress-bar" style="width: 42%"></div>
```

Esto rompía CSP estricto sin `'unsafe-inline'` en `style-src`. M-08
(RC1) lo había documentado como excepción legítima; la auditoría
beta.24 lo re-clasificó como bug con mitigación canónica disponible.

Fix: sustituir style attribute con propiedad arbitraria por un único
**CSS custom property**:

```html
<div class="ig-progress-bar" style="--ig-progress-percent: 42%"></div>
```

Stylesheet ahora consume la variable: `.ig-progress-bar { width:
var(--ig-progress-percent, 0%); }`. La lógica visual vive en
stylesheet; el componente solo pasa datos. Auditores CSP modernos
y políticas con `'unsafe-hashes'` tratan `style="--var: value"`
distinto a inline rules visuales — `'unsafe-hashes'` sobre el
conjunto finito de valores `--ig-progress-percent` (0%..100%) es
ahora viable. Patrón canónico Radix/Mantine/MUI Joy.

**API React sin cambio**. Consumers que pasaban `value`/`max`/etc.
no notan nada. CSS-only consumers que copiaban el snippet con
`style="width: X%"` ven el snippet en docs actualizado a
`style="--ig-progress-percent: X%"`; el viejo formato sigue
funcionando (specificity del inline style gana al stylesheet) pero
NO es CSP-friendly.

Decision doc: `docs/decisions/H-03-progress-csp-css-var.md`.

---

**D11 — Disposición pública de hooks del DS** (B2-PR8):

Cierra la disposición canónica de los símbolos hook/factory expuestos
por `"reactigoded"`. Sin breaking — solo formaliza intención con JSDoc
tags + un alias adicional + documentación.

- **Nuevo alias `UseToastReturn`** en `src/components/Toast/ToastContext.ts`,
  re-exportado desde `Toast/index.ts`. Sigue la convención DS-wide
  `Use{Name}Return` (cf. `UseThemeReturn`, `UseControllableStateReturn`).
  El interfaz underlying `ToastContextValue` queda exportado para mocks
  / adapters; el nombre canónico que el consumer tipa al destructurar
  `useToast()` es `UseToastReturn`.
- **JSDoc `@public`** en `useTheme`, `useControllableState`, `useToast`,
  `FloatingTreeRoot`. Declaración de intención: estos cuatro símbolos
  son API pública estable 1.0.
- **JSDoc `@internal`** en `useFloatingNode` con pointer explícito a
  `FloatingTreeRoot` como entrypoint público para anidación de floats.
  El hook YA estaba retirado del wildcard re-export (D7.4 beta.24); el
  tag explicita la intención.
- **README sección "Hooks públicos del DS"** (bajo § Patrones recurrentes)
  con tabla de los cuatro símbolos públicos + nota explícita de qué
  hooks NO son públicos (`useDropdown` / `useTabs` / `useFloatingNode`
  / `useSidebar` / etc.).

Patrón organizacional: hooks generic (`useTheme`, `useControllableState`)
viven en `src/hooks/` y se exportan explícitamente desde `src/index.ts`.
Hooks family-specific (`useToast`, `FloatingTreeRoot`) viven en
`src/components/<Family>/` y se exportan via la barrel chain de la
familia. Razonamiento detallado: `docs/decisions/D11-hooks-disposition.md`.

---

**D9 — size-limit re-baseline + budget creep policy + H-07 gate ejecutable** (B2-PR7):

Re-baseline de los budgets `size-limit` del JS bundle tras los cambios
de beta.24 (Menu Full FUI portal, callback renames, Avatar fallback,
Progress CSP, hooks disposition). El margen ESM había caído a 0.18 KB
(1.1%) — funcionalmente cero, cualquier PR mediano rompía CI por scope
creep accidental. CSS budgets se mantienen en su zona 23-30% headroom
post-H-13 (sin drift en beta.24).

**Nuevos budgets JS** (25-30% headroom paralelo, política H-13):

| Entry | Real beta.24 | Anterior | **Nuevo** | Headroom |
|---|---|---|---|---|
| JS ESM (gzip) | 15.82 KB | 16 KB | **20 KB** | 26.4% |
| JS CJS (gzip) | 14.06 KB | 15 KB | **18 KB** | 28.0% |

CSS budgets sin cambio.

**Budget creep policy** documentada (`D9-size-limit-baseline.md`):
- Headroom target 25-30%.
- Subir budget solo por feature documentada o dep upstream con
  justificación + cálculo de nuevo budget en el mismo PR.
- NO subir budget por refactor, dep bumps cosméticos, comodidad de
  iteración o "CI falla, fix rápido".

**H-07 gate ejecutable**: `scripts/check-state-css-exclusion.mjs` +
`npm run test:state-css-exclusion`, encadenado en `verify:unit`
post-build. Verifica que ninguna utility de `state.css` (clases con
prefijo `hover:ig-`, `focus:ig-`, `active:ig-`, `disabled:ig-`,
`checked:ig-`, `default:ig-`, `empty:ig-`, `first-child:ig-`,
`last-child:ig-`) aparezca en `dist/index.js` ni `dist/index.cjs`. Si
un componente del DS empezara accidentalmente a referenciarlas (713 KB
gz standalone), el gate explota pre-publish. Cierra el vector de
escape que H-07 había dejado como deuda (decisión "conservar" sin
gate ejecutable de invariante).

Decision docs: `docs/decisions/D9-size-limit-baseline.md` (nuevo),
`docs/decisions/H-07-state-css-and-future.md` (actualizado con
pointer al gate).

---

**H-08 — hydrateRoot SSR tests** (B2-PR6):

Extensión de la suite SSR (`src/__ssr__.test.tsx`) con 4 nuevos casos
que ejercitan el **ciclo completo** server → cliente: `renderToString`
→ mount en `<div>` DOM → `hydrateRoot` con `onRecoverableError` →
assert no mismatch + DOM intacto post-hidratación. Cubre la categoría
de bugs que `renderToString` solo no caza:

1. **Hydration mismatch**: HTML server difiere del primer paint
   cliente. React reconstruye el subtree y pierde estado/handlers.
2. **useId divergente**: si la posición de tree es no-determinística
   entre server y cliente, los IDs no matchean. React 19 garantiza
   determinismo si el tree es idéntico — este test confirma que los
   componentes del DS lo son.
3. **DOM mutation post-hydrate**: effect síncrono mal diseñado
   sobreescribe el HTML del server.

**Selección de 4 componentes representativos** (no toda la suite — los
38 `renderToString` cases ya cubren server-safety; hidratación es spot
check del ciclo completo):

- **Button** — golden path simple, sin context ni useId.
- **Card (compound)** — contenedor con children compound. Caso layout.
- **Accordion (controlled state)** — estado `open/closed` interno +
  `useId()` para aria-controls. Stress test snapshot ↔ hydrate sync.
- **Tabs (compound + useId)** — `useId()` para trigger/panel pairing.
  Caso histórico de mismatch en DSs que no aíslan ID counter.

**Componentes excluidos** (decisión consciente, documentada en el
test): Dialog/Menu/Tooltip/Toast (client-only por design, "use client"
granular + portales — el consumer NO los server-renderiza),
ThemeToggle/Switch indeterminate (`useSyncExternalStore` con server
snapshot fijo, ya cubierto trivialmente por renderToString).

Sin `act()` en el test: `hydrateRoot` commitea sincrónicamente y
`onRecoverableError` se llama durante el commit; los assertions son
sincronos (array push + DOM snapshot), no dependen de effects
post-commit.

---

**D5 — Stepper `defaultActive` + modo uncontrolled** (B2-PR1):

Cierra el último componente con estado público del DS que rompía el
patrón controlled/uncontrolled DS-wide. Pre-D5, `active` era
obligatorio; consumers debían crear `useState` externo incluso para
casos sencillos. Ahora alineado con Accordion/Pagination/Sidebar/
Tabs/Switch/Slider/Rating/ThemeToggle.

API (no breaking — `active` deja de ser obligatorio):

```ts
export interface StepperProps {
  active?: number;                // ← era obligatorio
  defaultActive?: number;         // ← nuevo (default 0)
  onActiveChange?: (next: number) => void; // ← sin cambio
}
```

Semántica de modos:
| Props pasados | Modo | Interactive |
|---|---|---|
| `active=N` | Controlled | NO (sin callback no hay vector de cambio) |
| `active=N, onActiveChange=fn` | Controlled | SÍ |
| `defaultActive=N` (o nada) | Uncontrolled | SÍ (estado interno) |
| `defaultActive=N, onActiveChange=fn` | Uncontrolled + observer | SÍ |

Implementación: `useControllableState<number>` interno. Keyboard
handlers + click invocan `setActive(nextIdx)` que resuelve a:
- Controlled: forward a `onActiveChange`.
- Uncontrolled: actualizar state interno + dispatch a `onActiveChange`
  como observer.

7 tests nuevos en `Stepper.test.tsx` cubren todos los modos +
regression guard "controlled sin callback queda presentational".
Story `Uncontrolled` añadida con play test que valida estado
interno via click sin useState externo.

Decision doc: `docs/decisions/D5-stepper-defaultactive.md`. Cierra
la simetría del DS — todos los componentes con estado interno ahora
siguen el mismo patrón `{prop}?` + `default{Prop}?` + `on{Prop}Change`.

## [1.0.0-beta.23] — 2026-05-16 (RC1 gate review + post-audit codex)

Cierra el playbook RC1 completo: **17 PRs técnicos** ejecutados sobre la
branch `rc1-gate-fixes` (Menu/FUI, Modal→Dialog, Tabs Radix alignment,
ThemeSwitch→ThemeToggle, "use client" granular, Tooltip 12 placements,
3 stories cruzadas, useControllableState updater + breaking semantic,
Tooltip dev-warn 4-layer + extractText, Dialog drag-out parity,
`reactigoded/cn` subpath, Skeleton ARIA soak) + **audit post-RC1
con codex sobre 16 PRs antiguos** que descubrió 5 findings adicionales
(todos resueltos antes de tagear).

**19 PRs auditados por codex / 5 findings reales / 0 issues abiertos
en main al cerrar la beta.**

Última pre-release antes de FREEZE-CHECK final + `1.0.0-rc.1`.

### Internal — bump de deps a latest

22 paquetes actualizados a su última versión (minors + patches, sin
breaking detectado en verify cold 794/794):

| Paquete | Antes | Después |
|---|---|---|
| Storybook ecosystem (`storybook`, `addon-a11y`, `addon-docs`, `addon-themes`, `addon-vitest`, `react-vite`, `eslint-plugin-storybook`) | 10.3.6 | **10.4.0** |
| `vitest`, `@vitest/browser`, `@vitest/browser-playwright`, `@vitest/coverage-v8` | 4.1.5 | 4.1.6 |
| `vite` | 8.0.10 | 8.0.13 |
| `eslint` | 10.3.0 | 10.4.0 |
| `react`, `react-dom` | 19.2.5 | 19.2.6 |
| `chromatic` | 16.6.3 | 16.10.1 |
| `playwright` | 1.59.1 | 1.60.0 |
| `globals` | 17.5.0 | 17.6.0 |
| `@types/node` | 25.6.0 | 25.8.0 |
| `@vitejs/plugin-react` | 6.0.1 | 6.0.2 |
| `postcss` | 8.5.13 | 8.5.14 |
| `typescript-eslint` | 8.59.1 | 8.59.3 |

**Storybook 10.4 highlights aprovechables**:
- Sidebar review tools: status filtering, URL-persisted filters,
  clearer review signals (útil para gate humano FREEZE-CHECK).
- A11y: `aria-live` announcements en el propio Storybook, contrast en
  forced colors mode, ArgsTable borders Windows HCM.
- Addon-Docs: reset story button, avoid re-render de Source blocks (perf).
- Addon-Vitest: `provide-API` para injectar values en stories.

**Patch local mantenido**: `patches/eslint-plugin-jest-dom+5.5.0.patch`
sigue necesario — upstream v5.5.0 sigue inconsistente entre uso del
helper `getSourceCode(context)` y llamadas directas `context.getSourceCode()`
(broken en ESLint v9). El patch sustituye las directas por
`context.sourceCode` (sin breaking aún en ESLint v8 porque el wrapper
upstream ya hace el fallback). Re-evaluar en upgrades futuros del
plugin.

**`engines.node` raised a `>=22.12.0`** (codex P1 sobre PR #76):
Vite 8.0.13 exige `^20.19.0 || >=22.12.0`. Nuestro `>=22` previo
incluía Node 22.0–22.11 en el declared support pero fallaría en
install/runtime. Floor alineado al peor caso del ecosystem.

### Changed (BREAKING — pre-RC1)

- **`useControllableState.setValue` en modo controlled ya NO advance el
  pending entre chained calls [codex P1 post-audit sobre PR #70]**:
  pre-fix, dos `setValue(p => p + 1)` chained en modo controlled desde
  `value=10` emitían `onChange(11)` y `onChange(22)` — el segundo
  partía del pending advanced.

  Post-fix: emiten `onChange(11)` y `onChange(20)` — ambos parten del
  último committed value externo. Esto es semánticamente correcto: en
  controlled, el padre es la fuente de verdad. Si rechaza el commit
  (no actualiza `value` prop), no hay re-render y el pending no debe
  avanzar — si avanzara, el segundo `onChange` daría payload
  inconsistente con el state real.

  Consumers afectados: uso de chained updater functions con `setValue`
  en modo controlled (prop `value` definido). Verificado: cero
  consumers internos del DS dependen de este patrón. Mitigación
  external consumer: pasar valor calculado externamente en lugar de
  chaining, o usar modo uncontrolled si el chaining era intencional.

### Fixed

- **`Tooltip`: sr-only span renderiza texto plano via `extractText`
  [codex P1 post-audit sobre PR #52]**: pre-fix, `text={ReactNode}`
  con contenido interactivo (`<button>`/`<a>`) se renderizaba completo
  en el sr-only span. Solución previa (`inert` en el span) rompía
  `aria-describedby` al excluir el subárbol del a11y tree.

  Fix: `extractText()` extrae texto plano del ReactNode recursivamente.
  El sr-only renderiza solo `string` — sin focusables posibles → no se
  necesita `inert`. Resuelve simultáneamente:
  - Bug original (focus trap invisible con ReactNode interactivo).
  - Bug post-audit (`inert` rompe accessible name del trigger).

  El portal flotante mantiene el `ReactNode` completo con `inert`
  (decoración visual aislada).

- **`Stepper`: guard idx-mismatch en focus management
  [codex P1 post-audit sobre PR #19]**: si el padre rechaza una
  transición de `active` (no commitea el cambio), `focusTargetIdxRef`
  quedaba stale apuntando al idx rechazado. Una transición posterior
  distinta podía mover focus al idx antiguo.

  Fix: guard `if (idx !== clampedActive) return` antes de aplicar
  focus — solo movemos focus si el commit del padre coincide con la
  intent del keydown.

- **`Pagination`: `defaultPage` se clampa al inicializar state, no
  solo en render [codex P2 post-audit sobre PR #19]**: pre-fix,
  `defaultPage` fuera de rango se almacenaba raw en state interno y
  solo se clampaba en render. Si `totalPages` aumentaba después, la
  UI saltaba al `defaultPage` stale.

  Fix: pre-clamp de `defaultPage` contra `totalPages` antes de pasar
  al hook.

- **`Avatar`: fallback de img preserva accessible name via `alt`
  [codex P2 post-audit sobre PR #36]**: pre-fix, cuando la imagen
  fallaba a cargar y caía a `initials`, el span de initials estaba
  `aria-hidden="true"` y el wrapper sin role/aria-label — el SR
  quedaba mudo si el consumer no había pasado `aria-label` explícito.

  Fix: en fallback mode, el wrapper recibe `role="img"` +
  `aria-label={alt ?? ariaLabel}`. Avatares solo decorativos (sin
  `alt` ni `ariaLabel`) siguen siendo silenciosos por decisión
  consciente del consumer.

### Added

- **Soak del cambio ARIA de `Skeleton` (beta.22) [M-02]**: cobertura de
  tests + Storybook ampliada para validar el patrón ARIA del breaking
  change introducido en beta.22 (cada `Skeleton` standalone es
  decorativo; el announcement al SR vive en `SkeletonContainer`).

  - Story `ConContainer` recibe play test real verificando contrato
    completo (único `role=status` + `aria-busy` + `aria-live=polite` +
    `aria-label` + Skeletons internos con `role=presentation`).
  - 2 stories nuevas: `SkeletonsStandaloneNoAnuncian` (consciente:
    sin container, cero announcements) y `MultiplesContainersParalelos`
    (cada container con status independiente).
  - 5 tests nuevos en `describe("Skeleton — M-02 ARIA soak")`:
    container vacío sigue anunciando, múltiples paralelos independientes,
    anidación preserva ambos status, standalone fuera del a11y tree,
    role inmutable (regresión guard).
  - Test extra en `AllStates regression` verifica invariante "sin
    container, cero announcements" — convierte el placebo legacy en
    aserción significativa.

  axe-core ahora ejecuta sobre 3 stories del patrón en CI.

- **Subpath export `reactigoded/cn` para tree-shaking [H-12]**: pre-fix,
  `import { cn } from "reactigoded"` arrastraba el bundle entero
  (~64 KB ungz / 16 KB gz) incluyendo `createPortal` de `react-dom`
  vía Toast — los bundlers consumers no tree-shaken bundles
  monolíticos. Build multi-entry de Vite separa `cn` como entry
  independiente.

  ```ts
  // Antes: arrastra todo el DS
  import { cn } from "reactigoded";  // 16 KB gz

  // Ahora: ~0.4 KB gz (wrapper + clsx)
  import { cn } from "reactigoded/cn";
  ```

  El import desde el root (`reactigoded`) sigue funcionando — no es
  breaking. La subpath solo añade una opción más eficiente para
  consumers que solo necesitan `cn` (utility libraries, build
  helpers, etc).

  Output del build:
  - `dist/cn.js` 70 B (re-export)
  - `dist/cn-<hash>.js` 0.55 KB (chunk clsx compartido con el root bundle)

### Fixed

- **`Dialog`: drag-out parity tracking — selección de texto ya no cierra
  el modal [H-02]**: cuando el usuario hacía `mousedown` sobre el contenido
  del Dialog (para seleccionar texto) y arrastraba hasta soltar sobre el
  backdrop, el browser disparaba un `click` event con `target === currentTarget`
  (el `<dialog>` propio) — el handler interpretaba ese click como "click
  en backdrop" y cerraba el modal, abandonando la selección.

  Fix con `pointerdownTargetRef`: registra el target del `pointerdown` y
  solo considera "click en backdrop" cuando AMBOS el pointerdown Y el
  click final tienen target = dialog (no si pointerdown empezó en
  contenido). El fallback `pointerdownTarget === null` preserva el
  comportamiento para clicks programáticos sin pointerdown previo
  (tests, consumer-side `.click()` calls).

  Sin cambio de API — fix interno transparente.

### Added

- **`Tooltip` dev-warn cuando custom child no forwardea ref [M-07.2]**:
  cuando el `children` del Tooltip es un componente custom que ignora
  el ref (sin `React.forwardRef` o sin aceptar `ref` como prop normal
  en React 19), Floating UI no puede medir el trigger ni montar el
  portal — el tooltip queda inerte al hover/focus pero el sr-only
  span con `aria-describedby` sigue funcionando. Pre-RC1 el síntoma
  era silencioso (consumer no sabía por qué el tooltip "no abre").

  Implementación con **approach de 4 capas** (cero magic numbers en
  camino crítico):

  1. **Static analysis O(1)** sobre `children.type`:
     - `string` (DOM intrinsic): `guaranteed_ok` → cero runtime.
     - `$$typeof === REACT_FORWARD_REF_TYPE`: `guaranteed_ok`.
     - `memo(...)`: recurse en el inner type.
     - `function`: `ambiguous` (React 19 ref-as-prop posible).
  2. **Probe sticky** en el ref: `useRef(false)` que se setea a `true`
     la primera vez que recibe un Element no-null. Una vez true, no se
     resetea — cero false positives en lazy mounting.
  3. **Sentinel dev-only** con `display: contents` envolviendo el child
     (solo si `verdict === 'ambiguous'`). Listeners `mouseenter`/`focus`
     en capture-phase via `addEventListener` nativo (React no expone
     `onMouseEnterCapture` porque mouseenter no bubblea). Captura el
     intent del usuario incluso si el child no propaga handlers — sin
     depender de tiempo arbitrario.
  4. **Safety net 2000ms** como fallback solo para el caso edge "dev
     observa pero no interactúa". Honestamente generoso (cubre
     `React.lazy`, Suspense, fetch lentos, `requestIdleCallback`).

  Detecta los **3 modos de fallo** del Tooltip (no solo el del ref):
  child que no forwardea ref, child que no propaga handlers (`...rest`
  ignorado), child que renderiza null permanentemente.

  Mensaje del warn (incluye nombre del componente):

  ```
  [reactigoded] <Tooltip>: el child <MyCustom> no expone su nodo DOM
  via ref. El tooltip no puede medir el trigger ni abrirse al hover/
  focus. Usa React.forwardRef (React <19) o acepta `ref` como prop
  normal (React 19+) y pásalo al elemento DOM root del componente.
  aria-describedby sigue funcionando — el SR anuncia el texto del
  tooltip pero el portal visual no aparece.
  ```

  No-op en producción (gated por `import.meta.env.DEV`).

- **`useControllableState.setValue` acepta updater function [M-06]**: el
  setter del hook ahora acepta valor directo `T` **o** una función
  updater `(prev: T) => T` — mismo patrón que `useState` de React.

  ```ts
  const { value, setValue } = useControllableState<boolean>({
    defaultValue: false,
  });

  // Antes: solo valor directo (depende del closure de `value`).
  setValue(!value);

  // Ahora también: updater (no depende del closure).
  setValue((prev) => !prev);
  ```

  Útil para updates encadenados en handlers que no quieren capturar
  `value` en el closure (`onClick`/`onKeyDown` con múltiples acciones).

  Funciona en los 3 modos:
  - **uncontrolled**: la updater recibe el `internalValue` actual.
  - **controlled**: la updater recibe el `value` controlado externo y
    el resuelto se pasa a `onChange` (sin tocar state interno).
  - **derive**: la updater recibe el valor derivado y el resuelto se
    pasa a `setDerivedValue`.

  Sin breaking — `setValue(directValue)` sigue funcionando.

- **`Tooltip` stories cruzadas + play tests reales [H-08]**: cobertura
  Storybook ampliada con 1 story cruzada nueva (`TooltipDentroDeTabs`)
  y play tests reescritos en stories existentes para sustituir las
  asserts placebo (counting spans, leyendo `aria-describedby` sin abrir
  el portal) por **interacciones reales**:

  - `A11yInteraction`: play ahora hace `userEvent.hover`, verifica que
    el portal monta en `document.body` con `.ig-tooltip` y el texto
    correcto, dispara `{Escape}` y verifica que el portal desmonta —
    y que el sr-only persiste como referente estable de `aria-describedby`.
  - `AllStates`: el `expect(spans).toHaveLength` legacy se mantiene
    como sanity check pero se añade hover real sobre `top` →
    verify `.ig-tooltip.ig-tooltip-place-top` en `document.body` con
    texto → unhover → verify desmonte.
  - `TooltipDentroDeModal` (story cruzada existente): nuevo play que
    abre el Dialog, hace hover en el botón danger, verifica que el
    portal del tooltip monta dentro del top-layer del `<dialog>` (no
    detrás del backdrop) y dispara Escape para cerrar solo el tooltip.
  - `TooltipDentroDeTabs` (story cruzada nueva): cambia entre paneles
    de `Tabs`, verifica que el tooltip del panel inactivo desaparece
    del DOM al cambiar, y que el del panel activo aparece al hover.

  Coverage cruzada total: 3 stories (`WithCustomContainer` con `<dialog>`
  nativo + `TooltipDentroDeModal` con `<Dialog>` del DS + `TooltipDentroDeTabs`
  con `<Tabs>` del DS). axe-core ahora ejecutará a11y checks sobre estas
  combinaciones en CI.

- **`Tooltip` ampliado a los 12 placements de Floating UI [M-04]**: el
  type `TooltipPlacement` pasa de 4 (`top` / `bottom` / `left` / `right`)
  a los **12 valores nativos** de Floating UI — 4 sides × 3 alignments
  (base, `-start`, `-end`):

  ```ts
  type TooltipPlacement =
    | "top" | "top-start" | "top-end"
    | "right" | "right-start" | "right-end"
    | "bottom" | "bottom-start" | "bottom-end"
    | "left" | "left-start" | "left-end";
  ```

  Sin cambios CSS — las clases `.ig-tooltip-place-*` siguen siendo
  hooks informativos vacíos (Floating UI posiciona vía inline styles).
  La nueva clase `.ig-tooltip-place-top-start` y resto se emiten
  automáticamente.

  Sin breaking — los 4 placements antiguos siguen siendo válidos. Solo
  amplía el conjunto de opciones permitidas.

  Tests: `describe.each` ampliado a los 12 placements.
  Stories: nuevo layout 3x3 + alas mostrando los 12 placements simultáneamente.

### Changed

- **`"use client"` granular por archivo en lugar de global [H-09]**: el
  barrel `src/index.ts` ya no lleva `"use client";` global. En su lugar,
  los **48 archivos** que dependen de hooks React, browser APIs o context
  interno llevan la directive en su propio archivo. Los **44 archivos
  restantes** (Card subcomponents, Dialog body/footer/close, Sidebar
  items, Navbar pieces, Skeleton, Spinner, Badge, Progress, Divider,
  Timeline, etc. — ~49% del DS) son server-safe y pueden renderizarse
  desde React Server Components sin forzar boundary client en el árbol
  consumer.

  Impacto consumers RSC: árboles puramente presentacionales (p.ej.
  `<Card><CardBody>...</CardBody></Card>`) ya no escalan el "client
  boundary" innecesariamente. Para componentes interactivos (`Switch`,
  `Tabs`, `Dialog`, `Toast`, etc.) el comportamiento es idéntico — la
  directive sigue presente, ahora a nivel archivo.

  Sin impacto en SPA / Vite dev / Storybook — la directive es no-op
  fuera de bundlers RSC-aware (Next.js App Router, Remix, etc.).

### Breaking

- **`ThemeSwitch` → `ThemeToggle` (rename JS, sin cambios CSS)**: el componente
  se renombra a `ThemeToggle` para reflejar fielmente su comportamiento (toggle
  binario light/dark) y desacoplar el nombre público de la implementación
  interna (que sigue usando `<Switch>` por dentro). Alinea con la industria
  (Radix, ShadCN, MUI usan `ThemeToggle`/`ThemeButton`).

  Migración consumers:
  ```diff
  - import { ThemeSwitch } from "reactigoded";
  - <ThemeSwitch defaultTheme="dark" />
  + import { ThemeToggle } from "reactigoded";
  + <ThemeToggle defaultTheme="dark" />
  ```

  Tipo de props renombrado en paralelo: `ThemeSwitchProps` → `ThemeToggleProps`.

  **CSS sin cambios**: `ThemeToggle` sigue emitiendo `.ig-switch` (delega
  en `<Switch>` internamente). Consumers que customicen vía CSS de
  `.ig-switch` no se ven afectados.

- **Tabs API alineada a Radix puro (rename + wrapper eliminado)**: la API
  pública se simplifica a `<Tabs>`, `<TabsList>`, `<TabsTrigger>`, `<TabsContent>`
  con composición 100% Radix-style. Cierra inconsistencia interna del DS y
  alinea con la industria (Radix, ShadCN, Ark UI).

  | Antes | Después | Notas |
  |---|---|---|
  | `Tab` | `TabsTrigger` | trigger del tab |
  | `TabList` | `TabsList` | coherencia plural con `TabsContent`/`TabsContext` |
  | `TabPanel` | `TabsContent` | panel asociado al `value` |
  | `<TabsContent>` (wrapper sin lógica) | ❌ eliminado | era Caso 1 (`<div ig-tabs-content>` puro). Padding-top movido a `.ig-tabs-content` (el panel renombrado). |

  API final 100% Radix-style:
  ```tsx
  <Tabs>
    <TabsList>
      <TabsTrigger value="a">A</TabsTrigger>
    </TabsList>
    <TabsContent value="a">…</TabsContent>
  </Tabs>
  ```

  CSS coordinado:
  - `.ig-tab` → `.ig-tabs-trigger` (con sufijo `-active`)
  - `.ig-tab-panel` → `.ig-tabs-content` (con sufijo `-active`)
  - `.ig-tabs-list` SIN cambio (ya plural pre-RC1)
  - `.ig-tabs-content` (wrapper original) eliminada — el panel renombrado
    hereda el nombre.
  - Utilities `.ig-tab-1/2/4/8` (tab-size CSS) **SIN cambios** — son
    typography utilities, no componente Tabs.

  Tokens CSS-variable `--ig-tab-*` **mantenidos** (no renombrados) por
  compatibilidad con custom CSS de consumers (mismo criterio que
  `--ig-z-modal` en PR 3).

  Razón última: paralelismo con `Menu`/`MenuTrigger`/`MenuContent`
  post-PR Menu — los compounds del DS siguen el mismo patrón
  estructural `<X>` / `<XTrigger>` / `<XContent>`.

  Migración:
  ```diff
  - import { Tabs, TabList, Tab, TabPanel, TabsContent } from "reactigoded";
  + import { Tabs, TabsList, TabsTrigger, TabsContent } from "reactigoded";

  - <Tabs>
  -   <TabList>
  -     <Tab value="a">A</Tab>
  -   </TabList>
  -   <TabsContent>
  -     <TabPanel value="a">...</TabPanel>
  -   </TabsContent>
  - </Tabs>
  + <Tabs>
  +   <TabsList>
  +     <TabsTrigger value="a">A</TabsTrigger>
  +   </TabsList>
  +   <TabsContent value="a">...</TabsContent>
  + </Tabs>
  ```

- **`Modal` → `Dialog` (rename + regularización CSS-JS)**: el componente JS
  se renombra a `Dialog` para alinear con el HTML element nativo `<dialog>`
  (que ya usaba internamente) y con la industria (Radix, Ark UI, HeadlessUI,
  MUI usan `Dialog`). Las clases CSS ya estaban nombradas `.ig-dialog-*`
  (alineación previa), por lo que NO cambian. Este rename regulariza la
  inconsistencia legacy: componente `Modal` (JS) emitiendo clases
  `.ig-dialog-*` (CSS).

  Renames JS:

  | Antes | Después |
  |---|---|
  | `Modal` | `Dialog` |
  | `ModalBody` | `DialogBody` |
  | `ModalHeader` | `DialogHeader` |
  | `ModalFooter` | `DialogFooter` |
  | `ModalClose` | `DialogClose` |
  | `ModalProps` (y `Modal*Props` subcomponentes) | `DialogProps` (y `Dialog*Props`) |
  | `ModalContext` (interno) | `DialogContext` (interno) |
  | `ModalSize` / `ModalBackdrop` (types) | `DialogSize` / `DialogBackdrop` |

  Las **clases CSS `.ig-dialog-*` SIN cambios** (ya alineadas pre-RC1).
  Tokens `--ig-z-modal` / `--ig-z-modal-backdrop` se mantienen como
  utilities z-index genéricas (no renombradas para preservar
  compatibilidad con custom CSS de consumers).

  Migración:
  ```diff
  - import { Modal, ModalBody, ModalHeader, ModalFooter, ModalClose } from "reactigoded";
  + import { Dialog, DialogBody, DialogHeader, DialogFooter, DialogClose } from "reactigoded";
  ```

- **`Menu` internals migrados a Floating UI (C-03)**: `Menu` reescrito sobre la
  capa `floating/primitives/` (PR #62). Reemplaza ~600 LOC hand-rolled de
  navegación por hooks composables:

  - `useListNavigation` con `focusItemOnOpen: 'auto'` (APG menu pattern: arrows
    abren menu + focan primer/último item; click abre sin focar).
  - `useTypeahead` (focus por primera letra, APG).
  - `useDismiss({ bubbles: { escapeKey: true } })` (cascade dismiss via
    `<FloatingTreeRoot>`).
  - `FloatingFocusManager` con `initialFocus={-1}` + `returnFocus` (defiere
    focus management a useListNavigation, devuelve foco al trigger al cerrar).
  - `useFloatingNode` para registrar el Menu en el FloatingTree (cascade dismiss
    cuando hay descendientes flotantes como Tooltip dentro de MenuItem).

  API pública (`open`/`defaultOpen`/`onOpenChange`/`placement`/`direction`/
  `closeOnSelect`) y compound shape (`Menu`/`MenuTrigger`/`MenuContent`/
  `MenuItem`/`MenuSeparator`/`MenuLabel`) sin cambio. Las clases CSS
  `.ig-menu-*` mantienen mismo contrato.

  Breaking de tipos en callbacks de `MenuItem`:
  - `onClick` y `onKeyDown` cambian de `MouseEvent<HTMLAnchorElement>` /
    `MouseEvent<HTMLButtonElement>` (según rama) a `MouseEvent<HTMLElement>`
    (genérico). Mismo para `KeyboardEvent`. Audit pre-RC1 verificó cero usage
    de API anchor/button-specific (`.href`, `.disabled`, etc.) en callbacks
    de MenuItem en repo + cero consumers reales.

  Migración consumers futuros que necesiten API element-specific:
  ```tsx
  onClick={(e) => {
    if (e.currentTarget instanceof HTMLAnchorElement) {
      e.currentTarget.href;  // narrow type-safe
    }
  }}
  ```

- **`OptionsMenu` → `Menu` + 5 subcomponentes renombrados (B-01 redefinido)**:
  alineación con la industria. 5 de 7 librerías top (MUI, Mantine, Ark UI,
  HeadlessUI, Chakra) usan el nombre canónico `Menu`. B-01 original (rename
  `Dropdown` → `OptionsMenu` pre-RC1) liberaba el nombre `Dropdown` para una
  migración FUI futura; la decisión 2026-05-10 unifica directamente a `Menu`.

  | Antes | Después | Notas |
  |---|---|---|
  | `OptionsMenu` | `Menu` | core |
  | `OptionsMenuTrigger` | `MenuTrigger` | core |
  | `OptionsMenuContent` | `MenuContent` | core |
  | `OptionsMenuItem` | `MenuItem` | core |
  | `OptionsMenuDivider` | `MenuSeparator` | rol ARIA correcto `separator` |
  | `OptionsMenuHeader` | `MenuLabel` | label de sección dentro del menu |

  CSS coordinado:
  - `.ig-options-menu-*` → `.ig-menu-*`
  - `.ig-options-menu-divider-*` → `.ig-menu-separator-*`
  - `.ig-options-menu-header-*` → `.ig-menu-label-*`

  Migración:
  ```diff
  - import { OptionsMenu, OptionsMenuTrigger, OptionsMenuItem } from "reactigoded";
  + import { Menu, MenuTrigger, MenuItem } from "reactigoded";
  ```

- **`Tooltip` Slot pattern (D-01 / M-05 / B-03 / H-01)**: el componente
  ya **no envuelve al child en `<span class="ig-tooltip-wrapper">`**.
  El render emite el child clonado + un `<span class="ig-sr-only"
  role="tooltip" inert>` sibling + el portal flotante. La API pública
  de props (`text`, `placement`, `variant`, `openDelay`, `closeDelay`,
  `container`) no cambia, **pero**:

  - **CSS público**: la clase `.ig-tooltip-wrapper` ya no se emite. Si
    tenías reglas CSS dirigidas al wrapper (layout, espaciado), aplica
    los estilos al child directamente o envuélvelo manualmente en tu
    propio span/div.
  - **Tipos de `TooltipProps`**: dejan de extender
    `HTMLAttributes<HTMLSpanElement>`. `className`, `ref` y
    `...rest` HTML props del wrapper desaparecen del tipo. Si pasabas
    `<Tooltip className="..." ref={spanRef}>`, el TS error es
    intencional — esos props no tenían destino fiable post-Slot.
  - **Layout**: si el child es block-level (e.g. `<div>`, `<table>`),
    ahora respeta el flujo natural (antes, el wrapper `display:
    contents` lo neutralizaba pero introducía un nodo silencioso).

  Razón: el wrapper rompía block-level layouts del consumer y obligaba
  a CSS extra para corregirlo. M-05 y D-01 lo señalaban; en RC1 se
  cierran.

### Añadido

- **`FloatingTreeRoot` y `useFloatingNode`** (B-03 / H-01): nueva capa
  `floating/primitives/` con un wrapper opt-in (`<FloatingTreeRoot>`)
  que habilita cascade dismiss entre `Tooltip` y futuros floats
  (`Popover`, `HoverCard`, `Dropdown` FUI 1.x+) cuando se anidan. Sin
  el root, los floats funcionan independientes (sin regresión).

  ```tsx
  import { FloatingTreeRoot } from "reactigoded";

  function App() {
    return (
      <FloatingTreeRoot>
        <RouterProvider router={router} />
      </FloatingTreeRoot>
    );
  }
  ```

  El hook `useFloatingNode()` devuelve `{ nodeId, parentId }` para que
  componentes flotantes del DS se registren en el árbol activo.
  `Tooltip` ya lo consume internamente.

### Notas operativas

- **Sin publicación a npm pre-RC1** (M-03 / cf. `docs/RC1_DECISIONS.md`
  § "Actualización 2026-05-06: pausa operativa"). Pre-RC1 el paquete
  se consume vía `git clone` + `npm link`. Iván decidió pausar
  `npm publish --tag beta` de `1.0.0-beta.22` hasta tener capacidad
  operativa para sostener el mantenimiento (issues, PRs de consumers,
  semver discipline). El branch `rc1-gate-fixes` ya cerró los 18
  Blockers + 8 Highs del gate review; la calidad del código no
  requiere publicación inmediata para ser real.
- **Tag git `v1.0.0-rc.1`** se creará tras la sesión de FREEZE-CHECK
  para trazabilidad histórica del repo, **sin acompañar de
  `npm publish`** mientras la pausa siga vigente.
- **Reactivación de la publicación** seguirá el procedimiento
  documentado en `docs/RC1_DECISIONS.md`: bumpear versión, revertir
  commit B-01-followup (banner del README), `npm publish --tag rc`.

## [1.0.0-beta.22] — 2026-05-06 (saneamiento RC1)

Cierra los 18 Blockers + 8 Highs del audit RC1
(`rc1-gate-review-reactigoded.md`) más limpieza adicional descubierta
durante el ciclo. **Última pre-release antes de `1.0.0-rc.1`**.

### Breaking

- **Sidebar**: prop `ariaLabel` eliminada por consistencia con el resto
  del DS (Pagination, Spinner, Stepper, TabList, Rating, Timeline ya
  habían eliminado la prop separada en beta.4 y posteriores). Sidebar
  era el último outlier. Migration:
  ```diff
  - <Sidebar ariaLabel="Navegación principal">…</Sidebar>
  + <Sidebar aria-label="Navegación principal">…</Sidebar>
  ```
  Sin override sigue cayendo al default ES `"Navegación lateral"`.
- **Skeleton**: cambio del patrón ARIA. `Skeleton` ahora es decorativo
  (`role="presentation"` + `aria-hidden="true"`). Para anunciar carga
  al lector de pantalla, envuelve un grupo en
  `<SkeletonContainer label="...">`, que dispara UN solo aviso
  (`role="status"` + `aria-busy` + `aria-live="polite"`). El patrón
  anterior generaba spam de "status busy" en SR cuando había varios
  `Skeleton`. Migration:
  ```diff
  - <Skeleton variant="text" />
  - <Skeleton variant="text" />
  + <SkeletonContainer label="Cargando lista">
  +   <Skeleton variant="text" />
  +   <Skeleton variant="text" />
  + </SkeletonContainer>
  ```
  El layout del wrapper es neutro (`display: contents`): no añade caja
  al flujo, los hijos se posicionan como si el container no existiese.

### Added

- **`SkeletonContainer`** [B-12]: nuevo wrapper a11y para grupos de
  `Skeleton`. Props: `label?: string` (default ES
  `"Cargando contenido…"`), `children`. Acepta `aria-label` directo
  vía rest (gana sobre `label`).
- **`Pagination` uncontrolled state sync** [B-18]: cuando `totalPages`
  baja por debajo del page interno, el componente sincroniza `page`
  al clamped current con `silent: true` (no dispara `onValueChange`).
  Cuando `totalPages` vuelve a subir, NO "salta" al page viejo.
- **`Tabs` controlled inválido — fallback tab stop** [H-26]: cuando
  `value` no matchea ningún Tab montado, el primer Tab registrado
  recibe `tabIndex=0` para mantener el tablist navegable por
  teclado. `aria-selected` permanece `false` en todos. Mensaje de
  warn dev actualizado.
- **`useControllableState` warn re-aplicado** [B-08-followup en
  beta.21]: ahora con escape hatch `__suppressNoHandlerWarn` que se
  elimina del `.d.ts` publicado vía `stripInternal`.
- **`Card.ref` polimórfica tipada** [B-03]: `ref` infiere desde
  `as`. `<Card as="a" ref={r}>` → `r` es `RefObject<HTMLAnchorElement>`.
- **Skeleton + Stepper data-step-index** [H-25]: el dot interactivo
  del Stepper expone `data-step-index` (implementation detail, NO
  API pública) para que el effect post-commit de focus management
  resuelva por índice lógico, no por orden DOM.

### Fixed

- **Bundle prod sin `console.*` dev warns** [B-07]: 9 componentes
  migrados de `if (!isDev())` a `if (!import.meta.env.DEV)` para
  que esbuild/Vite hagan DCE de los warn dev en build de producción.
  Verificado: `grep -c console.* dist/index.js` = 0; `grep -c
  console.* dist/index.cjs` = 0. CI ahora gated por step explícito.
- **`ThemeSwitch` respeta `<html data-theme>` pre-puesto** [B-08]:
  el derive lee `<html data-theme>` antes de caer a `defaultTheme`,
  así que un script anti-flash del consumer
  (`<html data-theme="light">` antes de hidratar) ya no se sobreescribe.
  6 tests añadidos (incluido SSR `renderToString` smoke + SSR test
  versión A que stuba `globalThis.document` y valida el branch
  `typeof document === "undefined"` del derive).
- **`Stepper` focus management sin `setTimeout`** [H-25]: el focus
  al nuevo step ya no usa `setTimeout(0)`; ahora usa un
  `useEffect([active])` post-commit y `data-step-index` para resolver
  el target de forma robusta contra conditional rendering, Steps
  decorativos sin role=button, o CSS reordering.
- **`Slider` warn dev cuando `value=NaN`** [H-27]: el path controlled
  no-finito ya no es silencioso; emite warn dev-only similar al que
  existía para `defaultValue` no-finito.
- **`Sidebar` blindaje a11y** [B-09]: `role`/`aria-busy`/`aria-live`
  en `<aside>` no pueden ser overrideados por consumer (extracción
  explícita de `aria-label` desde rest). Mismo patrón canónico del DS.
- **`Card.ref` con `Ref<unknown>`** [B-03]: pasa a
  `ComponentPropsWithRef<C>["ref"]`. Consumers en strict TS configs
  ya no reciben tipo laxo.
- **Sitio (igoded.es / Storybook)**:
  - `<html lang="es">` forzado runtime + estático [B-04 + B-04-followup].
  - Dedupe de `<title>` y `<meta name="description">` [B-05]. Causa
    raíz arreglada: metas estáticas consolidadas en
    `.storybook/manager-head.html` (eran duplicadas con
    `main.ts:managerHead()`); el script runtime queda como red de
    seguridad defensiva.

### Internal

- **`stripInternal: true`** en `tsconfig.build.json` [B-02]:
  `__suppressNoHandlerWarn` y cualquier miembro `@internal` no
  aparecen en el `.d.ts` publicado.
- **Excludes del dts publicado** [B-06]: `src/test-utils/`,
  `src/stories/`, helpers internos (`env.ts` borrado, `useIsoLayoutEffect`,
  `mergeDescribedBy`) ya no viajan al tarball. Script
  `scripts/clean-internal-dist.mjs` post-build defensivo.
- **`vite-env.d.ts` aislado** [B-07-followup]: nuevo
  `src/_internal-env.d.ts` con SOLO `ImportMetaEnv` para que tsc.build
  resuelva `import.meta.env.DEV` sin contaminar el dts publicado con
  `declare module "*.css"`.
- **MDX foundations canónicamente en `docs/`** [M-06]: 6 páginas
  movidas de `src/stories/` a `docs/`. Storybook `main.ts` añade
  `../docs/**/*.mdx` a `stories`.
- **`"use client";` en bundle** [B-17]: directiva añadida vía
  `output.banner` en `vite.lib.config.ts` (además del source) para
  garantizar que llega al bundle final tras minify. Soporta consumers
  Next.js App Router en Server Components.
- **CI verify pipeline reforzado**:
  - `test:scope-leaks --strict` [B-15] añadido como step.
  - `verify:unit` ahora encadena `test:unit:ci` (isolate + forks),
    no `test:unit` [B-16].
  - Bundle dev-warn guard con greps explícitos [B-07-followup].
  - Chromatic sin `--auto-accept-changes=main` ni
    `--exit-zero-on-changes` [H-02]: revisión visual humana
    obligatoria pre-RC1.
- **Build optimizado** [H-04]: `vite.lib.config.ts`
  `build.minify: "esbuild"`. Shave ~15% del bundle gzipped.
- **Perceptual allowlist** [B-13]: reversión consciente del tripwire
  `dark axis-kobalium` (ΔE 0.0522) introducido en c8a5202 (beta.18).
  El tripwire nunca fue operativo (`error_threshold=0.05 < 0.0522`).
  NO se tocan tokens. Anti-regresión:
  `src/_audit/perceptual-allowlist.test.ts` falla CI si la entrada
  desaparece sin razón documentada.
- **`merge-refs` consistente**: Stepper, Checkbox y Switch usan
  ahora el mismo patrón `useCallback(setRefs, [ref])`.
- **Higiene del repo**: `.claude/`, `.notes-*`, `.release-*`,
  `BLOQUEOS.md`, `SESION-RESUMEN*.md` añadidos a `.gitignore`.
  `src/utils/env.ts` (huérfano post-B-07) borrado.

### Docs

- **Pagination** uncontrolled documentado en README [B-14].
- **`Introduction.mdx`**: banner pre-publicación recomendando
  `npm install reactigoded@beta` [B-11].
- **`state.css` size** corregida en 4 sitios:
  `~6.5 MB sin gzip / ~700 KB gzipped` (antes "7.1 MB") [B-11].
- **JSDoc** de `Rating`, `Tabs`, `TabsContext`: ejemplos migrados
  a `aria-label` HTML estándar (antes mostraban API obsoleta
  `ariaLabel`) [B-10].
- **`docs/DS_AUTOSUFFICIENCY_DEBT.md`** capa 1.4 marcada cerrada
  [H-06].
- **CHANGELOG** referencia stale a `BLOQUEOS.md` reemplazada por
  puntero a `docs/DS_AUTOSUFFICIENCY_DEBT.md` [H-07].
- **`docs/RC1_DECISIONS.md`**: registro de las 4 decisiones humanas
  B1-B4 confirmadas explícitamente.
- **`docs/POST_RC1_BACKLOG.md`** + **`docs/RC1_FOUND_DURING_FIX.md`**:
  trackers de la deuda diferida y los hallazgos descubiertos durante
  el ciclo.
- **README**: sección "Desarrollo" documenta el requisito de
  `npm ci --legacy-peer-deps` [H-08].

### Bundle stats (size-limit, gzip)

| Bundle | Tamaño | Límite | Uso |
|---|---|---|---|
| JS ESM | 13.96 KB | 16 KB | 87% |
| JS CJS | 12.39 KB | 15 KB | 83% |
| state.css | 713.54 KB | 800 KB | 89% |
| components.css | 28.05 KB | 75 KB | 37% |
| tokens.css | 6.53 KB | 30 KB | 22% |

JS ESM bajó de 14.91 KB (beta.21) a 13.96 KB tras añadir
`build.minify: "esbuild"` (H-04), absorbiendo además el coste del
`SkeletonContainer` nuevo y los 5 tests de hook adicionales.

## [1.0.0-beta.21] — 2026-05-05

### Added
- **`useControllableState`** dev warn re-aplicado vía Option E
  (escape hatch interno `__suppressNoHandlerWarn`). Avisa cuando
  un componente está en modo controlled (`value` definido) sin
  `onChange` y sin el flag de suppress. Una vez por instancia.
  Tras el revert en beta.20 por falsos positivos en
  `Rating.SoloLectura`, ahora cada componente con modo
  display-only legítimo (Rating con `readOnly`) suprime el warn
  vía el flag interno.
- **Audit consistente del hook** en los 9 componentes que lo
  usan: Rating y Slider ahora pasan `onChange: onValueChange` al
  hook (eliminando llamadas duplicadas locales). Switch usa
  `__suppressNoHandlerWarn: true` permanente porque su `onChange`
  recibe `ChangeEvent` (no boolean) y tiene un warn local más
  específico.
- **Script `scripts/check-css-scope-leaks.mjs`** + allowlist
  `scope-leak-allowlist.json`. Cierra deuda capa 3.1 (PRIORIDAD
  ALTA). Detecta riesgo de scope-leak: clases globales
  modificadoras (`.ig-X-active`, `.ig-X-danger`…) emitidas en >1
  elemento del mismo componente. Modo `--strict` integrado en
  `verify:unit` pipeline. Run inicial: 420 candidatas / 6
  allowlisted (audit case-by-case con razón documentada) / 0
  riesgos nuevos.

### Tests
- Hook: 5 tests del warn (dispara/no dispara/escape hatch/una
  vez por instancia).
- Rating: 2 tests anti-regresión (`readOnly` no genera warn;
  controlled sin readOnly y sin onValueChange sí lo genera).

### Internal
- `Rating.stories.tsx AllStates`: instancias `<Rating value={N} />`
  marcadas `readOnly` (eran galería visual, no interactivas).
- README.md: actualizado a "última publicación: 1.0.0-beta.20".

## [1.0.0-beta.20] — 2026-05-05

### Added
- **`Card`**: prop polimórfica `as` con genéricos TS
  (`<C extends ElementType = "div">`). Acepta strings HTML
  (`as="article"`, `as="a"` con `href` tipado) y componentes
  (`as={Link}` para react-router/next). Las props específicas del
  elemento subyacente se tipan automáticamente. Story `Polimorfica`
  añadida.
- **`Pagination`**: modo **uncontrolled** vía `useControllableState`.
  `currentPage` y `onValueChange` ahora opcionales; `defaultPage`
  (default 1) inicializa el state interno. Patrón consistente con
  Tabs / Accordion / OptionsMenu / etc. Story `Uncontrolled` añadida.
- **`Stepper`**: modo **interactive** opt-in con `onValueChange`.
  Cuando se pasa el callback, cada step se vuelve focuseable
  (`role="button"` + roving tabIndex) y soporta keyboard nav
  completo: ArrowLeft/Right/Up/Down, Home/End, Enter/Space. Sin
  `onValueChange` permanece presentational (backwards compatible).
  Nueva clase `.ig-step-interactive`. `aria-label="Paso N"` en
  cada dot interactivo.
- **`Progress`**: props `loadingLabel` (default `"Cargando"`) y
  `formatLabel?: (percent: number) => string` para i18n del
  `aria-label`. Cierra el inventario de strings hardcoded
  user-facing del DS.
- **`AllStates` matrix Ola 2 (16 componentes)**: stories
  `chromatic.modes light+dark` para Alert, Radio, Rating, Slider,
  Stepper, Pagination, Tooltip, Timeline, Accordion, Sidebar,
  Navbar, ThemeSwitch, Toast, OptionsMenu, Modal, Input compound,
  Table, Textarea, NativeSelect. Cobertura visual completa en Chromatic
  bajo dual-mode.
- **`useControllableState` derive mode**: `ThemeSwitch` migrado
  a `useControllableState({ derive, setDerivedValue, ... })`.
  Consolida los 9 componentes con state controlled/uncontrolled
  bajo el mismo hook + soporte explícito para fuente de verdad
  externa.
- **`docs/CSSAPI.mdx`**: nueva sección "i18n y a11y strings" con
  tabla de overrides + patrón de uso con `react-i18next`. Notas
  sobre `Card.as` polimórfica y `Pagination` controlled+uncontrolled.
- **`docs/DS_AUTOSUFFICIENCY_DEBT.md`**: capa 6 nueva
  "Convenciones de tests unit". 6.1 ✅ regla anti-`console.error`
  mock para warnings React (causa: vitest `isolate: false` +
  React dedupe). 6.2 ✅ nota DOM Switch (`ig-switch` en `<label>`).
- **`src/test-utils/`**: utilities `queryAllByRoleSafe()` y
  `expectAtLeast()` exportadas (capa 1.5/1.6 debt doc).
- **Tests del CONTRATO** de `useControllableState` (4 tests
  hook-first cubriendo ambos modos × ambas direcciones de
  transición controlled↔uncontrolled). Smokes en componentes
  con input nativo (Rating, Slider, Switch).

### Changed
- **`Pagination`**: `currentPage` y `onValueChange` pasaron de
  required a opcionales. Cambio API público pre-1.0.0 (sin
  breaking productivo). Consumers que ya pasaban ambos siguen
  funcionando idénticamente.
- **`Stepper`**: clase global `.ig-step-active` migrada a selector
  compound `.ig-step.ig-step-active` para evitar scope-leak al
  wrapper `.ig-step-item.ig-step-active` (bug latente desde beta.5
  detectado en sub-Bloque A: dejaba label en contraste 1.02).
  Anti-regresión test añadido.
- Defaults ES de strings user-facing (`Alert.closeLabel`,
  `Chip.removeLabel`, `ModalClose aria-label`, `Pagination.prevLabel`/
  `nextLabel`, `Progress.loadingLabel`, `Stepper aria-label`,
  `Toast.closeLabel`) declarados intencionales en `CSSAPI.mdx`.
  Audience inicial hispanohablante; cambio a EN se reevaluará en
  1.1.0 si demanda real lo justifica.
- **`Slider` / `Switch`** tests viejos de transición controlled↔
  uncontrolled que afirmaban sobre warning de React vía
  `console.error` mock reemplazados por assertions sobre
  comportamiento observable. Los anteriores eran flaky por orden:
  vitest `isolate: false` + React dedupe de warnings dev por
  proceso. Documentado como regla en debt doc capa 6.1.

### Fixed
- **`Stepper`**: scope-leak CSS de `.ig-step-active` (ver Changed).
- Documentación JSDoc de `Switch` clarifica estructura DOM
  (`ig-switch` en `<label>` wrapper, NO en `<input>`).

### Internal
- Stories storybook con `chromatic.modes light+dark` ya
  proporcionan dual-theme matrix sin duplicar archivos test:storybook.
- Tracking de decisiones diferidas y deuda RC1 vive en
  `docs/DS_AUTOSUFFICIENCY_DEBT.md`.
- Decisión arquitectónica registrada: warn dev de
  `useControllableState` para `value=` sin `onChange=` diferido a
  rc.1 con escape hatch interno `__suppressNoHandlerWarn`.
  Intento beta.20 (commit 2975e19) revertido por falsos positivos
  en `Rating.SoloLectura` (readOnly legítimo). Diseño Option E
  documentado en debt doc sección 1.4.

### Bundle stats (size-limit, gzip)

| Bundle | Tamaño | Límite | Uso |
|---|---|---|---|
| JS ESM | 14.91 KB | 15 KB | 99.4% |
| JS CJS | 12.85 KB | 15 KB | 85.7% |
| `tokens.css` | 6.53 KB | 30 KB | 21.8% |
| `components.css` | 28.05 KB | 75 KB | 37.4% |
| `base.css` | 453 B | 2 KB | 22.7% |
| `reset.css` | 924 B | 2 KB | 46.2% |
| `fonts.css` | 142 B | 1 KB | 14.2% |
| `state.css` | 713.54 KB | 800 KB | 89.2% |
| `design.css` (meta) | 70 B | 2 KB | 3.5% |

JS ESM al 99% del budget — beta.21/rc.1 debería revisar headroom o
subir el límite ante crecimiento de features (Card.as polimórfica
+ Stepper keyboard nav son los principales nuevos). state.css cerca
del límite (89%) — es natural por el growth de utilities pseudo-class.

## [1.0.0-beta.19] — 2026-05-04

### Breaking
- **Tooltip**: clases CSS migradas a prefijos únicos para evitar
  colisión semántica.
  - `ig-tooltip-{top,right,bottom,left}` → `ig-tooltip-place-{...}`
  - `ig-tooltip-{brand,secondary,success,warning,danger,info}` →
    `ig-tooltip-color-{...}`
  Solo afecta a consumers vanilla con clases hardcoded; React API
  intacta. Migración automática vía `scripts/migrate-tooltip-prefixes.mjs`.
- **OptionsMenu**: clase de estado abierto migrada de `.open` a
  `.ig-options-menu-open` para respetar la convención de namespace `ig-*`.
- **Stepper**: prop `defaultActive` eliminada (era engañosa — el
  componente nunca fue uncontrolled). Migración:
  `<Stepper defaultActive={X}>` → `<Stepper active={X}>`. Si necesitas
  uncontrolled, mantén `[step, setStep]` en el consumer.
- **Navbar**: dos booleans `sticky`/`fixed` mutuamente excluyentes
  reemplazados por un único `position?: 'sticky' | 'fixed'`.
  Migración:

  | Antes | Después |
  |---|---|
  | `<Navbar sticky>` | `<Navbar position="sticky">` |
  | `<Navbar fixed>` | `<Navbar position="fixed">` |
  | `<Navbar sticky fixed>` | (TS error, antes silencioso) |

### Fixed
- **OptionsMenu**: keyboard open salta items con `aria-disabled="true"`
  desde el trigger (fix incompleto del bug original que solo cubría
  `OptionsMenuItem`). Selector compartido en `optionsMenuSelectors.ts`.
- **Tabs**: sin `value`/`defaultValue` selecciona el PRIMER tab
  registrado, no el último. El auto-select usa `setSelectedRaw` con
  `{ silent: true }` — ya no dispara `onValueChange`.
- **Pagination**: clamp completo de `currentPage`, `totalPages` y
  `siblingCount` fuera de rango (NaN, Infinity, negativos). Separación
  `prevLabel`/`nextLabel` (children visible) de
  `prevAriaLabel`/`nextAriaLabel` (a11y).
- **Progress**: guards para `max ≤ 0` o no-finite.
- **Slider**: guard NaN.
- **Card**: `tabIndex={0}` automático cuando actsAsButton (con override
  explícito respetado).
- **Rating**: `readOnly` aplica `aria-readonly` al radiogroup, no
  `disabled` a los radios (mejora a11y para SR).
- **Checkbox**/**Switch**/**Tab**: `useLayoutEffect` con fallback
  `useEffect` en SSR (no `() => {}`). Util compartida
  `src/utils/useIsoLayoutEffect.ts`.
- **Tab**: keyboard nav usa `closest('[role="tablist"]')` en lugar de
  `parentElement` (robustez ante wrappers).
- **Tooltip**: warn dev-only si `children` no es elemento React válido.
- **README**: clases para migración de `<button>` corregidas
  (`.ig-btn*`, no `.ig-button*`).
- **igoded-design.css**: cabecera `info → axis` corregida a
  `info → kobalium`.
- **manager.ts** y stories Card/Avatar: hex de paleta actualizados a
  la vigente desde beta.16 (`#5eded5` → `#3ae2f7`,
  `#d4c2f9` → `#d2bff7`).
- **SKILL.md**: tabla ΔE OKLab regenerada con cifras reales (eran de
  paleta pre-beta.16).
- **styles.test.ts**: test "7 cardinales" verificaba 6, faltaba
  kobalium.
- **mixColors** en `check-component-contrast.mjs`: shortest-arc para
  hue circular (bug latente que no se disparaba con tokens actuales
  pero podía con futuros).

### Added
- **`useControllableState<T>`** hook centralizado para patrón
  controlled/uncontrolled, con setter `silent` opt-in. **9
  componentes migrados**: Switch, Sidebar, Slider, Rating, Accordion
  (single + multiple), Alert, OptionsMenu, Tabs. 9 tests del hook
  (incluyendo `setValue` con `{ silent: true }` para auto-selects y
  rehidratación de fuentes externas no-de-usuario).
- **AllStates Ola 1** — 14 stories matrix con `chromatic.modes`
  light + dark: Button, Input, Checkbox, Switch, Tabs, Progress,
  Card, Badge, Spinner, Skeleton, Divider, Breadcrumb, Avatar, Chip.
  Util compartida `src/stories/_matrix.tsx` con `MatrixGrid`. 28
  snapshots Chromatic. Ola 2 (16 componentes interactivos +
  compounds) en beta.20.
- **Tests regresión visual AllStates** — 14 tests vía `composeStory`,
  uno por componente Ola 1, anti-regresión de "alguien borra una
  variant".
- **`Fundamentos/CSS API pública`** — MDX exhaustiva con tabla
  detallada y ejemplo HTML por los 32 componentes para consumers
  vanilla. Linkada desde el README.
- **`Fundamentos/Catálogo AllStates`** — índice MDX que lista los
  matrices visuales por ola.
- **`scripts/perceptual-allowlist.json`** con 2 excepciones
  documentadas (`laurus-vitreus` LIGHT 0.0847,
  `malum-rutilus` DARK 0.0706).
- **`check-component-contrast.mjs --print-perceptual-table`** modo
  debug para regenerar tabla del SKILL.
- **Tests añadidos** (no exhaustivo): OptionsMenu aria-disabled (×2),
  Tabs auto-select silent (×4), Pagination clamps (×6),
  Pagination prev/nextAriaLabel (×2), Progress guards (×6),
  Card tabIndex (×3), Rating aria-readonly (×2),
  useControllableState (×9), Tab keyboard wrapped, Spinner.label i18n
  (×3), Sidebar.ariaLabel i18n (×3).
- **`.github/workflows/verify.yml`** — gate CI completo (lint,
  typecheck, test:unit, test:contrast, build, verify:size) + job
  separado `storybook` con playwright.
- **`size-limit`** budget para `igoded-state-css.css` (techo 800 KB
  gzip).
- **`src/utils/env.ts`** — `isDev()` helper sin global augmentation.
- **`src/utils/useIsoLayoutEffect.ts`** — patrón canónico SSR-safe.
- **i18n explícitas**: `Spinner.label`, `Sidebar.ariaLabel`,
  `Avatar.statusLabel`, `Pagination.prevAriaLabel`/`nextAriaLabel`.
- **`scripts/migrate-tooltip-prefixes.mjs`** — pase con PostCSS AST
  para la migración de Tooltip.

### Changed
- **`scripts/check-component-contrast.mjs`**: Check 3 ΔE OKLab
  promovido a ERROR con umbral 0.05 + WARN umbral 0.10. Allowlist
  explícita con drift detection (95% del valor de decisión). Cómputo
  automático de los pares de cardinales por tema (30 totales).
- **`dist/env.d.ts`** ya no se publica al consumer
  (`tsconfig.build.json` lo excluye explícitamente). Componentes
  ahora usan `isDev()` util en lugar de `import.meta.env.DEV` directo.
- **`Modal`**: `ModalContextValue` removido del barrel export (era
  huérfano sin `ModalContext` ni `useModal()` exportados).
- **CSS publicados minificados con esbuild** (state.css 6.3 MB →
  713 KB gzipped, components.css 28 KB gzipped).
- **`design.css`** size-limit budget bajado de 5 KB a 2 KB (real
  ~70 B gzipped).
- **`tokens.css`** size-limit budget subido de 25 KB a 30 KB para
  margen.

### Removed
- CSS huérfano: `.ig-modal`, `.ig-modal-backdrop` en
  `igoded-components.css` (3 ocurrencias residuales del cleanup
  beta.0; el componente Modal usa `<dialog>`/`.ig-dialog`).
- Referencias prematuras a `1.0.0-rc.{1,2,3}` en código y docs
  (sustituidas por `1.0.0-beta.8` o `pre-1.0.0-rc.1` según contexto).
- `Stepper.defaultActive` (era prop muerta).
- `src/env.d.ts` (sustituido por `src/utils/env.ts` con `isDev()`).

### Notes
- **2 componentes saltados en migración a `useControllableState`**
  por razones técnicas documentadas:
  - **`ThemeSwitch`**: triple fuente de truth (controlled prop +
    override interno + storage cross-tab vía `useSyncExternalStore`).
    El componente original deriva el valor en render directamente
    de las fuentes; el hook genérico introduciría un `useState`
    interno que en happy-dom provoca loop infinito por la cadena
    `setItem → StorageEvent → snapshot revaluation → setState →
    setItem`. El patrón actual es idiomático para este caso, no es
    deuda técnica. Para post-RC1: extender el hook con modo
    `derive: () => T` opt-in o crear
    `useControllableStateWithStorage` dedicado.
  - **`Modal`**: controlled-only puro (`open: boolean` requerido,
    sin `defaultOpen`). El hook no aporta valor; siempre sería
    `isControlled=true`.
  - **`Checkbox`**: NO tiene `useState` interno — delega checked
    al `<input type="checkbox">` nativo. La migración añadiría
    complejidad sin valor.
- **Migration guide útil — `useControllableState` API**:

  ```ts
  const { value, setValue } = useControllableState({ value, defaultValue, onChange });

  // Acción del usuario (dispara onChange):
  setValue(newValue);

  // Auto-select interno o rehidratación post-mount (NO dispara onChange):
  setValue(newValue, { silent: true });
  ```

- **Tag retroactivo `v1.0.0-beta.0`** apuntado al commit
  `8a1c7ef5f030ba7bf227b53a0b8469fa442149e3` (`feat: rewrite as
  TypeScript + React 19 design system`, 2026-05-01) para
  trazabilidad histórica completa de la rama 1.0.x.

### Bundle stats (gzip)

| Archivo                                    | Real     | Budget  | Margen |
|--------------------------------------------|----------|---------|--------|
| `dist/index.js` (ESM)                      | 14.37 KB | 15 KB   | 4%     |
| `dist/index.cjs`                           | 12.36 KB | 15 KB   | 18%    |
| `dist/styles/igoded-design.css`            | 70 B     | 2 KB    | 97%    |
| `dist/styles/igoded-tokens.css`            | 6.53 KB  | 30 KB   | 78%    |
| `dist/styles/igoded-components.css`        | 28.05 KB | 75 KB   | 63%    |
| `dist/styles/igoded-base.css`              | 453 B    | 2 KB    | 78%    |
| `dist/styles/igoded-reset.css`             | 924 B    | 2 KB    | 55%    |
| `dist/styles/igoded-fonts.css`             | 142 B    | 1 KB    | 86%    |
| `dist/styles/igoded-state-css.css`         | 713.5 KB | 800 KB  | 11%    |

### Test stats
- Suite unit final: **515** tests (`vitest run --project unit`).
- 36 archivos de test, 100% verde.
- 14 nuevos AllStates regression tests (composeStory + selectores
  CSS).

## [1.0.0-beta.18] — 2026-05-03

### Changed
- **Test cleanup pre-RC1**: refactor masivo de tests unit.
  - **Variantes/sizes/forma cosmética**: colapsadas en `describe.each`
    parametrizado. Antes había 10 asserts sueltos por componente
    (uno por valor del eje); ahora un solo bloque parametrizado
    cubre todos los valores con una assert densa. Misma señal de
    contrato CSS, código 5× más compacto. Aplicado en Badge, Button,
    Card, Checkbox, Chip, Divider, Input, Modal, Navbar, Progress,
    Radio, Spinner, Switch, Tabs, Tooltip, Avatar, Rating.
  - **Estados funcionales con efecto observable**: `loading` del
    Button ahora expone `aria-busy` además de la clase, y el test
    valida ARIA + behavior (no solo clase). Combo `loading + disabled`
    cubierto explícitamente.
  - **Negative asserts** (`not.toHaveClass(default)`, `not.toHaveClass(success)`
    cuando outline) eliminados — paranoia frágil que rompía con
    cualquier rename.
  - **`className` merge desde consumer**: añadido test por componente
    (Badge, Button, Switch, Checkbox, Radio) verificando que las
    clases del consumer se mergean sin pisar las del componente. Bug
    recurrente que Chromatic no detecta.
  - **Stories `play()` duplicadas**: eliminadas `Checkbox.ToggleInteraction`
    y `Radio.SelectInteraction` (mismo aserto que el unit test, 10×
    más lentas).

### Added
- `Button` ahora expone `aria-busy={loading}` (antes solo clase).
  Mejora a11y para SR.

### Test stats
- Suite unit final tras refactor: **453** (`vitest run --project unit`).
  Con `describe.each` el conteo bruto sube por la expansión de cada
  parametrización; lo relevante es que el contrato CSS/ARIA queda
  cubierto con menos archivos y asserts más densos.
- Asserts cosméticos sueltos eliminados: ~80.
- Tests transversales nuevos: 5 (`className` merge), 1 combo de
  estado peligroso (`loading + disabled`).
- Nota: a partir de esta versión NO publicamos delta numérico
  contra la versión anterior; el conteo puede oscilar libremente
  con cada refactor de parametrización y no es una métrica
  contractual del paquete.

## [1.0.0-beta.17] — 2026-05-03

### Fixed
- **Textarea / NativeSelect estados `error` y `success` invisibles**: las
  reglas `.ig-input-error` / `.ig-input-success` (línea 6227) estaban
  declaradas ANTES de `.ig-textarea`, `.ig-textarea-auto` y `.ig-native-select`
  (líneas 6306, 6343, 6376), todas con la misma especificidad 0,1,0.
  Las reglas posteriores definían `border-color` y pisaban al estado de
  validación. Resultado: pasar `state="error"` o `state="success"` no
  cambiaba el borde del componente. Fix: reglas con doble clase (0,2,0)
  para `.ig-textarea.ig-input-error`, `.ig-native-select.ig-input-error`, etc.
  Input no estaba afectado porque `.ig-input` se declara antes de las
  reglas de estado.

## [1.0.0-beta.16] — 2026-05-03

### Changed
- **Vitreus reposicionado** de H≈194.83° (cyan puro sRGB, artefacto
  histórico de la paleta) a H=207.50° (centro perceptual matemático
  verde↔azul en OKLCH, punto medio entre verde Hering ~145° y azul
  Hering ~270°). Hex: `#053a40` (lux) / `#3ae2f7` (nox). Decisión
  fundacional — vitreus es el color brand del DS y su identidad
  declarada es "el azul-verde matemáticamente medio en OKLCH"; el hex
  anterior no cumplía esa intención. Contraste AAA preservado en los
  5 fondos del tema en ambos modos (LIGHT 11.78, DARK 11.91 sobre
  fundus opuesto). Las alphas (`--ig-vitreus-alpha-{10,20,30,50,70}`)
  y `--ig-text-heading` heredan automáticamente porque están definidas
  con `color-mix` sobre `--ig-vitreus`. Re-baseline de Chromatic
  requerida para snapshots con brand, text-heading o sus alphas.

### Fixed
- **Badge default vs Badge pill**: ambos usaban `--ig-rounded-full` y
  eran visualmente idénticos. Ahora el default es `--ig-rounded-md`
  (chip estilo etiqueta, esquinas suavemente redondeadas) y `pill`
  mantiene `--ig-rounded-full` (cápsula).

## [1.0.0-beta.15] — 2026-05-03

### Fixed
- **Elevación en LIGHT** (`--ig-bg-surface`, `--ig-bg-elevated`): los
  tokens mezclaban con `white` para "elevarse", pero como el body en
  LIGHT es `--ig-fundus-lux` = `#faf9fc` (casi blanco) el resultado era
  prácticamente igual al body. Cards, accordions, dropdowns, modals,
  toasts, sidebars y tabs se solapaban con el fondo. Ahora la elevación
  en LIGHT se consigue OSCURECIENDO ligeramente con tinte azulado
  coherente (`--ig-cinis-lux` 4% para surface, 8% para elevated). DARK
  intacto.

## [1.0.0-beta.14] — 2026-05-03

### Fixed
- **Divider con texto + variante** pintaba el `<div>` padre entero
  con el color de variante. La regla `.ig-divider-brand
  { background-color: var(--ig-vitreus); }` (del divider básico
  horizontal `<hr>`) matcheaba también al
  `<div class="ig-divider-with-text ig-divider-brand">` por compartir
  la clase modifier. Resultado: caja cyan brillante con el texto cyan
  encima — invisible. Fix: scope a `.ig-divider.ig-divider-brand` para
  que solo aplique al divider básico (que sí lleva la clase base
  `.ig-divider`).

## [1.0.0-beta.13] — 2026-05-03

### Changed
- **Divider con texto variante** invierte la jerarquía de color:
  ahora el TEXTO recibe el accent (`vitreus`, `axis`, ...) y las
  líneas se quedan en `--ig-border-subtle`. Antes (beta.10–12) las
  líneas iban con accent y el texto en `cinis`; las dos líneas
  alineadas creaban una banda continua perceptual y el texto quedaba
  apagado. Patrón Material UI: las líneas son sutiles, el color
  semántico vive en el label.

## [1.0.0-beta.12] — 2026-05-03

### Removed
- Stories aisladas `Indeterminate` de `Checkbox` y `Switch`.
  Confundían — el click no parecía hacer nada porque el sticky
  behavior re-aplicaba `indeterminate=true` sin un parent que
  gestione state. La nueva story `MasterSelectAll` (beta.11) ya
  muestra el indeterminate en su estado inicial y demuestra el
  patrón canónico.

## [1.0.0-beta.11] — 2026-05-03

### Added
- Stories `Componentes/Checkbox/MasterSelectAll` y
  `Componentes/Switch/MasterSelectAll` con el patrón canónico de
  indeterminate (maestro + grupo de hijos). El `indeterminate` no es
  un tercer estado del toggle, es una etiqueta visual derivada del
  estado de los hijos — patrón usado por GitHub, Gmail, Material UI
  checkbox group, Ant Design Tree, etc.

### Reverted
- Cambios en `Checkbox` y `Switch` glyph publicados en `beta.10`
  (`var(--ig-fundus)` adaptativo): diagnóstico erróneo, el reporte
  "indeterminate no hace nada" era de comportamiento (sticky
  behavior), no de contraste visual. El glyph vuelve a
  `var(--ig-fundus-lux)`. El cambio del Divider en `beta.10` se
  mantiene.

## [1.0.0-beta.10] — 2026-05-03

### Changed
- **Divider con texto variante**: el texto ya no toma el color del
  accent (era idéntico a las líneas y se confundía visualmente). Va
  en `--ig-cinis`. (Posteriormente revisado en `beta.13`: ahora el
  texto SÍ va en accent y las líneas en subtle.)

### Fixed (luego revertido en beta.11 — diagnóstico erróneo)
- ~~Glyph del Checkbox/Switch (`tick`, línea de indeterminate, thumb)
  cambiado a `var(--ig-fundus)` adaptativo. Pretendía resolver bajo
  contraste blanco-sobre-cyan en DARK; resultó no ser el bug
  reportado.~~

## [1.0.0-beta.9] — 2026-05-03

### Fixed
- **Progress bar invisible**: el componente renderizaba el bar como
  `<span class="ig-progress-bar">`. Como `<span>` es `display: inline`
  por defecto y el CSS no le aplicaba `display: block`, el `width`
  inline se ignoraba — todas las variantes se veían iguales (solo el
  track gris del fondo). Cambiado a `<div>`, alineado con la doc del
  CSS que ya prescribía `<div>`.

## [1.0.0-beta.8] — 2026-05-03

Consolida el trabajo que estuvo bajo `rc.1` / `rc.2` / `rc.3` (tags
borrados, no llegaron a publicarse) más los fixes finales sobre
`Progress` y `Checkbox`/`Switch` detectados al revisar el visual.

### Added
- **Prop `indeterminate?: boolean`** en `Checkbox` y `Switch`. Hasta
  `beta.7` el tercer estado solo se podía aplicar via ref-callback
  (`ref={el => { if (el) el.indeterminate = true }}`), patrón
  documentado pero poco ergonómico. Ahora basta `<Checkbox indeterminate>`
  / `<Switch indeterminate>`. Internamente un `useEffect` sincroniza la
  prop con `el.indeterminate` nativo (la propiedad del DOM, ya que
  `indeterminate` no es atributo HTML válido). El ref-callback sigue
  funcionando — los componentes ahora usan un `internalRef` y forwardean
  al ref del consumer si se pasa.
- **El estado `indeterminate` es sticky tras click**. El navegador limpia
  `el.indeterminate` automáticamente cuando el usuario clica un checkbox
  con `.indeterminate=true` (toggle nativo a checked/unchecked). Si la
  prop sigue `true`, `handleChange` re-aplica `el.indeterminate=true` —
  solo el parent decide cuándo salir del estado mixto pasando
  `indeterminate={false}`. Sin esto, tras el primer click el visual
  pasaba a checked normal aunque la prop dijera "parcial".
- **`aria-checked="mixed"`** automático en `Checkbox`/`Switch` cuando
  `indeterminate=true`, para que NVDA/JAWS/VoiceOver anuncien el estado
  parcial correctamente.
- **Visual `:indeterminate`** en `Checkbox` y `Switch`. Hasta `beta.7`
  el `<input>` nativo se ocultaba detrás de un overlay y las reglas CSS
  solo cubrían `:checked` / `:focus-visible` / `:disabled`, así que
  `el.indeterminate=true` no tenía diferencia visual.
  - **Checkbox**: fondo lleno (color de variante, igual que `:checked`)
    y glyph "−" (línea horizontal centrada).
  - **Switch**: thumb centrado en el track con background de variante
    (Material-like — comunica "ni on ni off" sin glyphs adicionales).
  - Las 6 variantes (`brand`/`secondary`/`success`/`warning`/`danger`/`info`)
    tienen su color correspondiente en ambos.
- **Story `Switch.Indeterminate`** (no existía).
- **Story `Checkbox.Indeterminate`** refactorizada: usa
  `args: { indeterminate: true }` en vez del ref-callback (mejor ejemplo).

### Changed
- **Progress bars siempre usan los `-nox`** (cardinales brillantes) en
  ambos temas, no los adaptativos `var(--ig-{role})`. Razón: en LIGHT
  los `-lux` tienen luminosidad y chroma demasiado bajos para
  distinguirse en una franja de 8-12 px (las 6 variantes se veían
  "todas oscuras" y costaba diferenciar hue). El track sigue adaptativo
  via `var(--ig-progress-track)`. Los demás componentes mantienen
  tokens adaptativos porque tienen texto encima donde el contraste
  WCAG sí importa; en `Progress` el bar es bloque sólido sin texto.
- **`Progress.Variantes`** story rediseñada — antes 5 barras
  `size="md"` (8 px) sin label. Ahora 6 barras `size="lg"` (12 px)
  con `<span class="ig-story-label">` arriba de cada una. `play()`
  afirma via `getComputedStyle` que las 6 barras tienen
  `background-color` distinto — regresión si alguien rompe la cascade
  `.ig-progress-{v} .ig-progress-bar`.
- **8 stories de Interacción propagan `args`** — `Radio.SelectInteraction`,
  `Modal.OpenInteraction`, `Accordion.Interaction`,
  `Sidebar.ToggleInteraction`, `Stepper.Interactivo`,
  `Tabs.KeyboardNavInteraction`, `Toast.FireInteraction`,
  `Tooltip.A11yInteraction` tenían `render: () => (<Comp prop="…" />)`
  con valores hardcoded, lo que dejaba el panel Controls desconectado
  del render. Ahora `render: (args) => (<Comp {...args} … />)` con
  overrides finales solo donde el `play()` necesita un valor concreto
  (state controlado, `defaultValue` predecible, payload del toast).
  Cuando hace falta un default distinto al del meta se añade
  `args: {…}` a nivel de story. `FireToastButton` se inlinea para
  leer `args.title/message/variant`.
- **`laurus` recalibrado de H=149° a H≈140°** para subir la separación
  perceptual ΔE OKLab `laurus ↔ vitreus` en LIGHT de ≈0.054 (rozaba el
  umbral del Check 3 = 0.05) a ≈0.074. Hex nuevos:
  `--ig-laurus-lux: #143d0a`, `--ig-laurus-nox: #6aed4a` (antes
  `#113d1c` / `#5eeb82`). Geometría dual preservada (L_lux=0.319,
  L_nox=0.841, ΔH=0.11°, suma 1.160). El alias `--ig-success` sigue
  apuntando a `--ig-laurus`, ningún consumer que use rol `success` debe
  tocar nada. Las alphas `--ig-laurus-alpha-{10,20,30,50,70}` siguen
  siendo `color-mix` y arrastran el cambio automáticamente.
  Visualmente: más vegetal puro, menos "menta caribeña". Re-baseline
  de Chromatic obligatorio.

### Fixed (Storybook only — no afecta al paquete publicado)
- **Toggle light/dark del toolbar de Storybook funciona también en
  páginas MDX puras** (`Contrast`, `DesignTokens`, `Introduction`,
  `Spacing`, `Variants`). Antes el toggle solo afectaba a las Stories
  CSF; las MDX se quedaban en el último `data-theme` aplicado por la
  Story anterior. Causa raíz: el decorator `withThemeByDataAttribute`
  solo se ejecuta cuando se monta una Story; las MDX sin `<Story of=…>`
  ni `<Canvas>` que referencie un export son páginas estáticas que no
  disparan decorators. Fix: `.storybook/preview-head.html` se suscribe
  al canal `__STORYBOOK_ADDONS_CHANNEL__` y reacciona al evento
  `updateGlobals` aplicando `data-theme` al `<html>` del iframe.
  Idempotente con el decorator existente.

### Documentation
- **README** bloque "Estado": ahora documenta `1.0.0-beta.8` con la
  paleta final + rename `cyaneus → kobalium` (de `beta.7`) +
  recalibración de `laurus` + nueva prop `indeterminate` +
  Progress bars `-nox`.
- **README** ejemplo de `Pagination` corregido —
  `ariaLabel="Pagination"` → `aria-label="Pagination"` (era
  inconsistente con la migración a `aria-*` estándar de `beta.4`).
- **`igoded-components.css`** cabecera: `info → kobalium (cyan)` →
  `info → kobalium (cobalt blue)` (residuo del sed `cyaneus → kobalium`
  de `beta.7` que dejó `(cyan)` colgando). Aclarado "6 roles UI (el
  sistema tiene 7 cardinales)" para no confundir cardinales con roles.
- **Migration note ampliada** sobre el rename `cyaneus → kobalium` de
  `beta.7` distinguiendo:
  - **API estable** (no tocar nada): `var(--ig-info)`, `.ig-bg-info`,
    `.ig-text-info`, `.ig-alert-info`, `.ig-badge-info`, `.ig-btn-info`,
    etc. (30+ clases con sufijo de **rol**, no de cardinal).
  - **Primitivos internos** (renombrar si los usabas directo):
    `--ig-cyaneus` / `--ig-cyaneus-{lux,nox}` /
    `--ig-cyaneus-alpha-{10,20,30,50,70}` / `--ig-text-on-cyaneus` →
    `--ig-kobalium*` / `--ig-text-on-kobalium`.

### Self-correction
- La entrada de `1.0.0-beta.6` decía que `.ig-story-canvas` se movía a
  `.storybook/preview-head.html`. La ruta correcta es
  `.storybook/storybook.css` (consumido como `className` desde
  `.storybook/preview.tsx`). El `preview-head.html` no se tocó en
  `beta.6` — sigue como en `beta.5` con la inyección de
  `data-theme="dark"`.

## [1.0.0-beta.7] — 2026-05-03

### Renamed (BREAKING — token rename + hue reassignment)
- **`cyaneus` → `kobalium`** y **reasignación de hue de cyan H≈214° a
  cobalt blue H≈260°**. Razón: la separación perceptual ΔE OKLab entre
  `cyaneus` y `vitreus` (brand teal) era marginal (≈0.054 en dark), lo
  que producía confusión visual cuando ambos cardinales aparecían
  contiguos. Con kobalium en H≈260° la separación pasa a ≈0.123 (cómoda).
  El nombre cambia porque "cyaneus" describía un cyan que ya no existe
  como color real; "kobalium" (latinización de cobalto) refleja el nuevo
  hue. Hex nuevos: `--ig-kobalium-lux: #082e6d`, `--ig-kobalium-nox: #b1ccf7`
  (ambos cumplen geometría dual L_lux≈0.32, L_nox≈0.84, ΔH≤10°, AAA contra
  los 5 fondos del tema).

  **Migración**:
  - Si tu código usa solo el alias `var(--ig-info)`, **no tocar nada** —
    el alias sigue funcionando y ahora apunta internamente a `--ig-kobalium`.
  - Si tu código referencia literalmente `--ig-cyaneus`, `--ig-cyaneus-lux`,
    `--ig-cyaneus-nox`, `--ig-cyaneus-alpha-{10,20,30,50,70}` o
    `--ig-text-on-cyaneus`, **renombrar a `--ig-kobalium*`** /
    `--ig-text-on-kobalium`.
  - Re-baseline de Chromatic obligatorio: el cambio de hex altera todas
    las stories que usan info/cyaneus en cualquier forma.

### Added
- **Check 3 (warning) en `scripts/check-component-contrast.mjs`**:
  separación perceptual ΔE OKLab ≥ 0.05 entre pares de cardinales de UI
  activa (los 6 cardinales menos `cinis`, que es texto del cuerpo). Útil
  para detectar cuándo un cardinal nuevo entra en zona de confusión con
  uno existente. **No falla CI** — solo imprime aviso. Razón de no
  promocionar a error en esta beta: hay pares preexistentes (p.ej.
  `vitreus↔laurus` en light, ΔE≈0.054) que rozan el umbral; auditarlos
  con cabeza fría requiere su propio commit.

### Changed
- Doc cabecera de `igoded-tokens.css`, `SKILL.md`, `Introduction.mdx`,
  `Variants.mdx`, `Palette.stories.tsx`: actualizada la descripción de
  kobalium (cobalto, H≈260°) y la migration note desde cyaneus.

## [1.0.0-beta.6] — 2026-05-03

### Changed (BREAKING — visual)
- **`reset.css` ya no estiliza `<button>` con la marca**. Hasta beta.4
  el reset aplicaba `background: var(--ig-vitreus); color: var(--ig-text-on-vitreus)`
  a todo `<button>` sin clase. Desde beta.5 los `<button>` que importas
  con `reset.css` salen `background: transparent; color: inherit;
  border: 0; padding: 0; cursor: pointer;`. Si tu app dependía de que
  cualquier `<button>` nativo apareciese con look brand "gratis", ahora
  los verás transparentes sobre el fondo de su contenedor. Migración:
  añade la clase `.ig-button` (o variante `.ig-button-primary`,
  `.ig-button-secondary`…) a esos `<button>`. Razón del cambio: evitar
  combinaciones bg/color heredadas que rompían contraste cuando un
  wrapper aplicaba sus propios colores (caso real: SidebarItem con
  texto `cinis` sobre `<button>` con bg vitreus → ratio 1.06).

### Documentation
- `igoded-components.css` cabecera: `info → axis` corregido a
  `info → cyaneus`.
- `igoded-tokens.css` "CUÁNDO USAR": `info` quitado de la línea de Axis
  y añadido a una línea propia para Cyaneus.
- `SKILL.md` y `README.md`: documentado el scope real de
  `npm run test:contrast` (qué cubre y qué no).

### Added
- Bloque `@media (forced-colors: active)` quirúrgico en
  `igoded-components.css` para estados `*-active`/`*-selected` (Tabs,
  Pagination, Stepper, Chip, Sidebar, Navbar) → `Highlight`/`HighlightText`,
  e inputs (`.ig-input`, `.ig-native-select`, `.ig-textarea`) → `Field`/`FieldText`.
  Complementa el mapeo semántico de `igoded-tokens.css` sin duplicarlo.
- Wrapper canvas de Storybook movido de inline-style a clase
  `.ig-story-canvas` en `.storybook/preview-head.html`.

## [1.0.0-beta.5] — 2026-05-03

### Changed (BREAKING)
- **Rediseño total de la paleta cardinal — geometría OKLCH uniforme**.
  Los 14 hex de los pares `{cardinal}-{lux,nox}` (vitreus, axis, cinis,
  rutilus, laurus, malum, cyaneus) cambian para cumplir
  `L_lux ≈ 0.32 ± 0.04`, `L_nox ≈ 0.84 ± 0.04`, `ΔH OKLCH ≤ 10°` entre
  lux/nox del mismo cardinal y AAA frente a los 5 fondos del tema.
  Diferencia visible más fuerte: `vitreus-nox` pasa de teal pastel
  `#5eded5` a cyan eléctrico `#30e6e6`; `laurus-nox` a verde brillante
  `#5eeb82`; `axis-lux` a violeta `#411271`. Resto: cambios sutiles.
  `--ig-fundus-{lux,nox}` se mantienen.
- **`--ig-bg-{surface,sunken,elevated,muted}` derivados de `fundus`**.
  Ahora se generan vía `color-mix(in oklch, var(--ig-fundus-{lux,nox}), …)`.
  Si cambias `fundus`, todo el tema acompaña automáticamente. Output
  visual ±1 punto del previo.
- **`engines.node`**: `>=20` → `>=22`. Node 20 (Iron) llegó a EOL el
  2026-04-30 y ya no recibe parches de seguridad. El VPS de despliegue
  (Debian 13) corre Node 22.22 LTS (Jod), que pasa a ser el floor
  soportado oficialmente.

### Fixed (a11y / contraste)
- 32 violaciones WCAG AA por texto `--ig-fundus-lux` hardcoded sobre
  fondos cardinales adaptativos en Badge (×6), Button outline:hover (×6),
  Tabs Pills (×6), Pagination active (×1), Stepper dot active+complete
  (×2) y Chip selected (×2). Ahora todos usan `--ig-text-on-{role}`,
  que invierte automáticamente entre claro/oscuro según el tema.
- **Reset CSS de `<button>`**: ya no fuerza `background: vitreus +
  color: text-on-vitreus`. Pasa a `transparent + inherit` para que
  cualquier wrapper (SidebarItem, otros) pueda aplicar sus colores sin
  riesgo de mezcla incoherente (texto cinis sobre fondo vitreus =
  ratio 1.06 que el runner cazó tras el fix de Bloque 1).
- **Runner storybook+axe local**: deja de ser ciego al modo dark.
  Antes, `useEffect` del theme decorator aplicaba `data-theme="dark"`
  POST-paint y chromium headless evaluaba en light (vía
  `prefers-color-scheme: light`), donde no había violaciones. Fix
  con `.storybook/preview-head.html` que inyecta `data-theme="dark"`
  antes del primer paint del iframe.
- **Token huérfano**: eliminado `--ig-text-on-cinis` (cinis nunca se
  usa como background, solo como color de texto-body).
- **`--ig-text-muted` en light**: ajustado a `#5e5667` (ratio 5.06 sobre
  el nuevo `bg-muted`). Antes daba 4.45 (< 4.5 AA).

### Added
- **`scripts/check-component-contrast.mjs`** como guardrail CI: parsea
  `igoded-components.css` con postcss y valida (a) WCAG ≥ 4.5 en cada
  par bg/color resuelto en ambos temas y (b) geometría OKLCH dual
  (ΔH ≤ 10°, L_lux/nox y suma dentro de banda). Conectado a
  `npm run test:contrast` y `npm run verify`.
- Story `Fundamentos/Paleta` (visualización viva de los 7 cardinales
  con hex, OKLCH (L,C,H) y ratios contra `fundus`).
- `:root { color-scheme: dark light }` + por tema, para que los
  scrollbars y form-controls del UA sigan el tema activo.
- Bloque `@media (forced-colors: active)` que mapea los semánticos
  críticos a system-color keywords (CanvasText, Canvas, LinkText,
  GrayText) para Windows High Contrast Mode.
- Token `--ig-theme-transition` con override en
  `@media (prefers-reduced-motion: reduce)`.
- Cabecera explícita en `igoded-tokens.css` documentando los 3 tiers
  de tokens (primitivos / semánticos / escalas universales) y los
  guardrails de CI.
- `SKILL.md` con las reglas inviolables del DS (geometría dual, uso de
  `text-on-*`, prohibición de `fundus-*` directo, separación
  info/secondary, escala neutral universal).

## [1.0.0-beta.4] — 2026-05-02

Última pasada de pulido pre-`1.0.0`. Cierra los hallazgos de la auditoría
externa sobre beta.3 + endurecimiento adicional (size budgets, dev-warnings,
config split lib vs dev/storybook, registry de Tabs robusto frente a
defaultValue inválido).

### Fixed (a11y / regression / robustness)
- **Rating**: `value` o `defaultValue` fuera de `[0, max]` se clampa
  silenciosamente. `value=10 max=5` antes dejaba todos los radios con
  `tabIndex=-1` (tablist sin tab stop accesible). Ahora va al tope. `max`
  no entero se redondea hacia abajo, mínimo 1.
- **Tabs `defaultValue` inválido**: si el value pasado no matchea ningún
  `<Tab>` montado, fallback al primero registrado tras un useEffect
  post-mount (no durante el registro tab-a-tab — eso producía un falso
  positivo cuando los Tabs se montaban en orden alfabético). En modo
  controlled NO se auto-corrige; solo console.warn dev-only.
- **Tab.tsx pre-register con `useLayoutEffect`** (en cliente; SSR cae a
  noop): el primer paint visible ya tiene tab activo, sin flicker.
- **Slider**: `defaultValue` array (legalmente permitido por
  `InputHTMLAttributes` aunque `<input type="range">` no lo soporta) ya no
  se reenvía al DOM como `[object Array]`. Filtramos a number/string
  válidos.
- **Modal**: el effect de sincronización `open` ahora resetea
  `closingFromSyncRef` en su cleanup. No hay leak real (state muere con
  unmount), pero queda explícitamente correcto frente a re-mounts en
  desmontaje rápido (navegación SPA durante animación de cierre).
- **Reset.css `<button>` color**: usaba `--ig-fundus-lux` fijo que daba
  contraste bajo en dark (texto casi blanco sobre teal claro). Ahora usa
  `--ig-text-on-vitreus` adaptativo. Se aplicó en beta.3 pero faltaba
  validación AA en dark — verificada ahora con axe.

### Added
- **`vite.lib.config.ts` separado** del `vite.config.ts` general. El
  build de librería (`npm run build`) usa explícitamente esta config con
  `dts` plugin + `copyDesignSystemStyles`. Más robusto que el guard env
  `STORYBOOK !== "true"` de beta.3 (Storybook ya nunca puede contaminar
  el build de librería, independientemente de qué env vars setee).
- **`size-limit` en CI** con budgets por archivo:
  - `dist/index.{js,cjs}` → ≤ 15 KB gzipped (real: ~10.7 KB ESM)
  - `dist/styles/igoded-design.css` → ≤ 5 KB (real: 1 KB, es solo @import)
  - `dist/styles/igoded-tokens.css` → ≤ 25 KB (real: 22 KB)
  - `dist/styles/igoded-components.css` → ≤ 75 KB (real: 67 KB)
  - `dist/styles/igoded-base.css` → ≤ 2 KB (real: 1.4 KB)
  - `dist/styles/igoded-reset.css` → ≤ 2 KB (real: 1.6 KB)
  - `dist/styles/igoded-fonts.css` → ≤ 1 KB (real: 0.9 KB)
  Script `npm run verify:size`. Forma parte de `npm run verify`.
- **Card**: dev-only `console.warn` si `interactive` + `onClick` está
  presente pero sin `role="button"`. Avisa una vez por instancia. La
  card sin role no activa por teclado, este caso suele ser un descuido.
- **`Fundamentos/Variantes` (nueva MDX)**: visualización del mapeo
  `variant` → cardinal con los 7 colores nuevos (incluye `cyaneus`).
  Documentación de override por consumer + ratios WCAG AA.
- **JSDoc `@example` en hooks públicos**: `useTheme`, `useToast`,
  `useTabs`, `useAccordion`, `useAccordionItem`, `useOptionsMenu`,
  `useSidebar`. Mejora autocompletado en LSP del consumer.
- **Test SSR-hydration ThemeSwitch**: `localStorage.theme="light"` gana
  al default `dark` y NO se sobreescribe en el primer effect.
- **`src/env.d.ts`**: declaración tipada de `import.meta.env.DEV/PROD`
  para que los warnings dev-only de Card/Tabs typechequen sin pisar el
  `vite-env.d.ts` (que está excluido del build para no exportar
  declaraciones de módulos `*.css`/`*.svg` al consumer).

### Changed (BREAKING — momento ideal pre-1.0)
- **`ariaLabel` prop → `aria-label` HTML estándar** en 9 componentes:
  `Pagination`, `Spinner`, `Stepper`, `Rating`, `Sidebar`, `SidebarNav`,
  `NavbarNav`, `Tabs.TabList`, `Breadcrumb`, `Progress`, `Avatar`,
  `Timeline`. Cada uno extrae `aria-label` del rest con fallback ES por
  defecto. Coherente con el resto del DS (ThemeSwitch ya usaba esto
  desde beta.3) y con la convención web.
  - **Migration**: rename en tu JSX `ariaLabel={...}` → `aria-label={...}`.
- **`docs.defaultName: "Documentación"` → `"Docs"`** (ya estaba en beta.3,
  reconfirmado: URLs ASCII, sin %C3%B3n).
- **README CSS imports actualizado**: 7 entradas → 8 entradas (incluye
  `fonts.css`); la versión del estado pasa de beta.2 a beta.4.
- **README script anti-flash de tema**: fallback `|| "light"` →
  `prefers-color-scheme: dark` con fallback `dark` (alineado con el
  branding dark-first del DS). Try/catch para entornos sin localStorage.
- **`tokens.css` comentarios**: "FUNDUS + 6 CARDINALES" → "FUNDUS + 7
  CARDINALES" + tabla de los 7 incluyendo `CYANEUS`. Mención obsoleta a
  `@font-face` en tokens.css eliminada (vive en fonts.css desde beta.3).
- **`package.json#keywords`**: quitado `"headless"` (engañoso, el DS es
  CSS-first opinionated). Añadidos `"design-tokens"`, `"css-first"`,
  `"themeable"`, `"dark-mode"`.
- **`vite.config.ts` simplificado**: ya no contiene `build.lib` ni `dts`
  (eso vive en `vite.lib.config.ts`). Se queda con plugins comunes
  (react, optimizeDeps) compartidos por playground dev y Storybook.

### Migration desde beta.3
1. **Si tu JSX usa la prop `ariaLabel`** en alguno de estos componentes,
   renombra a `aria-label`:
   ```diff
   - <Stepper ariaLabel="Checkout">
   + <Stepper aria-label="Checkout">
   - <Pagination ariaLabel="Paginación principal">
   + <Pagination aria-label="Paginación principal">
   - <TabList ariaLabel="Cuenta">
   + <TabList aria-label="Cuenta">
   ```
   La búsqueda+reemplazo es trivial: tu IDE te marcará los errores TS
   (la prop ya no existe en los tipos).
2. **Si tu app inyecta el script anti-flash de tema** del README,
   actualízalo al nuevo (system-aware + dark fallback) — el viejo
   pisaba la preferencia del usuario en sistemas dark-first.

### Coverage
- Statements 92.29% · Branches 86.44% · Functions 95.17% · Lines 95.11%
- 339 unit tests + 179 storybook (axe-a11y) = 518 tests verdes.

## [1.0.0-beta.3] — 2026-05-02

Pasada agresiva pre-`1.0.0`: a11y real, SSR-safe, naming/types fix y un
nuevo color cardinal para diferenciar `info` de `secondary`.

### Fixed (a11y / regression)
- **Input/NativeSelect/Textarea**: `aria-describedby` que el consumer pasara vía
  `{...rest}` se sobreescribía a `undefined` cuando no se pasaba la prop
  `describedBy`. La propia story `FormularioCompleto` estaba rota.
  Solucionado con un nuevo helper `mergeDescribedBy(native, prop)` que
  concatena ambos. +6 tests de regresión.
- **Rating**: añadido **roving tabindex + keyboard nav completo** (←/→/↑/↓,
  Home, End, Space, Enter) para cumplir el patrón WAI-ARIA APG de
  radiogroup. Antes solo respondía a click. +9 tests de regresión.
- **ToastProvider SSR**: ya no produce hydration mismatch. Antes el
  servidor renderizaba inline y el primer paint cliente ya pintaba portal.
  Ahora arranca inline (idéntico al server) y conmuta al portal en el
  primer `useEffect` post-mount.
- **OptionsMenu a11y**: el selector de navegación excluye también
  `[aria-disabled="true"]` (anchors no tienen `disabled` HTML); items
  aria-disabled bloquean activación por click y por Enter/Space; **button**
  menuitem ahora también tiene `tabIndex={-1}` (antes anchor sí lo tenía
  y button no, inconsistente).
- **Tabs sin `defaultValue`**: el tablist quedaba sin tab stop si el
  consumer no pasaba `value`/`defaultValue` (todos los tabs `tabIndex=-1`).
  Ahora un registry interno selecciona el primer `Tab` montado de forma
  automática.
- **Modal `onClose` doble disparo**: cuando el consumer hacía
  `setOpen(false)`, el effect llamaba `dialog.close()` que disparaba el
  evento `close` nativo y volvía a invocar `onClose`. Añadido flag
  `closingFromSyncRef` que distingue cierre user-driven de cierre por
  sincronización con la prop.
- **ThemeSwitch `aria-label`**: ahora se puede sobrescribir vía rest
  (i18n). Antes el hardcoded ganaba al rest por orden de spread.
- **Slider `defaultValue` string/array**: `defaultValue="60"` (string)
  dejaba el state interno en `0` mientras el `<input>` mostraba 60.
  Ahora normaliza a número finito; arrays se ignoran (no soportados por
  `<input type="range">`).

### Added
- **`igoded-fonts.css` (nuevo, opt-in)** — `@import` de Google Fonts
  (Electrolize/Saira/JetBrains Mono). **Antes vivía dentro de
  `tokens.css`**, lo que metía un request remoto en el bundle de
  cualquier consumer. Ahora `tokens.css` declara solo los `--ig-font-*`
  con fallback `system-ui`/`monospace`. Storybook lo importa
  explícitamente en `preview.tsx`. Expuesto como
  `reactigoded/styles/fonts.css`.
- **Color cardinal `cyaneus`** (cian-azul) — nuevo `--ig-cyaneus-{lux,nox}`
  + `--ig-text-on-cyaneus-{lux,nox}`. `--ig-info` ahora apunta a `cyaneus`
  en vez de a `axis` (que es violet/secondary). Antes `secondary` e `info`
  eran visualmente idénticos; ahora son colores distintos. Verificado
  WCAG AA en light y dark.
- **`mergeDescribedBy` helper** en `src/utils/`. Tests propios + integrados
  en Input/NativeSelect/Textarea.
- **Tabs `register` API** en `TabsContext` para auto-selección del primer
  Tab.
- **Modal `closingFromSyncRef`** flag interno.
- **`test:unit:ci` script** (vitest con `--isolate --pool=forks`) para CI
  estricto. El `test:unit` por defecto sigue con `isolate=false` por el
  workaround WSL.
- **4 stories interactivas con `play`**: `Input/TypeInteraction`,
  `NativeSelect/ChangeInteraction`, `Slider/KeyboardInteraction`,
  `Stepper/Interactivo` (ahora con play que verifica `aria-current`).

### Changed
- **`vite.config.ts`** ahora sólo activa el modo lib build cuando
  `command === "build" && mode === "production" && STORYBOOK !== "true"`.
  Antes `mode === "production"` solo, lo que disparaba `dts` plugin y
  `copyDesignSystemStyles` también durante `storybook build` (cada deploy
  de igoded.es).
- **`docs.defaultName: "Documentación"` → `"Docs"`**: el unicode `ó`
  generaba URLs `componentes-x--documentaci%C3%B3n` feas y problemáticas
  para search/SEO. Las páginas MDX de Foundations siguen en español.
- **Tema dark-first uniforme**: `useTheme` (ya estaba dark), `ThemeSwitch`
  (era light) y Storybook `withThemeByDataAttribute` (era light) ahora
  todos default `"dark"`. Coherente con el branding.
- **Card type assertion**: `onClick?.(event as unknown as MouseEvent)`
  desde el handler de Enter/Space sustituido por `event.currentTarget.click()`,
  que dispara un MouseEvent auténtico.
- **Alert** `style={{flex:1, minWidth:0}}` inline → clase
  `.ig-alert-content` publicada en `components.css`.
- **Card story `Interactiva`** quita `ig-story-clickable` (la clase
  `.ig-card-interactive` ya implica `cursor: pointer`, y la helper de
  storybook.css confundía a consumers que copiaran el código).
- **`eslint.config.js`** comentario `postinstall` → `prepare` (coincide
  con el script real de `package.json`).
- **README** métricas obsoletas (~285/~175) → texto sin números fijos.

### Migration
- Si confiabas en el `@import` de Google Fonts dentro de `design.css` /
  `tokens.css`, ahora también necesitas:
  ```ts
  import "reactigoded/styles/fonts.css";
  ```
  …o self-host con `next/font`/`@fontsource/*` y override de los
  `--ig-font-*`.
- **Cambio visual: `info` ahora es CYAN, no violet.** Si tu app usa
  `<Toast variant="info">`, `<Alert variant="info">`, `<Badge variant="info">`,
  `<Card variant="info">`, `.ig-btn-info`, `.ig-bg-info`, etc., verás un
  color cian-azul (`--ig-cyaneus`) en vez del violet (`--ig-axis`) de antes.
  La razón: en beta.0–beta.2, `secondary` e `info` apuntaban ambos a `axis`
  y eran visualmente idénticos. Ahora `info` tiene su propio cardinal
  `cyaneus` (WCAG AA verificado en light + dark). Si necesitas el aspecto
  anterior, sobreescribe `--ig-info: var(--ig-axis)` en tu `:root`.
- Si usabas `<Toast variant="default">` en el primitivo (no lo deberías
  desde beta.1, ya estaba renombrado a `neutral`), nada cambia aquí.
- Si `defaultValue` de Slider venía como string, antes el value visible no
  cuadraba con el internal — ahora cuadra. Si dependías del bug, comprueba.

## [1.0.0-beta.2] — 2026-05-02

Refactor de la arquitectura CSS y pulido completo del catálogo Storybook.

### Added
- **`igoded-base.css` (nuevo, ~3 KB)** — globales mínimos del DS:
  `box-sizing` universal, `html` (scroll-behavior, scrollbar-gutter,
  accent-color, caret-color), scrollbar tematizada (`::-webkit-scrollbar*`),
  `::selection`, `@media (prefers-reduced-motion: reduce)`,
  `(prefers-contrast: more)`, `(forced-colors: active)`. Standalone, depende
  solo de tokens. Expuesto como `reactigoded/styles/base.css`.
- **`igoded-components.css` (nuevo, ~270 KB)** — utilities + componentes
  (clases `.ig-*`). Sin selectores globales. Depende de tokens + base.
  Expuesto como `reactigoded/styles/components.css`.
- `.storybook/manager.ts` no era nuevo; sí lo es **`managerHead`** en
  `main.ts`: meta description, og:title/description/url/type, theme-color,
  canonical, twitter:card, y un MutationObserver que reescribe
  `<title>` `"… ⋅ Storybook"` → `"… · Igoded Design System"` en cada
  navegación. Sin polling.
- `docs.defaultName: "Documentación"` (era `"Docs"`).
- Helpers en `.storybook/storybook.css`: `.ig-story-card-{sm,md,lg}`,
  `.ig-story-clickable`, `.ig-story-min-h-{sm,md,lg}`,
  `.ig-foundation-{grid,swatch,token-row,contrast,typo}` para los MDX.
- README: tabla detallada de globales que aplica `base.css`, escenarios
  de import por caso de uso (5 filas).

### Changed
- **`igoded-design.css` ahora es solo un meta-importer** que hace
  `@import` de `tokens.css` + `base.css` + `components.css`. Backward
  compat: un consumer que importa `design.css` recibe lo mismo que antes.
- **`igoded-tokens.css` es ahora 100% variables CSS**: el
  `*, *::before, *::after { box-sizing: border-box }` se movió a
  `base.css`. Tokens.css ya no tiene ningún selector global.
- **Stories renombradas (ES uniforme)**:
  - `Switch.Toggle` → `InteracciónToggle` (no era prop literal).
  - `Accordion.Controlled` / `Sidebar.Controlled` /
    `ThemeSwitch.Controlled` → `Controlado` (consistencia con
    `Switch.Controlado` y `Rating.Controlado`).
- **Card stories**: 4 inline `style={{ maxWidth, cursor }}` → clases
  helper `.ig-story-card-md`, `.ig-story-card-lg`, `.ig-story-clickable`.
- **MDX foundations** (`Spacing.mdx`, `Contrast.mdx`, `DesignTokens.mdx`)
  migrados de inline styles a clases `.ig-foundation-*`. Markup más
  limpio y consistente entre páginas.
- **`igoded-design.css` cabecera reescrita**: las ~190 líneas de índice
  legacy con números de línea desactualizados ("RESET BASE OPCIONAL...215"
  apuntaban a líneas que ya no existen) sustituidas por bloque conciso
  que documenta la arquitectura modular real.

### Migración (sin breaking)
- `import "reactigoded/styles/design.css"` sigue funcionando igual que en
  beta.1. Internamente ahora `@import`a 3 archivos en vez de 2.
- Si importabas `tokens.css` esperando el `box-sizing` global, ahora
  importa `base.css` también (`tokens.css` + `base.css` reproduce el
  comportamiento anterior).

## [1.0.0-beta.1] — 2026-05-02

Pasada de pulido orientada a percepción del catálogo Storybook + saneamiento
de la API pública antes del `1.0.0`.

### Added
- `igoded-tokens.css` (nuevo, ~98 KB) — solo variables `--ig-*`, keyframes y
  `@font-face`, sin clases de componentes. Útil para consumers que construyen
  su propia capa de componentes sobre los tokens del DS.
  Expuesto como `reactigoded/styles/tokens.css`.
- `igoded-reset.css` (nuevo, ~5 KB) — estilos por defecto para HTML nativo
  (h1-h6, p, a, button, input, table…). **Opt-in**, no se importa
  automáticamente con `design.css`. Expuesto como
  `reactigoded/styles/reset.css`.
- `Button.appearance="link"` — quinta apariencia (aplica `ig-btn-link`,
  ignora variant).
- `Card.appearance="outline"|"filled"` — sustituye al flag `filled` (ver
  Changed).
- Card activación Enter/Space automática cuando `interactive` +
  `role="button"` + `onClick`. Encadenable con `onKeyDown` del consumer
  (preventDefault cancela). +6 tests.
- `.storybook/manager.ts` con branding Igoded (createTheme dark,
  Vitreus/Axis colors, brandTitle "Igoded Design System", fonts Saira +
  JetBrains Mono).
- `.storybook/storybook.css` con clases helper `ig-story-{stack,row,grid,
  frame,form,shell,label}` para layouts de stories. NO se publica al paquete.
- Foundations docs MDX: `Spacing.mdx` (visualización de los 25 tokens
  `--ig-space-*`, equivalencias Tailwind, guidance) y `Contrast.mdx`
  (9 pares texto+fondo verificados WCAG AA + garantías a11y de CI).

### Changed
- **CSS reset extraído** de `igoded-design.css` a `igoded-reset.css` opt-in.
  En `design.css` queda solo `*, *::before, *::after { box-sizing: border-box }`
  (necesario para el sizing de los componentes). Eliminado el comentario
  legacy "ESTÁ COMENTADO A PROPÓSITO" que mentía sobre el estado del reset.
- **CSS modular split**: `igoded-design.css` ahora `@import`a
  `igoded-tokens.css` internamente. Self-containment preservado (consumer
  que importa solo `design.css` recibe lo mismo que antes).
- **Storybook preview**: eliminado wrapper global con padding/100vh que
  rompía `layout: "fullscreen"` en Navbar/Sidebar. Eliminado import de
  `state.css` (7.1 MB innecesarios en HMR). Backgrounds reactivados con
  4 valores tokenizados (base/surface/muted/sunken).
- **Stories en español uniforme**: 28 archivos renombrados
  `Default→PorDefecto`, `Variants→Variantes`, `Sizes→Tamaños`. Otros nombres
  ya en ES (`ConImagen`, `Compuesta`, `Interactiva`, etc.) o nombres
  técnicos propios (`Pills`, `Vertical`, `KeepMounted`, `BackdropBlur`)
  intactos.
- **External assets fuera del catálogo**: pravatar/placehold.co reemplazados
  por SVG data URIs inline; 11 emojis de Sidebar reemplazados por SVG inline
  feather-style (consistencia visual entre SO/navegadores).
- **Storybook propFilter** excluye HTML attributes heredados
  (HTMLAttributes, AriaAttributes, DOMAttributes,
  {Button,Input,Textarea,NativeSelect,Anchor}HTMLAttributes) — Controls panel
  muestra solo props del propio package.
- **Glass Navbar story**: gradiente Tailwind genérico
  (#4f46e5/#ec4899/#f59e0b) → gradientes con tokens
  `--ig-vitreus-alpha-*` + `--ig-axis-alpha-*` sobre `--ig-bg-base`.
- **~40 inline styles repetidos** en stories migrados a clases
  `.ig-story-*`. Los inline styles component-internal (sizing de Card,
  padding de inputs internos, márgenes decorativos) se conservan.
- Comentario WCAG en `igoded-design.css:437` corregido AAA → AA (coincide
  con keyword `wcag-aa` y los memos reales de tokens).

### Breaking
- `Button.variant="outline"|"ghost"|"link"` → migrar a
  `Button.appearance="outline"|"ghost"|"link"`. `ButtonVariant` se reduce a
  los 6 colores semánticos. Razón: dos ejes ortogonales
  (color × estilo visual) en vez de mezclar 9 valores en uno.
- `Card.filled` (boolean flag) → migrar a `Card.appearance="filled"`. El
  comportamiento default (`appearance="outline"`) es idéntico.
- `Toast.variant="default"` → renombrado a `"neutral"` por consistencia con
  Alert. Comportamiento idéntico (no añade clase de variant).
- Estilos para HTML nativo (`<h1>`, `<p>`, `<a>`, `<table>`…) ya **no se
  cargan** desde `reactigoded/styles/design.css`. Si los necesitas, importa
  también `reactigoded/styles/reset.css`.

## [1.0.0-beta.0] — 2026-05-01

Cambios desde la migración inicial JSX→TSX. Agrupa el trabajo de las 6
auditorías profundas previas a `1.0.0`.

### Added
- 32 componentes React 19 + TypeScript estricto, con tests unit
  (happy-dom) + Storybook tests (Chromium real + axe-a11y) + 16 stories
  con `play` (interaction tests).
- Compound components: `Accordion`, `Card`, `OptionsMenu`, `Input`, `Modal`,
  `Navbar`, `Sidebar`, `Stepper`, `Table`, `Tabs`, `Timeline`, `Toast`.
- Hooks públicos: `useTheme`, `useToast`, `useAccordion`,
  `useAccordionItem`, `useOptionsMenu`, `useSidebar`, `useTabs`.
- API controlled+uncontrolled en `Accordion`, `Alert`, `OptionsMenu`,
  `Sidebar`, `Slider`, `Switch`, `Tabs`, `ThemeSwitch`, `Rating`.
- `Modal.loading` (aplica `ig-dialog-loading` + `aria-busy`).
- `Badge.dot` (modo punto sin texto, con `role="img"` automático).
- `Button.appearance="solid"|"outline"|"ghost"` combinable con variant
  color (12 clases CSS antes huérfanas ahora expuestas).
- `Input/NativeSelect/Textarea.describedBy` (string|string[]) — auto-`aria-describedby`.
- `Slider.onValueChange(v:number)` — alternativa al `onChange` nativo.
- `Slider aria-valuetext` automático cuando hay `formatValue`.
- `Modal.aria-labelledby` automático vía `ModalContext`+`ModalHeader`.
- `Switch role="switch"` + `aria-checked` (refactor desde checkbox plano).
- `Tooltip.aria-describedby` concatena con el del child existente.
- `BreadcrumbItem` discriminated union por `current`.
- `Step.aria-current` en el span del círculo (no en el div wrapper).
- `Textarea.auto` con `field-sizing: content` (Chrome/Edge 123+,
  Safari 17.4+; Firefox cae al `rows` por defecto).
- `browserslist` declarado en package.json.
- Stories `play` (interaction) en 16 componentes interactivos.
- Tests "fuera de provider" para los 5 hooks de context.
- Tests de cleanup en unmount: OptionsMenu limpia listeners globales,
  ToastProvider limpia timers.
- Tests de transición controlled↔uncontrolled (warning de React).
- `scripts/strip-orphan-css.mjs` — limpia con postcss utilities
  pseudo-class del `state-css` que apuntan a tokens eliminados.

### Changed
- `Toast.closable` → `Toast.dismissible` (alineado con `Alert`).
- `Rating.onChange` → `Rating.onValueChange` (consistencia con `Tabs`,
  `Accordion`, `Slider`).
- `Spinner.label` / `Progress.label` / `Rating.label` → `ariaLabel`
  (estandarización a camelCase).
- `Stepper.active` ahora opcional + `defaultActive`.
- `Alert.open` ahora opcional + `defaultOpen` + `onOpenChange`.
- `dist/styles/index.css` ahora usa `@import` (no concatenación física —
  ahorra 7.85 MB en el unpacked).
- Publish sin sourcemaps de JS (`.js.map`/`.cjs.map`); `.d.ts.map` sí se
  publica.
- `tsconfig.json#exactOptionalPropertyTypes: true`.
- Sección CSS "78b. DIALOG" renombrada a "78. DIALOG / MODAL" (la 78
  legacy se eliminó).
- `Tabs`, `Sidebar`, `OptionsMenu`, `Modal`, `Accordion`, `ToastProvider`
  con `Provider value` memoizado (`useMemo`+`useCallback`).
- `OptionsMenu.setOpen` ahora `useCallback` con deps correctas (era stale
  closure cuando `onOpenChange` cambiaba entre renders).
- `Button.disabled || loading` (antes `??`, permitía que `disabled={false}`
  anulara `loading={true}`).
- `{...rest}` ahora se aplica ANTES de role/aria/tabIndex/disabled/hidden
  en todos los componentes, evitando que un consumer pueda sobreescribir
  atributos críticos accidentalmente.

### Removed
- `.ig-modal-*` (variante legacy con `<div>` — el componente React usa
  `<dialog>` nativo). 11 clases CSS + 7 tokens `--ig-modal-*` + 164
  utilities pseudo-class autogeneradas.
- `.ig-input-{brand,secondary,info,danger,warning}` (variantes color
  nunca expuestas en TS).
- `dist/test/setup.d.ts` del publish (Vitest setup, no público).
- `useState` muerto en `Stepper` (era presentational, no necesitaba
  estado interno).
- Cast `alt={alt ?? ""}` en `Avatar` (`alt` ya required en el tipo
  `AvatarImage`).

### Fixed
- 4 missings de barrel export: `useOptionsMenu`+`OptionsMenuContextValue`,
  `useTabs`+`TabsContextValue`, `SidebarContextValue`,
  `ToastContextValue`, `ModalContextValue`.
- Colisión de `Theme` (definido en dos sitios) — ahora única fuente en
  `hooks/useTheme.ts`.
- `Badge.outline-{variant}` y `Badge.pill` referenciaban CSS inexistente.
- `Spinner.size="xs"` referenciaba CSS inexistente.
- `TabPanel.tabIndex={isActive ? 0 : -1}` (antes siempre 0, panel oculto
  era focusable).
- Tooltip ya no sobreescribe `aria-describedby` del child existente.

### Métricas finales
- Pack tarball: 860 KB.
- 32 unit test files / 285 tests + 32 storybook test files / 175 tests.
- 0 TSX→CSS missings, 0 hooks/contexts sin barrel, 0 CSS huérfanas reales.
- Bundle ESM: 50 KB / gzip 11 KB para 74 componentes.
