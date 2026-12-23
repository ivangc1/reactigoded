/**
 * Una función `ref` puede devolver su limpieza (React 19). Estos componentes
 * guardan además un `ref` propio y tienen que juntar los dos.
 */
import type { ReactElement } from "react";
import { expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Button } from "@/components/Button";
import { Checkbox } from "@/components/Checkbox";
import { Dialog, DialogContent, DialogTrigger } from "@/components/Dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { Tooltip } from "@/components/floating/Tooltip";
import { Input } from "@/components/Input";
import { NativeSelect } from "@/components/NativeSelect";
import { Navbar } from "@/components/Navbar";
import { Step, Stepper } from "@/components/Stepper";
import { Switch } from "@/components/Switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/Tabs";
import { Textarea } from "@/components/Textarea";

type FuncionRef = (nodo: Element | null) => () => void;

const componentes: Record<string, (ref: FuncionRef) => ReactElement> = {
  AccordionTrigger: (ref) => (
    <Accordion>
      <AccordionItem value="envio">
        <AccordionTrigger ref={ref}>Envío</AccordionTrigger>
        <AccordionContent>En dos días</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  Checkbox: (ref) => <Checkbox aria-label="Acepto" ref={ref} />,
  DialogContent: (ref) => (
    <Dialog defaultOpen>
      <DialogContent aria-label="Aviso" ref={ref}>
        Guardado
      </DialogContent>
    </Dialog>
  ),
  "DialogTrigger asChild": (ref) => (
    <Dialog>
      <DialogTrigger asChild ref={ref}>
        <Button>Abrir</Button>
      </DialogTrigger>
    </Dialog>
  ),
  Input: (ref) => <Input aria-label="Nombre" ref={ref} />,
  MenuContent: (ref) => (
    <Menu defaultOpen>
      <MenuTrigger>Acciones</MenuTrigger>
      <MenuContent ref={ref}>
        <MenuItem>Copiar</MenuItem>
      </MenuContent>
    </Menu>
  ),
  MenuItem: (ref) => (
    <Menu defaultOpen>
      <MenuTrigger>Acciones</MenuTrigger>
      <MenuContent>
        <MenuItem ref={ref}>Copiar</MenuItem>
      </MenuContent>
    </Menu>
  ),
  MenuTrigger: (ref) => (
    <Menu>
      <MenuTrigger ref={ref}>Acciones</MenuTrigger>
    </Menu>
  ),
  NativeSelect: (ref) => <NativeSelect aria-label="País" ref={ref} />,
  Navbar: (ref) => <Navbar ref={ref} />,
  Stepper: (ref) => (
    <Stepper active={0} ref={ref}>
      <Step />
    </Stepper>
  ),
  Switch: (ref) => <Switch aria-label="Avisos" ref={ref} />,
  TabsContent: (ref) => (
    <Tabs defaultValue="ficha">
      <TabsList aria-label="Vistas">
        <TabsTrigger value="ficha">Ficha</TabsTrigger>
      </TabsList>
      <TabsContent value="ficha" ref={ref}>
        Datos
      </TabsContent>
    </Tabs>
  ),
  Textarea: (ref) => <Textarea aria-label="Notas" ref={ref} />,
  "Tooltip, en su hijo": (ref) => (
    <Tooltip content="Guarda los cambios">
      <Button ref={ref}>Guardar</Button>
    </Tooltip>
  ),
};

it.each(Object.entries(componentes))("%s ejecuta la limpieza de tu ref y no le pasa null", (_nombre, pinta) => {
  const limpia = vi.fn();
  const ref = vi.fn<FuncionRef>(() => limpia);
  const { rerender, unmount } = render(pinta(ref));
  rerender(pinta(ref));
  unmount();
  expect(ref).toHaveBeenCalledWith(expect.any(HTMLElement));
  expect(ref).not.toHaveBeenCalledWith(null);
  expect(limpia).toHaveBeenCalledTimes(ref.mock.calls.length);
});

it.each(["AccordionTrigger", "DialogContent", "Input"])("%s no llama otra vez a tu ref en cada render", (nombre) => {
  const ref = vi.fn<FuncionRef>(() => () => {});
  const { rerender } = render(componentes[nombre]!(ref));
  rerender(componentes[nombre]!(ref));
  expect(ref).toHaveBeenCalledOnce();
});
