"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { focusedFrom } from "@/utils/focusedFrom";
import { isHidden, watchShown } from "@/utils/isHidden";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { useControllableState } from "@/hooks/useControllableState";
import { TabsContext, type MountedTab } from "./TabsContext";

export type TabsVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export type TabsAppearance = "underline" | "pills";

export type TabsOrientation = "horizontal" | "vertical";

export interface TabsProps<T extends string = string>
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  /**
   * El `value` de la pestaña elegida, si la llevas tú. Puede ser de un tipo tuyo
   * (`"perfil" | "pagos"`), y `onValueChange` lo recibe.
   */
  value?: T | undefined;
  /**
   * El de la elegida al empezar, si la lleva el componente. Si esa pestaña llega
   * más tarde se elige entonces, salvo que ya se haya usado otra.
   */
  defaultValue?: NoInfer<T> | undefined;
  /** Se llama con el `value` de la que se elige. */
  onValueChange?: ((value: T) => void) | undefined;
  /**
   * Color de la pestaña elegida. Sin él, el de `secondary`; en píldoras, solo en
   * el texto: el relleno es neutro.
   */
  variant?: TabsVariant | undefined;
  /** La elegida, con una línea (por defecto) o, en `"pills"`, con relleno. */
  appearance?: TabsAppearance | undefined;
  /**
   * En `"vertical"`, la lista va al lado del panel y se recorre con ↑ y ↓. Si al panel no le
   * quedan 8rem, va debajo.
   */
  orientation?: TabsOrientation | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/** Una pestaña que ha dejado de estar. */
interface LostTab extends MountedTab {
  hadFocus: boolean;
  nearest: HTMLButtonElement[];
}

const firstEnabled = (tabs: readonly MountedTab[]) => tabs.find((tab) => !tab.disabled) ?? tabs[0];

/** Las que no esconde tu CSS: a las demás no puede ir el foco. Si las esconde todas, todas. */
function shownOf(tabs: readonly MountedTab[]) {
  const shown = tabs.filter(({ node }) => {
    const list = node.closest('[role="tablist"]');
    return !list || !isHidden(node, list);
  });
  return shown.length > 0 ? shown : tabs;
}

/** Las de su lista, por el orden en que la siguen: ella, las de detrás y las de delante. */
function nearestTo(node: HTMLButtonElement) {
  const list = node.closest('[role="tablist"]')?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  const all = [...(list ?? [])];
  const at = all.indexOf(node);
  return [...all.slice(at), ...all.slice(0, at).reverse()];
}

/**
 * Tabs — una lista de pestañas (`TabsList`, con un `TabsTrigger` cada una) y sus
 * paneles (`TabsContent`).
 *
 * Con `value` y `onValueChange` la elegida la llevas tú; con `defaultValue`, el
 * componente. Sin ninguno de los dos se elige la primera que no esté
 * deshabilitada, pero no en el servidor: con SSR, pasa `defaultValue`.
 *
 * Con Tab se entra en la lista por la elegida, y las flechas (← y →, o ↑ y ↓ en
 * vertical), Inicio y Fin pasan de una a otra y la eligen. El foco no va a las que
 * esconde tu CSS: si es la elegida, se entra por la primera que se ve.
 *
 * Si se quita la elegida, se elige la de detrás o, si era la última, la de
 * delante, y se llama a `onValueChange`; con `value`, la que sigue la decides
 * tú. Si tenía el foco, lo recoge la que queda elegida o la de al lado.
 *
 * @example
 * <Tabs defaultValue="perfil">
 *   <TabsList aria-label="Cuenta">
 *     <TabsTrigger value="perfil">Perfil</TabsTrigger>
 *     <TabsTrigger value="seguridad">Seguridad</TabsTrigger>
 *   </TabsList>
 *   <TabsContent value="perfil">Datos personales</TabsContent>
 *   <TabsContent value="seguridad" keepMounted>Contraseña y 2FA</TabsContent>
 * </Tabs>
 */
export function Tabs<T extends string = string>({
  value,
  defaultValue,
  onValueChange,
  variant,
  appearance = "underline",
  orientation = "horizontal",
  className,
  children,
  onFocus,
  ref,
  ...rest
}: TabsProps<T>) {
  const baseId = useId();
  const {
    value: selected,
    setValue,
    isControlled,
  } = useControllableState<string>({
    component: "Tabs",
    prop: "value",
    value,
    defaultValue: defaultValue ?? "",
    // De un `TabsTrigger` solo se sabe que es un `string`.
    onChange: onValueChange as ((value: string) => void) | undefined,
  });

  // Por orden de llegada. `mounted` está al día en los efectos; `tabs` es lo que
  // se ha pintado.
  const mounted = useRef(new Map<HTMLButtonElement, MountedTab>());
  const [tabs, setTabs] = useState<readonly MountedTab[]>([]);
  const lost = useRef<LostTab[]>([]);
  // Lo que pide `defaultValue` si su pestaña aún no está. Se elige cuando llega,
  // salvo que ya se haya usado otra.
  const late = useRef<string>(undefined);

  const register = useCallback((node: HTMLButtonElement, tab: MountedTab | null) => {
    const before = mounted.current.get(node);
    if (before && before.value !== tab?.value) {
      // Si se está quitando, aún está en la página y con el foco. Si no, es que
      // ha cambiado de `value`: con `key={i}`, ahora es la siguiente.
      const hadFocus = node === focusedFrom(node);
      lost.current.push({ ...before, hadFocus, nearest: nearestTo(node) });
    }
    if (tab) mounted.current.set(node, tab);
    else mounted.current.delete(node);
    setTabs([...mounted.current.values()]);
  }, []);
  const setSelected = useCallback(
    (next: string) => {
      late.current = undefined;
      setValue(next);
    },
    [setValue],
  );

  const warnedRef = useRef(false);
  useIsoLayoutEffect(() => {
    const gone = lost.current;
    lost.current = [];
    const all = [...mounted.current.values()];
    const find = (wanted: string | undefined) => all.find((tab) => tab.value === wanted);
    const heirOf = ({ nearest }: LostTab) =>
      firstEnabled(shownOf([...nearest.flatMap((node) => mounted.current.get(node) ?? []), ...all]));

    const focused = gone.find((tab) => tab.hadFocus && !tab.node.isConnected);
    if (focused && document.activeElement === document.body) {
      (find(selected) ?? heirOf(focused))?.node.focus();
    }

    if (!isControlled && late.current !== undefined && find(late.current)) {
      setValue(late.current, { silent: true });
      late.current = undefined;
      return;
    }
    if (find(selected)) return;
    const first = firstEnabled(shownOf(all));
    if (!first) return;
    // Si sigue en la página sin ser otra no se ha quitado: la esconde React
    // (`Suspense`, `Activity`), y puede volver.
    const chosen = gone.find(
      ({ node, value }) => value === selected && (!node.isConnected || mounted.current.has(node)),
    );
    if (!isControlled && chosen && late.current === undefined) {
      setSelected((heirOf(chosen) ?? first).value);
      return;
    }
    if (import.meta.env.DEV && !warnedRef.current && selected !== "" && (isControlled || selected === defaultValue)) {
      warnedRef.current = true;
      console.warn(
        isControlled
          ? `[reactigoded] <Tabs value="${selected}">: no hay ningún <TabsTrigger> con ese \`value\`, así que no se ve ningún panel.`
          : `[reactigoded] <Tabs defaultValue="${selected}">: no hay ningún <TabsTrigger> con ese \`value\`. Mientras no llegue se elige "${first.value}".`,
      );
    }
    if (!isControlled) {
      late.current ??= selected || undefined;
      setValue(first.value, { silent: true });
    }
  });

  const warnedTwiceRef = useRef(false);
  useEffect(() => {
    if (!import.meta.env.DEV || warnedTwiceRef.current) return;
    const twice = tabs.find((tab, i) => tabs.findIndex(({ value }) => value === tab.value) !== i);
    if (!twice) return;
    warnedTwiceRef.current = true;
    console.warn(
      `[reactigoded] <Tabs>: hay más de un <TabsTrigger value="${twice.value}">, y se eligen a la vez. Dale a cada uno su \`value\`.`,
    );
  }, [tabs]);

  // Con Tab se entra en la lista por la elegida. Si no se ve, o si ninguna tiene ese
  // `value`, por la primera que se ve.
  const [standIn, setStandIn] = useState<string>();
  useIsoLayoutEffect(() => {
    const list = tabs[0]?.node.closest('[role="tablist"]');
    if (!list) return;
    const sync = () => {
      const shown = shownOf(tabs);
      const next = shown.some((tab) => tab.value === selected) ? undefined : firstEnabled(shown)?.value;
      if (next !== standIn) setStandIn(next);
    };
    sync();
    return watchShown(list, sync);
  }, [tabs, selected, standIn]);
  const tabStop = standIn ?? selected;

  const ctxValue = useMemo(
    () => ({ selected, setSelected, baseId, orientation, register, tabStop }),
    [selected, setSelected, baseId, orientation, register, tabStop],
  );

  return (
    <TabsContext.Provider value={ctxValue}>
      <div
        {...rest}
        ref={ref}
        onFocus={(e) => {
          late.current = undefined;
          onFocus?.(e);
        }}
        className={cn(
          "ig-tabs",
          variant && `ig-tone-${variant}`,
          appearance === "pills" && "ig-tabs-pills",
          orientation === "vertical" && "ig-tabs-vertical",
          className,
        )}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
}
