import { type HTMLAttributes, type ReactNode, type Ref } from "react";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";

export type TimelineDotVariant =
  | "default"
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface TimelineItemProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Fecha o etiqueta temporal del evento. */
  date?: ReactNode | undefined;
  /** Título del evento. */
  title?: ReactNode | undefined;
  /** Descripción del evento. */
  description?: ReactNode | undefined;
  /** Variante de color del punto del timeline. */
  dotVariant?: TimelineDotVariant | undefined;
  /**
   * Un número o un icono dentro del punto, que crece para que quepa y le da el
   * color que se lee sobre el suyo. Es decorativo: los lectores de pantalla no lo
   * anuncian.
   */
  dotContent?: ReactNode | undefined;
  /** Lo que va debajo de todo eso: un botón, una lista… */
  children?: ReactNode | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * TimelineItem — un evento dentro de un `Timeline`: `date`, `title` y
 * `description`, y debajo los `children`. Sale lo que le pases.
 *
 * @example
 * <TimelineItem date="3 dic 2024" title="Enviado">
 *   <Button size="sm">Seguir el envío</Button>
 * </TimelineItem>
 *
 * @server-safe
 */
export function TimelineItem({
  className,
  date,
  title,
  description,
  dotVariant = "default",
  dotContent,
  children,
  ref,
  ...rest
}: TimelineItemProps) {
  return (
    <div
      {...rest}
      ref={ref}
      role="listitem"
      className={cn("ig-timeline-item", className)}
    >
      <span
        className={cn(
          "ig-timeline-dot",
          dotVariant !== "default" && `ig-timeline-dot-${dotVariant}`,
        )}
        aria-hidden="true"
      >
        {dotContent}
      </span>
      <div className="ig-timeline-content">
        {hasContent(date) && <div className="ig-timeline-date">{date}</div>}
        {hasContent(title) && <div className="ig-timeline-title">{title}</div>}
        {hasContent(description) && <div className="ig-timeline-description">{description}</div>}
        {children}
      </div>
    </div>
  );
}
