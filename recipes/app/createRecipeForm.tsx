'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { Plus, Trash2, Save } from 'lucide-react'

const UNITS = ['g', 'kg', 'ml', 'cl', 'L', 'pièce(s)', 'c.à.s', 'c.à.c', 'pincée'] as const
const CATEGORIES = [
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

type IngredientRow = {
  name: string
  quantity: string
  unit: (typeof UNITS)[number]
  category: (typeof CATEGORIES)[number]
}

interface Props {
  householdId: string
  existingIngredients?: { name: string; category: (typeof CATEGORIES)[number] }[]
}

export default function CreateRecipeForm({ householdId, existingIngredients = [] }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [title, setTitle] = useState('')
  const [servings, setServings] = useState(4)
  const [instructions, setInstructions] = useState('')
  const [rows, setRows] = useState<IngredientRow[]>([
    { name: '', quantity: '', unit: 'g', category: 'Autre' },
  ])
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Ajouter une ligne d'ingrédient vide
  const addRow = () => {
    setRows([...rows, { name: '', quantity: '', unit: 'g', category: 'Autre' }])
  }

  // Supprimer une ligne
  const removeRow = (index: number) => {
    if (rows.length > 1) {
      setRows(rows.filter((_, i) => i !== index))
    }
  }

  // Mettre à jour un champ d'une ligne (+ pré-remplir le rayon si l'ingrédient existe déjà)
  const updateRow = <K extends keyof IngredientRow>(
    index: number,
    field: K,
    value: IngredientRow[K]
  ) => {
    const updated = [...rows]
    updated[index][field] = value

    if (field === 'name' && typeof value === 'string') {
      const match = existingIngredients.find(
        (ing) => ing.name.toLowerCase() === value.trim().toLowerCase()
      )
      if (match) {
        updated[index].category = match.category
      }
    }

    setRows(updated)
  }

  // Soumission du formulaire
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const validRows = rows.filter((r) => r.name.trim() !== '' && Number(r.quantity) > 0)
    if (!title.trim() || validRows.length === 0) {
      setErrorMsg('Ajoute un titre et au moins un ingrédient valide.')
      return
    }

    setLoading(true)

    try {
      // 1. Créer la recette
      const { data: recipe, error: recipeError } = await supabase
        .from('recipes')
        .insert({
          household_id: householdId,
          title: title.trim(),
          servings,
          instructions: instructions.trim() || null,
        })
        .select('id')
        .single()

      if (recipeError || !recipe) throw recipeError

      // 2. Normaliser et insérer les ingrédients dans le catalogue du foyer
      // On déduplique par nom normalisé au cas où le même ingrédient est saisi deux fois
      const uniqueIngredientsMap = new Map<
        string,
        { household_id: string; name: string; category: string }
      >()

      validRows.forEach((row) => {
        const normalizedName = row.name.trim().toLowerCase()
        uniqueIngredientsMap.set(normalizedName, {
          household_id: householdId,
          name: normalizedName,
          category: row.category,
        })
      })

      const { data: savedIngredients, error: ingError } = await supabase
        .from('ingredients')
        .upsert(Array.from(uniqueIngredientsMap.values()), {
          onConflict: 'household_id,name',
        })
        .select('id, name')

      if (ingError || !savedIngredients) throw ingError

      // 3. Associer les UUID d'ingrédients aux quantités de la recette
      const idByName = new Map(savedIngredients.map((i) => [i.name, i.id]))

      const recipeIngredientsPayload = validRows.map((row) => ({
        recipe_id: recipe.id,
        ingredient_id: idByName.get(row.name.trim().toLowerCase())!,
        quantity: Number(row.quantity),
        unit: row.unit,
      }))

      const { error: linkError } = await supabase
        .from('recipe_ingredients')
        .insert(recipeIngredientsPayload)

      if (linkError) throw linkError

      // 4. Rediriger vers la liste des recettes
      router.push('/recettes')
      router.refresh()
    } catch (err: any) {
      setErrorMsg(err?.message || 'Une erreur est survenue lors de l’enregistrement.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl mx-auto p-4 bg-white rounded-xl border">
      <h2 className="text-xl font-bold">Nouvelle recette</h2>

      {errorMsg && (
        <div className="p-3 text-sm text-red-700 bg-red-50 rounded-lg border border-red-200">
          {errorMsg}
        </div>
      )}

      {/* Titre et Portions */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="sm:col-span-3">
          <label className="block text-sm font-medium mb-1">Nom de la recette</label>
          <input
            type="text"
            required
            placeholder="Ex: Pâtes carbonara"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full p-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Portions</label>
          <input
            type="number"
            min={1}
            max={20}
            value={servings}
            onChange={(e) => setServings(Number(e.target.value))}
            className="w-full p-2 border rounded-lg"
          />
        </div>
      </div>

      {/* Liste dynamique des ingrédients */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-medium">Ingrédients</label>
          <button
            type="button"
            onClick={addRow}
            className="flex items-center gap-1 text-sm text-emerald-600 font-medium hover:text-emerald-700"
          >
            <Plus className="w-4 h-4" /> Ajouter un ingrédient
          </button>
        </div>

        {/* Autocomplétion HTML native avec les ingrédients déjà connus du foyer */}
        <datalist id="household-ingredients">
          {existingIngredients.map((ing) => (
            <option key={ing.name} value={ing.name} />
          ))}
        </datalist>

        {rows.map((row, index) => (
          <div key={index} className="grid grid-cols-12 gap-2 items-center bg-gray-50 p-2 rounded-lg">
            {/* Nom */}
            <input
              type="text"
              list="household-ingredients"
              placeholder="Ingrédient (ex: tomates)"
              value={row.name}
              onChange={(e) => updateRow(index, 'name', e.target.value)}
              className="col-span-12 sm:col-span-4 p-2 border rounded bg-white text-sm"
            />

            {/* Quantité */}
            <input
              type="number"
              step="any"
              min="0.01"
              placeholder="Qté"
              value={row.quantity}
              onChange={(e) => updateRow(index, 'quantity', e.target.value)}
              className="col-span-4 sm:col-span-2 p-2 border rounded bg-white text-sm"
            />

            {/* Unité */}
            <select
              value={row.unit}
              onChange={(e) => updateRow(index, 'unit', e.target.value as any)}
              className="col-span-4 sm:col-span-2 p-2 border rounded bg-white text-sm"
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>

            {/* Rayon */}
            <select
              value={row.category}
              onChange={(e) => updateRow(index, 'category', e.target.value as any)}
              className="col-span-3 sm:col-span-3 p-2 border rounded bg-white text-sm"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Supprimer */}
            <button
              type="button"
              onClick={() => removeRow(index)}
              disabled={rows.length === 1}
              className="col-span-1 flex justify-center text-gray-400 hover:text-red-600 disabled:opacity-30"
              aria-label="Supprimer l'ingrédient"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Préparation */}
      <div>
        <label className="block text-sm font-medium mb-1">Instructions (optionnel)</label>
        <textarea
          rows={4}
          placeholder="Étapes de préparation..."
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          className="w-full p-2 border rounded-lg text-sm"
        />
      </div>

      {/* Bouton de sauvegarde */}
      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition"
      >
        <Save className="w-4 h-4" />
        {loading ? 'Enregistrement...' : 'Enregistrer la recette'}
      </button>
    </form>
  )
}
