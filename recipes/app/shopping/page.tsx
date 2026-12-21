import { createClient } from '@/utils/supabase/server'
import ShoppingList, { ShoppingItem } from '@/app/shoppingList'

export default async function CoursesPage() {
  const supabase = await createClient()
  const householdId = 'TON_UUID_DE_FOYER' // À récupérer dynamiquement depuis household_members

  const { data: initialItems } = await supabase
    .from('shopping_list')
    .select(`
      id,
      total_quantity,
      unit,
      is_checked,
      ingredient:ingredients ( id, name, category )
    `)
    .eq('household_id', householdId)
    .order('is_checked', { ascending: true })

  return (
    <main className="max-w-md mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Liste de courses</h1>
      <ShoppingList 
        householdId={householdId} 
        initialItems={(initialItems as unknown as ShoppingItem[]) || []} 
      />
    </main>
  )
}
