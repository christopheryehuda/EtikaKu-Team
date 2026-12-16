
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

console.log('URL tersedia:', Boolean(supabaseUrl));
console.log('Key tersedia:', Boolean(supabaseKey));

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Konfigurasi Supabase belum lengkap.');
}

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);
