/**
 * Los tipos de la librería tal como le llegan a quien la instala:
 * `scripts/test-consumer-pack.mjs` instala el tarball en una carpeta aparte y
 * pasa `tsc --noEmit` sobre este archivo con cada versión de TypeScript que
 * admite el DS, como lo haría un bundler (`tsconfig.bundler.json`) y como lo
 * hace Node (`tsconfig.nodenext.json`).
 *
 * Así falla si se rompe el `exports` del paquete, la ruta de un `.d.ts` o una
 * dependencia. `fixtures/consumer-types*` no lo verían: leen `dist/`
 * directamente, con `paths`.
 *
 * Es una muestra: primitivas, compuestos, un hook y sus tipos. La lista entera
 * de nombres la guarda `test:public-api-exports`.
 */
import { useState } from "react";
import {
  Accordion,
  AlertDialogContent,
  Button,
  FloatingTreeRoot,
  Tabs,
  ThemeToggle,
  Toast,
  Tooltip,
  useTheme,
  type AlertDialogContentProps,
  type ButtonProps,
  type TooltipProps,
} from "reactigoded";

const buttonProps: ButtonProps = {
  children: "Guardar",
  variant: "brand",
};

const alertDialogProps: AlertDialogContentProps = {
  children: "Confirmar",
  closeOnBackdrop: false,
};

const tooltipProps: TooltipProps = {
  content: "Ayuda",
  children: <button type="button">?</button>,
};

/** `value` con un tipo propio: cómo se deduce depende de la versión de TypeScript. */
export function Secciones() {
  const [elegida, setElegida] = useState<"envio" | "pago">("envio");
  const [abierta, setAbierta] = useState<"envio" | "pago" | null>(null);
  const [abiertas, setAbiertas] = useState<("envio" | "pago")[]>([]);

  return (
    <>
      <Tabs value={elegida} onValueChange={setElegida} />
      <Accordion value={abierta} onValueChange={setAbierta} />
      <Accordion type="multiple" value={abiertas} onValueChange={setAbiertas} />
    </>
  );
}

export function App() {
  const { theme, setTheme } = useTheme();

  return (
    <FloatingTreeRoot>
      <Button {...buttonProps} onClick={() => setTheme("light")}>
        {theme}
      </Button>
      <AlertDialogContent {...alertDialogProps} />
      <Tooltip {...tooltipProps} />
      <ThemeToggle />
      <Toast title="Guardado" />
    </FloatingTreeRoot>
  );
}
