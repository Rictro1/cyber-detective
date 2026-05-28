'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface AIResult {
  feedback: string;
  tips:     string[];
}

// ─── NeoCard helper ────────────────────────────────────────────────────────────

function NeoCard({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  return (
    <div
      className={`bg-white border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rounded-2xl transition-all duration-500
        ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'}
        hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]
        ${className}`}
      style={{ transitionTimingFunction: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)' }}
    >
      {children}
    </div>
  );
}

// ─── AI Score Ring ─────────────────────────────────────────────────────────────

function AIScoreRing({ score }: { score: number | null }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (score === null) return;
    let current = 0;
    const step  = Math.ceil(score / 40);
    const timer = setInterval(() => {
      current = Math.min(current + step, score);
      setDisplay(current);
      if (current >= score) clearInterval(timer);
    }, 30);
    return () => clearInterval(timer);
  }, [score]);

  const r           = 44;
  const circumference = 2 * Math.PI * r;
  const pct         = score !== null ? display / 100 : 0;
  const offset      = circumference * (1 - pct);
  const color       = score === null ? '#e5e2e1' : score >= 80 ? '#1a73e8' : score >= 60 ? '#fee400' : '#ffdad6';

  return (
    <div className="relative w-28 h-28 mx-auto">
      <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#e5e2e1" strokeWidth="8" />
        <circle
          cx="50" cy="50" r={r} fill="none"
          stroke={color} strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.1s linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {score !== null ? (
          <>
            <span className="font-black text-[28px] leading-none">{display}</span>
            <span className="text-[10px] font-black uppercase text-on-surface-variant">AI Score</span>
          </>
        ) : (
          <span className="material-symbols-outlined text-[28px] text-on-surface-variant animate-spin">
            progress_activity
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Main Result Page ──────────────────────────────────────────────────────────

export default function MissionResultPage() {
  const router       = useRouter();
  const params       = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug         = params.slug;

  const isCorrect      = searchParams.get('isCorrect') === 'true';
  const correctKey     = searchParams.get('correctKey')  ?? '-';
  const correctText    = searchParams.get('correctText') ?? '-';
  const selectedKey    = searchParams.get('selectedKey') ?? '-';
  const score          = Number(searchParams.get('score') ?? 40);
  const xpAwarded      = Number(searchParams.get('xpAwarded') ?? 0);
  const analysis       = searchParams.get('analysis') ?? '';
  const submissionId   = searchParams.get('submissionId') ?? '';
  const hasData        = searchParams.has('score');

  // ── AI polling state ──────────────────────────────────────────────────────────
  const [aiScore,    setAiScore]    = useState<number | null>(null);
  const [aiResult,   setAiResult]   = useState<AIResult | null>(null);
  const [aiPending,  setAiPending]  = useState(true);
  const [pollCount,  setPollCount]  = useState(0);

  const pollAI = useCallback(async () => {
    if (!submissionId) { setAiPending(false); return; }

    const supabase = createClient();
    const { data } = await supabase
      .from('submissions')
      .select('ai_score, ai_feedback, ai_reviewed_at')
      .eq('id', submissionId)
      .single();

    if (data?.ai_reviewed_at) {
      // AI sudah selesai
      setAiScore(data.ai_score ?? 0);
      try {
        const parsed = JSON.parse(data.ai_feedback ?? '{}');
        setAiResult({
          feedback: parsed.feedback ?? data.ai_feedback ?? '',
          tips:     parsed.tips ?? [],
        });
      } catch {
        setAiResult({ feedback: data.ai_feedback ?? '', tips: [] });
      }
      setAiPending(false);
    } else {
      setPollCount((c) => c + 1);
    }
  }, [submissionId]);

  // Poll tiap 2 detik sampai AI selesai atau max 15x (30 detik)
  useEffect(() => {
    if (!aiPending) return;
    if (pollCount >= 15) { setAiPending(false); return; }

    const timer = setTimeout(pollAI, pollCount === 0 ? 3000 : 2000);
    return () => clearTimeout(timer);
  }, [aiPending, pollCount, pollAI]);

  return (
    <div
      className="min-h-screen overflow-x-hidden font-body-md text-body-md"
      style={{ backgroundColor: '#FFF4D8', color: '#1c1b1b' }}
    >
      <main className="min-h-screen p-8 max-w-6xl mx-auto flex flex-col items-center">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <header className="flex flex-col items-center gap-6 mb-16 pt-8">
          <div className={`w-16 h-16 border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center rounded-2xl ${isCorrect ? 'bg-[#fee400]' : 'bg-[#ffdad6]'}`}>
            <span className="material-symbols-outlined text-on-surface text-3xl">
              {isCorrect ? 'emoji_events' : 'sentiment_dissatisfied'}
            </span>
          </div>
          <h1 className="font-black text-4xl md:text-5xl text-on-surface text-center uppercase tracking-tight">
            {isCorrect ? 'Misi Selesai!' : 'Misi Gagal'}
          </h1>
        </header>

        {/* ── Summary Grid ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-16 w-full">
          <NeoCard className="p-6 flex flex-col items-center justify-center text-center" delay={50}>
            <span className="font-bold text-on-surface-variant text-sm uppercase tracking-widest mb-2">Score</span>
            <span className={`font-black text-5xl ${isCorrect ? 'text-primary' : 'text-error'}`}>{score}/100</span>
          </NeoCard>

          <NeoCard className={`p-6 flex flex-col items-center justify-center text-center ${isCorrect ? '!bg-[#fee400]' : '!bg-surface-container'}`} delay={100}>
            <span className="font-bold text-on-surface text-sm uppercase tracking-widest mb-2">XP Gained</span>
            <span className="font-black text-5xl text-on-surface">
              {xpAwarded > 0 ? `+${xpAwarded}` : '+0'}
            </span>
          </NeoCard>

          <NeoCard className={`p-6 flex flex-col items-center justify-center text-center ${isCorrect ? '!bg-[#fe4c8c]' : '!bg-error'}`} delay={150}>
            <span className="font-bold text-white text-sm uppercase tracking-widest mb-2">Mission Status</span>
            <span className="font-black text-4xl text-white uppercase">{isCorrect ? 'Success' : 'Failed'}</span>
          </NeoCard>

          {/* AI Score card */}
          <NeoCard className="p-6 flex flex-col items-center justify-center text-center" delay={200}>
            <span className="font-bold text-on-surface-variant text-sm uppercase tracking-widest mb-3">AI Score</span>
            <AIScoreRing score={aiPending ? null : aiScore} />
          </NeoCard>
        </div>

        {/* ── Main grid ───────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full mb-16">

          {/* Left: Evaluation Card */}
          <div className="lg:col-span-8 bg-white border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rounded-2xl overflow-hidden">
            <div className="bg-primary text-on-primary p-6 border-b-4 border-on-surface flex items-center gap-4">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
              <h2 className="font-black text-2xl">Hasil Evaluasi</h2>
            </div>

            <div className="p-8 space-y-8">

              {/* Jawaban pilihan ganda */}
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <span className={`material-symbols-outlined ${isCorrect ? 'text-green-600' : 'text-error'}`}>
                    {isCorrect ? 'check_circle' : 'cancel'}
                  </span>
                  <h3 className="font-black text-xl uppercase">Jawaban Pilihan Ganda</h3>
                </div>
                {hasData ? (
                  <div className={`p-4 border-2 border-on-surface rounded-xl space-y-3 ${isCorrect ? 'bg-green-50' : 'bg-red-50'}`}>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-black bg-on-surface text-surface px-2 py-1">PILIHANMU</span>
                      <span className={`font-black text-lg ${isCorrect ? 'text-green-700' : 'text-error'}`}>
                        {selectedKey} {isCorrect ? '✓ Benar!' : '✗ Salah'}
                      </span>
                    </div>
                    {!isCorrect && (
                      <div className="flex items-start gap-3 pt-2 border-t border-on-surface/20">
                        <span className="font-mono text-xs font-black bg-green-600 text-white px-2 py-1 shrink-0">JAWABAN BENAR</span>
                        <span className="font-bold text-green-700">{correctKey}: {correctText}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-on-surface-variant italic">Tidak ada data pilihan jawaban.</p>
                )}
              </section>

              <div className="h-1 bg-on-surface opacity-10" />

              {/* Reasoning user */}
              {analysis && (
                <>
                  <section>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="material-symbols-outlined text-primary">edit_note</span>
                      <h3 className="font-black text-xl uppercase">Analisis yang Kamu Tulis</h3>
                    </div>
                    <div className="p-4 bg-surface-container-low border-2 border-on-surface rounded-xl">
                      <p className="text-base text-on-surface-variant leading-relaxed italic break-words whitespace-pre-wrap">
                        &ldquo;{analysis}&rdquo;
                      </p>
                    </div>
                  </section>
                  <div className="h-1 bg-on-surface opacity-10" />
                </>
              )}

              {/* AI Feedback */}
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                    smart_toy
                  </span>
                  <h3 className="font-black text-xl uppercase">Analisis AI</h3>
                  {aiPending && (
                    <span className="ml-2 text-[11px] font-black uppercase tracking-widest text-on-surface-variant bg-surface-container px-2 py-1 rounded-lg flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px] animate-spin">progress_activity</span>
                      Sedang diproses...
                    </span>
                  )}
                </div>

                {aiPending ? (
                  <div className="bg-surface-container border-4 border-on-surface/30 border-dashed p-8 rounded-2xl flex flex-col items-center gap-4 text-center">
                    <span className="material-symbols-outlined text-[48px] text-on-surface-variant animate-pulse">
                      smart_toy
                    </span>
                    <p className="font-bold text-on-surface-variant">
                      AI sedang menganalisis jawaban kamu...
                    </p>
                    <p className="text-sm text-on-surface-variant opacity-60">
                      Biasanya selesai dalam 5–15 detik
                    </p>
                  </div>
                ) : aiResult ? (
                  <div className="bg-surface-container-low border-4 border-on-surface p-6 rounded-2xl space-y-4">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">🤖</span>
                      <p className="text-base text-on-surface leading-relaxed">{aiResult.feedback}</p>
                    </div>
                    {aiResult.tips.length > 0 && (
                      <div className="pt-4 border-t-2 border-dashed border-outline-variant">
                        <p className="text-[11px] font-black uppercase tracking-widest text-on-surface-variant mb-3">
                          Saran Peningkatan
                        </p>
                        <ul className="space-y-2">
                          {aiResult.tips.map((tip, i) => (
                            <li key={i} className="flex gap-3 items-start">
                              <span className="font-mono text-xs font-black bg-primary text-on-primary px-2 py-1 rounded shrink-0">
                                0{i + 1}
                              </span>
                              <span className="font-bold text-sm">{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-surface-container border-4 border-on-surface/30 p-6 rounded-2xl text-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-[32px] mb-2 block">cloud_off</span>
                    <p className="font-bold">Analisis AI tidak tersedia.</p>
                    <p className="text-sm opacity-70">Pastikan GEMINI_API_KEY sudah diset di .env.local</p>
                  </div>
                )}
              </section>

            </div>
          </div>

          {/* Right: Buttons */}
          <div className="lg:col-span-4 flex flex-col gap-4 sticky top-8">

            {/* AI score summary card */}
            {!aiPending && aiScore !== null && (
              <NeoCard className="p-5 text-center" delay={0}>
                <p className="text-[11px] font-black uppercase tracking-widest text-on-surface-variant mb-3">
                  Kualitas Analisismu
                </p>
                <div className="text-5xl font-black mb-1">{aiScore}</div>
                <div className="text-sm font-bold text-on-surface-variant">/ 100</div>
                <div className={`mt-3 inline-block px-3 py-1 border-2 border-on-surface rounded-lg text-xs font-black uppercase
                  ${aiScore >= 80 ? 'bg-[#b5f0c0] text-[#003d1a]' : aiScore >= 60 ? 'bg-[#fee400] text-[#1c1b1b]' : 'bg-[#ffdad6] text-[#93000a]'}`}>
                  {aiScore >= 80 ? 'Excellent' : aiScore >= 60 ? 'Good' : aiScore >= 40 ? 'Fair' : 'Needs Work'}
                </div>
              </NeoCard>
            )}

            <button
              onClick={() => router.push(`/mission/${slug}`)}
              className="w-full py-5 flex items-center justify-center gap-3 group bg-white border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rounded-2xl font-black text-lg uppercase transition-all active:translate-x-2 active:translate-y-2 active:shadow-none hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined transition-transform group-hover:rotate-180">replay</span>
              Ulangi Kasus
            </button>

            <button
              onClick={() => router.push('/dashboard/mission')}
              className="w-full py-5 flex items-center justify-center gap-3 bg-primary text-on-primary border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rounded-2xl font-black text-lg uppercase transition-all active:translate-x-2 active:translate-y-2 active:shadow-none hover:bg-primary-container"
            >
              <span className="material-symbols-outlined">dashboard</span>
              Papan Misi
            </button>

          </div>
        </div>
      </main>
    </div>
  );
}
