# Gate `1.0.0` estable — mandato de auditoría (cruce A+B)

> **Objeto**: `reactigoded@1.0.0-rc.1` (npm dist-tag `rc`, tag `v1.0.0-rc.1`).
> **Decisión que habilita**: promover a `1.0.0` estable, o rechazarlo.
> **Formato**: dos auditores independientes, sin coordinarse entre ellos.
>
> **Corrección de registro (2026-12-21).** El objeto de la auditoría final es la última rc publicada
> antes de `1.0.0`, no `rc.1`: entre las dos hay cambios en el camino de release y en las herramientas.

---

## 0. Por qué este gate es más duro que el anterior

El gate de rc.1 auditaba un **congelado reversible**: la API quedaba fija, pero seguía siendo pre-release y
`npm install reactigoded` ni siquiera resolvía al paquete.

Este audita el paso a **estable**, y ahí cambian tres cosas a la vez:

1. **`latest` se mueve a 1.0.0.** Hoy apunta a `1.0.0-beta.26`. Quien tenga `reactigoded` instalado a secas
   salta de `beta.26` a `1.0.0` **cruzando los renames BREAKING de rc.1** (`NavbarBrand`→`NavbarLogo`,
   `.ig-tooltip-color-*`, `.ig-input-error/success`). Nadie ha probado ese salto.

   > **Corrección de registro (2026-12-21).** Medido sobre los tarballs publicados, con su integridad
   > comprobada contra el registro: el `beta.26` de **npm** (`95c374e`) ya traía los nombres nuevos
   > y su `dist/` es byte a byte el de `rc.1`, así que quien instaló desde npm **no** cruza los
   > renames. Los cruza quien instaló el **tag git** `v1.0.0-beta.26` (`d3f2328`). Ver CHANGELOG
   > `[1.0.0-rc.2]` → *Migración desde 1.0.0-beta.26*. Lo que sí cruza quien viene de npm es el
   > suelo de Node (`>=24.24.0`): con un Node anterior y un rango de prerelease, npm le instala en
   > silencio `rc.1` o `rc.3` en vez de `1.0.0` (CHANGELOG, «Suelo de Node: `>=24.24.0`»).
   >
   > **Corrección de registro (2026-12-23).** Lo de que quien viene de npm no cruza cambios de nombre
   > valía hasta la rc.4. Con la rc.5 los cruza todo el mundo: CHANGELOG `[1.0.0-rc.5]`, «Nombres que
   > cambian» y «Eliminado».
2. **Semver deja de ser aspiracional.** Cualquier defecto en superficie pública que shippee en 1.0.0 solo se
   arregla con un **2.0.0**. No hay ventana de gracia.
3. **`@server-safe` pasa a ser una promesa a terceros.** Su ADR del eval-sink lleva una *cláusula de
   caducidad* explícita: la frontera declarada se anula «si `@server-safe` pasa a frontera de confianza sobre
   código no auditado». **Parte del trabajo es decidir si 1.0.0 dispara esa cláusula.**

El criterio de aceptación no es «no encontré nada». Es **«barrí X con el predicado Y, y lo que no cubrí lo
declaro»**.

---

## 1. Reparto A/B — ninguna celda en tierra de nadie

| | **Auditor A** | **Auditor B** |
|---|---|---|
| Entorno | Windows · Node 24 · PowerShell | Linux/WSL · Node 24.24.0 (engine floor) · bash |
| Resolución | NodeNext, drive letters, rutas UNC | Bundler, ext4, symlinks |
| Dueño de | matriz CI, packaging del tarball, `.d.ts` bajo NodeNext | engine mínimo, gate `@server-safe`, runtime SSR/Edge |
| Consumer sintético | Next.js App Router (RSC) | Vite + SSR manual |

**Celdas no reproducibles**: si no puedes ejecutar una, **dilo explícitamente** en el informe en vez de
omitirla. Una celda silenciada es peor que una declarada.

> **Corrección de registro (2026-12-21).** La celda B decía «Node 22.12 (engine floor)». El suelo fue
> 22.12.0 en rc.1, 22.22.2 desde rc.2 y es **24.24.0** desde la decisión del dueño del 2026-12-21
> (`engines.node` y CI; Node 22 sale de la matriz). La auditoría cruzada final usa 24.24.0.

---

## 2. Qué NO cuenta como hallazgo

Estos ya están documentados con su razón. Re-reportarlos es ruido; **atacar su razón sí es un hallazgo**:

- **Residuales por diseño del gate** (`docs/server-safe-limitations.md`): data-flow/provenance (§141),
  frontera del eval-sink (token-en-su-sitio vs token-ensamblado), sobre-flagueo deliberado (§373),
  P-M2-PROSE, y lo declarado fuera de mandato.
- **Diferidos con línea**: `process.env` con guard, patas workerd/Deno de #190, los 10 `EDGE_MISSING`
  sobre-estrictos, `console.clear`, `typescript@7`, go-to-definition al source, `attw` como gate.
- **`latest` apuntando a `beta.26`** en rc.1 — conocido y documentado. Lo que **sí** es hallazgo es lo que
  pase al moverlo.
- **Confirmar que un gate existente funciona.** No es hallazgo. Romperlo, sí.

**Un hallazgo válido demuestra que una razón declarada ya no aguanta sobre los hechos de hoy**, o abre
terreno que ningún documento cubre.

---

## 3. Ejes sembrados — verificados, no hipotéticos

No son pistas gratis: son puntos de partida **confirmados contra el código**, para que nadie los descubra en
la última hora.

### 3.1 El gate del freeze es **unidireccional**

`scripts/check-public-api-names.mjs`, línea 19, literal: *«El test comprueba `JSON ⊆ dist`, nada más.»*

Caza que un nombre congelado desaparezca o se renombre. **No caza lo contrario**: superficie pública que
existe en `dist` y **no** está en el freeze shippea **sin congelar** y sin que nadie se entere.

> **Corrección de registro (2026-12-23).** Desde rc.5 va en los dos sentidos para las clases de los
> componentes: una que no esté en la lista hace fallar el gate. Y `scripts/check-public-api-signatures.mjs`
> guarda las props y los tipos que se publican: cualquier cambio sale en el PR. Siguen fuera, a
> propósito, las clases de `utilities.css` y las variables `--ig-*` que no están en la lista: pueden
> cambiar en una versión menor (`docs/CSSAPI.mdx` y `docs/DesignTokens.mdx` lo dicen).

Preguntas a responder con datos: ¿qué hay hoy en `dist` (clases `ig-*`, data-attrs emitidos, custom
properties, exports de tipos) que **no** esté en `public-api-names.json`? ¿Algo de eso es de facto público —
lo usaría un consumer razonable, aparece en docs o stories? En 1.0.0, ¿queda congelado *de hecho* aunque no
*de derecho*?

### 3.2 El salto `beta.26` → `1.0.0` cruzando los renames

Nadie lo ha ejecutado. Monta un consumer real sobre `beta.26` usando las clases y componentes viejos
(`NavbarBrand`, `.ig-tooltip-color-brand`, `.ig-input-error`, `state="error"`), actualiza a `1.0.0-rc.1`, y
**mide qué se rompe y cómo de silencioso es el fallo**. Un rename de clase CSS no da error de compilación:
da un componente sin estilo. ¿Lo avisa algo?

> **Corrección de registro (2026-12-21).** La premisa vale solo para el **tag git** `v1.0.0-beta.26`
> (`d3f2328`). El `beta.26` de npm ya traía los nombres nuevos (ver la corrección del §0.1), y el
> CHANGELOG `[1.0.0-rc.2]` ya lo había medido. El salto que sí falta medir en 1.0.0 es el del suelo
> de Node.
>
> **Corrección de registro (2026-12-23).** Con la rc.5 hay que medirlo otra vez, y desde el `beta.26`
> de npm: cambian muchos más nombres, y también props. Un componente o una prop que ya no está lo dice
> TypeScript; una clase escrita a mano no lo dice nada.

### 3.3 La cláusula de caducidad del eval-sink

El ADR declara la frontera del eval-sink como residual **bajo el modelo opt-in/first-party**: el «atacante»
sería un autor saboteando su propio marcador. Argumenta con hechos si 1.0.0 —paquete público, consumers de
terceros, provenance firmada— cambia ese modelo de amenaza. Si lo cambia, la frontera declarada deja de ser
legítima y pasa a ser un hueco.

### 3.4 Superficie de tipos bajo configuraciones de consumer

`exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `moduleResolution: node16|nodenext|bundler`, `strict`
en todas sus variantes, y `skipLibCheck: false`. Las 2 fronteras EOPT documentadas no cuentan (§2); lo que
cuenta es cualquier **otra** combinación que rompa.

---

## 4. Estándar de evidencia — no negociable

Este apartado existe porque los fallos más caros de la campaña anterior **no fueron bugs no encontrados,
sino afirmaciones con más confianza de la que la evidencia sostenía**.

1. **Toda afirmación lleva su medición.** Comando y salida. «Revisé X y está bien» no vale.
2. **Separa MEDIDO de INFERIDO en cada hallazgo.** Haber medido un efecto **no** verifica tu explicación de
   la causa. Si la causa es inferida, dilo — y di qué experimento la confirmaría.
3. **Un resultado vacío solo prueba ausencia si el predicado podía cazar el objetivo.** Antes de escribir «no
   existe / no encontrado», declara el predicado y su cobertura. Un `grep` por el nombre equivocado no es
   evidencia de nada.
4. **Prohibido el sello sin comprobación.** No escribas «verificado», «permanente», «cubierto» o
   «garantizado» sin haber comprobado el alcance de esa palabra. Un log de CI **no** es permanente
   (caduca); un dist-tag **no** es evidencia (es un puntero mutable).
5. **Nada de referencias hacia adelante.** No afirmes cobertura apoyándote en algo que no está en el árbol
   que auditaste.
6. **Distingue fallo-de-entorno de regresión** antes de reportar. Re-ejecuta con caché limpia.

---

## 5. Criterio de parada

Cada auditor entrega **≥3 hallazgos [NUEVO]**, o una **declaración de agotamiento** que enumere: ejes
barridos, predicado usado en cada uno, y qué queda fuera de su cobertura.

«No encontré nada» sin esa declaración **no cierra el gate** — es indistinguible de no haber mirado.

---

## 6. Formato de entrega

Por hallazgo:

- **ID y severidad** — BLOCKER (rompe a un consumer en 1.0.0 y solo se arregla con 2.0) · HIGH (fallo
  silencioso o pérdida de datos) · MEDIUM (DX/packaging) · LOW (doc/ruido).
- **Reproducción** — comandos exactos, entorno, salida.
- **Medido vs inferido** — explícito.
- **Blast radius en 1.0.0** — qué le pasa a un consumer real, y si el arreglo posterior sería major.
- **Recomendación** — arreglar / declarar como limitación / diferir con línea.

Al final: **veredicto GO / NO-GO** para promover a estable, y si es GO, condicionado a qué.

---

## 7. Anti-teatro

Se rechazan, y se dicen rechazados:

- Hallazgos que exigen un adversario que el modelo de amenaza excluye (autor saboteando su propio código
  first-party), **salvo** que el argumento sea precisamente que 1.0.0 cambia ese modelo (§3.3).
- Reformulaciones de residuales documentados sin atacar su razón.
- «Podría fallar si…» sin una reproducción.
- Cobertura falsa: cazar 1 de ∞ escrituras equivalentes y presentarlo como clase cerrada.

---

## 8. Contexto de partida

- **Estado**: `1.0.0-rc.1` publicado, API congelada (332 clases + 2 classHooks + 6 data-attrs + 37 tokens
  Tier-2), `verify` completo en verde, release automatizado por tag con Trusted Publishing (OIDC) y
  provenance firmada.

  > **Corrección de registro (2026-12-21).** Las cifras del freeze son las de rc.1. Hoy
  > `src/_audit/public-api-names.json` congela **336** clases, **2** entradas de classHooks
  > (`ig-step-interactive` y el prefijo de los 12 `ig-tooltip-place-*`: 13 nombres), **8**
  > data-attrs, **41** tokens Tier-2 y **1** custom property de componente (`--ig-progress-percent`),
  > más el inventario nominal de exports por entry. Y la última versión publicada, a esa fecha, es
  > `1.0.0-rc.3`.
  >
  > **Desde rc.5** la lista cambia mucho, porque el paquete aún no lo usaba nadie: el CHANGELOG de
  > `[1.0.0-rc.5]` dice qué nombres se van y por cuáles se cambian. Las cifras salen de
  > `npm run test:public-api`.
- **Lectura previa obligatoria**: `CHANGELOG.md` (sección `1.0.0-rc.1`, incluidas *Limitaciones conocidas* y
  *Diferido*), `docs/server-safe-limitations.md` entero, `docs/RC1_DECISIONS.md`, `docs/POST_RC1_BACKLOG.md`.
- **Deriva conocida sin cerrar**: `docs/RC1_GATE_REVIEW.md` (líneas 95 y 1719) documenta
  `npm ci --legacy-peer-deps`, estado muerto desde el fix de `overrides` (#138; esos `overrides` de
  plugins ESLint se retiraron después, al migrar el lint a Oxlint). Reportarla **no** cuenta como
  hallazgo; ya está aquí.

**Este gate + el cruce A+B ES el check de promoción a estable.** No hay checklist humano adicional detrás.

---

## 9. Congelación entre la última rc y `1.0.0`

La última rc existe para ejecutar entero, una vez, el camino que publicará `1.0.0`. Eso solo prueba algo si
`1.0.0` sale del mismo árbol. Entre los dos tags solo pueden cambiar:

- `package.json` y `package-lock.json`, **únicamente** en el campo `version`;
- `README.md` y `CHANGELOG.md`;
- `docs/`, para registrar el veredicto de este gate.

El lock se congela como todo lo demás: refrescarlo publicaría `1.0.0` con herramientas que la rc no ejecutó.
Por eso «todo en su última versión» (`npm outdated` vacío, salvo las excepciones escritas en `package.json`)
se mide al cortar la rc, no al cortar `1.0.0`. Cualquier otro cambio exige otra rc o espera a `1.0.1`.

Comprobación, con el bump de `1.0.0` ya commiteado y el tag de la última rc en `RC` (Git Bash):

```bash
RC=v1.0.0-rc.5   # la última publicada
# 1. Nada fuera de la lista: exit 0 y sin salida.
git diff --exit-code "$RC" HEAD -- . ':!package.json' ':!package-lock.json' ':!README.md' ':!CHANGELOG.md' ':!docs'
# 2. En package.json y en el lock, solo la versión: 3 líneas quitadas y 3 añadidas, todas `"version"`.
git diff -U0 "$RC" HEAD -- package.json package-lock.json | grep -E '^[-+] '
# 3. El tarball solo difiere del publicado en CHANGELOG.md, README.md y package.json.
npm run build && npm diff --diff="reactigoded@${RC#v}" --diff=. --diff-name-only
```
