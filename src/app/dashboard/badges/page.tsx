import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { checkAndAwardBadges } from '@/lib/badges';

// ─── Rank tier logic ──────────────────────────────────────────────────────────
// Bronze < 5, Silver < 10, Gold < 20, Platinum < 30, Diamond 30+
function getRankTier(badgeCount: number): string {
    if (badgeCount >= 30) return 'DIAMOND';
    if (badgeCount >= 20) return 'PLATINUM';
    if (badgeCount >= 10) return 'GOLD';
    if (badgeCount >= 5)  return 'SILVER';
    return 'BRONZE';
}

// ─── Types ────────────────────────────────────────────────────────────────────
interface Badge {
    id: string;
    name: string;
    description: string | null;
    icon_url: string | null;
    requirement: string | null;
}

interface EarnedBadge extends Badge {
    earned_at: string;
}

// ─── Background color cycle for unlocked badge cards ─────────────────────────
const BG_CYCLE = [
    'bg-primary-container',
    'bg-secondary-container',
    'bg-tertiary-container',
    'bg-[#000000]',
] as const;

// ─── Server Component ─────────────────────────────────────────────────────────
export default async function BadgesPage() {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/auth/sign-in');

    // 0. Evaluate & award any newly earned badges (idempotent — safe to run
    //    on every page load; fixes backfill for missions completed before
    //    the badge system was deployed)
    await checkAndAwardBadges(user.id);

    // 1. Fetch all badges from the catalogue
    const { data: allBadges } = await supabase
        .from('badges')
        .select('id, name, description, icon_url, requirement')
        .order('created_at', { ascending: true });

    // 2. Fetch this user's earned badges
    const { data: userBadgeRows } = await supabase
        .from('user_badges')
        .select('badge_id, earned_at')
        .eq('user_id', user.id)
        .order('earned_at', { ascending: false });

    // 3. Total collection score — sum of score from completed user_missions
    const { data: missionScoreRows } = await supabase
        .from('user_missions')
        .select('score')
        .eq('user_id', user.id)
        .eq('status', 'completed');

    // ── Derive stats ──────────────────────────────────────────────────────────
    const earnedMap = new Map<string, string>(); // badge_id → earned_at
    (userBadgeRows ?? []).forEach((r) => earnedMap.set(r.badge_id, r.earned_at));

    const totalBadgesEarned = earnedMap.size;
    const collectionScore   = (missionScoreRows ?? []).reduce(
        (sum, r) => sum + Number(r.score ?? 0),
        0,
    );
    const rankTier = getRankTier(totalBadgesEarned);

    // ── Split badges into earned / locked ─────────────────────────────────────
    const earned: EarnedBadge[] = [];
    const locked: Badge[]       = [];

    (allBadges ?? []).forEach((b) => {
        const earnedAt = earnedMap.get(b.id);
        if (earnedAt) {
            earned.push({ ...b, earned_at: earnedAt });
        } else {
            locked.push(b);
        }
    });

    // Sort earned: most recently earned first
    earned.sort((a, b) => new Date(b.earned_at).getTime() - new Date(a.earned_at).getTime());

    // ── Helper: format date ───────────────────────────────────────────────────
    function fmtDate(iso: string) {
        return new Date(iso).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        }).toUpperCase();
    }

    return (
        <div className="max-w-[1400px] mx-auto">

            {/* ── Page Title ──────────────────────────────────────────────── */}
            <h1 className="font-black text-headline-md text-on-surface mb-8 uppercase">
                Badge Collection
            </h1>

            {/* ── Summary Stats Row ────────────────────────────────────────── */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">

                {/* Total Badges Earned */}
                <div className="border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-primary-fixed text-on-primary-fixed p-6 flex flex-col items-center justify-center text-center rounded-xl">
                    <span className="text-[12px] font-black uppercase tracking-widest opacity-70 mb-2">
                        Total Badge Earned
                    </span>
                    <span className="text-[48px] font-black leading-none">{totalBadgesEarned}</span>
                </div>

                {/* Collection Score */}
                <div className="border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-tertiary-fixed text-on-tertiary-fixed p-6 flex flex-col items-center justify-center text-center rounded-xl">
                    <span className="text-[12px] font-black uppercase tracking-widest opacity-70 mb-2">
                        Collection Score
                    </span>
                    <span className="text-[48px] font-black leading-none">
                        {collectionScore.toLocaleString('id-ID')}
                    </span>
                </div>

                {/* Rank Tier */}
                <div className="border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-secondary-fixed text-on-secondary-fixed p-6 flex flex-col items-center justify-center text-center rounded-xl">
                    <span className="text-[12px] font-black uppercase tracking-widest opacity-70 mb-2">
                        Rank Tier
                    </span>
                    <span className="text-[32px] font-black leading-none">{rankTier}</span>
                    <span className="text-[11px] font-bold opacity-60 mt-2 uppercase tracking-wide">
                        {rankTier === 'DIAMOND'  && '30+ badges'}
                        {rankTier === 'PLATINUM' && '20–29 badges'}
                        {rankTier === 'GOLD'     && '10–19 badges'}
                        {rankTier === 'SILVER'   && '5–9 badges'}
                        {rankTier === 'BRONZE'   && '0–4 badges'}
                    </span>
                </div>

            </section>

            {/* ── Badge Grid ───────────────────────────────────────────────── */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">

                {/* ── Unlocked badges ─────────────────────────────────────── */}
                {earned.map((badge, idx) => {
                    const bgClass = BG_CYCLE[idx % BG_CYCLE.length];
                    const isBlack = bgClass === 'bg-[#000000]';
                    return (
                        <div
                            key={badge.id}
                            className="border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-white overflow-hidden rounded-xl transition-all active:translate-x-2 active:translate-y-2 active:shadow-none"
                        >
                            <div className={`h-48 ${bgClass} flex items-center justify-center p-6 border-b-4 border-on-surface relative rounded-t-xl`}>
                                {badge.icon_url ? (
                                    <img
                                        src={badge.icon_url}
                                        alt={`${badge.name} Badge`}
                                        className={`h-32 w-32 object-contain ${isBlack ? 'drop-shadow-[4px_4px_0px_rgba(255,255,255,0.2)]' : 'drop-shadow-[4px_4px_0px_rgba(0,0,0,1)]'}`}
                                    />
                                ) : (
                                    <span
                                        className="material-symbols-outlined text-[80px] text-on-surface drop-shadow-[4px_4px_0px_rgba(0,0,0,0.3)]"
                                        style={{ fontVariationSettings: "'FILL' 1" }}
                                    >
                                        military_tech
                                    </span>
                                )}
                            </div>
                            <div className="p-5">
                                <h4 className="text-[20px] font-black mb-1">{badge.name}</h4>
                                <p className="text-[14px] font-bold text-on-surface-variant mb-4 line-clamp-2">
                                    {badge.description ?? '—'}
                                </p>
                                <div className="flex items-center justify-between pt-4 border-t-2 border-dashed border-outline-variant">
                                    <span className="text-[12px] font-bold uppercase opacity-60">Earned</span>
                                    <span className="text-[12px] font-black">{fmtDate(badge.earned_at)}</span>
                                </div>
                            </div>
                        </div>
                    );
                })}

                {/* ── Locked badges ───────────────────────────────────────── */}
                {locked.map((badge) => (
                    <div
                        key={badge.id}
                        className="border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-surface-container overflow-hidden rounded-xl opacity-80 grayscale"
                    >
                        <div className="h-48 bg-outline flex items-center justify-center p-6 border-b-4 border-on-surface relative rounded-t-xl overflow-hidden">
                            {/* Badge image underneath — blurred & dimmed as preview */}
                            {badge.icon_url ? (
                                <img
                                    src={badge.icon_url}
                                    alt={badge.name}
                                    className="h-32 w-32 object-contain opacity-40 blur-[2px]"
                                />
                            ) : (
                                <span
                                    className="material-symbols-outlined text-[72px] text-on-surface opacity-20"
                                    style={{ fontVariationSettings: "'FILL' 1" }}
                                >
                                    military_tech
                                </span>
                            )}
                            {/* Dark overlay + lock icon on top */}
                            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                                <span
                                    className="material-symbols-outlined text-[52px] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
                                    style={{ fontVariationSettings: "'FILL' 1" }}
                                >
                                    lock
                                </span>
                            </div>
                        </div>
                        <div className="p-5">
                            <h4 className="text-[20px] font-black mb-1">{badge.name}</h4>
                            <p className="text-[14px] font-bold text-on-surface-variant mb-4 line-clamp-2">
                                {badge.requirement
                                    ? `Syarat: ${badge.requirement}`
                                    : (badge.description ?? 'Badge terkunci.')}
                            </p>
                            <div className="flex items-center justify-between pt-4 border-t-2 border-dashed border-outline-variant">
                                <span className="text-[12px] font-bold uppercase text-error">Terkunci</span>
                                <span className="text-[12px] font-black italic text-on-surface-variant">
                                    Belum diraih
                                </span>
                            </div>
                        </div>
                    </div>
                ))}

                {/* ── Empty state ─────────────────────────────────────────── */}
                {earned.length === 0 && locked.length === 0 && (
                    <div className="col-span-full flex flex-col items-center justify-center py-20 text-center text-on-surface-variant">
                        <span
                            className="material-symbols-outlined text-[80px] mb-4 opacity-40"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                            military_tech
                        </span>
                        <p className="font-black text-[18px] uppercase">Belum ada badge</p>
                        <p className="text-[14px] font-bold opacity-60 mt-1">
                            Selesaikan misi untuk mendapatkan badge pertamamu!
                        </p>
                    </div>
                )}

            </section>
        </div>
    );
}
