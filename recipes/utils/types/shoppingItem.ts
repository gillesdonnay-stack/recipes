import { AisleCategory } from "./aisles"
import { UnitType } from "./units"

export type ShoppingItem = {
  id: string
  total_quantity: number
  unit: UnitType
  is_checked: boolean
  ingredient: {
    id: string
    name: string
    category: AisleCategory
  }
}