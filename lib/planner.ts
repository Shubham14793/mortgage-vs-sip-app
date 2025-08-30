import { supabase } from './supabaseClient'

function strToUint8(str: string) { return new TextEncoder().encode(str) }
function b64encode(bytes: Uint8Array) {
  if (typeof window === "undefined") return Buffer.from(bytes).toString("base64")
  let binary = ""
  bytes.forEach(b => binary += String.fromCharCode(b))
  return btoa(binary)
}
function b64decode(b64: string) {
  if (typeof window === "undefined") return new Uint8Array(Buffer.from(b64, "base64"))
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}
async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey("raw", strToUint8(passphrase), { name: "PBKDF2" }, false, ["deriveKey"])
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt as unknown as BufferSource, iterations: 120000, hash: "SHA-256" }, keyMaterial, { name: "AES-GCM", length: 256 }, false, ["encrypt","decrypt"]) as Promise<CryptoKey>
}

export async function encryptJson(passphrase: string, obj: unknown) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(passphrase, salt)
  const data = strToUint8(JSON.stringify(obj))
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data))
  const pack = new Uint8Array(salt.length + iv.length + ct.length)
  pack.set(salt, 0); pack.set(iv, salt.length); pack.set(ct, salt.length + iv.length)
  return b64encode(pack)
}

export async function decryptJson(passphrase: string, payloadB64: string): Promise<unknown> {
  const pack = b64decode(payloadB64)
  const salt = pack.slice(0, 16); const iv = pack.slice(16, 28); const ct = pack.slice(28)
  const key = await deriveKey(passphrase, salt)
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct)
  const text = new TextDecoder().decode(new Uint8Array(pt))
  return JSON.parse(text)
}

export async function saveEncryptedScenario({ id, data, passphrase }: { id: string; data: unknown; passphrase: string }) {
  if (!supabase) throw new Error("Supabase not configured")
  const cipher = await encryptJson(passphrase, data)
  const { data: userData } = await supabase.auth.getUser()
  const uid = userData.user?.id
  if (!uid) throw new Error("Please sign in")
  type ScenarioRow = { id: string; user_id: string; payload_b64: string; updated_at: string }
  const row: ScenarioRow = { id, user_id: uid, payload_b64: cipher, updated_at: new Date().toISOString() }
  const { error } = await supabase.from("scenarios").upsert(row, { onConflict: "user_id,id" })
  if (error) throw error
  return true
}

export async function loadDecryptedScenario({ id, passphrase }: { id: string; passphrase: string }) {
  if (!supabase) throw new Error("Supabase not configured")
  const { data: userData } = await supabase.auth.getUser()
  const uid = userData.user?.id
  if (!uid) throw new Error("Please sign in")
  const { data, error } = await supabase
    .from("scenarios")
    .select("payload_b64")
    .eq("user_id", uid)
    .eq("id", id)
    .single()
  if (error) throw error
  return decryptJson(passphrase, (data as { payload_b64: string }).payload_b64)
}
