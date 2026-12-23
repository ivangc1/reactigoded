import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useTheme } from "./useTheme";

const html = document.documentElement;
const quitarTema = () => {
  html.removeAttribute("data-theme");
};

/** Hace `cambio` y deja que `MutationObserver` lo entregue, todo en un `act`. */
const trasUn = (cambio: () => void) =>
  act(async () => {
    cambio();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

describe("useTheme", () => {
  beforeEach(quitarTema);
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("dice el tema de `data-theme`, lo cambia y sigue a los demás", async () => {
    html.dataset["theme"] = "dark";
    const uno = renderHook(() => useTheme()).result;
    const otro = renderHook(() => useTheme()).result;
    expect(uno.current.theme).toBe("dark");

    await trasUn(() => {
      uno.current.setTheme("light");
    });
    expect(html).toHaveAttribute("data-theme", "light");
    expect([uno.current.theme, otro.current.theme]).toEqual(["light", "light"]);

    await trasUn(() => {
      html.dataset["theme"] = "dark";
    });
    expect([uno.current.theme, otro.current.theme]).toEqual(["dark", "dark"]);
  });

  it("dos `toggleTheme` seguidos dejan el tema que había", async () => {
    html.dataset["theme"] = "dark";
    const { result } = renderHook(() => useTheme());
    await trasUn(() => {
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe("light");
    await trasUn(() => {
      result.current.toggleTheme();
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe("light");
  });

  it("sin `matchMedia`, como en jsdom, no falla y dice `dark`", () => {
    vi.stubGlobal("matchMedia", undefined);
    const { result, unmount } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("dark");
    unmount();
  });
});
