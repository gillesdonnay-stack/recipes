import { UnitType } from "./units"

export type RecipeWithIngredients = {
  id: string
  title: string
  servings: number
  instructions: string | null
  recipe_ingredients: {
    id: string
    quantity: number
    unit: UnitType
    ingredient: {
      name: string
    }
  }[]
}