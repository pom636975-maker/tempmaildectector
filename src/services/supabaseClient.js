import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://pmdsfzvxshbqavmghelz.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Wsgk58yROCqkIrfoaNYGpA_Z8OmB8Jv';

export const hadInitialOAuthCallback = typeof window !== 'undefined'
  && (new URLSearchParams(window.location.search).has('code') || window.location.hash.includes('access_token'));
export const initialOAuthError = typeof window !== 'undefined'
  ? (new URLSearchParams(window.location.search).get('error_description') || new URLSearchParams(window.location.search).get('error') || '')
  : '';

export const supabaseBrowserClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export async function getSupabaseAccessToken() {
  const { data } = await supabaseBrowserClient.auth.getSession();
  return data?.session?.access_token || '';
}
