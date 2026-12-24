# Seguridad

Si encuentras un fallo de seguridad, no abras una issue: cuéntalo en privado con
[este formulario](https://github.com/ivangc1/reactigoded/security/advisories/new). Solo lo ve quien mantiene el
repositorio.

Di qué versión usas y cómo se reproduce. Se arregla en la última versión publicada; las anteriores no reciben parches.

## Comprobar lo que tienes instalado

Cada versión se publica desde la CI de este repositorio, con una firma que dice de qué commit sale. Para comprobar la de tu
proyecto:

```bash
npm audit signatures
```
