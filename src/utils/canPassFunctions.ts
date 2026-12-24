import * as React from "react";

/**
 * En un Server Component no se pueden pasar funciones, y a su React le falta `useState`.
 *
 * @server-safe
 */
export const CAN_PASS_FUNCTIONS = "useState" in React;
