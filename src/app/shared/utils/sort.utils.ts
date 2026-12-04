export type SortDirection = 'asc' | 'desc';

export interface SortState {
  field: string;
  direction: SortDirection;
}

export function toggleSort(current: SortState, field: string): SortState {
  if (current.field === field) {
    return {
      field,
      direction: current.direction === 'asc' ? 'desc' : 'asc'
    };
  }
  return { field, direction: 'asc' };
}

export function toOrderByParam(sort: SortState): string {
  return sort.direction === 'desc' ? `-${sort.field}` : sort.field;
}
