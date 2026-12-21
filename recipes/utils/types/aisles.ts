export const AISLE_ORDER = [
  'Fruits & Légumes',
  'Frais & Crémerie',
  'Viandes & Poissons',
  'Épicerie Salée',
  'Épicerie Sucrée',
  'Boissons',
  'Surgelés',
  'Hygiène & Maison',
  'Autre',
] as const

export type AisleCategory = (typeof AISLE_ORDER)[number]