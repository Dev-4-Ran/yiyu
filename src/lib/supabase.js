import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && key && !url.includes('你的项目'))

export const supabase = isConfigured ? createClient(url, key) : null

export const BUCKET = 'post-images'

export function imageUrl(path) {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}
