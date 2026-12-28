import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Dialog, DialogContent, DialogHeader } from "@/components/Dialog";
import { Input, Label } from "@/components/Input";
import { Menu, MenuTrigger } from "@/components/floating/Menu";
import { NativeSelect } from "@/components/NativeSelect";
import { Textarea } from "@/components/Textarea";

/**
 * El globo de un mapa se pinta en un nodo que se pone en la página después, y la prueba de
 * «se pinta sin romperse» de muchas apps, en uno que no se pone nunca. Los avisos de lo que no
 * tiene nombre buscan por id, y ahí no hay dónde.
 */
it.each<[string, ReactNode]>([
  ["Input", <Label key="1">Correo <Input /></Label>],
  ["Textarea", <Label key="2">Notas <Textarea /></Label>],
  ["NativeSelect", <Label key="3">País <NativeSelect><option>España</option></NativeSelect></Label>],
  ["Menu", <Menu key="4"><MenuTrigger>Más</MenuTrigger></Menu>],
  ["Dialog", <Dialog key="5" defaultOpen><DialogContent><DialogHeader>Editar</DialogHeader></DialogContent></Dialog>],
])("%s: en un nodo que aún no está en la página, ni rompe ni avisa", (_, elemento) => {
  const nodo = document.createElement("div");
  const { rerender } = render(elemento, { container: nodo });
  expect(nodo).not.toBeEmptyDOMElement();
  document.body.append(nodo);
  rerender(elemento);
  expect(nodo).not.toBeEmptyDOMElement();
});

it("el que no tiene nombre avisa cuando ya está en la página", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const nodo = document.createElement("div");
  const { rerender } = render(<Input />, { container: nodo });
  expect(warn).not.toHaveBeenCalled();
  document.body.append(nodo);
  rerender(<Input />);
  expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("<Input> no tiene nombre"));
});
