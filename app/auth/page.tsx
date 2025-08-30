"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { supabase } from "@/lib/supabaseClient"

export default function AuthPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [status, setStatus] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getUser().then(({ data }) => setUserEmail(data.user?.email ?? null))
  }, [])

  if (!supabase) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md w-full bg-white/70 backdrop-blur-sm border-0">
          <CardHeader>
            <CardTitle>Authentication</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
              Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.
            </p>
          </CardContent>
        </Card>
      </main>
    )
  }

  const sendMagicLink = async () => {
    setStatus("Sending magic link…")
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/auth` } })
    setStatus(error ? error.message : "Check your email for the sign-in link")
  }

  const signInWithGoogle = async () => {
    setStatus("Redirecting to Google…")
  await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth` } })
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setUserEmail(null)
    router.refresh()
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 -mt-20">
      <div className="relative z-10 pt-32 px-4 md:px-8 pb-16">
        <div className="max-w-md mx-auto">
          <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl">
            <CardHeader>
              <CardTitle>Sign in</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {userEmail ? (
                <div className="space-y-3">
                  <p className="text-sm text-gray-700">Signed in as <strong>{userEmail}</strong></p>
                  <div className="flex gap-2">
                    <Button className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white" onClick={() => router.push("/")}>Go home</Button>
                    <Button variant="outline" className="flex-1" onClick={signOut}>Sign out</Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input placeholder="you@example.com" value={email} onChange={(e)=>setEmail(e.target.value)} />
                  </div>
                  <Button onClick={sendMagicLink} className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white">Send magic link</Button>
                  <div className="text-center text-sm text-gray-500">or</div>
                  <Button variant="outline" onClick={signInWithGoogle} className="w-full">Continue with Google</Button>
                  {status && <div className="text-xs text-gray-700 bg-gray-50 p-3 rounded-xl border">{status}</div>}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  )
}
