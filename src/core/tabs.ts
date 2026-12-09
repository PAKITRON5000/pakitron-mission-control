/**
 * EV218 (the user, 9-12: «poder gestionar por grupos las pestañas de proyectos que aparecen arriba»): the order of the
 * project tabs. Each project keeps its place (`order`, else the order it was added in); the ones of a group go together,
 * the groups in the order their first project comes. No group is a group too: the projects without one.
 */
export function tabOrder<T extends { group?: string; order?: number }>(ps: T[]): T[] {
  const sorted = ps.map((p, i) => ({ p, k: p.order ?? i, i })).sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.p)
  const key = (p: T): string => p.group?.trim() ?? ''
  const groups: string[] = []
  for (const p of sorted) if (!groups.includes(key(p))) groups.push(key(p))
  return groups.flatMap((g) => sorted.filter((p) => key(p) === g))
}

/** The groups in use, in the order they show. */
export function tabGroups(ps: { group?: string; order?: number }[]): string[] {
  return [...new Set(tabOrder(ps).map((p) => p.group?.trim() ?? '').filter(Boolean))]
}

/** The new `order` of every project after moving one a place left (-1) or right (1) inside its group; undefined if it can't. */
export function moveTab<T extends { id: string; group?: string; order?: number }>(ps: T[], id: string, dir: -1 | 1): Map<string, number> | undefined {
  const tabs = tabOrder(ps)
  const i = tabs.findIndex((p) => p.id === id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= tabs.length || (tabs[i].group?.trim() ?? '') !== (tabs[j].group?.trim() ?? '')) return undefined
  ;[tabs[i], tabs[j]] = [tabs[j], tabs[i]]
  return new Map(tabs.map((p, k) => [p.id, k]))
}
