// Un módulo CommonJS con NodeNext: el paquete es solo ESM, y tipos y valores compilan igual.
import type { ButtonProps } from "reactigoded";
import reactigoded = require("reactigoded");
import postcss = require("reactigoded/postcss");
import vite = require("reactigoded/vite");

const props: ButtonProps = { children: "Guardar", variant: "brand" };

export = { Button: reactigoded.Button, props, plugins: [vite({ content: "src" }), postcss({ content: "src" })] };
