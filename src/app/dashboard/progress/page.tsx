import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProgressClient, { type UserStats, type DayBarData, type ActivityItem, type MissionHistoryItem } from './_components/ProgressClient';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Warna bar berdasarkan urutan hari (Mon=1 … Sun=7) */
const BAR_COLORS: Record<number, string> = {
  1: 'bg-primary',
  2: 'bg-primary',
  3: 'bg-secondary',
  4: 'bg-primary',
  5: 'bg-tertiary-container',
  6: 'bg-primary',
  7: 'bg-primary',
};

/** Label hari sesuai view user_daily_xp (ISODOW 1=Sen … 7=Min) */
const DAY_LABELS: Record<number, string> = {
  1: 'SEN', 2: 'SEL', 3: 'RAB', 4: 'KAM', 5: 'JUM', 6: 'SAB', 7: 'MIN',
};

/**
 * Normalisasi XP ke persentase tinggi bar.
 * Bar tertinggi = 90%, bar kosong (xp=0) = 0 (ditampilkan garis tipis).
 */
function normalizeHeights(data: { xp: number }[]): number[] {
  const maxXp = Math.max(...data.map((d) => d.xp), 0);
  if (maxXp === 0) return data.map(() => 0);
  return data.map((d) => (d.xp === 0 ? 0 : Math.max(5, Math.round((d.xp / maxXp) * 90))));
}

/** Format timestamp ke waktu relatif dalam Bahasa Indonesia */
function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins  < 1)   return 'Baru saja';
  if (mins  < 60)  return `${mins} menit yang lalu`;
  if (hours < 24)  return `${hours} jam yang lalu`;
  if (days  < 7)   return `${days} hari yang lalu`;
  return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

// ─── Server Component ──────────────────────────────────────────────────────────

export default async function ProgressPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/auth/sign-in');

  // 1. Update daily streak (idempotent per hari)
  const { data: streakData } = await supabase.rpc('update_login_streak');
  const currentStreak: number =
    (streakData as { current_streak: number }[] | null)?.[0]?.current_streak ?? 0;

  // 2. Hitung total XP langsung dari submissions (sumber data terpercaya)
  //    user_levels bisa stale/duplikat — submissions selalu akurat
  const [xpResult, missionsResult] = await Promise.all([
    supabase
      .from('submissions')
      .select('xp_awarded')
      .eq('user_id', user.id),
    supabase
      .from('user_missions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'completed'),
  ]);

  const totalXp          = (xpResult.data ?? []).reduce((sum, r) => sum + Number(r.xp_awarded ?? 0), 0);
  const missionsCompleted = xpResult.error ? 0 : (missionsResult.count ?? 0);
  const level             = Math.floor(totalXp / 500) + 1;

  // 3. Ambil XP harian minggu ini dari user_daily_xp
  //    ISODOW: 1=Sen … 7=Min. Ambil 7 hari ke belakang agar tetap ada data
  const today = new Date();
  const isodow = today.getDay() === 0 ? 7 : today.getDay(); // JS Sun=0 → 7
  const monday = new Date(today);
  monday.setDate(today.getDate() - (isodow - 1));

  const mondayStr = monday.toISOString().split('T')[0];

  const { data: dailyXpRows } = await supabase
    .from('user_daily_xp')
    .select('day_number, day_label, total_xp')
    .eq('user_id', user.id)
    .gte('activity_date', mondayStr);

  // 4. XP minggu ini dari user_weekly_xp
  const { data: weeklyRow } = await supabase
    .from('user_weekly_xp')
    .select('xp_this_week')
    .eq('user_id', user.id)
    .eq('week_start', mondayStr)
    .maybeSingle();

  const weeklyXp = weeklyRow?.xp_this_week ?? 0;

  // 5. Bangun array 7 hari (Sen–Min) dengan XP real (0 jika tidak ada data)
  const xpByDay = new Map<number, number>();
  dailyXpRows?.forEach((row) => xpByDay.set(row.day_number, row.total_xp));

  const rawDays = Array.from({ length: 7 }, (_, i) => {
    const dayNum = i + 1; // 1=Sen … 7=Min
    return { dayNum, xp: xpByDay.get(dayNum) ?? 0 };
  });

  const heights = normalizeHeights(rawDays);

  const chartData: DayBarData[] = rawDays.map((d, i) => ({
    label: DAY_LABELS[d.dayNum],
    xp: d.xp,
    height: heights[i],
    color: BAR_COLORS[d.dayNum],
  }));

  // 6. Ambil aktivitas terbaru: misi selesai dari submissions
  const { data: submissionRows } = await supabase
    .from('submissions')
    .select('submitted_at, score_awarded, xp_awarded, missions(title)')
    .eq('user_id', user.id)
    .order('submitted_at', { ascending: false })
    .limit(5);

  // 7. Ambil badge terbaru dari user_badges
  const { data: badgeRows } = await supabase
    .from('user_badges')
    .select('earned_at, badges(name)')
    .eq('user_id', user.id)
    .order('earned_at', { ascending: false })
    .limit(3);

  // 8. Riwayat misi selesai dari user_missions JOIN missions
  const { data: historyRows } = await supabase
    .from('user_missions')
    .select('mission_id, score, xp_earned, completed_at, missions(title, slug, category, xp_reward)')
    .eq('user_id', user.id)
    .eq('status', 'completed')
    .order('completed_at', { ascending: false });

  // Ambil ai_feedback terbaru per misi dari submissions
  const completedMissionIds = (historyRows ?? []).map((r) => r.mission_id);
  const { data: aiFeedbackRows } = completedMissionIds.length > 0
    ? await supabase
        .from('submissions')
        .select('mission_id, ai_feedback')
        .eq('user_id', user.id)
        .in('mission_id', completedMissionIds)
        .not('ai_feedback', 'is', null)
        .order('submitted_at', { ascending: false })
    : { data: [] };

  // Map ai_feedback per mission_id (pakai yang paling baru)
  const aiFeedbackMap = new Map<string, string>();
  (aiFeedbackRows ?? []).forEach((r) => {
    if (!aiFeedbackMap.has(r.mission_id) && r.ai_feedback) {
      aiFeedbackMap.set(r.mission_id, r.ai_feedback as string);
    }
  });

  const missionHistory: MissionHistoryItem[] = (historyRows ?? []).map((row) => {
    const m = row.missions as { title?: string; slug?: string; category?: string; xp_reward?: number } | null;
    return {
      id:          row.mission_id,
      slug:        m?.slug     ?? '',
      title:       m?.title    ?? 'Misi',
      category:    m?.category ?? '',
      completedAt: row.completed_at
        ? new Date(row.completed_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
        : '-',
      score:      row.score     ?? 0,
      xpEarned:   row.xp_earned ?? m?.xp_reward ?? 0,
      aiFeedback: aiFeedbackMap.get(row.mission_id) ?? '',
    };
  });


  // 8. Gabung + sort semua aktivitas, ambil 5 terbaru
  type RawActivity = { ts: string; item: ActivityItem };
  const allActivities: RawActivity[] = [];

  submissionRows?.forEach((row) => {
    const missionTitle = (row.missions as { title?: string } | null)?.title ?? 'Misi';
    allActivities.push({
      ts: row.submitted_at,
      item: {
        tag: 'Misi',
        tagBg: 'bg-primary',
        tagText: 'text-on-primary',
        time: relativeTime(row.submitted_at),
        icon: 'check_circle',
        iconColor: 'text-primary',
        title: missionTitle,
        sub: row.score_awarded != null ? `Skor: ${row.score_awarded}/100` : '',
        subColor: row.xp_awarded > 0 ? 'text-primary font-bold' : 'text-on-surface-variant',
      },
    });
  });

  badgeRows?.forEach((row) => {
    const badgeName = (row.badges as { name?: string } | null)?.name ?? 'Badge';
    allActivities.push({
      ts: row.earned_at,
      item: {
        tag: 'Badge',
        tagBg: 'bg-secondary-fixed',
        tagText: 'text-on-secondary-fixed',
        time: relativeTime(row.earned_at),
        icon: 'military_tech',
        iconColor: 'text-secondary',
        title: `Badge: ${badgeName}`,
        sub: 'Koleksi baru ditambahkan',
        subColor: 'text-on-surface-variant',
      },
    });
  });

  const activities: ActivityItem[] = allActivities
    .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime())
    .slice(0, 5)
    .map((r) => r.item);

  // 9. Rakit stats object (XP & misi dari tabel sumber langsung)
  const stats: UserStats = {
    level,
    xp:                 totalXp,
    missions_completed: missionsCompleted,
    streak:             currentStreak,
    weeklyXp,
    chartData,
    activities,
    missionHistory,
  };

  return <ProgressClient stats={stats} />;
}
