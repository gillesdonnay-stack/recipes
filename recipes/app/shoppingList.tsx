'use client'

import { useEffect, useState, useMemo } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Plus, Trash2, CheckCircle2, Circle } from 'lucide-react'
import { ShoppingItem } from '@/utils/types/shoppingItem'
import { UNITS, UnitType } from '@/utils/types/units'
import { shoppingService } from '@/utils/shoppingService'
import { AISLE_ORDER, AisleCategory } from '@/utils/types/aisles'

interface Props {
  householdId: string
  initialItems: ShoppingItem[]
}

export default function ShoppingList({ householdId, initialItems }: Props) {
  const [items, setItems] = useState<ShoppingItem[]>(initialItems)
  const supabase = createClient()

  // États pour l'ajout rapide hors-recette
  const [newName, setNewName] = useState('')
  const [newQty, setNewQty] = useState('1')
  const [newUnit, setNewUnit] = useState<UnitType>('pièce(s)')
  const [newCategory, setNewCategory] = useState<AisleCategory>('Autre')
  const [adding, setAdding] = useState(false)

  // Synchronisation temps réel avec les autres membres du foyer
  useEffect(() => {
    const channel = supabase
      .channel(`shopping-list-${householdId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'shopping_list',
          filter: `household_id=eq.${householdId}`,
        },
        async (payload) => {
          if (payload.eventType === 'UPDATE') {
            setItems((prev) =>
              prev.map((item) =>
                item.id === payload.new.id
                  ? {
                      ...item,
                      is_checked: payload.new.is_checked,
                      total_quantity: payload.new.total_quantity,
                    }
                  : item
              )
            )
          } else {
            const freshItems = await shoppingService.getList(householdId)
            setItems(freshItems)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [householdId, supabase])

  // Ajout rapide d'un produit hors-recette
  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return

    setAdding(true)
    try {
      await shoppingService.quickAddItem({
        householdId,
        name: newName,
        quantity: Number(newQty) || 1,
        unit: newUnit,
        category: newCategory,
        currentItems: items,
      })

      setNewName('')
      setNewQty('1')
      const freshItems = await shoppingService.getList(householdId)
      setItems(freshItems)
    } catch (err) {
      console.error('Erreur ajout rapide :', err)
    } finally {
      setAdding(false)
    }
  }

  // Cocher / Décocher un article (Optimistic UI)
  const toggleItem = async (id: string, currentChecked: boolean) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, is_checked: !currentChecked } : item
      )
    )

    try {
      await shoppingService.toggleChecked(id, !currentChecked)
    } catch (err) {
      console.error('Erreur mise à jour :', err)
      const freshItems = await shoppingService.getList(householdId)
      setItems(freshItems)
    }
  }

  // Supprimer tous les articles cochés
  const clearCheckedItems = async () => {
    const checkedIds = items.filter((i) => i.is_checked).map((i) => i.id)
    if (checkedIds.length === 0) return

    setItems((prev) => prev.filter((i) => !i.is_checked))
    try {
      await shoppingService.clearChecked(checkedIds)
    } catch (err) {
      console.error('Erreur suppression :', err)
      const freshItems = await shoppingService.getList(householdId)
      setItems(freshItems)
    }
  }

  // Regroupement par rayon des articles à acheter + isolation des articles cochés
  const { groupedByAisle, checkedItems } = useMemo(() => {
    const unchecked = items.filter((i) => !i.is_checked)
    const checked = items.filter((i) => i.is_checked)

    const groups: Record<string, ShoppingItem[]> = {}
    AISLE_ORDER.forEach((aisle) => {
      const aisleItems = unchecked
        .filter((i) => i.ingredient.category === aisle)
        .sort((a, b) => a.ingredient.name.localeCompare(b.ingredient.name))

      if (aisleItems.length > 0) {
        groups[aisle] = aisleItems
      }
    })

    return { groupedByAisle: groups, checkedItems: checked }
  }, [items])

  return (
    <div className="space-y-6">
      {/* Formulaire d'ajout rapide */}
      <form
        onSubmit={handleQuickAdd}
        className="bg-white p-3 rounded-xl border shadow-2xs space-y-2"
      >
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Ajouter un produit (ex: éponges, lait)..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="flex-1 p-2 border rounded-lg text-sm"
          />
          <button
            type="submit"
            disabled={adding || !newName.trim()}
            className="px-3 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-40 flex items-center justify-center"
            aria-label="Ajouter"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <input
            type="number"
            step="any"
            min="0.1"
            value={newQty}
            onChange={(e) => setNewQty(e.target.value)}
            className="p-1.5 border rounded-lg text-xs bg-gray-50"
          />
          <select
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value as UnitType)}
            className="p-1.5 border rounded-lg text-xs bg-gray-50"
          >
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as AisleCategory)}
            className="p-1.5 border rounded-lg text-xs bg-gray-50"
          >
            {AISLE_ORDER.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </form>

      {/* Liste groupée par rayon */}
      {Object.keys(groupedByAisle).length === 0 && checkedItems.length === 0 ? (
        <p className="text-center text-gray-400 py-8 text-sm">
          Ta liste de courses est vide.
        </p>
      ) : (
        <div className="space-y-5">
          {Object.entries(groupedByAisle).map(([aisle, aisleItems]) => (
            <section key={aisle} className="space-y-1.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-700 px-1">
                {aisle}
              </h2>
              <ul className="space-y-1.5">
                {aisleItems.map((item) => (
                  <li
                    key={item.id}
                    onClick={() => toggleItem(item.id, item.is_checked)}
                    className="flex items-center justify-between p-3 bg-white rounded-xl border shadow-2xs cursor-pointer active:scale-[0.99] transition"
                  >
                    <div className="flex items-center gap-3">
                      <Circle className="w-5 h-5 text-gray-300 shrink-0" />
                      <span className="font-medium capitalize text-gray-900">
                        {item.ingredient.name}
                      </span>
                    </div>
                    <span className="font-semibold text-sm text-black bg-gray-100 px-2.5 py-0.5 rounded-full">
                      {item.total_quantity} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Section des articles déjà dans le caddie */}
      {checkedItems.length > 0 && (
        <section className="pt-4 border-t space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Dans le caddie ({checkedItems.length})
            </h2>
            <button
              type="button"
              onClick={clearCheckedItems}
              className="flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Vider les cochés
            </button>
          </div>

          <ul className="space-y-1.5">
            {checkedItems.map((item) => (
              <li
                key={item.id}
                onClick={() => toggleItem(item.id, item.is_checked)}
                className="flex items-center justify-between p-2.5 bg-gray-100 rounded-xl border border-transparent cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="capitalize text-gray-400 line-through">
                    {item.ingredient.name}
                  </span>
                </div>
                <span className="text-xs font-medium text-black">
                  {item.total_quantity} {item.unit}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
