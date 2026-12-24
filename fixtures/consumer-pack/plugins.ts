// Los plugins, como en un `vite.config.ts` y en un `postcss.config.ts`. Sus tipos no piden tener instalados Vite ni PostCSS.
import postcss from "reactigoded/postcss";
import vite, { type Options } from "reactigoded/vite";

const options: Options = { content: ["src", "index.html"], screens: { tablet: "56rem" } };

export const deVite: { name: string }[] = [...vite(options), ...vite()];
export const dePostcss = { plugins: [postcss(options), postcss()] };

// @ts-expect-error -- TS2561: la opción es `content`.
vite({ contents: "src" });
