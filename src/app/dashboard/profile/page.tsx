import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProfileClient from './_components/ProfileClient';

export default async function ProfilePage() {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/auth/sign-in');

    const [profileRes, xpRes, missionsRes, badgesRes] = await Promise.all([
        supabase
            .from('users')
            .select('username, avatar_url, created_at')
            .eq('id', user.id)
            .single(),
        supabase
            .from('submissions')
            .select('xp_awarded')
            .eq('user_id', user.id),
        supabase
            .from('user_missions')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('status', 'completed'),
        supabase
            .from('user_badges')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id),
    ]);

    const profile           = profileRes.data;
    const totalXp           = (xpRes.data ?? []).reduce((sum, r) => sum + Number(r.xp_awarded ?? 0), 0);
    const missionsCompleted = missionsRes.count ?? 0;
    const badgeCount        = badgesRes.count ?? 0;
    const level             = Math.floor(totalXp / 500) + 1;

    const joinedAt = profile?.created_at
        ? new Date(profile.created_at).toLocaleDateString('id-ID', {
              day: 'numeric', month: 'long', year: 'numeric',
          })
        : '—';

    return (
        <ProfileClient
            userId={user.id}
            initialUsername={profile?.username ?? ''}
            initialAvatarUrl={profile?.avatar_url ?? null}
            email={user.email ?? ''}
            joinedAt={joinedAt}
            totalXp={totalXp}
            missionsCompleted={missionsCompleted}
            badgeCount={badgeCount}
            level={level}
        />
    );
}
