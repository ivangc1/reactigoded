import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";

export type SkeletonVariant =
  | "text"
  | "title"
  | "avatar"
  | "avatar-lg"
  | "card"
  | "image"
  | "button";

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Forma del placeholder. `text` (default) es una línea de texto, `title` una
   * más alta, `avatar`/`avatar-lg` círculos, `card`/`image` rectángulos
   * grandes y `button` un placeholder de botón.
   */
  variant?: SkeletonVariant | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Skeleton — placeholder animado **decorativo** mientras se carga
 * contenido. NO anuncia carga al lector de pantalla por sí solo:
 * `role="presentation"` + `aria-hidden="true"`.
 *
 * Para que se anuncie la carga, mete el grupo en un `SkeletonContainer`: avisa
 * una vez, no una por cada `Skeleton`.
 *
 * Cualquier tamaño extra puede pasarse por `style` (`width`, `height`).
 *
 * @example
 * <SkeletonContainer aria-label="Cargando perfil">
 *   <Skeleton variant="avatar" />
 *   <Skeleton variant="title" />
 *   <Skeleton variant="text" />
 * </SkeletonContainer>
 *
 * <Skeleton variant="card" style={{ height: 200 }} />
  *
 * @server-safe
 */
export function Skeleton({
  variant = "text",
  className,
  ref,
  ...rest
}: SkeletonProps) {
  return (
    <div
      {...rest}
      ref={ref}
      role="presentation"
      aria-hidden="true"
      className={cn("ig-skeleton", `ig-skeleton-${variant}`, className)}
    />
  );
}

export interface SkeletonContainerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "role"> {
  children: ReactNode;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * SkeletonContainer — dice una vez que un grupo de `Skeleton` está cargando: es
 * una zona de aviso (`role="status"`) con un texto que no se ve.
 *
 * El texto es «Cargando contenido…»; pon el tuyo en `aria-label`. No añade
 * ninguna caja: los hijos se colocan como si no estuviera (`display: contents`).
 *
 * @example
 * <SkeletonContainer aria-label="Cargando los pedidos">
 *   <Skeleton variant="title" />
 *   <Skeleton variant="text" />
 * </SkeletonContainer>
 */
export function SkeletonContainer({
  "aria-label": label = "Cargando contenido…",
  children,
  className,
  ref,
  ...rest
}: SkeletonContainerProps) {
  return (
    <div
      {...rest}
      ref={ref}
      role="status"
      className={cn("ig-skeleton-container", className)}
    >
      {/* Dentro y no en `aria-label`: de una zona de aviso se lee el contenido. */}
      <span className="ig-sr-only">{label}</span>
      {children}
    </div>
  );
}
