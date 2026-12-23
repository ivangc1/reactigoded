import { DocsContainer, Stories, type DocsContainerProps } from "@storybook/addon-docs/blocks";
import type { PropsWithChildren } from "react";
import { useTheme } from "../src/hooks/useTheme";
import { dark, light } from "./themes";

/** Una página de documentación, en el tema elegido en la barra de herramientas. */
export default function DocsPage(props: PropsWithChildren<DocsContainerProps>) {
  const { theme } = useTheme();
  return <DocsContainer {...props} theme={theme === "light" ? light : dark} />;
}

/** Los ejemplos de un componente, con el título en español. */
export function Ejemplos() {
  return <Stories title="Ejemplos" />;
}
