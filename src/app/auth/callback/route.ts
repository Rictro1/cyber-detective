import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * Callback route yang dipanggil Supabase setelah user klik link verifikasi email.
 * Tukar `code` dari query string menjadi session yang valid,
 * lalu redirect ke halaman dashboard.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/dashboard';

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Jika ada error, redirect ke halaman error
  return NextResponse.redirect(`${origin}/auth/sign-in?error=auth_callback_error`);
}
