/**
 * Consumer-pack fixture con la condición `react-server`.
 *
 * Lo tipa `scripts/test-consumer-pack.mjs` con `tsconfig.rsc.json`
 * (`Bundler` + `customConditions: ["react-server"]`, lo que resuelve un
 * bundler para un Server Component) en CADA celda: una por versión de
 * TypeScript del consumer y la de los peers en su suelo.
 *
 * Qué cubre que no cubre nadie más:
 *   - `test:rsc-fixture` resuelve `reactigoded` con `compilerOptions.paths`
 *     directo a `dist/server-safe.d.ts`: no pasa por el `exports` del
 *     paquete. Aquí la rama `exports["."]["react-server"]` se resuelve desde
 *     el tarball instalado, con cada TypeScript soportado.
 *   - Las aserciones de tipos de abajo fallan si la raíz deja de ser el
 *     subset server-safe bajo la condición (rama borrada, `types` apuntando
 *     al barrel de cliente, una condición versionada delante…): la raíz
 *     sería entonces el barrel completo, con `Dialog` y `useToast`.
 *
 * Sin `"use client"` y sin hooks: es un Server Component.
 */
import type { ReactElement } from "react";
import type * as Raiz from "reactigoded";
import type * as ServerSafe from "reactigoded/server-safe";
import {
  Badge,
  Button,
  CardBody,
  Spinner,
  Step,
  Table,
  Toast,
} from "reactigoded";
import { cn } from "reactigoded/cn";

type Igual<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Esperar<T extends true> = T;

// Bajo `react-server`, la raíz ES el entry server-safe (los mismos 44
// exports), no el barrel de cliente.
export type RaizEsServerSafe = Esperar<Igual<typeof Raiz, typeof ServerSafe>>;
// Control negativo en la misma compilación: lo client-only no existe ahí.
export type SinDialog = Esperar<
  Igual<"Dialog" extends keyof typeof Raiz ? true : false, false>
>;
export type SinUseToast = Esperar<
  Igual<"useToast" extends keyof typeof Raiz ? true : false, false>
>;
export type ConButton = Esperar<
  Igual<"Button" extends keyof typeof Raiz ? true : false, true>
>;

export default function PaginaServidor(): ReactElement {
  return (
    <>
      <Badge variant="success" className={cn("a", { b: true })}>
        OK
      </Badge>
      <Button>Click</Button>
      <CardBody>Body</CardBody>
      <Spinner />
      <Step id="s1">Step</Step>
      <Table>
        <tbody>
          <tr>
            <td>row</td>
          </tr>
        </tbody>
      </Table>
      <Toast title="Saved" />
    </>
  );
}
