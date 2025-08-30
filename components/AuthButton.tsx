"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { supabase } from "@/lib/supabaseClient"

type User = {
  id: string
  email?: string
}

export function AuthButton() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  // no explicit loading UI; button stays usable

  useEffect(() => {
    let mounted = true
    async function init() {
      try {
        if (!supabase) return
        const { data } = await supabase.auth.getUser()
        if (!mounted) return
        setUser((data.user ? { id: data.user.id, email: data.user.email ?? undefined } : null) as User | null)
        supabase.auth.onAuthStateChange((_event, session) => {
          setUser(session?.user ? { id: session.user.id, email: session.user.email ?? undefined } : null)
        })
      } finally {
        // noop
      }
    }
    init()
    return () => { mounted = false }
  }, [])

  if (!supabase) return null

  if (!user) {
    return (
      <Button
        onClick={() => router.push("/auth")}
        className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-full px-4 py-2"
      >
        Sign in
      </Button>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-700 hidden sm:inline">{user.email}</span>
      <Button
        onClick={async () => { await supabase.auth.signOut(); router.refresh() }}
        variant="outline"
        className="rounded-full px-4 py-2 bg-white/80 border-2 border-purple-200 hover:border-purple-300"
      >
        Sign out
      </Button>
    </div>
  )
}

export default AuthButton
