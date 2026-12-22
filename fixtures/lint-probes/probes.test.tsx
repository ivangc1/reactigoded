// Sondas de los plugins JS eslint-plugin-testing-library y eslint-plugin-jest-dom (y de la
// override de tests). No las ejecuta vitest: su include es src/**/*.test.tsx.
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { cleanup } from "@testing-library/react"; // [T08] testing-library(no-manual-cleanup) — se reporta en el import
import { within } from "@testing-library/dom"; // [T10] testing-library(no-dom-import)
import userEvent from "@testing-library/user-event";

describe("testing-library", () => {
  it("consultas, eventos y limpieza", async () => {
    const { getByText } = render(<p>hola</p>);
    expect(getByText("hola")).toBeInTheDocument(); // [T03] testing-library(prefer-screen-queries)
    const envoltorio = render(<p>adiós</p>); // [T04] testing-library(render-result-naming-convention)
    envoltorio.unmount();
    void screen.findByText("hola"); // [T05] testing-library(await-async-queries)
    await waitFor(() => {
      fireEvent.click(screen.getByText("hola")); // [T06] testing-library(no-wait-for-side-effects)
    });
    userEvent.click(screen.getByText("hola")); // [T16] testing-library(await-async-events) + typescript(no-floating-promises)
    cleanup();
    expect(within(document.body).getByText("hola")).toBeVisible();
  });

  it("container, querySelector y `!` siguen permitidos en tests", () => {
    const { container } = render(<p className="x">y</p>);
    const el = container.querySelector(".x")!; // [NEG T09] no-container, no-node-access y no-non-null-assertion apagadas en tests
    expect(el).toHaveClass("x");
  });
});

describe("jest-dom", () => {
  it("matchers", () => {
    render(<input type="checkbox" aria-label="c" defaultChecked />);
    const el = screen.getByRole("checkbox");
    expect(el.getAttribute("aria-label")).toBe("c"); // [V29] jest-dom(prefer-to-have-attribute)
    expect(screen.queryByText("no está")).toBeNull(); // [D05] jest-dom(prefer-in-document)
    expect(el).toBeChecked(); // [NEG V31n] matcher idiomático
  });
});
