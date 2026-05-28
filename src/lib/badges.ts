/**
 * Badge Award Engine
 *
 * Convention: the `requirement` column in the `badges` table stores a
 * structured key that maps to an evaluator below.
 *
 * Supported keys:
 *   first_mission          – completed ≥ 1 mission
 *   missions_3             – completed ≥ 3 missions
 *   missions_5             – completed ≥ 5 missions
 *   missions_10            – completed ≥ 10 missions
 *   missions_25            – completed ≥ 25 missions
 *   perfect_score          – at least 1 mission with score = 100
 *   perfect_score_5        – at least 5 missions with score = 100
 *   score_total_300        – cumulative score ≥ 300
 *   score_total_1000       – cumulative score ≥ 1000
 *   score_total_5000       – cumulative score ≥ 5000
 *
 * To add a new badge type: add a new key + evaluator in EVALUATORS below,
 * then set that key as the `requirement` value in the `badges` table.
 */

import { createAdminClient } from '@/lib/supabase/server';

// ─── Types ────────────────────────────────────────────────────────────────────

/** Aggregated stats about a user's mission history — cheap to compute once. */
export interface UserMissionStats {
    missionsCompleted: number;
    perfectScoreCount: number;   // missions where score = 100
    totalScore:        number;   // sum of all scores
}

interface BadgeRow {
    id: string;
    name: string;
    requirement: string | null;
}

// ─── Requirement evaluators ───────────────────────────────────────────────────

type Evaluator = (stats: UserMissionStats) => boolean;

const EVALUATORS: Record<string, Evaluator> = {
    first_mission:    (s) => s.missionsCompleted >= 1,
    missions_3:       (s) => s.missionsCompleted >= 3,
    missions_5:       (s) => s.missionsCompleted >= 5,
    missions_10:      (s) => s.missionsCompleted >= 10,
    missions_25:      (s) => s.missionsCompleted >= 25,

    perfect_score:    (s) => s.perfectScoreCount >= 1,
    perfect_score_5:  (s) => s.perfectScoreCount >= 5,

    score_total_300:  (s) => s.totalScore >= 300,
    score_total_1000: (s) => s.totalScore >= 1000,
    score_total_5000: (s) => s.totalScore >= 5000,
};

// ─── Main function ────────────────────────────────────────────────────────────

/**
 * Fetches all badges, evaluates each requirement against the user's current
 * mission stats, and upserts any newly earned badges into `user_badges`.
 *
 * Safe to call multiple times (upsert with `ignoreDuplicates: true`).
 */
export async function checkAndAwardBadges(userId: string): Promise<void> {
    console.log(`[badges] ▶ Checking badges for user: ${userId}`);
    const admin = createAdminClient();

    // 1. Fetch all badge definitions
    const { data: allBadges, error: badgeErr } = await admin
        .from('badges')
        .select('id, name, requirement');

    if (badgeErr) {
        console.error('[badges] ✗ Failed to load badges table:', badgeErr.message, badgeErr.details);
        return;
    }
    if (!allBadges || allBadges.length === 0) {
        console.warn('[badges] ⚠ badges table is empty — add badge rows with requirement keys first.');
        return;
    }
    console.log(`[badges] ✓ Loaded ${allBadges.length} badge(s):`, allBadges.map((b) => `${b.name}(${b.requirement})`).join(', '));

    // 2. Fetch user's completed missions for stats
    const { data: missionRows, error: missionErr } = await admin
        .from('user_missions')
        .select('score')
        .eq('user_id', userId)
        .eq('status', 'completed');

    if (missionErr) {
        console.error('[badges] ✗ Failed to load user_missions:', missionErr.message);
        return;
    }

    const rows = missionRows ?? [];
    const stats: UserMissionStats = {
        missionsCompleted: rows.length,
        perfectScoreCount: rows.filter((r) => Number(r.score) === 100).length,
        totalScore:        rows.reduce((sum, r) => sum + Number(r.score ?? 0), 0),
    };
    console.log('[badges] ✓ User stats:', stats);

    // 3. Fetch badges the user already has (to skip them)
    const { data: existingRows, error: existErr } = await admin
        .from('user_badges')
        .select('badge_id')
        .eq('user_id', userId);

    if (existErr) {
        console.error('[badges] ✗ Failed to load existing user_badges:', existErr.message);
        return;
    }

    const alreadyEarned = new Set((existingRows ?? []).map((r) => r.badge_id));
    console.log(`[badges] ✓ Already earned: ${alreadyEarned.size} badge(s)`);

    // 4. Evaluate each badge
    const toAward: { user_id: string; badge_id: string; earned_at: string }[] = [];

    for (const badge of allBadges as BadgeRow[]) {
        if (alreadyEarned.has(badge.id)) {
            console.log(`[badges]   skip (already earned): ${badge.name}`);
            continue;
        }
        if (!badge.requirement) {
            console.log(`[badges]   skip (no requirement): ${badge.name}`);
            continue;
        }

        const evaluator = EVALUATORS[badge.requirement];
        if (!evaluator) {
            console.warn(`[badges]   skip (unknown key "${badge.requirement}"): ${badge.name} — add it to EVALUATORS in badges.ts`);
            continue;
        }

        const passed = evaluator(stats);
        console.log(`[badges]   eval "${badge.requirement}" → ${passed ? '✓ PASS' : '✗ FAIL'} (${badge.name})`);

        if (passed) {
            toAward.push({
                user_id:   userId,
                badge_id:  badge.id,
                earned_at: new Date().toISOString(),
            });
        }
    }

    if (toAward.length === 0) {
        console.log('[badges] ℹ No new badges to award.');
        return;
    }

    console.log(`[badges] ▶ Awarding ${toAward.length} badge(s)...`);

    // 5. Upsert — `ignoreDuplicates` protects against race conditions
    const { error: upsertErr } = await admin
        .from('user_badges')
        .upsert(toAward, { onConflict: 'user_id,badge_id', ignoreDuplicates: true });

    if (upsertErr) {
        console.error('[badges] ✗ Failed to upsert user_badges:', upsertErr.message, upsertErr.details);
    } else {
        console.log(`[badges] ✓ Successfully awarded ${toAward.length} badge(s).`);
    }
}
