"use client";

import type { HTMLAttributes, Ref } from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";

/** Talla del avatar. */
export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
/** Forma: un círculo, o un cuadrado con las esquinas redondeadas. */
export type AvatarShape = "circle" | "square";
/** Estado de la persona. */
export type AvatarStatus = "online" | "offline" | "busy" | "away";

const STATUS_LABEL: Record<AvatarStatus, string> = {
  online: "Estado: en línea",
  offline: "Estado: sin conexión",
  busy: "Estado: ocupado",
  away: "Estado: ausente",
};

interface AvatarBase extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Talla. Por defecto `"md"`. */
  size?: AvatarSize | undefined;
  /** Forma. Por defecto `"circle"`. */
  shape?: AvatarShape | undefined;
  /** Punto de estado, abajo al final. */
  status?: AvatarStatus | undefined;
  /** Lo que se lee del punto de estado, entero. Por defecto, en español: «Estado: en línea». */
  statusLabel?: string | undefined;
  /** Cuándo se carga la foto. Por defecto `"lazy"`; `"eager"` si se ve nada más abrir la página. */
  loading?: "lazy" | "eager" | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

export type AvatarProps = AvatarBase &
  (
    | {
        src: string;
        alt: string;
        initials?: string | undefined;
      }
    | {
        /** La foto. Si puede faltar, pasa también `initials`. */
        src?: null | undefined;
        /**
         * El nombre de la persona: lo que se lee, haya foto o no. Con `""`, o sin él si no
         * hay foto, no se lee nada: para cuando el nombre está escrito al lado.
         */
        alt?: string | undefined;
        /** Lo que se ve si no hay foto, o si falla. */
        initials: string;
      }
  );

/**
 * La foto de una persona, o sus iniciales.
 *
 * @example
 * <Avatar src={usuario.foto} alt={usuario.nombre} initials="AG" />
 * <Avatar initials="AG" alt="Ana Gil" status="online" />
 * <Avatar initials="AG" alt="Ana Gil" className="ig-tone-info" />
 */
export function Avatar({
  src,
  alt,
  initials,
  size = "md",
  shape = "circle",
  status,
  statusLabel,
  loading = "lazy",
  className,
  ref,
  "aria-label": ariaLabel,
  ...rest
}: AvatarProps) {
  // Con otra foto se vuelve a probar.
  const [failed, setFailed] = useState(false);
  const [prevSrc, setPrevSrc] = useState(src);
  if (src !== prevSrc) {
    setPrevSrc(src);
    setFailed(false);
  }

  // La foto que ya había fallado antes de hidratar no avisa con `onError`.
  const imgRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const img = imgRef.current;
    if (!img?.complete || img.naturalWidth > 0) return;
    let current = true;
    img.decode().catch(() => {
      if (current) setFailed(true);
    });
    return () => {
      current = false;
    };
  }, [src]);

  // El nombre va en la foto o en las iniciales, y no en el `<div>`: ahí taparía el estado.
  const name = ariaLabel ?? alt;

  return (
    <div
      {...rest}
      ref={ref}
      className={cn(
        "ig-avatar",
        size !== "md" && `ig-avatar-${size}`,
        shape === "square" && "ig-avatar-square",
        className,
      )}
    >
      {src && !failed ? (
        <img
          ref={imgRef}
          src={src}
          alt={name}
          loading={loading}
          onError={() => {
            setFailed(true);
          }}
        />
      ) : (
        <span {...(name ? { role: "img", "aria-label": name } : { "aria-hidden": true })}>
          {initials}
        </span>
      )}
      {status && (
        <span
          role="img"
          className={`ig-avatar-status ig-avatar-status-${status}`}
          aria-label={statusLabel ?? STATUS_LABEL[status]}
        />
      )}
    </div>
  );
}
