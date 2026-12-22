import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useFloating, useInteractions } from "@floating-ui/react";
import { allowIncidentalConsoleError } from "@/test-utils/allowIncidentalConsoleError";
import { useLayerDismiss } from "./useLayerDismiss";

// Floating UI calcula la posición en una promesa que puede resolverse fuera de
// act() (happy-dom no tiene layout); ningún test de aquí mira la posición.
allowIncidentalConsoleError(/An update to .* inside a test was not wrapped in act/);

function Capa({ abierta, onOpenChange }: { abierta: boolean; onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(abierta);
  const { refs, context } = useFloating({
    open,
    onOpenChange: (next) => {
      setOpen(next);
      onOpenChange?.(next);
    },
  });
  const dismiss = useLayerDismiss(context);
  const { getReferenceProps, getFloatingProps } = useInteractions([dismiss]);
  return (
    <>
      <button type="button" ref={refs.setReference} {...getReferenceProps()}>
        Trigger
      </button>
      {open && (
        <div ref={refs.setFloating} {...getFloatingProps()}>
          Capa
        </div>
      )}
    </>
  );
}

describe("useLayerDismiss", () => {
  it("cierra la capa con Escape y cancela ese keydown (no llega a un <dialog> ancestro)", () => {
    const onOpenChange = vi.fn();
    render(<Capa abierta onOpenChange={onOpenChange} />);
    expect(screen.getByText("Capa")).toBeInTheDocument();
    // fireEvent devuelve false cuando algún listener llamó a preventDefault().
    const noCancelado = fireEvent.keyDown(document, { key: "Escape" });
    expect(noCancelado).toBe(false);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByText("Capa")).not.toBeInTheDocument();
  });

  it("con la capa cerrada, Escape no se toca", () => {
    render(<Capa abierta={false} />);
    expect(fireEvent.keyDown(document, { key: "Escape" })).toBe(true);
  });

  it("otra tecla con la capa abierta no se toca", () => {
    render(<Capa abierta />);
    expect(fireEvent.keyDown(document, { key: "Enter" })).toBe(true);
    expect(screen.getByText("Capa")).toBeInTheDocument();
  });
});

// Guarda: toda capa flotante del DS cierra con useLayerDismiss. Un componente
// que importe `useDismiss` de Floating UI directamente volvería a dejar pasar
// el Escape al <dialog> que lo contenga.
const COMPONENTS = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const PRIMITIVA = join(COMPONENTS, "floating", "primitives", "useLayerDismiss.ts");

function fuentes(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return fuentes(ruta);
    if (!/\.tsx?$/.test(nombre) || /\.(test|stories)\.tsx?$/.test(nombre)) return [];
    return ruta === PRIMITIVA ? [] : [ruta];
  });
}

describe("guarda: ningún componente usa useDismiss de Floating UI directo", () => {
  const ficheros = fuentes(COMPONENTS);

  it("recorre src/components (control: encuentra Menu.tsx y Tooltip.tsx)", () => {
    const rel = ficheros.map((f) => relative(COMPONENTS, f).replaceAll("\\", "/"));
    expect(rel).toContain("floating/Menu/Menu.tsx");
    expect(rel).toContain("floating/Tooltip/Tooltip.tsx");
  });

  it("ningún import de `useDismiss` desde @floating-ui/react fuera de useLayerDismiss.ts", () => {
    const IMPORT_FUI = /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']@floating-ui\/react["']/g;
    const infractores = ficheros.filter((f) => {
      const src = readFileSync(f, "utf8");
      const nombrados = [...src.matchAll(IMPORT_FUI)].some((m) => /\buseDismiss\b/.test(m[1] ?? ""));
      return nombrados || /\b\w+\.useDismiss\s*\(/.test(src);
    });
    expect(infractores.map((f) => relative(COMPONENTS, f))).toEqual([]);
  });
});
