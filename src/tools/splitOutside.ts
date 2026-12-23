const PIECE = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\\?[^]/g;

/** Corta un texto por `separator`, salvo donde esté entre paréntesis, corchetes o comillas. */
export function splitOutside(text: string, separator: string): string[] {
  const pieces: string[] = [];
  let piece = "";
  let depth = 0;
  for (const [char] of text.matchAll(PIECE)) {
    if (char === "(" || char === "[") depth++;
    if (char === ")" || char === "]") depth--;
    if (char === separator && depth === 0) {
      pieces.push(piece);
      piece = "";
    } else piece += char;
  }
  return [...pieces, piece];
}
