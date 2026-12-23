# D5 — Stepper `defaultActive` + modo uncontrolled

**Fecha**: 2026-05-17
**Estado**: ✅ **IMPLEMENTADO en beta.24** (gate review claudegate3). En rc.5 (2026-12-23) cambia lo que es un
paso; `active`, `defaultActive` y `onActiveChange` siguen igual.
**Origen**: C.2 callback rename + patrón controlled/uncontrolled DS-wide

## Desde rc.5: una lista de botones

| Decisión | Por qué | Descartado |
|---|---|---|
| Cada paso que se puede pulsar es un `<button>`, y Tab va de uno a otro | Es una lista de botones, como `Pagination`. Un `<fieldset disabled>` los bloquea y el navegador hace el resto | Un solo paso en el orden de Tab y las flechas para los demás: eso es de las pestañas y los radios, y nada avisa de que aquí también. Una flecha cambiaba de paso, y con un padre que tarda el foco se quedaba atrás |
| `<ol>` y `<li>`, también cuando solo informa | Se oye cuántos pasos son y en cuál se está | `role="group"`: no dice cuántos |
| La etiqueta es el contenido de `Step`, y se ve siempre | Con una prop `label` que solo se pintaba con `labeled`, lo fácil era perderla sin aviso | Deducir `labeled` de las etiquetas en React: no ve las de un `Step` que va dentro de un componente tuyo. Lo mira el CSS |
| `active` igual al número de pasos: todos completados | Es como termina un asistente | Una prop más. Dejarlo en el último: nunca salía completado |
| `Step` lee su número y su estado de un contexto | Vale dentro de un componente tuyo, de un Fragment y desde un Server Component | `cloneElement`: solo llega al hijo directo |

Las flechas y el foco que se nombran más abajo ya no existen.

## Contexto

Pre-D5, `Stepper` era el último componente del DS con estado público que rompía el patrón controlled/uncontrolled DS-wide:

```tsx
export interface StepperProps {
  active: number;                                  // ← OBLIGATORIO
  onActiveChange?: (next: number) => void;
  // ...
}
```

Sin modo uncontrolled, el consumer DEBE gestionar el estado externamente incluso para casos sencillos:

```tsx
// Pre-D5 — requiere useState siempre, aunque no necesites observar transiciones.
const [step, setStep] = useState(0);
<Stepper active={step} onActiveChange={setStep}>{steps}</Stepper>
```

Esto rompe la simetría con Pagination (D3), Sidebar (D4), Tabs, Accordion, Slider, Rating, ThemeToggle — todos con patrón `value?` + `defaultValue?` + `onValueChange?`.

## Decisión

Stepper adopta el patrón DS-wide:

```ts
export interface StepperProps {
  active?: number;                                 // opcional → controlled o ausente
  defaultActive?: number;                          // valor inicial en uncontrolled (default 0)
  onActiveChange?: (next: number) => void;         // callback (sigue C.2 rename)
  // ...
}
```

### Semántica de modos

| Props pasados | Modo | Interactive |
|---|---|---|
| `active=N` | Controlled | NO (sin callback no hay forma de aplicar transición) |
| `active=N, onActiveChange=fn` | Controlled | SÍ (callback es el único vector de cambio) |
| `defaultActive=N` (o nada) | Uncontrolled | SÍ (estado interno + opcional observer) |
| `defaultActive=N, onActiveChange=fn` | Uncontrolled + observer | SÍ |

Razonamiento de "controlled-sin-callback queda presentational": habilitar keyboard nav cuando no hay forma de aplicar la transición es confuso — el focus se movería visualmente pero `aria-current` quedaría congelado. La decisión coincide con la API pre-D5 (que tenía esta semántica intencionalmente).

### Razonamiento de "uncontrolled-siempre-interactive"

Si el consumer pasa `defaultActive` (o nada), está pidiendo un valor inicial mutable. Sin keyboard nav / clicks ese valor sería un display estático sin razón de ser — caso degenerate. La API canónica para "stepper estático" sigue siendo controlled + sin callback.

## Implementación

```tsx
// Stepper.tsx
const { value: rawActive, setValue: setActive } = useControllableState<number>({
  value: active,
  defaultValue: defaultActive ?? 0,
  onChange: onActiveChange,
});

const isControlled = active !== undefined;
const interactive = !isControlled || onActiveChange !== undefined;

// Keyboard handlers + click handler invocan `setActive(nextIdx)` en
// ambos modos. useControllableState resuelve internamente:
// - Controlled: NO actualiza state interno, llama onChange.
// - Uncontrolled: actualiza state interno + llama onChange si está.
```

`useControllableState` ya emite dev-warn de "controlled without onChange" — patrón DS-wide reutilizado.

## Tests añadidos (Stepper.test.tsx)

Nuevo `describe("Stepper — modo uncontrolled (D5 beta.24)")` con 7 casos:

1. Sin `active` arranca en `defaultActive` (default 0).
2. `defaultActive=N` setea el valor inicial.
3. Uncontrolled siempre es interactive (dots focuseables sin `onActiveChange`).
4. ArrowRight actualiza estado interno sin callback consumer.
5. Click en step actualiza estado interno sin callback consumer.
6. `onActiveChange` en uncontrolled actúa como observer.
7. Controlled sin `onActiveChange` queda presentational (regression guard del comportamiento pre-D5).

## API pública pre-D5 vs D5

| Antes | Después |
|---|---|
| `active: number` (obligatorio) | `active?: number` (opcional) |
| — | `defaultActive?: number` (nuevo, opcional, default 0) |
| `onActiveChange?: (next: number) => void` | (sin cambio) |

**No breaking change**: consumers que pasaban `active` siguen funcionando idénticamente. Consumers que pasaban `active` + `onActiveChange` también. La adición de uncontrolled solo abre comportamientos nuevos sin remover ninguno.

## Dev-warn

`useControllableState` emite "controlled without onChange" si `active` está definido pero `onActiveChange` está omitido — comportamiento DS-wide. La validación de `active` out-of-range (B-05) se preserva pero solo aplica en modo controlled (los valores que vengan del propio Stepper en uncontrolled siempre están en rango).

## Patrón organizacional consolidado

D5 cierra el último componente de estado del DS que rompía la simetría. Todos los componentes con estado interno ahora siguen el mismo patrón:

| Componente | Prop controlled | Prop uncontrolled | Callback |
|---|---|---|---|
| Accordion | `value` | `defaultValue` | `onValueChange` |
| Pagination | `page` | `defaultPage` | `onPageChange` |
| Rating | `value` | `defaultValue` | `onValueChange` |
| Sidebar | `collapsed` | `defaultCollapsed` | `onCollapsedChange` |
| Slider | `value` | `defaultValue` | `onValueChange` |
| Stepper | `active` | `defaultActive` | `onActiveChange` |
| Tabs | `value` | `defaultValue` | `onValueChange` |
| ThemeToggle | `theme` | `defaultTheme` | `onThemeChange` |

`Switch`, como `Checkbox` y `Radio`, es un campo de HTML: `checked`, `defaultChecked` y `onChange`, con el evento.
