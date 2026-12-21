/**
 * ts-api.test.ts — contrato del adaptador `scripts/lib/ts-api.mjs` (TS 7.1).
 *
 * El gate de markers construye nodos SINTÉTICOS (carriers de objetos/arrays)
 * y lee comment-ranges para decidir si un fichero está marcado. Con TS 7.1 las
 * dos cosas cambiaron de forma silenciosa: la factory acepta la firma vieja y
 * devuelve un nodo malformado sin lanzar (falso negativo del gate), y los
 * comment-ranges salen de `typescript/ast`. Aquí se fija el contrato del
 * adaptador, no el del gate (ese lo cubre `server-safe-gate.test.ts`).
 */
import { describe, it, expect } from "vitest";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as ts from "typescript/ast";
import { JsxEmit, ScriptTarget } from "typescript/sync";
import {
  VALIDATED_TS_MAJOR_MINOR,
  closeTsApi,
  createTsApi,
  getTsApi,
  importTypeScriptModule,
  loadTypeScript,
  parseJsonConfigText,
  parseSourceFile,
  scriptKindFromFileName,
  synthNumericLiteral,
  synthPropertyAssignment,
  synthStringLiteral,
  virtualFileDiagnostics,
  type LoadedTypeScript,
} from "../../scripts/lib/ts-api.mjs";

describe("ts-api — nodos sintéticos con la firma de TS 7.1", () => {
  it("synthPropertyAssignment conserva name e initializer", () => {
    const key = synthStringLiteral("m");
    const value = ts.factory.createIdentifier("performance");
    const pa = synthPropertyAssignment(key, value);
    expect(ts.isPropertyAssignment(pa)).toBe(true);
    expect(pa.name).toBe(key);
    expect(pa.initializer).toBe(value);
    expect(ts.isStringLiteral(pa.name) ? pa.name.text : null).toBe("m");
    expect(ts.isIdentifier(pa.initializer) ? pa.initializer.text : null).toBe("performance");
  });

  it("CONTROL: la llamada estilo TS 6 sobre la factory 7.1 corrompe el nodo SIN lanzar (por eso existe el helper)", () => {
    const key = synthStringLiteral("m");
    const value = ts.factory.createIdentifier("performance");
    const tsSixStyle = ts.factory.createPropertyAssignment as unknown as (
      name: ts.Node,
      initializer: ts.Node,
    ) => ts.PropertyAssignment;
    const broken = tsSixStyle(key, value);
    expect(broken.name).toBe(value);
    expect(broken.initializer).toBeUndefined();
  });

  it("synthPropertyAssignment acepta el `name` de una propiedad parseada y un string", () => {
    const sf = parseSourceFile("p.ts", `const o = { [k]: 1, "s": 2, id: 3 };`);
    const decl = (sf.statements[0] as ts.VariableStatement).declarationList.declarations[0];
    const obj = decl?.initializer as ts.ObjectLiteralExpression;
    const init = synthNumericLiteral(0);
    const props = obj.properties.filter(ts.isPropertyAssignment);
    expect(props).toHaveLength(3);
    for (const p of props) {
      const pa = synthPropertyAssignment(p.name, init);
      expect(pa.name).toBe(p.name);
      expect(pa.initializer).toBe(init);
      // El nombre reutilizado NO se re-parenta: el AST original sigue intacto.
      expect(p.name.parent).toBe(p);
    }
    const fromString = synthPropertyAssignment("id", init);
    expect(ts.isIdentifier(fromString.name) ? fromString.name.text : null).toBe("id");
  });

  it("synthPropertyAssignment rechaza un initializer ausente en vez de construir un nodo roto", () => {
    expect(() => synthPropertyAssignment(synthStringLiteral("x"), undefined as never)).toThrow(/\[ts-api\]/);
  });

  it("synthNumericLiteral/synthStringLiteral: texto exacto y tipo de nodo", () => {
    const n = synthNumericLiteral(12);
    expect(ts.isNumericLiteral(n)).toBe(true);
    expect(n.text).toBe("12");
    const s = synthStringLiteral("ig-x");
    expect(ts.isStringLiteral(s)).toBe(true);
    expect(s.text).toBe("ig-x");
    expect(() => synthNumericLiteral(Number.NaN)).toThrow(/\[ts-api\]/);
  });

  it("un objeto sintético se recorre con forEachChild en orden name → initializer", () => {
    const pa = synthPropertyAssignment(synthStringLiteral("0"), ts.factory.createIdentifier("v"));
    const obj = ts.factory.createObjectLiteralExpression([pa], false);
    const seen: ts.SyntaxKind[] = [];
    const walk = (n: ts.Node): undefined => {
      seen.push(n.kind);
      n.forEachChild(walk);
      return undefined;
    };
    walk(obj);
    expect(seen).toEqual([
      ts.SyntaxKind.ObjectLiteralExpression,
      ts.SyntaxKind.PropertyAssignment,
      ts.SyntaxKind.StringLiteral,
      ts.SyntaxKind.Identifier,
    ]);
  });
});

describe("ts-api — comment ranges de typescript/ast", () => {
  const text = "/** a */\n// b\nconst x = 1; /* c */\nexport {};\n";

  it("leading: posiciones, kind y hasTrailingNewLine exactos", () => {
    const sf = parseSourceFile("c.ts", text);
    const [first] = sf.statements;
    expect(first?.getFullStart()).toBe(0);
    const leading = ts.getLeadingCommentRanges(text, 0) ?? [];
    expect(leading.map((r) => [r.pos, r.end, r.kind, r.hasTrailingNewLine])).toEqual([
      [0, 8, ts.SyntaxKind.MultiLineCommentTrivia, true],
      [9, 13, ts.SyntaxKind.SingleLineCommentTrivia, true],
    ]);
    expect(leading.map((r) => text.slice(r.pos, r.end))).toEqual(["/** a */", "// b"]);
  });

  it("trailing: el comentario tras el `;` del statement (mismos valores que TS 6.0.3)", () => {
    const sf = parseSourceFile("c.ts", text);
    const [first] = sf.statements;
    const end = first?.getEnd() ?? -1;
    expect(end).toBe(26);
    const trailing = ts.getTrailingCommentRanges(text, end) ?? [];
    // Referencia medida con `ts.getTrailingCommentRanges` de TS 6.0.3 sobre el mismo texto:
    // [{ kind: 3, pos: 27, end: 34, hasTrailingNewLine: false }].
    expect(trailing.map((r) => [r.pos, r.end, r.kind, r.hasTrailingNewLine])).toEqual([
      [27, 34, ts.SyntaxKind.MultiLineCommentTrivia, false],
    ]);
    expect(trailing.map((r) => text.slice(r.pos, r.end))).toEqual(["/* c */"]);
  });

  it("el JSDoc queda adjunto al statement (jsDoc) y su tag es legible", () => {
    const sf = parseSourceFile("j.ts", "/**\n * @server-safe\n */\nexport const a = 1;\n");
    const [stmt] = sf.statements;
    const tags = stmt?.jsDoc?.flatMap((d) => d.tags ?? []) ?? [];
    expect(tags.map((t) => t.tagName.text)).toEqual(["server-safe"]);
    expect(ts.getJSDocTags(stmt as ts.Node).map((t) => t.tagName.text)).toEqual(["server-safe"]);
  });
});

describe("ts-api — parseo y config", () => {
  it("parent, getText y getChildren funcionan con el lease remoto ya liberado", () => {
    const src = "export function f(a: number) { return a + 1; }";
    const sf = parseSourceFile("f.ts", src);
    const fn = sf.statements[0] as ts.FunctionDeclaration;
    expect(fn.parent).toBe(sf);
    expect(fn.parameters[0]?.parent).toBe(fn);
    expect(fn.getText(sf)).toBe(src);
    expect(fn.getChildren(sf).length).toBeGreaterThan(0);
    expect(sf.getLineAndCharacterOfPosition(src.indexOf("return"))).toEqual({ line: 0, character: 31 });
  });

  it("scriptKind por extensión: `<T>x` es type assertion en .ts y JSX en .tsx", () => {
    expect(scriptKindFromFileName("a.tsx")).toBe(ts.ScriptKind.TSX);
    expect(scriptKindFromFileName("a.mjs")).toBe(ts.ScriptKind.JS);
    expect(scriptKindFromFileName("a.d.ts")).toBe(ts.ScriptKind.TS);
    const asTs = parseSourceFile("a.ts", "const v = <T>x;");
    const asTsx = parseSourceFile("a.tsx", "const v = <T>x</T>;");
    const initOf = (sf: ts.SourceFile) =>
      (sf.statements[0] as ts.VariableStatement).declarationList.declarations[0]?.initializer;
    expect(ts.isTypeAssertion(initOf(asTs) as ts.Node)).toBe(true);
    expect(ts.isJsxElement(initOf(asTsx) as ts.Node)).toBe(true);
  });

  it("parseJsonConfigText: JSON con comentarios, y error aplanado a texto", () => {
    const ok = parseJsonConfigText("tsconfig.json", '{ // c\n "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }');
    expect(ok.error).toBeUndefined();
    expect(ok.config).toEqual({ compilerOptions: { paths: { "@/*": ["./src/*"] } } });
    const bad = parseJsonConfigText("tsconfig.json", '{ "a": ');
    expect(typeof bad.error).toBe("string");
  });

  it("virtualFileDiagnostics: códigos del fichero virtual (TS2448 por TDZ)", () => {
    const codes = virtualFileDiagnostics(
      "probe.tsx",
      `export function C() { if (typeof window === "undefined") return null; const window = {}; return window; }`,
      { strict: true, noEmit: true, jsx: JsxEmit.Preserve, target: ScriptTarget.ES2022, lib: ["lib.es2022.d.ts", "lib.dom.d.ts"] },
    ).map((d) => d.code);
    expect(codes).toContain(2448);
  });
});

describe("ts-api — ciclo de vida y fail-loud", () => {
  it("instancia compartida única; closeTsApi la cierra y la siguiente es otra", () => {
    const a = getTsApi();
    expect(getTsApi()).toBe(a);
    closeTsApi();
    closeTsApi(); // idempotente
    const b = getTsApi();
    expect(b).not.toBe(a);
    expect(parseSourceFile("x.ts", "export {};").statements.length).toBe(1);
  });

  const startupError = (tsserverPath: string): Error => {
    try {
      createTsApi({ tsserverPath }).close();
    } catch (e) {
      return e as Error;
    }
    throw new Error("createTsApi debía fallar");
  };

  it("fail-loud: binario nativo ausente → error `[ts-api]` inmediato con la causa", () => {
    const missing = join(tmpdir(), "reactigoded-ts-api-no-existe", process.platform === "win32" ? "tsc.exe" : "tsc");
    const error = startupError(missing);
    expect(error.message).toMatch(/^\[ts-api\] no se pudo arrancar la API nativa de TypeScript/);
    expect(error.message).toContain("ejecutable no encontrado");
    expect(error.cause).toBeInstanceOf(Error);
  });

  it("fail-loud: un ejecutable que NO habla el protocolo `--api` → error `[ts-api]`, no un cuelgue", () => {
    // node.exe existe pero rechaza `--api`: el canal no llega a conectar / el handshake falla.
    const error = startupError(process.execPath);
    expect(error.message).toMatch(/^\[ts-api\] no se pudo arrancar la API nativa de TypeScript/);
    expect(error.cause).toBeInstanceOf(Error);
    // La instancia compartida no queda envenenada por el fallo de otra.
    expect(parseSourceFile("y.ts", "export {};").statements.length).toBe(1);
  }, 60_000);
});

// Guard de versión y carga de `typescript`, por el seam de `loadTypeScript(importModule)` y
// `createTsApi(options, { typescript })`: sin instalar otra versión de TypeScript.
describe("ts-api — versión validada y módulos de `typescript` (fail-loud por el seam)", () => {
  const notFound = (specifier: string) =>
    Object.assign(new Error(`Cannot find module '${specifier}' imported from scripts/lib/ts-api.mjs`), {
      code: "ERR_MODULE_NOT_FOUND",
    });
  /** Importador falso: los especificadores de `fakes` responden su fábrica; el resto, el real. Registra lo pedido. */
  const importer = (fakes: Record<string, () => unknown>) => {
    const asked: string[] = [];
    const load = async (specifier: string): Promise<unknown> => {
      asked.push(specifier);
      const fake = fakes[specifier];
      if (fake) return fake();
      return importTypeScriptModule(specifier as Parameters<typeof importTypeScriptModule>[0]);
    };
    return { load, asked };
  };
  const createError = (typescript: LoadedTypeScript): Error => {
    try {
      createTsApi({}, { typescript }).close();
    } catch (e) {
      return e as Error;
    }
    throw new Error("createTsApi debía fallar");
  };

  it("lo instalado: typescript 7.1.x y los tres subpaths que usa el adaptador", async () => {
    const ts = await loadTypeScript();
    expect(ts.error).toBeUndefined();
    expect(ts.versionMajorMinor).toBe(VALIDATED_TS_MAJOR_MINOR);
    expect(ts.version).toMatch(/^7\.1\.\d+$/);
    expect(typeof ts.sync?.API).toBe("function");
    expect(typeof ts.fs?.createFileSystemLayer).toBe("function");
    expect(typeof ts.ast?.isIdentifier).toBe("function");
  });

  it("versión no validada (7.2.0 falsa) → `[ts-api]` que dice 7.1 y pide el corpus de paridad; ni carga los subpaths", async () => {
    const { load, asked } = importer({ typescript: () => ({ version: "7.2.0", versionMajorMinor: "7.2" }) });
    const ts = await loadTypeScript(load);
    expect(asked).toEqual(["typescript"]);
    const error = createError(ts);
    expect(error.message).toMatch(
      /^\[ts-api\] typescript 7\.2\.0 instalado, pero los gates AST se validaron en TypeScript 7\.1\.x/,
    );
    expect(error.message).toContain("VALIDATED_TS_MAJOR_MINOR");
    expect(error.message).toContain("src/_audit/server-safe-ts-parity.test.ts");
  });

  it("el guard vive en createTsApi: módulos reales con solo la versión cambiada → mismo `[ts-api]`", async () => {
    const real = await loadTypeScript();
    expect(createError({ ...real, version: "7.0.9", versionMajorMinor: "7.0" }).message).toMatch(
      /^\[ts-api\] typescript 7\.0\.9 instalado, pero los gates AST se validaron en TypeScript 7\.1\.x/,
    );
  });

  it("TypeScript 6 instalado (entry CJS con `default`) → error de versión, sin buscar `typescript/sync`", async () => {
    const { load, asked } = importer({ typescript: () => ({ default: { version: "6.0.3", versionMajorMinor: "6.0" } }) });
    const ts = await loadTypeScript(load);
    expect(asked).toEqual(["typescript"]);
    expect(createError(ts).message).toMatch(/^\[ts-api\] typescript 6\.0\.3 instalado/);
  });

  it("falta `typescript` → `[ts-api] falta el módulo`, no el ERR_MODULE_NOT_FOUND crudo", async () => {
    const { load } = importer({
      typescript: () => {
        throw notFound("typescript");
      },
    });
    const error = createError(await loadTypeScript(load));
    expect(error.message).toMatch(/^\[ts-api\] falta el módulo `typescript`: Cannot find module 'typescript'/);
    expect((error.cause as { code?: string }).code).toBe("ERR_MODULE_NOT_FOUND");
  });

  it("falta `typescript/sync` con 7.1 instalado → `[ts-api]` con el subpath, la versión y la causa", async () => {
    const { load } = importer({
      "typescript/sync": () => {
        throw notFound("typescript/sync");
      },
    });
    const error = createError(await loadTypeScript(load));
    expect(error.message).toMatch(/^\[ts-api\] falta el módulo `typescript\/sync` \(typescript 7\.1\.\d+ instalado\)/);
    expect(error.cause).toBeInstanceOf(Error);
  });

  it("el motivo ajeno con punto final no se duplica (`on disk. Requiere`, nunca `disk..`)", async () => {
    const real = await loadTypeScript();
    // `new API()` sin paquete de plataforma: mensaje literal de typescript/lib/getExePath.js. `function`, no
    // flecha: createTsApi la invoca con `new`.
    function noBinaryAPI(): never {
      throw new Error(
        "Unable to resolve @typescript/typescript-win32-arm64. Either your platform is unsupported, or you are missing the package on disk.",
      );
    }
    const sync = { ...real.sync, API: noBinaryAPI } as unknown as NonNullable<LoadedTypeScript["sync"]>;
    const error = createError({ ...real, sync });
    expect(error.message).toMatch(/^\[ts-api\] no se pudo arrancar la API nativa de TypeScript/);
    expect(error.message).toContain("missing the package on disk. Requiere `typescript` 7.1.x");
    expect(error.message).not.toContain("..");
  });
});
