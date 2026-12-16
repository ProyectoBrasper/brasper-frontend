/** List filter for master data that is deactivated instead of deleted: only the active ones (the default) or all. */
export type ActiveFilter = 'ACTIVE' | 'ALL';

/** Keeps the active items, or all of them when the filter is `ALL`. */
export function applyActiveFilter<T extends { active: boolean }>(items: readonly T[], filter: ActiveFilter): T[] {
  return filter === 'ALL' ? [...items] : items.filter((item) => item.active);
}

/** Only the active items: what a form offers to pick for a new record. */
export function activeOnly<T extends { active: boolean }>(items: readonly T[]): T[] {
  return items.filter((item) => item.active);
}
