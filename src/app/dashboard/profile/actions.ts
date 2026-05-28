'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

// ─── Update username ──────────────────────────────────────────────────────────
export async function updateUsername(
    userId: string,
    username: string,
): Promise<{ ok: boolean; error?: string }> {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.id !== userId) {
        return { ok: false, error: 'Tidak terautentikasi.' };
    }

    const trimmed = username.trim();
    if (!trimmed || trimmed.length < 3) {
        return { ok: false, error: 'Username minimal 3 karakter.' };
    }
    if (trimmed.length > 30) {
        return { ok: false, error: 'Username maksimal 30 karakter.' };
    }

    // Update langsung ke kolom username di tabel users
    const { error } = await supabase
        .from('users')
        .update({ username: trimmed })
        .eq('id', userId);

    if (error) {
        console.error('[profile] username update error:', error.message);
        return { ok: false, error: 'Gagal menyimpan username.' };
    }

    revalidatePath('/dashboard/profile');
    revalidatePath('/dashboard');
    return { ok: true };
}

// ─── Save avatar URL (called after client uploads to Storage) ────────────────
export async function saveAvatarUrl(
    userId: string,
    avatarUrl: string,
): Promise<{ ok: boolean; error?: string }> {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.id !== userId) {
        return { ok: false, error: 'Tidak terautentikasi.' };
    }

    const { error } = await supabase
        .from('users')
        .update({ avatar_url: avatarUrl })
        .eq('id', userId);

    if (error) {
        console.error('[profile] avatar_url update error:', error.message);
        return { ok: false, error: 'Gagal menyimpan foto profil.' };
    }

    revalidatePath('/dashboard/profile');
    revalidatePath('/dashboard');
    return { ok: true };
}
