import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";
import { wrapText } from "@/utils/wrapText";

export type DividerVariant =
  | "neutral"
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

interface DividerBaseProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** Línea discontinua. */
  dashed?: boolean | undefined;
  /** Color de la línea o, si lleva texto, del texto. `neutral` por defecto. */
  variant?: DividerVariant | undefined;
  ref?: Ref<HTMLElement> | undefined;
}

export type DividerProps = DividerBaseProps &
  (
    | {
        /** `horizontal` por defecto. En vertical ocupa el alto de una línea de texto. */
        orientation?: "horizontal" | undefined;
        /** Un texto en medio de la línea. */
        children?: ReactNode | undefined;
      }
    | { orientation: "vertical"; children?: never }
  );

/**
 * Divider — línea que separa, horizontal o vertical, con o sin texto.
 *
 * Es un `<hr>`; en vertical, un `<span role="separator">`; con texto, un `<div>`,
 * porque lo que va dentro de un separador no lo lee un lector de pantalla. Si solo
 * es un adorno, ponle `role="presentation"`.
 *
 * @example
 * <Divider />
 * <Divider variant="brand" dashed />
 * <Divider>o</Divider>
 * <Divider orientation="vertical" />
 *
 * @server-safe
 */
export function Divider({
  orientation = "horizontal",
  dashed = false,
  variant = "neutral",
  children,
  className,
  ref,
  ...rest
}: DividerProps) {
  const clases = (parte?: string) =>
    cn(
      "ig-divider",
      parte,
      variant !== "neutral" && `ig-tone-${variant}`,
      dashed && "ig-divider-dashed",
      className,
    );

  if (orientation === "vertical") {
    return (
      <span
        role="separator"
        aria-orientation="vertical"
        {...rest}
        ref={ref}
        className={clases("ig-divider-vertical")}
      />
    );
  }

  if (hasContent(children)) {
    return (
      <div
        {...rest}
        ref={ref as Ref<HTMLDivElement>}
        className={clases("ig-divider-with-text")}
      >
        {wrapText(children)}
      </div>
    );
  }

  return <hr {...rest} ref={ref as Ref<HTMLHRElement>} className={clases()} />;
}
