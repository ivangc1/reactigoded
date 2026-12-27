import { expect, it, onTestFinished } from "vitest";
import { escapeClipping, portalRoot } from "./placement";

it("en jsdom, que no conoce `:popover-open` y lanza un error, lo que flota cuelga de donde siempre", () => {
  const button = document.createElement("button");
  button.closest = () => {
    throw new DOMException("':modal' is not a valid selector", "SyntaxError");
  };
  const dialog = document.createElement("dialog");
  expect(portalRoot(undefined, button)).toBeUndefined();
  expect(portalRoot(dialog, button)).toBe(dialog);
});

it("en jsdom, que no tiene `showPopover`, un diálogo que recorta no da un error", () => {
  const dialog = document.createElement("dialog");
  const portal = document.createElement("div");
  const menu = document.createElement("div");
  dialog.style.transform = "scale(1)";
  portal.append(menu);
  dialog.append(portal);
  document.body.append(dialog);
  onTestFinished(() => {
    dialog.remove();
  });
  escapeClipping(menu, dialog);
  expect(portal).not.toHaveAttribute("popover");
});
