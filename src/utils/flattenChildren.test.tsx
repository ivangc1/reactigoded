import { expect, it } from "vitest";
import { Fragment, type ReactNode } from "react";
import { flattenChildren, openFragments } from "./flattenChildren";

const textos = (children: ReactNode) =>
  flattenChildren(children).map((el) => (el.props as { children: string }).children);

it("saca los hijos de los Fragments, en su orden, y descarta lo que no es un elemento", () => {
  expect(
    textos([
      <b key="1">uno</b>,
      <Fragment key="2">
        <b>dos</b>
        {false}
        suelto
        <>
          <b>tres</b>
          {null}
        </>
      </Fragment>,
      [<b key="1">cuatro</b>],
    ]),
  ).toEqual(["uno", "dos", "tres", "cuatro"]);
  expect(flattenChildren(undefined)).toEqual([]);
});

it("`openFragments` conserva también el texto, en su sitio", () => {
  const sueltos = openFragments(
    <>
      uno
      <>
        {2}
        <b>tres</b>
        {false}
      </>
      cuatro
    </>,
  );
  expect(sueltos.map((child) => (typeof child === "object" ? "b" : child))).toEqual(["uno", 2, "b", "cuatro"]);
});

it("cada uno sale con una key distinta", () => {
  const claves = flattenChildren(
    <>
      <b key="a">1</b>
      <Fragment key="b">
        <b key="a">2</b>
        <b>3</b>
      </Fragment>
      <Fragment key="a">
        <b key="a">4</b>
      </Fragment>
      <b key="a:.$a">5</b>
      {[<b key="a">6</b>]}
    </>,
  ).map((el) => el.key);
  expect(claves).toHaveLength(6);
  expect(new Set(claves).size).toBe(6);
});
