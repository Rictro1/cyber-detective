'use client';

import { useState } from 'react';



/* ─── Types ──────────────────────────────────────────────────────────────── */

export interface DayBarData {
  label: string;   // 'SEN' | 'SEL' | ...
  xp: number;      // nilai XP asli (untuk tooltip)
  height: number;  // 0–90 (persentase tinggi bar)
  color: string;   // kelas Tailwind warna bar
}

export interface UserStats {
  level: number;
  xp: number;
  missions_completed: number;
  streak: number;
  weeklyXp: number;
  chartData: DayBarData[];
  activities: ActivityItem[];
  missionHistory: MissionHistoryItem[];
}

export interface ActivityItem {
  tag: string;
  tagBg: string;
  tagText: string;
  time: string;
  icon: string;
  iconColor: string;
  title: string;
  sub: string;
  subColor?: string;
}

/* ─── Static Data ────────────────────────────────────────────────────────── */

const TOTAL_STREAK_DISPLAY = 7;


export interface MissionHistoryItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  completedAt: string;
  score: number;       // 0–100
  xpEarned: number;
  aiFeedback: string;
}

/* ─── XP thresholds (100 XP per level) ──────────────────────────────────── */
const XP_PER_LEVEL = 500;

function calcXpProgress(xp: number, level: number) {
  const xpForCurrentLevel = (level - 1) * XP_PER_LEVEL;
  const xpForNextLevel    = level * XP_PER_LEVEL;
  const xpIntoLevel       = xp - xpForCurrentLevel;
  const pct = Math.min(100, Math.round((xpIntoLevel / XP_PER_LEVEL) * 100));
  return { xpIntoLevel, xpForNextLevel, pct };
}

/* ─── Component ──────────────────────────────────────────────────────────── */

export default function ProgressClient({ stats }: { stats: UserStats }) {
  const { level, xp, missions_completed, streak, weeklyXp, chartData, activities, missionHistory } = stats;
  const { xpIntoLevel, xpForNextLevel, pct } = calcXpProgress(xp, level);

  const [selectedMission, setSelectedMission] = useState<MissionHistoryItem | null>(null);

  /* streak display: cap at 7 dots, highlight filled ones */
  const streakDots = Math.min(streak, TOTAL_STREAK_DISPLAY);

  return (
    <div className="space-y-6">

      {/* ── Page heading ─────────────────────────────────────────────── */}
      <h2 className="font-black text-headline-md text-on-surface uppercase">
        Progress Peluncuran
      </h2>

      {/* ── Statistics Grid ──────────────────────────────────────────── */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

        {/* Current Level */}
        <div className="stat-card-animated bg-tertiary-fixed border-4 border-on-surface p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between h-40 rounded-2xl">
          <span className="font-label-mono text-label-mono uppercase font-bold text-on-tertiary-fixed">
            Current Level
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-display leading-none">{level}</span>
          </div>
          {/* XP progress within this level */}
          <div className="h-2 w-full bg-on-tertiary-fixed/20 border-2 border-on-surface mt-2 rounded-full">
            <div
              className="h-full bg-on-tertiary-fixed rounded-full transition-all duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Total XP */}
        <div className="stat-card-animated bg-primary-fixed border-4 border-on-surface p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between h-40 rounded-2xl">
          <span className="font-label-mono text-label-mono uppercase font-bold text-on-primary-fixed">
            Total XP
          </span>
          <div className="flex flex-col">
            <span className="font-headline-lg text-headline-lg leading-none">
              {xp.toLocaleString('id-ID')}
            </span>
            <span className="font-label-bold text-label-bold text-primary mt-1">
              {weeklyXp > 0 ? `+${weeklyXp.toLocaleString('id-ID')} minggu ini` : `${xpIntoLevel} / ${XP_PER_LEVEL} XP level ini`}
            </span>
          </div>
          <span className="material-symbols-outlined text-4xl self-end">bolt</span>
        </div>

        {/* Misi Selesai */}
        <div className="stat-card-animated bg-surface border-4 border-on-surface p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between h-40 rounded-2xl">
          <span className="font-label-mono text-label-mono uppercase font-bold opacity-60">
            Misi Selesai
          </span>
          <div className="flex items-center gap-4">
            <span className="font-display text-headline-lg leading-none">{missions_completed}</span>
            <span className="material-symbols-outlined text-4xl text-secondary">task_alt</span>
          </div>
          <p className="font-label-bold text-label-bold">Target: 30 Bulan Ini</p>
        </div>

        {/* Daily Streak */}
        <div className="stat-card-animated bg-secondary-fixed border-4 border-on-surface p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between h-40 rounded-2xl">
          <span className="font-label-mono text-label-mono uppercase font-bold text-on-secondary-fixed">
            Daily Streak
          </span>
          <div className="flex items-center gap-2">
            <span className="font-display text-display leading-none">{streak}</span>
            <span className="font-headline-md text-headline-md">Hari</span>
          </div>
          <div className="flex gap-1">
            {Array.from({ length: TOTAL_STREAK_DISPLAY }).map((_, i) => (
              <div
                key={i}
                className={`w-full h-2 rounded-full ${
                  i < streakDots
                    ? 'bg-on-secondary-fixed'
                    : 'bg-on-secondary-fixed/20 border border-on-surface'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── XP Progress Bar ──────────────────────────────────────────── */}
      <section className="bg-surface border-4 border-on-surface p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rounded-2xl">
        <div className="flex justify-between items-end mb-4">
          <div>
            <h2 className="font-headline-md text-headline-md uppercase">
              Next Objective: Level {level + 1}
            </h2>
            <p className="font-body-md text-on-surface-variant">
              Kumpulkan lebih banyak XP untuk membuka level berikutnya
            </p>
          </div>
          <span className="font-label-mono text-label-mono bg-on-surface text-surface px-2 py-1">
            {xpIntoLevel} / {XP_PER_LEVEL} XP
          </span>
        </div>
        <div className="w-full h-12 border-4 border-on-surface bg-surface-container overflow-hidden flex rounded-2xl">
          <div
            className="h-full bg-primary border-r-4 border-on-surface flex items-center justify-center transition-all duration-1000"
            style={{ width: `${pct}%` }}
          >
            {pct >= 20 && (
              <span className="text-on-primary font-label-bold uppercase">{pct}% Complete</span>
            )}
          </div>
          <div className="h-full bg-primary/20 flex-1" />
        </div>
      </section>

      {/* ── Chart + Aktivitas Terbaru ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Performance Chart */}
        <section className="lg:col-span-8 bg-surface border-4 border-on-surface p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] min-h-[400px] flex flex-col rounded-2xl">
          <h3 className="font-headline-md text-headline-md uppercase mb-2">Grafik Performa</h3>

          <div
            className="flex-grow border-4 border-on-surface relative mt-6 overflow-hidden bg-surface-container-low rounded-xl"
            style={{
              backgroundImage: 'radial-gradient(#1c1b1b 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          >
            <div className="absolute inset-0 flex items-end px-6 pb-12">
              <div className="flex items-end justify-between w-full h-full pt-10 px-4 pb-0">
                {chartData.map((bar, i) => (
                  <div
                    key={i}
                    className={`group relative w-8 border-4 border-on-surface shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-t-lg cursor-default hover:-translate-y-1 hover:scale-110 transition-transform duration-200 ${
                      bar.height === 0
                        ? 'bg-surface-container border-dashed'
                        : bar.color
                    }`}
                    style={{ height: bar.height === 0 ? '4px' : `${bar.height}%` }}
                  >
                    {bar.height > 0 && (
                      <div className="absolute -top-10 left-1/2 -translate-x-1/2 hidden group-hover:block bg-white border-2 border-on-surface px-2 py-1 rounded font-label-bold text-label-bold whitespace-nowrap z-10">
                        {bar.xp} XP
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 h-10 border-t-4 border-on-surface bg-white flex items-center px-6">
              <div className="flex justify-between w-full px-4">
                {chartData.map((bar) => (
                  <div key={bar.label} className="w-8 flex justify-center items-center font-label-bold text-label-bold uppercase">
                    {bar.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Aktivitas Terbaru */}
        <section className="lg:col-span-4 flex flex-col gap-6">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary">history</span>
            <h3 className="font-headline-md text-headline-md uppercase">Aktivitas Terbaru</h3>
          </div>

          <div className="flex flex-col gap-4">
            {activities.length === 0 ? (
              <div className="border-4 border-on-surface border-dashed rounded-2xl p-6 flex flex-col items-center gap-3 text-center">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant">explore</span>
                <p className="font-label-bold text-label-bold uppercase text-on-surface-variant">
                  Belum ada aktivitas
                </p>
                <p className="text-xs text-on-surface-variant">
                  Selesaikan salah satu misi untuk memulai perjalananmu!
                </p>
              </div>
            ) : (
              activities.map((item, i) => (
                <div
                  key={i}
                  className="bg-white border-4 border-on-surface p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col gap-2 rounded-2xl"
                >
                  <div className="flex justify-between items-start">
                    <span className={`font-label-bold text-[10px] px-2 py-0.5 ${item.tagBg} ${item.tagText} border-2 border-on-surface rounded-full uppercase`}>
                      {item.tag}
                    </span>
                    <span className="font-label-mono text-[10px] opacity-60">{item.time}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`material-symbols-outlined text-xl ${item.iconColor}`}>{item.icon}</span>
                    <p className="font-label-bold text-label-bold uppercase leading-tight">{item.title}</p>
                  </div>
                  <p className={`text-xs font-label-bold ${item.subColor ?? 'text-on-surface-variant'}`}>
                    {item.sub}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* ── Mission History ──────────────────────────────────────────── */}
      <section className="bg-surface border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col max-h-[500px] rounded-2xl">
        <div className="p-6 border-b-4 border-on-surface bg-surface-container-high flex justify-between items-center rounded-t-2xl">
          <h3 className="font-headline-md text-headline-md uppercase">Riwayat Misi</h3>
          <button className="material-symbols-outlined border-2 border-on-surface p-1 hover:bg-surface transition-colors rounded-lg">
            filter_list
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-4">
          {missionHistory.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="material-symbols-outlined text-4xl text-on-surface-variant">assignment</span>
              <p className="font-label-bold text-label-bold uppercase text-on-surface-variant">
                Belum ada misi selesai
              </p>
              <p className="text-xs text-on-surface-variant">Selesaikan misi pertamamu untuk mulai mengisi riwayat ini!</p>
            </div>
          ) : (
            missionHistory.map((m, i) => (
              <div
                key={m.id}
                className="grid grid-cols-1 md:grid-cols-4 items-center gap-6 p-4 border-4 border-on-surface bg-white hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all rounded-xl"
              >
                <div className="flex items-center gap-4 md:col-span-2">
                  <span className="material-symbols-outlined text-3xl" style={{ color: '#00796b' }}>
                    verified
                  </span>
                  <div>
                    <p className="font-body-lg text-body-lg uppercase font-bold">
                      Misi #{String(i + 1).padStart(3, '0')}: {m.title}
                    </p>
                    <p className="font-label-mono text-label-mono opacity-60">Selesai: {m.completedAt}</p>
                  </div>
                </div>
                <div className="text-right md:text-left">
                  <span className={`font-label-bold text-label-bold px-2 py-1 border-2 border-on-surface uppercase rounded-lg ${
                    m.score >= 90 ? 'bg-secondary text-on-secondary'
                    : m.score >= 70 ? 'bg-[#fee400] text-on-surface'
                    : 'bg-error-container text-on-error-container'
                  }`}>
                    Score: {m.score}%
                  </span>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setSelectedMission(m)}
                    className="p-2 border-2 border-on-surface hover:bg-primary-container hover:text-on-primary-container rounded-lg transition-colors"
                    title="Lihat laporan misi"
                  >
                    <span className="material-symbols-outlined">visibility</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* ── Mission Report Modal ───────────────────────────────────────── */}
      {selectedMission && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
          onClick={() => setSelectedMission(null)}
        >
          <div
            className="bg-[#e8eaf6] border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rounded-2xl w-full max-w-sm flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-center px-6 pt-6 pb-4">
              <h2 className="font-black text-xl uppercase tracking-tight">Mission Report</h2>
              <button
                onClick={() => setSelectedMission(null)}
                className="w-8 h-8 flex items-center justify-center border-2 border-on-surface hover:bg-on-surface hover:text-surface transition-colors rounded-lg font-black"
              >
                ✕
              </button>
            </div>

            <div className="px-6 pb-6 flex flex-col gap-5">
              {/* Mission info */}
              <div>
                <p className="text-xs font-bold uppercase text-on-surface-variant tracking-widest mb-1">Mission Name</p>
                <h3 className="font-black text-2xl uppercase leading-tight">{selectedMission.title}</h3>
                <div className="flex items-center gap-3 mt-2">
                  {selectedMission.category && (
                    <span className="text-xs font-bold px-3 py-1 bg-[#fee400] border-2 border-on-surface rounded-full">
                      {selectedMission.category}
                    </span>
                  )}
                  <div className="flex items-center gap-1 text-xs text-on-surface-variant">
                    <span className="material-symbols-outlined text-sm">calendar_today</span>
                    {selectedMission.completedAt}
                  </div>
                </div>
              </div>

              {/* Score + XP */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white border-4 border-on-surface rounded-xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                  <p className="text-xs font-bold uppercase text-on-surface-variant tracking-widest mb-1">Final Score</p>
                  <p className="font-black text-3xl">
                    <span className="text-error">{selectedMission.score}</span>
                    <span className="text-on-surface-variant text-lg">/100</span>
                  </p>
                </div>
                <div className="bg-white border-4 border-on-surface rounded-xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                  <p className="text-xs font-bold uppercase text-on-surface-variant tracking-widest mb-1">XP Earned</p>
                  <p className="font-black text-3xl text-primary">+{selectedMission.xpEarned}</p>
                </div>
              </div>

              {/* AI Analysis */}
              <div className="bg-white border-4 border-on-surface rounded-xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-primary text-xl">psychology</span>
                  <p className="font-black text-sm uppercase tracking-widest">AI Analysis Summary</p>
                </div>
                <p className="text-sm text-on-surface-variant italic leading-relaxed">
                  {selectedMission.aiFeedback || 'Analisis AI belum tersedia untuk misi ini.'}
                </p>
              </div>

              {/* Close button */}
              <button
                onClick={() => setSelectedMission(null)}
                className="w-full py-4 bg-on-surface text-surface font-black uppercase tracking-widest border-4 border-on-surface shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all rounded-xl"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scoped hover styles */}
      <style jsx>{`
        .stat-card-animated {
          transition: all 0.2s ease-in-out;
        }
        .stat-card-animated:hover {
          transform: translateY(-4px);
          box-shadow: 12px 12px 0px 0px rgba(0, 0, 0, 1);
        }
      `}</style>
    </div>
  );
}
