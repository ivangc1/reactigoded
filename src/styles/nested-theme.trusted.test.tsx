/** Un trozo de la página con `data-theme` se ve como una página entera con ese tema. */
import { afterEach, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Alert } from "@/components/Alert";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Card, CardBody } from "@/components/Card";
import { Checkbox } from "@/components/Checkbox";
import { Input } from "@/components/Input";
import { Pagination } from "@/components/Pagination";
import { Progress } from "@/components/Progress";
import { Step, Stepper } from "@/components/Stepper";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";

type Tema = "light" | "dark";

const COLORES = ["color", "backgroundColor", "backgroundImage", "borderTopColor", "boxShadow"] as const;

/** Los colores de cada pieza, con el tema puesto en la página o solo en un trozo. */
const colores = (pagina: Tema, trozo?: Tema) => {
  document.documentElement.dataset["theme"] = pagina;
  const { container, unmount } = render(
    <section
      {...(trozo && { "data-theme": trozo })}
      style={{ background: "var(--ig-bg-base)", color: "var(--ig-text-body)" }}
    >
      <Card variant="brand" elevated>
        <CardBody>Tarjeta</CardBody>
      </Card>
      <Alert variant="success" title="Hecho" />
      <Badge variant="info">Nuevo</Badge>
      <Button variant="danger">Borrar</Button>
      <Input aria-label="Nombre" />
      <Checkbox defaultChecked>Acepto</Checkbox>
      <Pagination totalPages={3} />
      <Progress aria-label="Subida" value={40} />
      <Stepper defaultActive={1}>
        <Step label="Datos" />
        <Step label="Pago" />
      </Stepper>
      <Tabs defaultValue="a">
        <TabsList aria-label="Vistas">
          <TabsTrigger value="a">Una</TabsTrigger>
          <TabsTrigger value="b">Otra</TabsTrigger>
        </TabsList>
      </Tabs>
    </section>,
  );
  const vistos = [...container.querySelectorAll("*")].map((el) => {
    const estilo = getComputedStyle(el);
    return `${el.className} · ${COLORES.map((nombre) => estilo[nombre]).join(" · ")}`;
  });
  unmount();
  return vistos;
};

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

it.each([
  ["light", "dark"],
  ["dark", "light"],
] as const)("un trozo %s dentro de una página %s", (trozo, pagina) => {
  const dentro = colores(pagina, trozo);
  expect(dentro).toEqual(colores(trozo));
  expect(dentro).not.toEqual(colores(pagina));
});
