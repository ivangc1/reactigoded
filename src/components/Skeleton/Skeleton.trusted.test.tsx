/** Lo que mide `Skeleton` con el CSS del navegador. */
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Avatar } from "@/components/Avatar";
import { Skeleton } from "./index";

const caja = (el: Element) => {
  const { width, height } = el.getBoundingClientRect();
  return { width, height, borderRadius: getComputedStyle(el).borderRadius };
};

it.each(["xs", "sm", "md", "lg", "xl", "2xl"] as const)(
  "`shape=\"avatar\" size=\"%s\"` ocupa lo mismo que su `Avatar`, también en una fila estrecha",
  (size) => {
    render(
      <div className="ig-flex" style={{ width: 120 }}>
        <Avatar initials="IG" size={size} data-testid="avatar" />
        <Skeleton shape="avatar" size={size} data-testid="hueco" />
        <Skeleton />
      </div>,
    );
    expect(caja(screen.getByTestId("hueco"))).toEqual(caja(screen.getByTestId("avatar")));
  },
);
