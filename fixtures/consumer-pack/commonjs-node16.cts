// El mismo módulo con Node16: solo pasan los tipos, y con este atributo. Lo dice el README.
import type { ButtonProps } from "reactigoded" with { "resolution-mode": "import" };
// @ts-expect-error -- TS1541: sin el atributo no compila.
import type { CardProps } from "reactigoded";
// @ts-expect-error -- TS1471: los valores, tampoco.
import reactigoded = require("reactigoded");

const props: ButtonProps = { children: "Guardar", variant: "brand" };

export = props;
