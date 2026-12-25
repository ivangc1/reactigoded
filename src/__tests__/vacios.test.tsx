/** Lo que React no pinta se queda como si no estuviera: ni una caja vacía ni su hueco. */
import { Fragment, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Accordion, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Alert } from "@/components/Alert";
import { Checkbox } from "@/components/Checkbox";
import { DialogClose } from "@/components/Dialog";
import { Divider } from "@/components/Divider";
import { NavbarMenuButton } from "@/components/Navbar";
import { Pagination } from "@/components/Pagination";
import { Radio } from "@/components/Radio";
import { Sidebar, SidebarHeader, SidebarItem, SidebarToggle } from "@/components/Sidebar";
import { Step, Stepper } from "@/components/Stepper";
import { Switch } from "@/components/Switch";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TimelineItem } from "@/components/Timeline";
import { Toast } from "@/components/Toast";
import { perezoso } from "@/test/perezoso";

/**
 * Las listas llegan con condiciones seguidas, `{a && …}{b && …}`, y con un `map` sin nada. Los Fragments, con algo como
 * `title={<>{nombre}</>}`. Y lo perezoso, de un Server Component.
 */
const NADA: ReactNode[] = [
  null,
  false,
  "",
  [false, null],
  [[], ""],
  <></>,
  <>{""}<></></>,
  [<Fragment key="a">{false}</Fragment>],
  perezoso(<></>),
];

it.each<[string, (nada?: ReactNode) => ReactNode]>([
  // `null` quita el icono que ponen ellos.
  ["Alert", (nada) => <Alert title={nada} icon={nada ?? null}>{nada}</Alert>],
  ["Toast", (nada) => <Toast title={nada} icon={nada ?? null}>{nada}</Toast>],
  ["Pagination", (nada) => <Pagination totalPages={3} prevIcon={nada ?? null} nextIcon={nada ?? null} />],
  [
    "AccordionTrigger",
    (nada) => (
      <Accordion>
        <AccordionItem value="pago">
          <AccordionTrigger icon={nada ?? null}>Pago</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    ),
  ],
  ["Checkbox", (nada) => <Checkbox aria-label="Todas">{nada}</Checkbox>],
  ["Radio", (nada) => <Radio aria-label="Tarjeta">{nada}</Radio>],
  ["Switch", (nada) => <Switch aria-label="Avisos">{nada}</Switch>],
  ["ThemeToggle", (nada) => <ThemeToggle aria-label="Tema oscuro">{nada ?? null}</ThemeToggle>],
  ["DialogClose", (nada) => <DialogClose>{nada}</DialogClose>],
  ["NavbarMenuButton", (nada) => <NavbarMenuButton>{nada}</NavbarMenuButton>],
  ["SidebarHeader", (nada) => <SidebarHeader icon={nada}>{nada}</SidebarHeader>],
  ["SidebarItem", (nada) => <SidebarItem icon={nada}>Inicio</SidebarItem>],
  ["SidebarToggle", (nada) => <Sidebar><SidebarToggle>{nada}</SidebarToggle></Sidebar>],
  ["Divider", (nada) => <Divider>{nada}</Divider>],
  ["Step", (nada) => <Stepper><Step>{nada}</Step></Stepper>],
  ["TimelineItem", (nada) => <TimelineItem date={nada} title={nada} description={nada} dotContent={nada}>{nada}</TimelineItem>],
])("%s", (_nombre, pinta) => {
  const html = (nada?: ReactNode) => renderToStaticMarkup(pinta(nada));
  for (const [i, nada] of NADA.entries()) expect(html(nada), `NADA[${String(i)}]`).toBe(html());
});

it("y lo que sí pinta se ve, también un 0 o lo de dentro de un Fragment", () => {
  for (const algo of [0, [false, 0], <>{false}{0}</>, <><>0</></>]) {
    expect(renderToStaticMarkup(<Divider>{algo}</Divider>)).toContain("<span>0</span></div>");
  }
});
