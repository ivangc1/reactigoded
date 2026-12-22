// La override `.storybook/static/manager-runtime.js` declara document y MutationObserver
// (Oxlint no lee los comentarios `/* global */`), relativa a la fixture.
export const declarados = [document.title, MutationObserver]; // [NEG MR] calla: globals de la override
export const fuera = window.location; // [MR1] eslint(no-undef) — `window` no está declarado
