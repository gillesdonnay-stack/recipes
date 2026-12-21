'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { Users, Copy, Check, LogOut } from 'lucide-react'

export default function HouseholdPage() {
  const router = useRouter()
  const supabase = createClient()

  const [household, setHousehold] = useState<{ id: string; name: string; invite_code: string } | null>(null)
  const [householdName, setHouseholdName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data } = await supabase
        .from('household_members')
        .select('households ( id, name, invite_code )')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle()

      if (data?.households) {
        setHousehold(data.households as any)
      }
      setLoading(false)
    }
    load()
  }, [])

  // Créer un nouveau foyer
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!householdName.trim()) return
    setLoading(true)
    setError(null)

    const { error: createErr } = await supabase.rpc('create_new_household', {
      p_name: householdName.trim(),
    })

    if (createErr) {
      setError(createErr.message)
      setLoading(false)
      return
    }

    router.push('/shopping')
    router.refresh()
  }

  // Rejoindre un foyer existant via le code
  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteCode.trim()) return
    setLoading(true)
    setError(null)

    const { error: joinErr } = await supabase.rpc('join_household_by_code', {
      p_invite_code: inviteCode,
    })

    if (joinErr) {
      setError(joinErr.message)
      setLoading(false)
      return
    }

    router.push('/shopping')
    router.refresh()
  }

  const copyCode = () => {
    if (!household) return
    navigator.clipboard.writeText(household.invite_code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Chargement...</div>
  }

  return (
    <main className="max-w-md mx-auto p-4 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="w-6 h-6 text-emerald-600" /> Mon Foyer
        </h1>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-red-600"
        >
          <LogOut className="w-4 h-4" /> Déconnexion
        </button>
      </div>

      {error && (
        <div className="p-3 text-sm text-red-700 bg-red-50 rounded-lg border border-red-200">
          {error}
        </div>
      )}

      {household ? (
        <div className="bg-white p-6 rounded-xl border space-y-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-400">Nom du foyer</p>
            <p className="text-lg font-semibold">{household.name}</p>
          </div>

          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <p className="text-xs text-emerald-800 mb-1">
              Code d’invitation (5 personnes max) :
            </p>
            <div className="flex items-center justify-between">
              <code className="text-xl font-mono font-bold text-emerald-900">
                {household.invite_code}
              </code>
              <button
                onClick={copyCode}
                className="flex items-center gap-1 px-3 py-1.5 bg-white text-emerald-700 text-sm font-medium rounded border hover:bg-emerald-100"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copié' : 'Copier'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Option 1 : Créer */}
          <form onSubmit={handleCreate} className="bg-white p-5 rounded-xl border space-y-3">
            <h2 className="font-semibold">Créer un nouveau foyer</h2>
            <input
              type="text"
              required
              placeholder="Ex: Maison Famille"
              value={householdName}
              onChange={(e) => setHouseholdName(e.target.value)}
              className="w-full p-2.5 border rounded-lg text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700"
            >
              Créer le foyer
            </button>
          </form>

          {/* Option 2 : Rejoindre */}
          <form onSubmit={handleJoin} className="bg-white p-5 rounded-xl border space-y-3">
            <h2 className="font-semibold">Rejoindre un foyer existant</h2>
            <input
              type="text"
              required
              maxLength={8}
              placeholder="Code à 8 caractères (ex: a1b2c3d4)"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              className="w-full p-2.5 border rounded-lg text-sm font-mono"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800"
            >
              Rejoindre avec le code
            </button>
          </form>
        </div>
      )}
    </main>
  )
}
