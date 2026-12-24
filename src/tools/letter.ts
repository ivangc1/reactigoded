/** Una letra de un nombre, también con tilde: `group-hover/menú:`. Para una expresión con `u`. */
export const LETTER = String.raw`[\p{L}\p{N}_-]`;

/** Las palabras que CSS se guarda. Con una de estas por nombre, no habría contenedor. */
export const RESERVED = String.raw`(?i:and|default|inherit|initial|none|not|or|revert|revert-layer|unset)(?!${LETTER})`;
