'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// ─── Types ─────────────────────────────────────────────────────────────────────

export type MissionData = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  content: string | null;
  hint: string | null;
  category: string | null;
  difficulty: string | null;
  xp_reward: number | null;
  points: number | null;
  time_limit_minutes: number | null;
  image_url: string | null;
  answer_type: string | null;
  objectives: string[] | null;
};

export type MissionOption = {
  id: string;
  mission_id: string;
  option_key: string;   // 'A', 'B', 'C', 'D'
  option_text: string;  // teks pilihan jawaban
  sort_order: number;
};

type Props = {
  mission: MissionData;
  options: MissionOption[];
  optionsDebug: { error: string | null; missionId: string };
};

// ─── Helpers ───────────────────────────────────────────────────────────────────

function getDifficultyStyle(difficulty: string | null) {
  switch (difficulty?.toLowerCase()) {
    case 'easy':   return 'text-[#003a00]';
    case 'medium': return 'text-secondary';
    case 'hard':   return 'text-error';
    default:       return 'text-on-surface-variant';
  }
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function MissionWorkspace({ mission, options, optionsDebug }: Props) {
  const router = useRouter();
  const totalSeconds = (mission.time_limit_minutes ?? 15) * 60;

  // ── State ──
  const [timeLeft, setTimeLeft]             = useState(totalSeconds);
  const [selectedOption, setSelectedOption] = useState<MissionOption | null>(null);
  const [analysis, setAnalysis]             = useState('');
  const [isSubmitting, setIsSubmitting]     = useState(false);
  const [showHint, setShowHint]             = useState(false);
  const [timesUp, setTimesUp]               = useState(false);
  const [toast, setToast]                   = useState<string | null>(null);

  // ── Show toast then auto-dismiss ──
  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  // ── Timer ──
  useEffect(() => {
    if (timeLeft <= 0) { setTimesUp(true); return; }
    const id = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(id);
  }, [timeLeft]);

  const minutes    = Math.floor(timeLeft / 60);
  const seconds    = timeLeft % 60;
  const timerLabel = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  const timerDanger = timeLeft <= 60;

  // ── Objectives ──
  const objectives: string[] = Array.isArray(mission.objectives)
    ? mission.objectives
    : [];

  // ── Options dari database (mission_options_public) ──
  const mcOptions = options.map((opt) => ({
    key: opt.option_key,
    label: opt.option_text,
  }));

  // ── Submit logic ──
  function handleSubmit() {
    if (analysis.trim().length < 10) {
      showToast('Tuliskan analisis yang lebih mendalam sebelum mengirim!');
      return;
    }
    setIsSubmitting(true);

    const params = new URLSearchParams({
      missionId:        mission.id,
      answer:           selectedOption?.option_key ?? '',
      selectedOptionId: selectedOption?.id          ?? '',
      xpReward:         String(mission.xp_reward    ?? 0),
      analysis:         analysis.trim(),
    });
    router.push(`/mission/${mission.slug}/analyzing?${params.toString()}`);
  }

  const diffClass = getDifficultyStyle(mission.difficulty);

  return (
    <div className="min-h-screen bg-background font-body-md text-on-background">

      {/* ── Top App Bar ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 w-full z-40 bg-surface border-b-4 border-on-surface flex justify-between items-center h-20 px-10">
        <div className="flex items-center gap-4">
          <h2 className="text-on-surface font-black uppercase tracking-tight text-xl md:text-2xl line-clamp-1">
            {mission.title}
          </h2>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/dashboard/mission')}
            className="flex items-center gap-2 bg-surface text-on-surface py-2 px-4 border-4 border-on-surface shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:bg-surface-container-high active:translate-x-1 active:translate-y-1 active:shadow-none rounded-xl font-bold uppercase text-sm"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            <span className="hidden sm:inline">Kembali</span>
          </button>

          {/* Timer */}
          <div className={`flex items-center gap-2 bg-on-surface text-surface py-2 px-4 border-4 border-on-surface shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-xl ${timesUp ? 'animate-pulse' : ''}`}>
            <span className="material-symbols-outlined text-[#fee400] text-base">timer</span>
            <span
              id="timer"
              className={`font-mono text-xl font-bold tabular-nums ${timerDanger ? 'text-error' : 'text-surface'}`}
            >
              {timesUp ? '0:00' : timerLabel}
            </span>
          </div>
        </div>
      </header>

      {/* ── Canvas ──────────────────────────────────────────────────────────── */}
      <div className="p-6 md:p-10 mx-auto space-y-10 max-w-[1440px] pb-24">

        {/* Intro */}
        {mission.content && (
          <section>
            <p className="font-body-lg text-on-surface-variant max-w-3xl">
              {mission.content}
            </p>
          </section>
        )}

        {/* ── Row 1: 3 Cards ──────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

          {/* Card 1: Dossier */}
          <div className="bg-surface-container-low border-4 border-on-surface p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col gap-6 rounded-2xl">
            <h3 className="font-bold text-primary uppercase flex items-center gap-2 text-sm tracking-widest">
              <span className="material-symbols-outlined text-base">info</span>
              Mission Dossier
            </h3>
            <div className="space-y-4">
              {mission.category && (
                <div className="flex justify-between border-b-2 border-outline-variant pb-2">
                  <span className="font-bold opacity-60">Category</span>
                  <span className="font-black text-on-surface">{mission.category}</span>
                </div>
              )}
              <div className="flex justify-between border-b-2 border-outline-variant pb-2">
                <span className="font-bold opacity-60">Difficulty</span>
                <span className={`font-black ${diffClass}`}>{mission.difficulty ?? '-'}</span>
              </div>
              <div className="flex justify-between border-b-2 border-outline-variant pb-2">
                <span className="font-bold opacity-60">XP Reward</span>
                <span className="font-black text-tertiary">{mission.xp_reward ?? 0} XP</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold opacity-60">Time Allotted</span>
                <span className="font-black text-on-surface">{mission.time_limit_minutes ?? 15}m</span>
              </div>
            </div>

            {/* Objectives */}
            {objectives.length > 0 && (
              <div className="mt-8 pt-6 border-t-4 border-on-surface">
                <h4 className="font-bold text-on-surface uppercase mb-4 text-xs tracking-widest">
                  Tujuan Misi
                </h4>
                <ul className="space-y-3">
                  {objectives.map((obj, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span
                        className="material-symbols-outlined text-primary text-xl shrink-0"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        check_box
                      </span>
                      <span className="font-bold text-sm">{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Card 2: Image */}
          <div className="bg-on-surface border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                mission.image_url ??
                'https://placehold.co/600x400/1a1a1a/fee400?text=MISSION'
              }
              alt={mission.title}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Card 3: Options */}
          {mission.answer_type === 'multiple_choice' || mission.answer_type === 'single_choice' ? (
            <div className="bg-surface border-4 border-on-surface p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-4 rounded-2xl">
              <h3 className="font-bold text-on-surface uppercase mb-2 text-sm tracking-widest">
                Tentukan Langkahmu:
              </h3>
              {mcOptions.length > 0 ? (
                <div className="grid gap-3">
                  {mcOptions.map((opt) => {
                    const isSelected = selectedOption?.option_key === opt.key;
                    return (
                      <button
                        key={opt.key}
                        onClick={() => setSelectedOption(options.find((o) => o.option_key === opt.key) ?? null)}
                        className={`text-left p-3 border-4 border-on-surface transition-all font-bold active:translate-x-1 active:translate-y-1 active:shadow-none flex items-center gap-3 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]
                          ${isSelected
                            ? 'bg-secondary text-on-secondary'
                            : 'bg-surface hover:bg-primary-container hover:text-on-primary-container'
                          }`}
                      >
                        <span className="w-6 h-6 flex items-center justify-center border-2 border-current text-sm shrink-0">
                          {opt.key}
                        </span>
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                /* DEBUG: tampil kalau options kosong */
                <div className="p-4 bg-[#ffdad6] border-2 border-[#93000a] rounded-xl font-mono text-xs text-[#93000a] space-y-1">
                  <p className="font-bold">⚠ DEBUG: Options kosong</p>
                  <p>mission_id: <span className="break-all">{optionsDebug.missionId}</span></p>
                  <p>error: {optionsDebug.error ?? 'tidak ada error (data null/[])'}</p>
                  <p className="opacity-70">Cek RLS pada view mission_options_public</p>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-surface border-4 border-on-surface p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rounded-2xl flex flex-col justify-center items-center text-center gap-4">
              <span className="material-symbols-outlined text-5xl text-primary">edit_note</span>
              <p className="font-bold text-on-surface-variant uppercase text-sm tracking-widest">
                Misi Teks
              </p>
              <p className="text-on-surface-variant text-sm">
                Tuliskan analisis lengkap kamu di kolom di bawah ini.
              </p>
            </div>
          )}
        </div>

        {/* ── Row 2: Analysis Section ──────────────────────────────────────── */}
        <section className="w-full">
          <div className="bg-white border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] py-8 px-8 min-h-[600px] flex flex-col rounded-2xl">
            <label
              className="block font-black text-on-surface mb-6 uppercase tracking-tight text-2xl"
              htmlFor="analysis"
            >
              Tuliskan Analisismu...
            </label>
            <textarea
              id="analysis"
              className="flex-grow w-full bg-surface-container-low border-4 border-on-surface p-6 font-mono focus:ring-0 focus:outline-none focus:bg-white transition-colors text-base min-h-[400px] rounded-xl resize-none"
              placeholder="Deskripsikan logika di balik pilihanmu..."
              rows={12}
              value={analysis}
              onChange={(e) => setAnalysis(e.target.value)}
              disabled={timesUp}
            />

            {/* Hint toggle */}
            {mission.hint && (
              <div className="mt-4">
                <button
                  onClick={() => setShowHint((v) => !v)}
                  className="flex items-center gap-2 font-mono text-xs text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-base">lightbulb</span>
                  {showHint ? 'Sembunyikan Petunjuk' : 'Tampilkan Petunjuk'}
                </button>
                {showHint && (
                  <p className="mt-3 p-4 bg-[#fff9c4] border-2 border-[#f9a825] rounded-xl font-mono text-sm text-[#4a3b00]">
                    {mission.hint}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-center gap-6 mt-8">
              <p className="text-on-surface-variant font-bold max-w-xl text-sm">
                Pastikan analisis mencakup aspek mitigasi risiko, pemulihan sistem,
                serta langkah-langkah preventif untuk masa depan.
              </p>
              <button
                id="submitMission"
                onClick={handleSubmit}
                disabled={isSubmitting || timesUp}
                className="bg-primary text-on-primary px-12 py-5 font-black border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] active:translate-x-2 active:translate-y-2 active:shadow-none transition-all uppercase whitespace-nowrap self-end md:self-center rounded-2xl text-2xl disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Processing...' : 'Analisis Jawaban'}
              </button>
            </div>
          </div>
        </section>
      </div>



      {/* ── Neo-Brutalism Toast ──────────────────────────────────────────────── */}
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[200]">
          <div className="flex items-center gap-4 bg-[#fee400] border-4 border-on-surface shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] px-6 py-4 rounded-2xl min-w-[320px] max-w-[480px]">
            <span
              className="material-symbols-outlined text-2xl shrink-0 text-on-surface"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              warning
            </span>
            <p className="font-black text-on-surface text-sm uppercase tracking-wide flex-1">{toast}</p>
            <button
              onClick={() => setToast(null)}
              className="shrink-0 w-7 h-7 border-2 border-on-surface flex items-center justify-center hover:bg-on-surface hover:text-[#fee400] transition-colors rounded-md font-black text-xs"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ── Times Up Overlay ─────────────────────────────────────────────────── */}
      {timesUp && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-6">
          <div className="bg-[#ffdad6] border-8 border-[#93000a] p-12 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] text-center max-w-xl rounded-2xl">
            <span
              className="material-symbols-outlined text-[80px] text-[#93000a] mb-6 block"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              alarm_off
            </span>
            <h2 className="font-black text-[#93000a] uppercase mb-4 text-3xl tracking-tight">
              WAKTU HABIS!
            </h2>
            <p className="font-bold text-[#93000a] mb-8 text-lg">
              Tenang, Detektif. Evaluasi misi masih bisa dikirim.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={handleSubmit}
                className="bg-[#93000a] text-white border-4 border-[#93000a] px-10 py-4 font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,0.4)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all uppercase rounded-xl"
              >
                Tetap Kirim
              </button>
              <button
                onClick={() => router.push('/dashboard/mission')}
                className="bg-white text-[#93000a] border-4 border-[#93000a] px-10 py-4 font-bold transition-all uppercase rounded-xl"
              >
                Kembali
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
