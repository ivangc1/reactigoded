# Historias con muchos ejemplos juntos

`AllStates` y las que se le parecen pintan muchas copias de un componente en una sola página. axe la mira como una página de
verdad, así que un componente que cumple por separado puede fallar ahí. Al escribir una:

**Un nombre para cada zona.** Dos `Sidebar`, `Navbar`, `Breadcrumb` o `Pagination` con el nombre de serie se llaman igual:

```tsx
<Sidebar aria-label="Barra abierta">…</Sidebar>
<Sidebar aria-label="Barra plegada" collapsed>…</Sidebar>
```

**Un solo `<header>` de página.** `Navbar` es un `<header>`, y dentro de una `<section>` deja de contar como el de la página:

```tsx
<section aria-label="Con enlaces">
  <Navbar>…</Navbar>
</section>
```

**Un nombre para cada campo**, con `Label` o con `aria-label`. El `placeholder` no sirve: desaparece al escribir.

**`defaultValue`, no `value`.** Con `value` y sin su aviso de cambio, el campo se queda clavado y la consola lo dice. Si de verdad es
solo para mirar, `readOnly`.

**En el `play()`, busca por papel** (`canvas.getAllByRole("slider")`), no con `querySelectorAll('[role="slider"]')`: un
`<input type="range">` ya es un `slider` sin llevar el atributo.

`MatrixGrid`, en `src/stories/_matrix.tsx`, pone cada color en su fila.

# Cómo se llaman

En español, salvo lo que ya es el nombre de una prop o de un valor (`Pill`, `Striped`, `KeepMounted`), que es lo que se busca.
Con varias palabras, o con acentos, lo primero es su `name`, escrito como una frase: `SoloLoCierraElBoton` lleva
`name: "Solo lo cierra el botón"`. Cambiarlo no cambia la dirección de la historia, que sale del nombre en el código.

La que solo sirve de prueba empieza por `Prueba` y lleva `tags: ["!autodocs"]`, como `AllStates`: corre igual, y no sale en la
página del componente.
