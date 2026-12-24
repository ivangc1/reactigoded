# Publicar igoded.es

`https://igoded.es` es el Storybook de este repo. Se sube a mano, o con un cron, desde el cPanel de
Hostinger, a la carpeta que sirve la raíz del dominio. El cPanel dice cuál es; la última que se apuntó
aquí fue `~/domains/igoded.es/public_html/storybook/`.

## Cómo

```bash
npm ci
npm run build-storybook
```

Después se sube **entera** la carpeta `storybook-static/`, y se borra del servidor lo que ya no esté
en ella. Por ejemplo, con `rsync`:

```bash
rsync -avn --delete storybook-static/ usuario@servidor:la/carpeta/   # solo dice qué haría
rsync -av --delete storybook-static/ usuario@servidor:la/carpeta/
```

`--delete` borra lo que encuentre de más en esa carpeta: mira antes lo que dice la primera orden.

Lleva ficheros que no parecen de la web y que hacen falta: de `services/` y `manifests/` salen las
tablas de props.

## Con `npm run build-storybook`, y no con otra orden

Después de construir el sitio, `scripts/fix-storybook-static.mjs` corrige su HTML: el idioma, que
Storybook deja en inglés, y el título, que para un buscador sería «storybook - Storybook». Con
`storybook build` a secas, o con `build-storybook:chromatic`, sale sin corregir.

Para mirarlo en la web ya publicada:

```bash
curl -s https://igoded.es | grep -oE '<html[^>]*>|<title>[^<]*'
```

Tiene que decir `lang="es"` y un solo título, «Igoded Design System».
