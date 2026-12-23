// El plugin de PostCSS, como en un `postcss.config.ts`. Sus tipos no piden tener PostCSS instalado.
import reactigoded, { type Options } from "reactigoded/postcss";

const options: Options = { content: ["src", "index.html"], screens: { tablet: "56rem" } };

export default { plugins: [reactigoded(options), reactigoded()] };

// @ts-expect-error -- TS2561: la opción es `content`.
reactigoded({ contents: "src" });
