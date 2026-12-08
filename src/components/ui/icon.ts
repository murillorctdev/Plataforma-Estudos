// Conjunto único de ícones: Tabler, 18px, traço 1.6. Espalhe em qualquer <IconAlgo {...ICON} />.
export const ICON = { size: 18, stroke: 1.6, className: 'ui-icon', 'aria-hidden': true } as const;

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}
