/* global document, MutationObserver */
/**
 * El nombre de la web en la pestaña: al navegar, Storybook escribe «<página> ⋅ Storybook».
 * Va en un fichero, y no dentro del HTML, para que valga con una CSP `script-src 'self'`.
 */
(function () {
  function rewrite() {
    var title = document.title
      .replace(/^(storybook - )?Storybook$/, "Igoded Design System")
      // Una página sin ejemplos repite su nombre: «Fundamentos / Espaciado - Espaciado».
      .replace(/(^|\/ )([^/]+) - \2(?= ⋅)/, "$1$2")
      .replace(/\s*[⋅-]\s*Storybook$/, " · Igoded Design System");
    if (title !== document.title) document.title = title;
  }

  rewrite();
  new MutationObserver(rewrite).observe(document.head, {
    characterData: true,
    childList: true,
    subtree: true,
  });
})();
