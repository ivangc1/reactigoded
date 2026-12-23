import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { AvatarSize } from "@/components/Avatar";
import { cn } from "@/utils/cn";

export type SkeletonShape =
  | "text"
  | "title"
  | "avatar"
  | "card"
  | "image"
  | "button";

interface SkeletonBase
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> {
  ref?: Ref<HTMLDivElement> | undefined;
}

interface SkeletonAvatar extends SkeletonBase {
  shape: "avatar";
  /** El del `Avatar` que va a salir en su sitio. Por defecto, `"md"`. */
  size?: AvatarSize | undefined;
}

interface SkeletonBlock extends SkeletonBase {
  /**
   * Lo que va a salir en su sitio: `text`, una línea (por defecto); `title`, una
   * más alta y corta; `avatar`, un círculo; `card` e `image`, un bloque grande,
   * e `image` en 16:9; `button`, un botón.
   */
  shape?: Exclude<SkeletonShape, "avatar"> | undefined;
  size?: undefined;
}

export type SkeletonProps = SkeletonAvatar | SkeletonBlock;

/**
 * Skeleton — el hueco de algo que está cargando. Es solo un dibujo: para que un
 * lector de pantalla se entere, mete el grupo en un `SkeletonContainer`, que
 * avisa una vez de todos.
 *
 * Los huecos entre uno y otro los pone la caja en la que van, como los de lo que
 * va a salir. Para otras medidas, `style`.
 *
 * @example
 * <SkeletonContainer aria-label="Cargando el perfil">
 *   <div className="ig-flex ig-flex-col ig-gap-2">
 *     <Skeleton shape="avatar" size="lg" />
 *     <Skeleton shape="title" />
 *     <Skeleton />
 *     <Skeleton style={{ width: "80%" }} />
 *   </div>
 * </SkeletonContainer>
 *
 * @server-safe
 */
export function Skeleton({
  shape = "text",
  size = "md",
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
      className={cn(
        "ig-skeleton",
        `ig-skeleton-${shape}`,
        size !== "md" && `ig-skeleton-avatar-${size}`,
        className,
      )}
    />
  );
}

export interface SkeletonContainerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "role"> {
  /** Los `Skeleton`, colocados como lo que va a salir en su sitio. */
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
 *   {pedidos.map((n) => <Skeleton key={n} shape="card" />)}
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
