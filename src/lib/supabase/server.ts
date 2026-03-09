/**
 * Supabase サーバー用クライアント
 */

import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// モックモード判定
export const isMockMode =
  process.env.NEXT_PUBLIC_MOCK_MODE === 'true' ||
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl === 'your-project-url';

/**
 * サーバーサイド用Supabaseクライアントを作成
 */
export async function createServerClient() {
  if (isMockMode) {
    return null;
  }

  const cookieStore = await cookies();

  return createClient(supabaseUrl!, supabaseAnonKey!, {
    auth: {
      persistSession: false,
    },
    global: {
      headers: {
        cookie: cookieStore.toString(),
      },
    },
  });
}

/**
 * セッション取得（モックモード対応）
 */
export async function getSession() {
  if (isMockMode) {
    // モックモード: ダミーユーザーを返す
    return {
      user: {
        id: 'mock-user-id',
        email: 'demo@example.com',
        user_metadata: {
          name: 'デモユーザー',
        },
      },
    };
  }

  const client = await createServerClient();
  if (!client) return null;

  const { data: { session } } = await client.auth.getSession();
  return session;
}
