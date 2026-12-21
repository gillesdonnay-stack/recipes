import { Suspense } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { createClient } from '@/utils/supabase/server'
import { getActiveHousehold } from '@/utils/getHousehold'
import RecipeCard from '@/app/recipeCard'
import { RecipeWithIngredients } from '@/utils/types/recipeWithIngredients'

async function RecipesListLoader() {
  const { household } = await getActiveHousehold()
  const supabase = await createClient()

  const { data: recipes } = await supabase
    .from('recipes')
    .select(`
      id,
      title,
      servings,
      instructions,
      recipe_ingredients (
        id,
        quantity,
        unit,
        ingredient:ingredients ( name )
      )
    `)
    .eq('household_id', household.id)
    .order('created_at', { ascending: false })

  const list = (recipes as unknown as RecipeWithIngredients[]) || []

  if (list.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border space-y-3">
        <p className="text-gray-500">Aucune recette enregistrée dans ce foyer.</p>
        <Link
          href="/recipe/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700"
        >
          <Plus className="w-4 h-4" /> Créer ta première recette
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {list.map((recipe) => (
        <RecipeCard key={recipe.id} recipe={recipe} />
      ))}
    </div>
  )
}

export default function RecipesPage() {
  return (
    <main className="max-w-md mx-auto p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Nos Recettes</h1>
        <Link
          href="/recipe/new"
          className="flex items-center gap-1 px-3 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700"
        >
          <Plus className="w-4 h-4" /> Nouvelle
        </Link>
      </div>

      <Suspense fallback={<div className="p-4 text-center text-gray-500">Chargement des recettes...</div>}>
        <RecipesListLoader />
      </Suspense>
    </main>
  )
}
