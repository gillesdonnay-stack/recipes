import { createClient } from '@/utils/supabase/client'
import { ShoppingItem } from './types/shoppingItem'
import { UnitType } from './types/units'
import { AisleCategory } from './types/aisles'


const supabase = createClient()

export const shoppingService = {
  // Récupérer la liste complète du foyer
  async getList(householdId: string): Promise<ShoppingItem[]> {
    const { data, error } = await supabase
      .from('shopping_list')
      .select(`
        id,
        total_quantity,
        unit,
        is_checked,
        ingredient:ingredients ( id, name, category )
      `)
      .eq('household_id', householdId)

    if (error) throw error
    return (data as unknown as ShoppingItem[]) || []
  },

  // Ajout rapide avec création dans le catalogue et fusion des quantités
  async quickAddItem(params: {
    householdId: string
    name: string
    quantity: number
    unit: UnitType
    category: AisleCategory
    currentItems: ShoppingItem[]
  }) {
    const normalizedName = params.name.trim().toLowerCase()

    // 1. Upsert dans le catalogue d'ingrédients
    const { data: ing, error: ingErr } = await supabase
      .from('ingredients')
      .upsert(
        {
          household_id: params.householdId,
          name: normalizedName,
          category: params.category,
        },
        { onConflict: 'household_id,name' }
      )
      .select('id')
      .single()

    if (ingErr || !ing) throw ingErr

    // 2. Calculer la nouvelle quantité si déjà présent et non coché
    const existing = params.currentItems.find(
      (i) => i.ingredient.id === ing.id && i.unit === params.unit
    )
    const updatedQty =
      existing && !existing.is_checked
        ? existing.total_quantity + params.quantity
        : params.quantity

    // 3. Upsert dans la liste de courses
    const { error: listErr } = await supabase.from('shopping_list').upsert(
      {
        household_id: params.householdId,
        ingredient_id: ing.id,
        total_quantity: updatedQty,
        unit: params.unit,
        is_checked: false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'household_id,ingredient_id,unit' }
    )

    if (listErr) throw listErr
  },

  // Cocher / décocher un article
  async toggleChecked(id: string, isChecked: boolean) {
    const { error } = await supabase
      .from('shopping_list')
      .update({
        is_checked: isChecked,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (error) throw error
  },

  // Supprimer les articles cochés
  async clearChecked(ids: string[]) {
    if (ids.length === 0) return
    const { error } = await supabase.from('shopping_list').delete().in('id', ids)
    if (error) throw error
  },
}
