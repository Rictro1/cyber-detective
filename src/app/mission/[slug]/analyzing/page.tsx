'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { submitMission } from './actions';

// ─── Analyzing Page ─────────────────────────────────────────────────────────────
// 1. Baca missionId + answer + analysis dari URL search params
// 2. Panggil server action checkAnswer (cek MC dari DB)
// 3. Setelah animasi + action selesai → redirect ke /result dengan data

const STEPS = [
  {
    icon: 'check_circle',
    iconBg: 'bg-primary text-on-primary',
    title: 'Mengecek jawaban pilihan...',
    desc: 'Validasi kecocokan data dengan kunci jawaban sistem.',
    durationLabel: '0.4s',
  },
  {
    icon: 'sync',
    iconBg: 'bg-[#fee400] text-on-surface',
    title: 'Mengevaluasi penalaran...',
    desc: 'AI sedang membaca dan menganalisis alasan yang kamu tulis.',
    durationLabel: 'PROC...',
  },
  {
    icon: 'pending',
    iconBg: 'bg-surface-container text-on-surface',
    title: 'Menghitung skor...',
    desc: 'Menentukan perolehan XP dan lencana prestasi misi.',
    durationLabel: 'WAIT',
  },
] as const;

export default function AnalyzingPage() {
  const router       = useRouter();
  const params       = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug         = params.slug;

  // ── Read URL params ──
  const missionId        = searchParams.get('missionId')        ?? '';
  const answer            = searchParams.get('answer')            ?? '';
  const selectedOptionId  = searchParams.get('selectedOptionId')  ?? '';
  const analysis          = searchParams.get('analysis')          ?? '';
  const xpReward          = Number(searchParams.get('xpReward')   ?? 0);

  const [progress, setProgress]     = useState(10);
  const [currentStep, setCurrentStep] = useState(0);
  const resultRef   = useRef<string | null>(null); // simpan query string result

  // ── Jalankan server action segera ──
  useEffect(() => {
    if (!missionId) return;
    submitMission(missionId, selectedOptionId, answer, analysis, xpReward).then((result) => {
      if (!result.ok) {
        // Tetap lanjut ke result meski error simpan — tampilkan hasil lokal
        console.error('[submitMission]', result.error);
      }
      const rp = new URLSearchParams({
        isCorrect:    String(result.isCorrect),
        correctKey:   result.correctKey,
        correctText:  result.correctText,
        selectedKey:  result.selectedKey,
        score:        String(result.score),
        xpAwarded:    String(result.xpAwarded),
        submissionId: result.submissionId,
        analysis,
      });
      resultRef.current = rp.toString();
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Progress bar animation ──
  useEffect(() => {
    const id = setInterval(() => {
      setProgress((p) => {
        if (p >= 95) { clearInterval(id); return 95; }
        return Math.min(p + Math.random() * 8, 95);
      });
    }, 900);
    return () => clearInterval(id);
  }, []);

  // ── Step progression ──
  useEffect(() => {
    const t1 = setTimeout(() => setCurrentStep(1), 1500);
    const t2 = setTimeout(() => setCurrentStep(2), 3200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  // ── Redirect ke result setelah animasi selesai ──
  useEffect(() => {
    const t = setTimeout(() => {
      const query = resultRef.current ?? '';
      router.push(`/mission/${slug}/result?${query}`);
    }, 5000);
    return () => clearTimeout(t);
  }, [router, slug]);

  return (
    <div className="bg-[#FFF4D8] text-on-surface min-h-screen overflow-x-hidden font-body-md">
      <main className="p-8 flex flex-col items-center justify-center min-h-screen">
        <div className="max-w-4xl w-full flex flex-col items-center gap-12">

          {/* ── Hero Analysis Panel ────────────────────────────────────── */}
          <div className="w-full bg-white border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-8 relative overflow-hidden flex flex-col md:flex-row items-center gap-12 rounded-3xl">

            {/* Scanline overlay */}
            <div
              className="absolute inset-0 pointer-events-none opacity-10 bg-gradient-to-b from-primary via-transparent to-transparent"
              style={{ animation: 'scan-line 2s linear infinite', height: '25%' }}
            />

            {/* Rotating gear */}
            <div className="relative flex-shrink-0">
              <div
                className="w-48 h-48 border-4 border-on-surface bg-[#fee400] flex items-center justify-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-xl"
                style={{ animation: 'pulse-brutal 1.5s ease-in-out infinite' }}
              >
                <span
                  className="material-symbols-outlined text-[96px]"
                  style={{ animation: 'spin 4s linear infinite' }}
                >
                  settings_suggest
                </span>
              </div>
              <div className="absolute -top-4 -right-4 w-16 h-16 border-4 border-on-surface bg-[#fe4c8c] flex items-center justify-center animate-bounce rounded-lg">
                <span className="material-symbols-outlined text-white">psychology</span>
              </div>
            </div>

            {/* Text content */}
            <div className="flex flex-col gap-4 text-center md:text-left z-10 flex-1">
              <h1 className="font-black uppercase leading-none text-3xl md:text-4xl">
                AI sedang menganalisis jawabanmu...
              </h1>
              <p className="text-on-surface-variant text-lg max-w-md">
                Sistem cerdas kami sedang memproses data kognitif dan struktur
                logika dari misi terakhir yang kamu selesaikan.
              </p>

              {/* Progress bar */}
              <div className="w-full h-8 border-4 border-on-surface bg-surface-container relative rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary border-r-4 border-on-surface rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-between font-mono text-xs font-bold">
                <span>MISSION_STATUS: ANALYZING</span>
                <span>{Math.floor(progress)}% COMPLETE</span>
              </div>
            </div>
          </div>

          {/* ── Status Steps ──────────────────────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
            {STEPS.map((step, i) => {
              const isDone    = i < currentStep;
              const isActive  = i === currentStep;
              const isPending = i > currentStep;

              return (
                <div
                  key={i}
                  className={`bg-white border-4 border-on-surface p-6 flex flex-col gap-3 rounded-2xl transition-all duration-500
                    ${isDone    ? 'shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]' : ''}
                    ${isActive  ? 'border-dashed shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]' : ''}
                    ${isPending ? 'opacity-40' : ''}
                  `}
                >
                  <div className="flex justify-between items-start">
                    <div className={`p-2 border-2 border-on-surface ${step.iconBg} rounded-lg`}>
                      <span
                        className="material-symbols-outlined"
                        style={isActive ? { animation: 'spin 1s linear infinite' } : undefined}
                      >
                        {isDone ? 'check_circle' : step.icon}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold">
                      {isDone ? '✓ DONE' : step.durationLabel}
                    </span>
                  </div>
                  <h3 className="font-black text-xl">{step.title}</h3>
                  <p className="text-on-surface-variant text-base">{step.desc}</p>
                </div>
              );
            })}
          </div>

        </div>
      </main>

      <style>{`
        @keyframes scan-line {
          0%   { transform: translateY(-100%); }
          100% { transform: translateY(800%); }
        }
        @keyframes pulse-brutal {
          0%, 100% { transform: scale(1); }
          50%       { transform: scale(1.05); }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
