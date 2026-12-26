/**
 * Una letra de un nombre, también con tilde: `group-hover/menú:`. Y lo que va pegado a ella: una tilde escrita aparte, las
 * vocales del hindi o del tailandés, o lo que en persa separa dos letras. Para una expresión con `u`.
 */
export const LETTER = String.raw`[\p{L}\p{M}\p{N}\p{Join_Control}_-]`;

/** Las palabras que CSS se guarda. Con una de estas por nombre, no habría contenedor. */
export const RESERVED = String.raw`(?i:and|default|inherit|initial|none|not|or|revert|revert-layer|unset)(?!${LETTER})`;
