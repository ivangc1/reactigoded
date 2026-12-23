import { type HTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";

export interface TimelineProps extends HTMLAttributes<HTMLOListElement> {
  ref?: Ref<HTMLOListElement> | undefined;
}

/**
 * Timeline — lista de eventos en orden, uno debajo de otro. Cada uno es un
 * `TimelineItem`.
 *
 * @example
 * <Timeline aria-label="Historial">
 *   <TimelineItem date="15 nov 2024" title="Lanzamiento" />
 *   <TimelineItem date="20 dic 2024" title="Actualización" dotVariant="success" />
 * </Timeline>
 *
 * @server-safe
 */
export function Timeline({
  // Sin sus números, Safari solo la da por una lista si lo dice el `role`.
  role = "list",
  className,
  ref,
  ...rest
}: TimelineProps) {
  return <ol {...rest} ref={ref} role={role} className={cn("ig-timeline", className)} />;
}
