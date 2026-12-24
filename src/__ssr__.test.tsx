/**
 * Todo componente se pinta en el servidor: `renderToString` no falla, y el HTML lleva su clase. Los
 * efectos no corren en el servidor, así que leer `document` o `window` mientras se pinta falla aquí.
 *
 * Un componente nuevo se añade a `cases`.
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
        <BreadcrumbItem active>Detalle</BreadcrumbItem>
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
  // Las partes que no salen en el caso de arriba.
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
      // El tema lo pone el navegador.
      expect(html).not.toContain("data-theme=");
    });
  }
});

/**
 * El ciclo entero, en unos cuantos componentes: el HTML del servidor, y encima React en el navegador. Con
 * `renderToString` solo no se ve si los dos pintan cosas distintas (React avisa, tira ese trozo y lo pinta
 * de nuevo, y se pierde lo que tuviera), ni si un efecto cambia el HTML nada más llegar.
 *
 * Hay casos con estado, con `useId`, y con lo que el servidor pinta cerrado y abre el navegador (Dialog, Menu
 * y Tooltip). ThemeToggle enseña el tema de la página, que el servidor no conoce: sus casos llevan
 * `beforeHydrate`, con lo que el navegador ya tiene, y `afterSettle`, porque el interruptor sí puede cambiar.
 */
type HydrateCase = {
  name: string;
  jsx: () => ReactElement;
  /** Lo que el navegador ya tiene antes de hidratar: el tema que ha puesto el script del README, lo guardado
   *  en otra visita… */
  beforeHydrate?: () => void;
  /** `false` si lo correcto es que el HTML cambie al hidratar. Entonces `afterSettle` dice en qué. */
  expectDomStable?: boolean;
  /** Lo que tiene que cumplir después de hidratar. */
  afterSettle?: (container: HTMLElement) => void;
};

/** Como una pestaña recién abierta. */
function resetThemeEnv(): void {
  document.documentElement.removeAttribute("data-theme");
  try {
    window.localStorage.removeItem("theme");
  } catch {
    /* Sin almacenamiento no hay nada que limpiar. */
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

describe("SSR — React sigue con el HTML del servidor", () => {
  // El `act` de `react`, a diferencia del de Testing Library, pide esta variable. Se devuelve al acabar: los
  // ficheros comparten el entorno.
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
    it(c.name, async () => {
      // Sin `document`: si el componente lo leyera mientras se pinta, este «servidor» vería el del navegador, y
      // la diferencia no saldría.
      vi.stubGlobal("document", undefined);
      let serverHtml: string;
      try {
        serverHtml = renderToString(c.jsx());
      } finally {
        vi.unstubAllGlobals();
      }

      // Después de pintar en el servidor, que no lo ve.
      c.beforeHydrate?.();

      const container = document.createElement("div");
      container.innerHTML = serverHtml;
      document.body.appendChild(container);

      const htmlBeforeHydrate = container.innerHTML;

      // React puede seguir hidratando después de `hydrateRoot`, y `ThemeToggle` se entera del tema por un
      // `MutationObserver`, unos milisegundos más tarde: se espera dentro del mismo `act`. Con dos, el aviso
      // caería entre uno y otro, y React se quejaría.
      const recoverableErrors: unknown[] = [];
      const root: Root = await act(async () => {
        const r = hydrateRoot(container, c.jsx(), {
          onRecoverableError: (err) => {
            recoverableErrors.push(err);
          },
        });
        // Varias esperas cortas y no una larga: la cola de happy-dom avanza un poco en cada una.
        for (let i = 0; i < 5; i += 1) {
          await new Promise((resolve) => setTimeout(resolve, 5));
        }
        return r;
      });

      expect(recoverableErrors).toEqual([]);
      if (c.expectDomStable !== false) {
        expect(container.innerHTML).toBe(htmlBeforeHydrate);
      }
      c.afterSettle?.(container);

      // El `return null` hace que `act` devuelva una promesa.
      await act(() => {
        root.unmount();
        return null;
      });
      container.remove();
    });
  }
});

/** Pintar no deja rastro: dos veces lo mismo da el mismo HTML, también los `id` de `useId`. */
describe("SSR — pintar dos veces da lo mismo", () => {
  for (const c of cases) {
    it(c.name, () => {
      expect(renderToString(c.jsx())).toBe(renderToString(c.jsx()));
    });
  }
});
