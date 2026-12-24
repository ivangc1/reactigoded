import type { ReactNode } from "react";

const VARIANTS = ["brand", "secondary", "success", "warning", "danger", "info"] as const;

export type Variant = (typeof VARIANTS)[number];

export const VARIANTS_LIST = VARIANTS;

/**
 * Una fila por color, con su nombre a la izquierda. Es para las historias que enseñan todos los
 * estados (`docs/STORY_CATALOG_CONVENTIONS.md`), y no se publica.
 */
export function MatrixGrid({
  variants = VARIANTS,
  renderRow,
}: {
  variants?: readonly string[];
  renderRow: (variant: string) => ReactNode;
}) {
  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      {variants.map((v) => (
        <div
          key={v}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem",
            alignItems: "center",
          }}
        >
          <span
            style={{
              minWidth: 80,
              fontFamily: "var(--ig-font-mono)",
              fontSize: "0.75rem",
              color: "var(--ig-text-muted)",
            }}
          >
            {v}
          </span>
          {renderRow(v)}
        </div>
      ))}
    </div>
  );
}
