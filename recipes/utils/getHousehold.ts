import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function getActiveHousehold() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  const { data: membership } = await supabase
    .from('household_members')
    .select('household_id, households ( id, name, invite_code )')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle()

  if (!membership || !membership.households) {
    redirect('/foyer')
  }

  return {
    user,
    household: membership.households as unknown as {
      id: string
      name: string
      invite_code: string
    },
  }
}
