type Group = { id: number; isRequired?: boolean; options: Array<{ id: number; isDefault?: boolean }> };

/**
 * Selección inicial de un producto o combo (Map<grupo, Map<opción, cantidad>>): las opciones marcadas por defecto y, en un grupo
 * obligatorio con UNA sola opción disponible, esa opción (no hay nada que elegir). Recibe los grupos ya filtrados a lo que se ve.
 */
export function buildDefaultSelection(groups: Group[]): Map<number, Map<number, number>> {
  const initial = new Map<number, Map<number, number>>();
  for (const group of groups) {
    const defaults = group.options.filter((o) => o.isDefault);
    const chosen = defaults.length > 0 ? defaults : group.isRequired && group.options.length === 1 ? group.options : [];
    if (chosen.length > 0) initial.set(group.id, new Map(chosen.map((o) => [o.id, 1])));
  }
  return initial;
}
