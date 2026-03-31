import { createClient } from '@supabase/supabase-js'

// Using Vite-specific env handling which is standard for this project's setup
// but naming them as requested by the user.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
