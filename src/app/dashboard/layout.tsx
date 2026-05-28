'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const navItems = [
  { href: '/dashboard/mission',  icon: 'assignment',    label: 'Papan Misi' },
  { href: '/dashboard/progress', icon: 'analytics',     label: 'Progress'   },
  { href: '/dashboard/badges',   icon: 'military_tech', label: 'Badge'      },
  { href: '/dashboard/profile',  icon: 'account_circle',label: 'Profil'     },
];

function getRankLabel(badgeCount: number) {
  if (badgeCount >= 30) return 'DIAMOND';
  if (badgeCount >= 20) return 'PLATINUM';
  if (badgeCount >= 10) return 'GOLD';
  if (badgeCount >= 5)  return 'SILVER';
  return 'BRONZE';
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router   = useRouter();

  const [username,   setUsername]   = useState<string | null>(null);
  const [level,      setLevel]      = useState<number | null>(null);
  const [avatarUrl,  setAvatarUrl]  = useState<string | null>(null);

  // ── Search state ────────────────────────────────────────────────────────────
  type MissionResult = { id: string; title: string; slug: string; difficulty: string | null; xp_reward: number | null };
  const [query,        setQuery]       = useState('');
  const [results,      setResults]     = useState<MissionResult[]>([]);
  const [searching,    setSearching]   = useState(false);
  const [searchOpen,   setSearchOpen]  = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const [badgeCount, setBadgeCount] = useState(0);
  const [totalXp,    setTotalXp]    = useState(0);

  useEffect(() => {
    async function fetchUserData() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [profileRes, xpRes, badgeRes] = await Promise.all([
        supabase.from('users').select('username, level, avatar_url').eq('id', user.id).single(),
        supabase.from('submissions').select('xp_awarded').eq('user_id', user.id),
        supabase.from('user_badges').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      ]);

      if (profileRes.data?.username) setUsername(profileRes.data.username);
      if (profileRes.data?.level != null) setLevel(profileRes.data.level);
      if (profileRes.data?.avatar_url) setAvatarUrl(profileRes.data.avatar_url);

      const xp = (xpRes.data ?? []).reduce((s, r) => s + Number(r.xp_awarded ?? 0), 0);
      setTotalXp(xp);
      setLevel(Math.floor(xp / 500) + 1);
      setBadgeCount(badgeRes.count ?? 0);
    }
    fetchUserData();
  }, []);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  }

  // ── Search: debounce + query ────────────────────────────────────────────────
  const runSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setSearchOpen(false); return; }
    setSearching(true);
    const supabase = createClient();
    const { data } = await supabase
      .from('missions')
      .select('id, title, slug, difficulty, xp_reward')
      .eq('is_published', true)
      .ilike('title', `%${q}%`)
      .limit(6);
    setResults(data ?? []);
    setSearchOpen(true);
    setSearching(false);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => runSearch(query), 300);
    return () => clearTimeout(t);
  }, [query, runSearch]);

  // Close dropdown on click outside
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const rank       = getRankLabel(badgeCount);
  const xpInLevel  = totalXp % 500;
  const xpProgress = Math.round((xpInLevel / 500) * 100);

  return (
    <div className="font-body-md text-on-background h-screen flex overflow-hidden">

      {/* ══════════════════════════════════════════════════════
          SIDEBAR
      ══════════════════════════════════════════════════════ */}
      <aside className="fixed left-0 top-0 h-full w-[280px] bg-surface border-r-4 border-on-surface flex flex-col z-50">

        {/* ── Profile card ───────────────────────────────── */}
        <Link
          href="/dashboard/profile"
          className="mx-4 mt-4 shrink-0 border-4 border-on-surface rounded-2xl bg-[#fff4d8] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] overflow-hidden hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] transition-all active:translate-x-1 active:translate-y-1 active:shadow-none"
        >
          {/* Top accent bar */}
          <div className="h-2 bg-primary w-full" />

          <div className="p-4 flex items-center gap-3">
            {/* Avatar */}
            <div className="w-14 h-14 border-4 border-on-surface rounded-xl shrink-0 overflow-hidden bg-[#fee400] shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
              {avatarUrl ? (
                <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="material-symbols-outlined text-[28px] text-on-surface" style={{ fontVariationSettings: "'FILL' 1" }}>
                    person
                  </span>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="min-w-0 flex-1">
              <p className="font-black text-[15px] text-on-surface truncate leading-tight">
                {username ?? '...'}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="bg-on-surface text-surface text-[9px] font-black uppercase px-1.5 py-0.5 rounded">
                  LV.{level ?? '—'}
                </span>
                <span className="bg-[#fee400] border border-on-surface text-on-surface text-[9px] font-black uppercase px-1.5 py-0.5 rounded">
                  {rank}
                </span>
              </div>
            </div>

            <span className="material-symbols-outlined text-[18px] text-on-surface-variant shrink-0">chevron_right</span>
          </div>

          {/* XP bar */}
          <div className="px-4 pb-3">
            <div className="flex justify-between mb-1">
              <span className="text-[9px] font-black uppercase tracking-widest text-on-surface-variant">XP</span>
              <span className="text-[9px] font-mono text-on-surface-variant">{xpInLevel}/500</span>
            </div>
            <div className="h-2.5 bg-surface-container border-2 border-on-surface rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-700"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
          </div>
        </Link>

        {/* ── Nav links ──────────────────────────────────── */}
        <nav className="flex flex-col gap-2 flex-1 px-4 mt-4 overflow-y-auto">
          {navItems.map(({ href, icon, label }) => {
            const isActive = pathname === href || pathname.startsWith(href + '/');
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-4 py-3 border-4 border-on-surface rounded-xl transition-all font-black text-[13px] uppercase tracking-wide
                  ${isActive
                    ? 'bg-primary text-on-primary translate-x-[4px] translate-y-[4px] shadow-none'
                    : 'bg-surface text-on-surface hover:bg-surface-container-high shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none'
                  }`}
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
                >
                  {icon}
                </span>
                <span>{label}</span>
                {isActive && (
                  <span className="ml-auto w-2 h-2 rounded-full bg-on-primary" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* ── Keluar button ───────────────────────────────── */}
        <div className="px-4 pb-6 pt-2 shrink-0">
          <div className="border-t-4 border-dashed border-outline-variant mb-4" />
          <button
            onClick={handleSignOut}
            className="w-full py-3 bg-surface border-4 border-on-surface rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] font-black uppercase text-[13px] tracking-wide text-on-surface flex items-center justify-center gap-2 transition-all hover:bg-[#ffdad6] hover:text-[#93000a] hover:border-error active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
            Keluar
          </button>
        </div>

      </aside>

      {/* ══════════════════════════════════════════════════════
          MAIN AREA
      ══════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col ml-[280px]">

        {/* Top bar */}
        <header className="sticky top-0 w-full z-40 bg-surface border-b-4 border-on-surface flex justify-between items-center h-20 px-8 shrink-0">
          <h1 className="font-black text-headline-md text-on-surface">CYBER DETECTIVE</h1>

          {/* ── Mission Search ───────────────────────────────────────────── */}
          <div ref={searchRef} className="relative">
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px]">
                {searching ? 'progress_activity' : 'search'}
              </span>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => query && setSearchOpen(true)}
                onKeyDown={(e) => e.key === 'Escape' && (setSearchOpen(false), setQuery(''))}
                placeholder="Cari misi..."
                className="pl-10 pr-4 py-2.5 bg-surface border-4 border-on-surface rounded-xl font-bold text-[14px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] focus:outline-none focus:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] transition-all w-64 md:w-80 placeholder:text-on-surface-variant placeholder:font-normal"
              />
              {query && (
                <button
                  onClick={() => { setQuery(''); setResults([]); setSearchOpen(false); }}
                  className="absolute right-3 text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </div>

            {/* Dropdown */}
            {searchOpen && (
              <div className="absolute right-0 top-[calc(100%+8px)] w-full min-w-[320px] border-4 border-on-surface rounded-xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-surface overflow-hidden z-50">
                {results.length === 0 ? (
                  <div className="px-5 py-4 text-[13px] font-bold text-on-surface-variant text-center">
                    Tidak ada misi ditemukan untuk &ldquo;{query}&rdquo;
                  </div>
                ) : (
                  <ul>
                    {results.map((m, idx) => (
                      <li key={m.id}>
                        <Link
                          href={`/mission/${m.slug}`}
                          onClick={() => { setSearchOpen(false); setQuery(''); }}
                          className={`flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-surface-container transition-colors
                            ${idx !== results.length - 1 ? 'border-b-2 border-outline-variant' : ''}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="material-symbols-outlined text-[20px] text-primary shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>assignment</span>
                            <span className="font-black text-[14px] text-on-surface truncate">{m.title}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {m.difficulty && (
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 border-2 border-on-surface rounded-lg bg-[#d8e2ff] text-[#001a42]">
                                {m.difficulty}
                              </span>
                            )}
                            <span className="text-[10px] font-black px-2 py-0.5 border-2 border-on-surface rounded-lg bg-[#fee400] text-[#1c1b1b]">
                              {m.xp_reward ?? 0} XP
                            </span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="px-5 py-2.5 border-t-2 border-outline-variant bg-surface-container flex items-center gap-2">
                  <span className="material-symbols-outlined text-[14px] text-on-surface-variant">info</span>
                  <span className="text-[11px] font-bold text-on-surface-variant">
                    Menampilkan {results.length} dari {results.length >= 6 ? '6+' : results.length} hasil
                  </span>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-8">
          {children}
        </main>
      </div>

    </div>
  );
}
