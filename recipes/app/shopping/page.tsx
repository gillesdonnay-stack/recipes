import { Suspense } from 'react'
import { createClient } from '@/utils/supabase/server'
import ShoppingList from '@/app/shoppingList'
import { getActiveHousehold } from '@/utils/getHousehold'
import { ShoppingItem } from '@/utils/types/shoppingItem'

// 1. Ce sous-composant gère les lectures dynamiques (cookies + requête SQL)
async function ShoppingListLoader() {
  const supabase = await createClient()
  const { household } = await getActiveHousehold()

  const { data: initialItems } = await supabase
    .from('shopping_list')
    .select(`
      id,
      total_quantity,
      unit,
      is_checked,
      ingredient:ingredients ( id, name, category )
    `)
    .eq('household_id', household.id)
    .order('is_checked', { ascending: true })

  return (
    <ShoppingList 
      householdId={household.id} 
      initialItems={(initialItems as unknown as ShoppingItem[]) || []} 
    />
  )
}

// 2. La page principale reste statique et affiche un squelette pendant le chargement
export default function ShoppingPage() {
  return (
    <main className="max-w-md mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Liste de courses</h1>
      <Suspense fallback={<div className="p-4 text-black">Chargement de la liste...</div>}>
        <ShoppingListLoader />
      </Suspense>
    </main>
  )
}
