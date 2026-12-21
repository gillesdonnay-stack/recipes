'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'

export type ShoppingItem = {
  id: string
  total_quantity: number
  unit: string
  is_checked: boolean
  ingredient: {
    id: string
    name: string
    category: string
  }
}

interface Props {
  householdId: string
  initialItems: ShoppingItem[]
}

export default function ShoppingList({ householdId, initialItems }: Props) {
  const [items, setItems] = useState<ShoppingItem[]>(initialItems)
  const supabase = createClient()

  // Fonction pour recharger les données jointes (nom + rayon de l'ingrédient)
  const refreshList = async () => {
    const { data } = await supabase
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

    if (data) setItems(data as unknown as ShoppingItem[])
  }

  useEffect(() => {
    // Abonnement au canal temps réel filtré sur le foyer
    const channel = supabase
      .channel(`shopping-list-${householdId}`)
      .on(
        'postgres_changes',
        {
          event: '*', // Écoute INSERT, UPDATE et DELETE
          schema: 'public',
          table: 'shopping_list',
          filter: `household_id=eq.${householdId}`,
        },
        (payload) => {
          // Optimisation : mise à jour instantanée si c'est juste un changement de case cochée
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
            // Pour un nouvel ajout ou une suppression, on recharge avec les infos de l'ingrédient
            refreshList()
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [householdId])

  // Action : Cocher / Décocher un article (Optimistic UI)
  const toggleItem = async (id: string, currentChecked: boolean) => {
    // 1. Mise à jour immédiate de l'interface pour la réactivité en magasin
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, is_checked: !currentChecked } : item
      )
    )

    // 2. Envoi à Supabase (qui notifiera les 4 autres téléphones)
    await supabase
      .from('shopping_list')
      .update({ is_checked: !currentChecked, updated_at: new Date().toISOString() })
      .eq('id', id)
  }

  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item.id}
          onClick={() => toggleItem(item.id, item.is_checked)}
          className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition ${
            item.is_checked ? 'bg-gray-100 text-gray-400 line-through' : 'bg-white'
          }`}
        >
          <div>
            <span className="font-medium">{item.ingredient.name}</span>
            <span className="ml-2 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
              {item.ingredient.category}
            </span>
          </div>
          <span className="font-semibold">
            {item.total_quantity} {item.unit}
          </span>
        </li>
      ))}
    </ul>
  )
}