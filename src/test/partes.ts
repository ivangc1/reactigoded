import nombres from "@/_audit/public-api-names.json";

const DE_COMPONENTES = new Set(nombres.classes);

/** Si es parte de un componente del DS, y no algo que la historia coloca con clases sueltas. */
export const esParte = (el: Element): boolean => [...el.classList].some((clase) => DE_COMPONENTES.has(clase));
