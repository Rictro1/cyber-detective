import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

// ─── Types ─────────────────────────────────────────────────────────────────────

type Mission = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  difficulty: string | null;
  xp_reward: number | null;
  points: number | null;
  time_limit_minutes: number | null;
  image_url: string | null;
  is_published: boolean;
};

// ─── Helpers ───────────────────────────────────────────────────────────────────

function getDifficultyStyle(difficulty: string | null): string {
  switch (difficulty?.toLowerCase()) {
    case 'easy':
      return 'bg-[#d8e2ff] text-[#001a42]';
    case 'medium':
      return 'bg-[#d8e2ff] text-[#001a42]';
    case 'hard':
      return 'bg-[#ffdad6] text-[#93000a]';
    default:
      return 'bg-[#e5e2e1] text-on-surface';
  }
}

function formatTime(minutes: number | null): string {
  if (!minutes) return '-';
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// ─── Mission Dashboard Page ────────────────────────────────────────────────────
// Server Component — fetch data langsung dari Supabase di server.

export default async function MissionPage(): Promise<React.ReactElement> {
  const supabase = await createClient();

  // Pastikan user sudah login
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/auth/sign-in');

  // Ambil username dari tabel public.users
  const { data: profile } = await supabase
    .from('users')
    .select('username')
    .eq('id', user.id)
    .single();

  // Ambil daftar misi yang sudah dipublish, urut by title
  const { data: missions, error } = await supabase
    .from('missions')
    .select('id, title, slug, description, difficulty, xp_reward, points, time_limit_minutes, image_url, is_published')
    .eq('is_published', true)
    .order('title', { ascending: true });

  // Ambil ID misi yang sudah diselesaikan user
  const { data: completedRows } = await supabase
    .from('user_missions')
    .select('mission_id')
    .eq('user_id', user.id)
    .eq('status', 'completed');

  const completedSet = new Set((completedRows ?? []).map((r) => r.mission_id));

  const username    = profile?.username ?? null;
  const missionList: Mission[] = missions ?? [];

  return (
    <div>
      {/* Welcome Header */}
      <div className="mb-12">
        <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">
          Selamat Datang, {username ?? '...'}!
        </h2>
        <p className="font-body-lg text-on-surface-variant">
          Era digital menanti. Pilih misi Anda dan mulai perjalanan Anda hari ini.
        </p>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-[#ffdad6] border-4 border-[#93000a] rounded-2xl p-6 mb-8 text-[#93000a] font-mono text-sm">
          ⚠ Gagal memuat misi: {error.message}
        </div>
      )}

      {/* Empty State */}
      {!error && missionList.length === 0 && (
        <div className="border-4 border-on-surface border-dashed rounded-2xl p-16 text-center">
          <span className="material-symbols-outlined text-6xl text-on-surface-variant mb-4 block">
            lock_clock
          </span>
          <p className="font-headline-md text-on-surface-variant uppercase">
            Belum ada misi tersedia
          </p>
          <p className="font-body-md text-on-surface-variant mt-2">
            Tunggu misi baru dari HQ. Bersiaplah, Detektif.
          </p>
        </div>
      )}

      {/* Mission Grid */}
      {missionList.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {missionList.map((mission) => {
            const difficultyClass = getDifficultyStyle(mission.difficulty);
            const timeLabel = formatTime(mission.time_limit_minutes);

            return (
              <div
                key={mission.id}
                className="bg-surface border-4 border-on-surface rounded-2xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col group transition-all duration-300 overflow-hidden"
              >
                {/* Mission Image */}
                <div className="h-48 border-b-4 border-on-surface overflow-hidden relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={mission.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    src={mission.image_url ?? 'https://placehold.co/600x400/1a1a1a/fee400?text=MISSION'}
                  />
                  {completedSet.has(mission.id) ? (
                    <div className="absolute top-4 left-4 px-3 py-1 border-2 border-on-surface rounded-lg font-mono text-xs uppercase font-bold bg-[#b5f0c0] text-[#003d1a] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      Misi Selesai
                    </div>
                  ) : (
                    <div className="absolute top-4 left-4 px-3 py-1 border-2 border-on-surface rounded-lg font-mono text-xs uppercase font-bold bg-[#fee400] text-[#1c1b1b]">
                      Misi Tersedia
                    </div>
                  )}
                </div>

                {/* Mission Body */}
                <div className="p-6 flex-grow">
                  <h3 className="font-headline-md text-headline-md text-on-surface mb-3 uppercase">
                    {mission.title}
                  </h3>
                  <p className="font-body-md text-on-surface-variant mb-6 h-12 overflow-hidden">
                    {mission.description ?? 'Tidak ada deskripsi.'}
                  </p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className="px-2 py-1 border-2 border-on-surface bg-[#ffd9e0] text-[#3f001a] rounded-lg font-mono text-xs">
                      XP: {mission.xp_reward ?? 0}
                    </span>
                    {mission.difficulty && (
                      <span className={`px-2 py-1 border-2 border-on-surface rounded-lg font-mono text-xs ${difficultyClass}`}>
                        {mission.difficulty}
                      </span>
                    )}
                    <span className="px-2 py-1 border-2 border-on-surface bg-[#e5e2e1] text-on-surface rounded-lg font-mono text-xs">
                      {timeLabel}
                    </span>
                  </div>
                </div>

                {/* Mission Action */}
                <div className="p-6 pt-0">
                  {completedSet.has(mission.id) ? (
                    <a
                      href={`/mission/${mission.slug}`}
                      className="w-full py-4 border-4 border-on-surface rounded-xl font-label-bold uppercase transition-all flex items-center justify-center gap-2 bg-[#b5f0c0] text-[#003d1a] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:opacity-80 active:translate-x-1 active:translate-y-1 active:shadow-none"
                    >
                      <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      Misi Selesai
                    </a>
                  ) : (
                    <a
                      href={`/mission/${mission.slug}`}
                      className="w-full py-4 border-4 border-on-surface rounded-xl font-label-bold uppercase transition-all flex items-center justify-center gap-2 bg-primary text-on-primary shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-primary-container active:translate-x-1 active:translate-y-1 active:shadow-none"
                    >
                      Mulai Misi
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}