
import { supabase } from './supabase';

export async function testSupabaseConnection() {
  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      console.error('Supabase Error:', error.message);
      return false;
    }

    console.log('Supabase berhasil terhubung!');
    console.log('Session:', data.session);

    return true;

  } catch (error) {
    console.error('Koneksi gagal:', error);
    return false;
  }
}
    