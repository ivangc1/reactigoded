// Un módulo CommonJS con NodeNext: el paquete es solo ESM, y tipos y valores compilan igual.
import type { ButtonProps } from "reactigoded";
import reactigoded = require("reactigoded");
import plugin = require("reactigoded/postcss");

const props: ButtonProps = { children: "Guardar", variant: "brand" };

export = { Button: reactigoded.Button, props, postcss: { plugins: [plugin({ content: "src" })] } };
