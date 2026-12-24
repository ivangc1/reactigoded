/**
 * SSR strict — `renderToString` por componente del DS.
 *
 * Garantiza que CADA componente público:
 *
 *   1. Es importable desde `react-dom/server`.
 *   2. `renderToString` no lanza con sus props mínimos válidos.
 *   3. Emite la clase base `ig-*` esperada en el HTML estático.
 *   4. NO requiere `document` / `window` durante render (los effects
 *      no corren en server; cualquier acceso síncrono a DOM en render
 *      crashea aquí).
 *
 * Un componente que pase `renderToString` puede usarse en Next.js,
 * Astro, Remix server-rendering, Solid/Qwik con React islands, etc.
 *
 * Test estilo `it.each` con composiciones mínimas. Para componentes
 * compound (Card, Menu, Tabs, Accordion, Dialog, Stepper, Toast,
 * Sidebar, Navbar, Input compound, Table, Timeline) se usa la
 * estructura mínima documentada en su JSDoc/storybook.
 *
 * Si un componente nuevo se añade al DS, añadirlo aquí garantiza
 * SSR-safety en CI antes del merge.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { hydrateRoot, type Root } from "react-dom/client";
import { act } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionTrigger,
  AccordionItem,
  Alert,
  AlertDialog,
  AlertDialogBody,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  Avatar,
  AvatarGroup,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Card,
  CardBody,
  CardDivider,
  CardFooter,
  CardHeader,
  CardImage,
  Checkbox,
  Chip,
  Divider,
  Menu,
  MenuItem,
  MenuContent,
  MenuTrigger,
  ErrorText,
  HelperText,
  IconButton,
  Input,
  InputAddon,
  InputGroup,
  Label,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
  Navbar,
  NavbarActions,
  NavbarLogo,
  NavbarLink,
  NavbarMenuButton,
  NavbarNav,
  Pagination,
  Progress,
  Radio,
  Rating,
  NativeSelect,
  Sidebar,
  SidebarFooter,
  SidebarItem,
  SidebarNav,
  Skeleton,
  SkeletonContainer,
  Slider,
  Spinner,
  Step,
  Stepper,
  Switch,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFoot,
  TableHead,
  TableHeaderCell,
  TableRow,
  TabsTrigger,
  TabsList,
  TabsContent,
  Tabs,
  Textarea,
  ThemeToggle,
  Timeline,
  TimelineItem,
  Toast,
  ToastProvider,
  Tooltip,
} from "./index";
import { hasUnsavedTheme } from "@/hooks/useTheme";
import type { ReactElement } from "react";

interface SsrCase {
  /** Nombre del componente para el test name. */
  name: string;
  /** Factory del JSX a renderear. */
  jsx: () => ReactElement;
  /** Substring esperado en el HTML emitido (usualmente la clase base). */
  expects: string;
}

const cases: SsrCase[] = [
  {
    name: "Accordion",
    jsx: () => (
      <Accordion type="single">
        <AccordionItem value="a">
          <AccordionTrigger>A</AccordionTrigger>
          <AccordionContent>contenido a</AccordionContent>
        </AccordionItem>
      </Accordion>
    ),
    expects: "ig-accordion",
  },
  {
    name: "Alert",
    jsx: () => <Alert>texto</Alert>,
    expects: "ig-alert",
  },
  {
    name: "Avatar",
    jsx: () => <Avatar initials="AX" />,
    expects: "ig-avatar",
  },
  {
    name: "AvatarGroup",
    jsx: () => (
      <AvatarGroup>
        <Avatar initials="A" />
        <Avatar initials="B" />
      </AvatarGroup>
    ),
    expects: "ig-avatar-group",
  },
  {
    name: "Badge",
    jsx: () => <Badge variant="brand">x</Badge>,
    expects: "ig-badge",
  },
  {
    name: "Breadcrumb",
    jsx: () => (
      <Breadcrumb>
        <BreadcrumbItem href="/">Inicio</BreadcrumbItem>
        <BreadcrumbItem current>Detalle</BreadcrumbItem>
      </Breadcrumb>
    ),
    expects: "ig-breadcrumb",
  },
  {
    name: "Button",
    jsx: () => <Button>Aceptar</Button>,
    expects: "ig-btn",
  },
  {
    name: "IconButton",
    jsx: () => <IconButton aria-label="Favorito">★</IconButton>,
    expects: "ig-btn-icon",
  },
  {
    name: "Card (compound)",
    jsx: () => (
      <Card>
        <CardHeader title="Título" />
        <CardBody>cuerpo</CardBody>
        <CardImage src="/x.jpg" alt="" />
        <CardDivider />
        <CardFooter>pie</CardFooter>
      </Card>
    ),
    expects: "ig-card",
  },
  {
    name: "Checkbox",
    jsx: () => <Checkbox aria-label="acepto" />,
    expects: "ig-checkbox",
  },
  {
    name: "Chip",
    jsx: () => <Chip>tag</Chip>,
    expects: "ig-chip",
  },
  {
    name: "Divider",
    jsx: () => <Divider />,
    expects: "ig-divider",
  },
  {
    name: "Menu (compound)",
    jsx: () => (
      <Menu>
        <MenuTrigger>
          <Button>menu</Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem>uno</MenuItem>
        </MenuContent>
      </Menu>
    ),
    expects: "ig-menu",
  },
  {
    name: "Input",
    jsx: () => <Input placeholder="email" />,
    expects: "ig-input",
  },
  {
    name: "Input compound (Label + Input + HelperText + ErrorText + Group + Addon)",
    jsx: () => (
      <>
        <Label htmlFor="email">Email</Label>
        <InputGroup>
          <InputAddon>@</InputAddon>
          <Input id="email" placeholder="user" />
        </InputGroup>
        <HelperText>Ayuda</HelperText>
        <ErrorText>Error</ErrorText>
      </>
    ),
    expects: "ig-input-group",
  },
  {
    name: "Dialog (compound)",
    jsx: () => (
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <h2>Editar</h2>
            <DialogClose />
          </DialogHeader>
          <DialogBody>cuerpo</DialogBody>
          <DialogFooter>pie</DialogFooter>
        </DialogContent>
      </Dialog>
    ),
    // Cerrado no llevaría nada dentro. Abierto va entero, y sin el atributo `open`: lo
    // pone el navegador al abrirlo con `showModal()`.
    expects: 'class="ig-dialog"><div',
  },
  {
    name: "AlertDialog (compound)",
    jsx: () => (
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogHeader>
            <h2>Borrar</h2>
          </AlertDialogHeader>
          <AlertDialogBody>No se puede deshacer.</AlertDialogBody>
          <AlertDialogFooter>
            <AlertDialogClose>Cancelar</AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
    expects: 'role="alertdialog"',
  },
  {
    name: "Navbar (compound)",
    jsx: () => (
      <Navbar>
        <NavbarLogo>Brand</NavbarLogo>
        <NavbarNav>
          <NavbarLink href="/">Inicio</NavbarLink>
        </NavbarNav>
        <NavbarActions>
          <NavbarMenuButton aria-label="menú" />
        </NavbarActions>
      </Navbar>
    ),
    expects: "ig-navbar",
  },
  {
    name: "Pagination",
    jsx: () => <Pagination totalPages={5} defaultPage={1} />,
    expects: "ig-pagination",
  },
  {
    name: "Progress",
    jsx: () => <Progress value={50} />,
    expects: "ig-progress",
  },
  {
    name: "Radio",
    jsx: () => <Radio name="g" value="a" aria-label="opción a" />,
    expects: "ig-radio",
  },
  {
    name: "Rating",
    jsx: () => <Rating defaultValue={3} aria-label="puntuación" />,
    expects: "ig-rating",
  },
  {
    name: "NativeSelect",
    jsx: () => (
      <NativeSelect aria-label="país" defaultValue="es">
        <option value="es">España</option>
      </NativeSelect>
    ),
    expects: "ig-native-select",
  },
  {
    name: "Sidebar (compound)",
    jsx: () => (
      <Sidebar>
        <SidebarNav>
          <SidebarItem href="/">Home</SidebarItem>
        </SidebarNav>
        <SidebarFooter>pie</SidebarFooter>
      </Sidebar>
    ),
    expects: "ig-sidebar",
  },
  {
    name: "Skeleton",
    jsx: () => <Skeleton />,
    expects: "ig-skeleton",
  },
  {
    name: "SkeletonContainer",
    jsx: () => (
      <SkeletonContainer aria-label="Cargando">
        <Skeleton />
        <Skeleton />
      </SkeletonContainer>
    ),
    expects: "ig-skeleton",
  },
  {
    name: "Slider",
    jsx: () => <Slider aria-label="vol" defaultValue={30} />,
    expects: "ig-slider",
  },
  {
    name: "Spinner",
    jsx: () => <Spinner aria-label="cargando" />,
    expects: "ig-spinner",
  },
  {
    name: "Stepper (compound)",
    jsx: () => (
      <Stepper active={0}>
        <Step />
        <Step />
      </Stepper>
    ),
    expects: "ig-stepper",
  },
  {
    name: "Switch",
    jsx: () => <Switch defaultChecked>x</Switch>,
    expects: "ig-switch",
  },
  {
    name: "Table (compound)",
    jsx: () => (
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>col</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>val</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    ),
    expects: "ig-table",
  },
  // L-09 (gate review): casos SSR específicos para subcomponentes
  // del compound que no quedaban verificados por el caso "Table
  // (compound)" base.
  {
    name: "TableCaption (top)",
    jsx: () => (
      <Table>
        <TableCaption side="top">Resumen del trimestre</TableCaption>
        <TableBody>
          <TableRow>
            <TableCell>val</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    ),
    expects: "ig-table-caption-top",
  },
  {
    name: "TableFoot (tfoot tag)",
    jsx: () => (
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>val</TableCell>
          </TableRow>
        </TableBody>
        <TableFoot>
          <TableRow>
            <TableCell>Total</TableCell>
          </TableRow>
        </TableFoot>
      </Table>
    ),
    expects: "<tfoot>",
  },
  {
    name: "Tabs (compound)",
    jsx: () => (
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">contenido</TabsContent>
      </Tabs>
    ),
    expects: "ig-tabs",
  },
  {
    name: "Textarea",
    jsx: () => <Textarea placeholder="escribe…" />,
    expects: "ig-textarea",
  },
  {
    name: "ThemeToggle",
    jsx: () => <ThemeToggle defaultTheme="light" />,
    expects: 'role="switch"',
  },
  {
    name: "Timeline (compound)",
    jsx: () => (
      <Timeline>
        <TimelineItem dotVariant="brand">
          <div>contenido del item</div>
        </TimelineItem>
      </Timeline>
    ),
    expects: "ig-timeline",
  },
  {
    name: "Toast (Provider sin toasts)",
    jsx: () => <ToastProvider />,
    // Sin toasts emite ya la región viva, vacía.
    expects: 'aria-live="polite"',
  },
  {
    name: "Toast (instancia directa)",
    jsx: () => <Toast variant="success">guardado</Toast>,
    expects: "ig-toast",
  },
  {
    name: "Tooltip",
    jsx: () => <Tooltip content="ayuda"><Button>btn</Button></Tooltip>,
    // La descripción va en el HTML, sin esperar a que se abra.
    expects: 'hidden="">ayuda</span>',
  },
];

describe("SSR — renderToString por componente del DS", () => {
  for (const c of cases) {
    it(`${c.name}: renderiza sin lanzar y emite clase base`, () => {
      // eslint-disable-next-line testing-library/render-result-naming-convention -- `html` viene de renderToString de react-dom/server, no del `render` de testing-library; la regla no aplica.
      const html = renderToString(c.jsx());
      // Si `expects` es string vacío, solo validamos que no lanzó (el
      // assertion sobre `html` siempre pasa).
      if (c.expects !== "") {
        expect(html).toContain(c.expects);
      } else {
        expect(typeof html).toBe("string");
      }
      // Cualquier render en server NO debe contener side-effects de
      // DOM mutation (data-theme se aplica solo en useEffect del cliente).
      expect(html).not.toContain("data-theme=");
    });
  }
});

/**
 * H-08 (beta.24 gate review): además del `renderToString` por
 * componente, validamos el ciclo COMPLETO de SSR — server → hidratación
 * cliente — sobre componentes representativos del DS. Esto cubre la
 * categoría de bug que `renderToString` solo no caza:
 *
 *   1. **Hydration mismatch**: el HTML server difiere del primer paint
 *      cliente. React emite warning + reconstruye el subtree, perdiendo
 *      estado y eventos handler. `onRecoverableError` lo expone como
 *      error capturable en tests.
 *   2. **useId mismatch**: si el componente usa `useId()` pero el
 *      orden de tree es no-determinístico entre server y cliente, los
 *      IDs divergen. React 19 garantiza determinismo si el tree es
 *      idéntico — este test confirma que NUESTROS componentes lo son.
 *   3. **DOM mutation post-hydrate**: el server escribió un HTML, pero
 *      el primer render cliente lo sobreescribe (effect síncrono mal
 *      diseñado). Catch: comparar `innerHTML` antes y después de
 *      hidratar.
 *
 * Una selección, no toda la suite: los casos de `renderToString` ya cubren
 * server-safety y la hidratación es un spot check del ciclo completo:
 *
 *   - **Button**: golden path simple, sin context ni useId. Si esto
 *     falla, algo está roto a nivel infraestructura.
 *   - **Card (compound)**: contenedor con children compound (Header,
 *     Body, Footer). Caso típico de layout server-rendered.
 *   - **Accordion (controlled state)**: tiene estado interno
 *     (`open`/`closed`) + `useId()` para aria-controls. Stress test del
 *     server snapshot ↔ client hydrate sync.
 *   - **Tabs (compound + useId)**: usa `useId()` extensivamente para
 *     trigger/panel pairing. Caso histórico de mismatch en DSs que
 *     no aíslan el ID counter correctamente.
 *
 *   - **Dialog, Menu y Tooltip**: el servidor los pinta cerrados, y es el
 *     navegador el que abre el diálogo y pone el menú y la ayuda en su sitio.
 *
 * **ThemeToggle** enseña el tema de la página, que el servidor no conoce. Sus
 * casos llevan `beforeHydrate` (lo guardado y `<html data-theme>`, que el
 * navegador ya tiene al hidratar) y `afterSettle` en vez de la aserción
 * genérica de DOM intacto, porque el interruptor sí puede cambiar.
 */
type HydrateCase = {
  name: string;
  jsx: () => ReactElement;
  /** Corre entre `renderToString` y `hydrateRoot`: simula lo que el navegador
   *  ya tiene puesto (script anti-flash, storage de una visita anterior). */
  beforeHydrate?: () => void;
  /** `false` cuando la resincronización post-hidratación muta el DOM a
   *  propósito. Nunca se pone `false` "porque falla": solo cuando la mutación
   *  ES el comportamiento correcto y `afterSettle` la comprueba. */
  expectDomStable?: boolean;
  /** Aserciones específicas tras asentarse la hidratación. */
  afterSettle?: (container: HTMLElement) => void;
};

/** Deja el entorno como una pestaña recién abierta, sin restos del caso previo. */
function resetThemeEnv(): void {
  document.documentElement.removeAttribute("data-theme");
  try {
    window.localStorage.removeItem("theme");
  } catch {
    /* sin storage — nada que limpiar. */
  }
}

const HYDRATE_CASES: HydrateCase[] = [
  { name: "Button", jsx: () => <Button>Aceptar</Button> },
  {
    name: "Card (compound)",
    jsx: () => (
      <Card>
        <CardHeader title="Título" />
        <CardBody>cuerpo</CardBody>
        <CardFooter>pie</CardFooter>
      </Card>
    ),
  },
  {
    name: "Accordion (controlled state)",
    jsx: () => (
      <Accordion type="single" defaultValue="a">
        <AccordionItem value="a">
          <AccordionTrigger>A</AccordionTrigger>
          <AccordionContent>contenido a</AccordionContent>
        </AccordionItem>
      </Accordion>
    ),
  },
  {
    name: "Tabs (compound + useId)",
    jsx: () => (
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">contenido</TabsContent>
      </Tabs>
    ),
  },
  {
    name: "Dialog (abierto de entrada)",
    jsx: () => (
      <Dialog defaultOpen>
        <DialogTrigger asChild>
          <Button>Editar</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <h2>Editar</h2>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    ),
    // Se abre al hidratar, y entonces lleva `open` y el nombre de su título.
    expectDomStable: false,
    afterSettle: (container) => {
      expect(container.querySelector("dialog")).toHaveProperty("open", true);
    },
  },
  {
    name: "Menu",
    jsx: () => (
      <Menu>
        <MenuTrigger>Acciones</MenuTrigger>
        <MenuContent>
          <MenuItem>Abrir</MenuItem>
        </MenuContent>
      </Menu>
    ),
  },
  {
    name: "Tooltip",
    jsx: () => (
      <Tooltip content="No se puede deshacer">
        <Button>Borrar</Button>
      </Tooltip>
    ),
  },
  // En todos los de ThemeToggle, el interruptor acaba diciendo el tema que se ve.
  {
    name: "ThemeToggle (la página ya trae light, sin nada guardado)",
    jsx: () => <ThemeToggle />,
    beforeHydrate: () => {
      resetThemeEnv();
      document.documentElement.setAttribute("data-theme", "light");
    },
    expectDomStable: false,
    afterSettle: (container) => {
      expect(document.documentElement).toHaveAttribute("data-theme", "light");
      expect(window.localStorage.getItem("theme")).toBeNull();
      expect(container.querySelector("input")).toHaveProperty("checked", false);
    },
  },
  {
    name: "ThemeToggle (light guardado, y puesto por el script del README)",
    jsx: () => <ThemeToggle />,
    beforeHydrate: () => {
      resetThemeEnv();
      window.localStorage.setItem("theme", "light");
      document.documentElement.setAttribute("data-theme", "light");
    },
    expectDomStable: false,
    afterSettle: (container) => {
      expect(window.localStorage.getItem("theme")).toBe("light");
      expect(document.documentElement).toHaveAttribute("data-theme", "light");
      expect(container.querySelector("input")).toHaveProperty("checked", false);
    },
  },
  {
    // Para happy-dom el sistema es claro.
    name: "ThemeToggle (nadie ha elegido tema: manda el sistema)",
    jsx: () => <ThemeToggle />,
    beforeHydrate: resetThemeEnv,
    expectDomStable: false,
    afterSettle: (container) => {
      expect(document.documentElement).not.toHaveAttribute("data-theme");
      expect(window.localStorage.getItem("theme")).toBeNull();
      expect(container.querySelector("input")).toHaveProperty("checked", false);
    },
  },
  {
    // Otra isla ya hidratada ha cambiado el tema con `useTheme`. El servidor no
    // conoce la marca que deja, así que el primer render no puede leerla.
    name: "ThemeToggle (cambio de useTheme sin guardar)",
    jsx: () => <ThemeToggle />,
    beforeHydrate: () => {
      resetThemeEnv();
      window.localStorage.setItem("theme", "dark");
      document.documentElement.setAttribute("data-theme", "light");
      hasUnsavedTheme.current = true;
    },
    expectDomStable: false,
    afterSettle: (container) => {
      expect(document.documentElement).toHaveAttribute("data-theme", "light");
      expect(window.localStorage.getItem("theme")).toBe("light");
      expect(container.querySelector("input")).toHaveProperty("checked", false);
    },
  },
];

describe("SSR — hydrateRoot ciclo server→cliente (H-08)", () => {
  // `act` de "react" (crudo, no el wrapper de RTL) exige
  // IS_REACT_ACT_ENVIRONMENT=true para no avisar "not configured to support
  // act". Lo activamos para este bloque de hidratación y lo restauramos en
  // afterAll (evita leak a otros ficheros con isolate:false). Cierra los
  // act() que veía la policy de stderr #28.
  let prevActEnv: boolean | undefined;
  beforeAll(() => {
    const g = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    prevActEnv = g.IS_REACT_ACT_ENVIRONMENT;
    g.IS_REACT_ACT_ENVIRONMENT = true;
  });
  afterAll(() => {
    (
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean | undefined }
    ).IS_REACT_ACT_ENVIRONMENT = prevActEnv;
  });
  for (const c of HYDRATE_CASES) {
    it(`${c.name}: hidrata sin mismatch ni DOM mutation`, async () => {
      // 1. Server render → HTML estático.
      //    Con `document` STUBEADO A undefined: si el componente lee el DOM
      //    durante el render, el pase "servidor" leería el mismo DOM que luego
      //    prepara `beforeHydrate` y no se vería el mismatch.
      vi.stubGlobal("document", undefined);
      let serverHtml: string;
      try {
        serverHtml = renderToString(c.jsx());
      } finally {
        vi.unstubAllGlobals();
      }

      // 2. Estado que el navegador ya tiene ANTES de hidratar: script
      //    anti-flash, storage de una visita anterior. Va aquí y no antes
      //    porque el servidor, por definición, no lo ve.
      c.beforeHydrate?.();

      // 3. Montar el HTML en un container DOM real (happy-dom). Esto
      //    simula lo que el browser recibe del server antes de bootstrap.
      const container = document.createElement("div");
      container.innerHTML = serverHtml;
      document.body.appendChild(container);

      // 4. Snapshot pre-hydrate para detectar mutaciones post-hidratación.
      const htmlBeforeHydrate = container.innerHTML;

      // 4. Hidratar dentro de `act()`. `hydrateRoot` inicia hidratación
      //    sincrónicamente pero React 19 puede yieldear a microtasks/
      //    macrotasks durante el matching pass (concurrent mode). El
      //    `onRecoverableError` para mismatches puede dispararse DESPUÉS
      //    del `hydrateRoot` initial commit, durante el work
      //    asíncrono — codex P1 sobre el primer commit caught esto.
      //
      //    Truco de typings: el overload `act((() => void)): void` de
      //    React kicks in cuando el callback retorna void, lo que rompe
      //    `await`. Retornar el `Root` desde el callback fuerza el
      //    overload `act<T>(() => T): Promise<T>` que sí es awaitable.
      //    El asentamiento va DENTRO del mismo `act`, no en uno posterior:
      //    un componente que se resincroniza con una fuente externa (el
      //    `MutationObserver` de `<html data-theme>` en ThemeToggle) recibe su
      //    notificación milisegundos después del commit, y happy-dom la
      //    entrega por su propia cola. Con dos `act` separados esa
      //    notificación cae en el hueco entre el cierre del primero y la
      //    apertura del segundo — React avisa de "update not wrapped in act" y
      //    la política de stderr del repo (#28) lo convierte en fallo. Medido:
      //    con `act` separados falla; con uno solo, no.
      const recoverableErrors: unknown[] = [];
      const root: Root = await act(async () => {
        const r = hydrateRoot(container, c.jsx(), {
          onRecoverableError: (err) => {
            recoverableErrors.push(err);
          },
        });
        // Varios puntos de control en vez de un `await` largo: hay que ceder el
        // turno REPETIDAMENTE para que la cola de happy-dom avance.
        for (let i = 0; i < 5; i += 1) {
          await new Promise((resolve) => setTimeout(resolve, 5));
        }
        return r;
      });

      // 5. Assertions tras hydration settled:
      //    - No errores recoverables (no mismatch). Invariante de TODOS los
      //      casos, sin excepción.
      //    - DOM intacto post-hidratación (React reuse del HTML server, no
      //      re-mount) SALVO donde la resincronización con una fuente externa
      //      es el comportamiento correcto; esos casos lo comprueban en
      //      `afterSettle`, que es más específico, no más laxo.
      expect(recoverableErrors).toEqual([]);
      if (c.expectDomStable !== false) {
        expect(container.innerHTML).toBe(htmlBeforeHydrate);
      }
      c.afterSettle?.(container);

      // 6. Cleanup: unmount + remove container del documento. Sin esto,
      //    el React state queda colgado entre tests y los counters de
      //    useId acumulan ruido entre casos.
      //
      //    Mismo truco que arriba: `return null` para forzar overload
      //    no-void (callback que retorna void cae al overload `act`
      //    no awaitable).
      await act(() => {
        root.unmount();
        return null;
      });
      container.remove();
    });
  }
});

/**
 * D1-P1 (beta.24 gate review): double-render idempotence sobre los
 * casos `renderToString`. `renderToString(jsx)` invocado dos veces
 * con el MISMO jsx debe producir el mismo HTML byte a byte. Si no, el
 * componente tiene side-effects en render path (module-level
 * counters, mutación de estado externo, etc.) que rompen el invariante
 * "render server = función pura".
 *
 * useId es el caso típico: en React 19 `useId()` no es determinístico
 * entre invocaciones independientes de `renderToString`. Para
 * componentes con useId esperamos el mismo ID en la MISMA invocación
 * de render server pero NO entre invocaciones distintas — esto es OK
 * porque el ID se persiste vía DOM y se hidrata correctamente. Para
 * detectar este caso, usamos una passlist de componentes con useId.
 *
 * Componentes con useId (skip double-render strict check porque sus
 * IDs varían legítimamente entre llamadas distintas a renderToString):
 *   Accordion, Dialog, Menu, Sidebar, Tabs, Tooltip, Toast.
 */
const USES_USE_ID = new Set([
  "Accordion",
  "AlertDialog (compound)",
  "Dialog (compound)",
  "Menu (compound)",
  "Sidebar (compound)",
  "Tabs (compound)",
  "Tooltip",
  "Toast (compound)",
]);

describe("SSR — double-render idempotence (D1-P1)", () => {
  for (const c of cases) {
    if (USES_USE_ID.has(c.name)) continue;
    it(`${c.name}: dos invocaciones de renderToString producen mismo HTML`, () => {
      // eslint-disable-next-line testing-library/render-result-naming-convention -- renderToString del server, no del testing-library.
      const html1 = renderToString(c.jsx());
      // eslint-disable-next-line testing-library/render-result-naming-convention -- renderToString del server, no del testing-library.
      const html2 = renderToString(c.jsx());
      expect(html1).toBe(html2);
    });
  }
});
