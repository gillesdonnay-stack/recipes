'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Users, ShoppingCart, Check, ChevronDown, ChevronUp, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'

export type RecipeWithIngredients = {
  id: string
  title: string
  servings: number
  instructions: string | null
  recipe_ingredients: {
    id: string
    quantity: number
    unit: string
    ingredient: {
      name: string
    }
  }[]
}

export default function RecipeCard({ recipe }: { recipe: RecipeWithIngredients }) {
  const supabase = createClient()
  const router = useRouter()

  const [targetServings, setTargetServings] = useState(recipe.servings)
  const [expanded, setExpanded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [added, setAdded] = useState(false)

  // Calcul du ratio par rapport aux portions d'origine de la recette
  const multiplier = targetServings / recipe.servings

  const handleAddToShoppingList = async () => {
    setLoading(true)
    const { error } = await supabase.rpc('add_recipe_to_shopping_list', {
      p_recipe_id: recipe.id,
      p_servings_multiplier: multiplier,
    })

    setLoading(false)

    if (!error) {
      setAdded(true)
      setTimeout(() => setAdded(false), 2000)
    } else {
      alert('Erreur : ' + error.message)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`Supprimer la recette "${recipe.title}" ?`)) return
    await supabase.from('recipes').delete().eq('id', recipe.id)
    router.refresh()
  }

  return (
    <article className="bg-white rounded-xl border p-4 space-y-3 shadow-xs">
      {/* En-tête : Titre + bouton supprimer */}
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-bold leading-snug">{recipe.title}</h2>
        <button
          onClick={handleDelete}
          className="text-gray-400 hover:text-red-600 p-1"
          aria-label="Supprimer la recette"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Contrôle des portions + Bouton d'ajout aux courses */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {/* Sélecteur de portions */}
        <div className="flex items-center gap-2 bg-gray-100 px-2.5 py-1.5 rounded-lg text-sm">
          <Users className="w-4 h-4 text-gray-500" />
          <button
            type="button"
            onClick={() => setTargetServings((s) => Math.max(1, s - 1))}
            className="w-6 h-6 flex items-center justify-center bg-white rounded font-bold shadow-2xs hover:bg-gray-50"
          >
            -
          </button>
          <span className="font-semibold w-14 text-center">
            {targetServings} pers.
          </span>
          <button
            type="button"
            onClick={() => setTargetServings((s) => Math.min(30, s + 1))}
            className="w-6 h-6 flex items-center justify-center bg-white rounded font-bold shadow-2xs hover:bg-gray-50"
          >
            +
          </button>
        </div>

        {/* Bouton d'ajout en un clic */}
        <button
          type="button"
          onClick={handleAddToShoppingList}
          disabled={loading}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-white transition ${
            added
              ? 'bg-emerald-700'
              : 'bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50'
          }`}
        >
          {added ? (
            <>
              <Check className="w-4 h-4" /> Ajouté !
            </>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" />
              {loading ? 'Ajout...' : 'Aux courses'}
            </>
          )}
        </button>
      </div>

      {/* Bouton pour déplier les détails */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between text-xs font-medium text-gray-500 pt-2 border-t hover:text-gray-800"
      >
        <span>
          {recipe.recipe_ingredients.length} ingrédient
          {recipe.recipe_ingredients.length > 1 ? 's' : ''}
        </span>
        <span className="flex items-center gap-1">
          {expanded ? 'Masquer' : 'Voir la recette'}
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {/* Détails dépliables : Ingrédients ajustés + Instructions */}
      {expanded && (
        <div className="pt-2 space-y-3 text-sm">
          <ul className="space-y-1 bg-gray-50 p-3 rounded-lg">
            {recipe.recipe_ingredients.map((ri) => {
              const adjustedQty = Math.round(ri.quantity * multiplier * 100) / 100
              return (
                <li key={ri.id} className="flex justify-between">
                  <span className="capitalize">{ri.ingredient.name}</span>
                  <span className="font-medium text-gray-700">
                    {adjustedQty} {ri.unit}
                  </span>
                </li>
              )
            })}
          </ul>

          {recipe.instructions && (
            <div className="text-gray-700 whitespace-pre-line leading-relaxed">
              <p className="font-semibold text-xs uppercase text-gray-400 mb-1">
                Préparation
              </p>
              {recipe.instructions}
            </div>
          )}
        </div>
      )}
    </article>
  )
}
