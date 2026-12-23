import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Avatar } from "./Avatar";
import { AvatarGroup } from "./AvatarGroup";

/** Lo corriente: una foto que puede faltar. */
const Persona = ({ foto }: { foto: string | null | undefined }) => (
  <Avatar src={foto} alt="Ana Gil" initials="AG" status="online" />
);

describe("Avatar", () => {
  it("con foto, la carga al acercarse, y con `loading` se decide", () => {
    const { rerender } = render(<Avatar src="/ana.png" alt="Ana Gil" />);
    const foto = screen.getByRole("img", { name: "Ana Gil" });
    expect(foto).toHaveAttribute("src", "/ana.png");
    expect(foto).toHaveAttribute("loading", "lazy");
    rerender(<Avatar src="/ana.png" alt="Ana Gil" loading="eager" />);
    expect(foto).toHaveAttribute("loading", "eager");
  });

  it.each([["null", null], ["undefined", undefined], ["vacía", ""], ["que falla", "/rota.png"]])(
    "con una foto %s salen las iniciales, con el nombre y aparte del estado",
    (_caso, foto) => {
      const { container } = render(<Persona foto={foto} />);
      if (foto) fireEvent.error(container.querySelector("img")!);
      expect(container.querySelector("img")).toBeNull();
      const iniciales = screen.getByRole("img", { name: "Ana Gil" });
      expect(iniciales).toHaveTextContent("AG");
      expect(iniciales).not.toContainElement(screen.getByRole("img", { name: "Estado: en línea" }));
    },
  );

  it("si la foto falla y no hay iniciales, queda el nombre", () => {
    const { container } = render(<Avatar src="/rota.png" alt="Ana Gil" />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("img", { name: "Ana Gil" })).toBeEmptyDOMElement();
  });

  it("con otra foto vuelve a probar", () => {
    const { container, rerender } = render(<Persona foto="/rota.png" />);
    fireEvent.error(container.querySelector("img")!);
    rerender(<Persona foto="/nueva.png" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "/nueva.png");
    expect(screen.queryByText("AG")).not.toBeInTheDocument();
  });

  it("`aria-label` gana a `alt`, y se lee una vez", () => {
    render(<Avatar src="/ana.png" alt="Ana" aria-label="Ana Gil" />);
    expect(screen.getAllByRole("img").map((el) => el.getAttribute("alt"))).toEqual(["Ana Gil"]);
  });

  it.each([
    ["con foto y `alt=\"\"`", <Avatar key="foto" src="/ana.png" alt="" />],
    ["solo con iniciales", <Avatar key="iniciales" initials="AG" />],
  ])("%s no se lee nada: el nombre está al lado", (_caso, avatar) => {
    render(avatar);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByText("AG", { ignore: "[aria-hidden]" })).not.toBeInTheDocument();
  });

  it.each(["xs", "sm", "lg", "xl", "2xl"] as const)("size=%s", (size) => {
    render(<Avatar initials="X" size={size} data-testid="a" />);
    expect(screen.getByTestId("a")).toHaveClass("ig-avatar", `ig-avatar-${size}`, { exact: true });
  });

  it("shape=square", () => {
    render(<Avatar initials="X" shape="square" data-testid="a" />);
    expect(screen.getByTestId("a")).toHaveClass("ig-avatar", "ig-avatar-square", { exact: true });
  });

  it("`statusLabel` cambia lo que se lee del estado", () => {
    render(<Avatar initials="X" status="away" statusLabel="Status: away" />);
    expect(screen.getByRole("img", { name: "Status: away" })).toHaveClass("ig-avatar-status-away");
  });
});

describe("AvatarGroup", () => {
  it("renderiza un wrapper con `ig-avatar-group`", () => {
    render(
      <AvatarGroup data-testid="g">
        <Avatar initials="A" />
        <Avatar initials="B" />
      </AvatarGroup>,
    );
    expect(screen.getByTestId("g")).toHaveClass("ig-avatar-group");
  });
});

describe("Avatar — AllStates regression", () => {
  it("AllStates renderiza sizes y AvatarGroup", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Avatar.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    expect(container.querySelectorAll(".ig-avatar").length).toBeGreaterThan(15);
    expect(container.querySelector(".ig-avatar-group")).not.toBeNull();
    expect(container.querySelector(".ig-avatar-square")).not.toBeNull();
  });
});
