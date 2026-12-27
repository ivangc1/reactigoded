import { expect, it } from "vitest";
import { portalRoot } from "./placement";

it("en jsdom, que no conoce `:popover-open` y lanza un error, lo que flota cuelga de donde siempre", () => {
  const button = document.createElement("button");
  button.closest = () => {
    throw new DOMException("':modal' is not a valid selector", "SyntaxError");
  };
  const dialog = document.createElement("dialog");
  expect(portalRoot(undefined, button)).toBeUndefined();
  expect(portalRoot(dialog, button)).toBe(dialog);
});
