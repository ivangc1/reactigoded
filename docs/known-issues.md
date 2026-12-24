# Problemas conocidos — reactigoded

Lo que falla fuera de este repo o se ha dejado para después, con el motivo y con lo que haría
cambiar la decisión.

## Abierto

### En un iframe, una raya a la derecha de la página

`base.css` le pone `scrollbar-gutter: stable` a `<html>`: guarda el sitio de la barra de
desplazamiento, para que la página no se mueva cuando aparece o cuando un `Dialog` la quita. En una
página normal ese hueco se pinta con su fondo. Dentro de un iframe (StackBlitz, un widget),
Chromium no lo pinta, y mientras no hay barra se ve lo que haya detrás: 8 px del color de fuera
(Chromium 161, 2026-12-23). Si se nota, `html { scrollbar-gutter: auto }` en esa página, como hace
nuestro Storybook. No se cambia para todos: fuera de un iframe, es lo que evita el salto.

## Cerrado

### `attw` no es un control de la CI

`@arethetypeswrong/cli` mira si los tipos de un paquete se encuentran desde cada `moduleResolution`.
Aquí eso lo hace `npm run test:consumer-pack` con el compilador de verdad: instala el paquete en un
proyecto limpio y lo tipa con TypeScript 5.9, 6.0 y 7.1 en `Bundler`, `NodeNext` y `Node16`, también
desde CommonJS y con los imports de CSS, y después lo carga con `require()`.

- **Como dependencia, no**: `@arethetypeswrong/core` fija `typescript` 5.6.1-rc, y volvería a haber
  dos TypeScript en el repo.
- **En la CI con `npx`, tampoco**: cada ejecución bajaría dependencias que el lockfile no fija.

A mano sigue valiendo, y sale sin avisos (2026-12-23):

```bash
npx --yes @arethetypeswrong/cli@0.18.6 --pack . --profile esm-only
```

El perfil es el de un paquete solo ESM: deja fuera `node10`, que no lee `exports`, y el aviso de que
desde CommonJS los tipos son los de un módulo ES. Es verdad, y con `Node16` pide un atributo en el
import: está en la sección «TypeScript» del README.

### Los imports de CSS no tenían tipos

Desde TypeScript 6, un `import "reactigoded/styles/design.css"` sin tipos da `TS2882`. Cada subpath
CSS declara ahora `types`, y todos apuntan al mismo fichero (`dist/styles/css-side-effect.d.ts`, un
`export {}` que escribe `vite.lib.config.ts`). Quien tuviera `declare module "*.css"` por esto puede
quitarlo o dejarlo.
