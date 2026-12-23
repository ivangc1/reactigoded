import type { ImgHTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface CardImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  /** Lo que se ve en la imagen, para quien no la ve. `""` si solo decora. */
  alt: string;
  ref?: Ref<HTMLImageElement> | undefined;
}

/**
 * Una imagen de todo el ancho de la `Card`. La que va la primera sigue la curva de
 * sus esquinas.
 *
 * @server-safe
 */
export function CardImage({
  alt,
  className,
  ref,
  ...rest
}: CardImageProps) {
  return (
    <img
      ref={ref}
      alt={alt}
      className={cn("ig-card-image", className)}
      {...rest}
    />
  );
}
