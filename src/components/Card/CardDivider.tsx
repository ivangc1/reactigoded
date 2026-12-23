import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface CardDividerProps extends HTMLAttributes<HTMLHRElement> {
  ref?: Ref<HTMLHRElement> | undefined;
}

/**
 * Una línea entre dos `CardBody`. `CardHeader` y `CardFooter` ya llevan la suya.
 *
 * @server-safe
 */
export function CardDivider({ className, ref, ...rest }: CardDividerProps) {
  return (
    <hr ref={ref} className={cn("ig-card-divider", className)} {...rest} />
  );
}
