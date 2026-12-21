export const UNITS = [
  'pièce(s)',
  'g',
  'kg',
  'ml',
  'cl',
  'L',
  'c.à.s',
  'c.à.c',
  'pincée',
] as const

export type UnitType = (typeof UNITS)[number]