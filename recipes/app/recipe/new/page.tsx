import { Suspense } from 'react'
import { createClient } from '@/utils/supabase/server'
import CreateRecipeForm from '@/app/createRecipeForm'
import { getActiveHousehold } from '@/utils/getHousehold'

async function NewRecipeLoader() {
  const supabase = await createClient()
  const { household } = await getActiveHousehold()

  const { data: existingIngredients } = await supabase
    .from('ingredients')
    .select('name, category')
    .eq('household_id', household.id)
    .order('name')

  return (
    <CreateRecipeForm
      householdId={household.id}
      existingIngredients={(existingIngredients as any) || []}
    />
  )
}

export default function NewRecipePage() {
  return (
    <main className="p-4">
      <Suspense fallback={<div className="p-4 text-center text-gray-500">Chargement du formulaire...</div>}>
        <NewRecipeLoader />
      </Suspense>
    </main>
  )
}
