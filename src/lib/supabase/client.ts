/**
 * Supabase クライアント（ブラウザ用）
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// モックモード判定
export const isMockMode =
  process.env.NEXT_PUBLIC_MOCK_MODE === 'true' ||
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl === 'your-project-url';

// Supabaseクライアント（モックモード時はnull）
export const supabase = isMockMode
  ? null
  : createClient(supabaseUrl!, supabaseAnonKey!);

/**
 * Supabase接続チェック
 */
export function isSupabaseConnected(): boolean {
  return !isMockMode && supabase !== null;
}
