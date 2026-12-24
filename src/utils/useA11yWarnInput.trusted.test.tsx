import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Input } from "@/components/Input";

// En Chromium y no en happy-dom, cuyo `labels` lanza con comillas en el `id`.
it("un `id` con comillas no rompe el aviso de los campos sin nombre", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  render(<Input id={'mi "campo"'} />);
  expect(screen.getByRole("textbox")).toBeVisible();
  expect(warn).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining("<Input> no tiene nombre"),
  );
});
