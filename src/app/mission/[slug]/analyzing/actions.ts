'use server';

import { revalidatePath } from 'next/cache';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { checkAndAwardBadges } from '@/lib/badges';
import { analyzeSubmission } from '@/lib/ai';

// ─── Types ─────────────────────────────────────────────────────────────────────

export type SubmitMissionResult = {
  ok: boolean;
  error?: string;
  submissionId: string;
  isCorrect: boolean;
  correctKey: string;
  correctText: string;
  selectedKey: string;
  score: number;
  xpAwarded: number;
};

// ─── submitMission ──────────────────────────────────────────────────────────────

export async function submitMission(
  missionId: string,
  selectedOptionId: string,
  selectedKey: string,
  reasoningText: string,
  xpReward: number,
): Promise<SubmitMissionResult> {

  const supabase      = await createClient();
  const adminSupabase = createAdminClient();

  // ── Pastikan user sudah login ──
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: 'Not authenticated', submissionId: '', isCorrect: false, correctKey: '-', correctText: '-', selectedKey, score: 0, xpAwarded: 0 };
  }

  // ── 1. Ambil opsi dari mission_options (admin client untuk bypass RLS) ──
  const { data: options, error: optErr } = await adminSupabase
    .from('mission_options')
    .select('id, option_key, option_text, is_correct')
    .eq('mission_id', missionId);

  if (optErr || !options || options.length === 0) {
    console.error('[submitMission] Gagal memuat opsi:', optErr?.message);
    return { ok: false, error: 'Gagal memuat opsi jawaban.', submissionId: '', isCorrect: false, correctKey: '-', correctText: '-', selectedKey, score: 0, xpAwarded: 0 };
  }

  // ── 1b. Ambil title & description misi untuk konteks AI ──
  const { data: missionMeta } = await adminSupabase
    .from('missions')
    .select('title, description')
    .eq('id', missionId)
    .single();

  const correctOption  = options.find((o) => o.is_correct === true);
  // Prioritas: match by UUID, fallback ke option_key
  const selectedOption =
    options.find((o) => o.id === selectedOptionId) ??
    options.find((o) => o.option_key === selectedKey);

  const isCorrect = !!correctOption && !!selectedOption && selectedOption.id === correctOption.id;
  const score     = isCorrect ? 100 : 40;
  const xpAwarded = isCorrect ? (xpReward > 0 ? xpReward : 0) : 0;

  // ── 2. Cek apakah mission sudah pernah completed (cegah XP dobel) ──
  const { data: existingMission } = await supabase
    .from('user_missions')
    .select('status, xp_earned')
    .eq('user_id', user.id)
    .eq('mission_id', missionId)
    .maybeSingle();

  const alreadyCompleted = existingMission?.status === 'completed';

  // XP yang akan dicatat ke submissions — 0 jika sudah pernah completed
  const xpToRecord = alreadyCompleted ? 0 : xpAwarded;

  // ── 3. Simpan ke submissions (admin — bypass RLS) ──
  const { data: submission, error: subErr } = await adminSupabase
    .from('submissions')
    .insert({
      user_id:        user.id,
      mission_id:     missionId,
      answer:         selectedOption?.option_key ?? selectedKey,
      is_correct:     isCorrect,
      reasoning_text: reasoningText,
      score_awarded:  score,
      xp_awarded:     xpToRecord,
      submitted_at:   new Date().toISOString(),
    })
    .select('id')
    .single();

  if (subErr || !submission) {
    console.error('[submitMission] Gagal insert submissions:', subErr?.message, subErr?.details);
    return {
      ok: false,
      error: `Gagal menyimpan: ${subErr?.message}`,
      submissionId: '',
      isCorrect,
      correctKey:  correctOption?.option_key  ?? '-',
      correctText: correctOption?.option_text ?? '-',
      selectedKey: selectedOption?.option_key ?? selectedKey,
      score,
      xpAwarded,
    };
  }

  const submissionId = submission.id as string;

  // ── 4. Simpan pilihan ke submission_options (admin) ──
  if (selectedOption) {
    const { error: soErr } = await adminSupabase
      .from('submission_options')
      .insert({ submission_id: submissionId, mission_option_id: selectedOption.id });

    if (soErr) console.error('[submitMission] submission_options error:', soErr.message);
  }

  // ── 5 & 6. Update progress jika benar ──
  if (isCorrect) {
    const now = new Date().toISOString();

    // Update / insert user_missions (admin)
    if (existingMission) {
      const { error: umErr } = await adminSupabase
        .from('user_missions')
        .update({
          status:       'completed',
          score:        score,
          xp_earned:    (existingMission.xp_earned as number) ?? xpReward,
          completed_at: now,
        })
        .eq('user_id', user.id)
        .eq('mission_id', missionId);

      if (umErr) console.error('[submitMission] user_missions update error:', umErr.message);
    } else {
      const { error: umErr } = await adminSupabase
        .from('user_missions')
        .insert({
          user_id:      user.id,
          mission_id:   missionId,
          status:       'completed',
          score:        score,
          xp_earned:    xpReward,
          started_at:   now,
          completed_at: now,
        });

      if (umErr) console.error('[submitMission] user_missions insert error:', umErr.message);
    }

    // Update XP & level hanya jika belum pernah completed sebelumnya
    if (!alreadyCompleted && xpReward > 0) {
      // Baca row user_levels yang ada (admin)
      const { data: levelRow } = await adminSupabase
        .from('user_levels')
        .select('total_xp, level, missions_completed')
        .eq('user_id', user.id)
        .maybeSingle();

      const currentXp       = Number(levelRow?.total_xp          ?? 0);
      const currentMissions = Number(levelRow?.missions_completed ?? 0);
      const newXp           = currentXp + xpReward;
      const newLevel        = Math.floor(newXp / 500) + 1;
      const newMissions     = currentMissions + 1;

      if (levelRow) {
        // Row sudah ada — UPDATE langsung
        const { error: ulErr } = await adminSupabase
          .from('user_levels')
          .update({ total_xp: newXp, level: newLevel, missions_completed: newMissions })
          .eq('user_id', user.id);

        if (ulErr) console.error('[submitMission] user_levels UPDATE error:', ulErr.message, ulErr.details);
      } else {
        // Belum ada row — INSERT baru
        const { error: ulErr } = await adminSupabase
          .from('user_levels')
          .insert({ user_id: user.id, total_xp: newXp, level: newLevel, missions_completed: newMissions });

        if (ulErr) console.error('[submitMission] user_levels INSERT error:', ulErr.message, ulErr.details);
      }

      // Sync users.level
      const { error: uErr } = await adminSupabase
        .from('users')
        .update({ level: newLevel })
        .eq('id', user.id);

      if (uErr) console.error('[submitMission] users.level update error:', uErr.message);
    }
  }

  // ── 7. Check & award badges jika mission berhasil diselesaikan ──
  if (isCorrect && !alreadyCompleted) {
    try {
      await checkAndAwardBadges(user.id);
    } catch (e) {
      console.error('[submitMission] badge check failed:', e);
    }
  }

  // ── 8. Analisis AI (background — tidak block response) ──
  analyzeSubmission({
    submissionId:  submissionId,
    missionTitle:  missionMeta?.title        ?? 'Misi Cyber Detective',
    missionDesc:   missionMeta?.description  ?? '',
    isCorrect,
    selectedKey:   selectedOption?.option_key ?? selectedKey,
    correctKey:    correctOption?.option_key  ?? '-',
    correctText:   correctOption?.option_text ?? '-',
    reasoningText: reasoningText,
  }).catch((e) => console.error('[submitMission] AI analysis error:', e));

  // Bust cache halaman progress & badges agar data terbaru langsung tampil
  revalidatePath('/dashboard/progress');
  revalidatePath('/dashboard/badges');

  return {
    ok: true,
    submissionId,
    isCorrect,
    correctKey:  correctOption?.option_key  ?? '-',
    correctText: correctOption?.option_text ?? '-',
    selectedKey: selectedOption?.option_key ?? selectedKey,
    score,
    xpAwarded,
  };
}
