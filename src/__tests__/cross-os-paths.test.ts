import { describe, it, expect } from "vitest";
import {
  crossOsResolve,
  crossOsRelative,
  crossOsDirname,
} from "../../scripts/check-server-safe-markers.mjs";

/**
 * Las rutas del comprobador de `@server-safe`, en cualquier sistema.
 *
 * Trabaja con `/` en todas partes. En Windows, la raíz de una ruta de red (`//servidor/carpeta`) y la de un disco
 * (`D:`) se apartan antes de resolver y se vuelven a poner: normalizar `//` a `/` se llevaría la primera. Aquí ya
 * van con `/`, así que en Linux y en Windows se prueba lo mismo.
 */
describe("crossOsResolve, crossOsRelative y crossOsDirname", () => {
  describe("ruta de red de Windows: conserva el servidor y la carpeta", () => {
    it("resolve: no pierde `//servidor/carpeta`", () => {
      expect(crossOsResolve("//server/share/repo", "src/utils/cn")).toBe(
        "//server/share/repo/src/utils/cn",
      );
    });

    it("resolve: `..`, dentro de la carpeta", () => {
      expect(crossOsResolve("//host/sh/a/b", "../c")).toBe("//host/sh/a/c");
    });

    it("resolve: desde la propia carpeta", () => {
      expect(crossOsResolve("//host/share", "src")).toBe("//host/share/src");
    });

    it("relative: dentro de la misma carpeta", () => {
      expect(
        crossOsRelative(
          "//server/share/repo/dist/x",
          "//server/share/repo/src/cn",
        ),
      ).toBe("../../src/cn");
    });

    it("relative: entre dos servidores no hay camino, y el resultado empieza por `..`", () => {
      const rel = crossOsRelative("//a/b/repo/x", "//c/d/repo/y");
      expect(rel.startsWith("..")).toBe(true);
    });

    it("dirname: conserva el servidor y la carpeta", () => {
      expect(crossOsDirname("//host/share/a/b")).toBe("//host/share/a");
    });
  });

  describe("disco de Windows", () => {
    it("resolve", () => {
      expect(crossOsResolve("D:/a/repo", "src/cn")).toBe("D:/a/repo/src/cn");
    });

    it("relative, dentro del mismo disco", () => {
      expect(crossOsRelative("D:/a/repo/dist/x", "D:/a/repo/src/cn")).toBe(
        "../../src/cn",
      );
    });
  });

  describe("Linux y macOS", () => {
    it("resolve", () => {
      expect(crossOsResolve("/home/u/repo", "src/cn")).toBe(
        "/home/u/repo/src/cn",
      );
    });

    it("relative", () => {
      expect(crossOsRelative("/repo/dist/x", "/repo/src/cn")).toBe(
        "../../src/cn",
      );
    });
  });
});
