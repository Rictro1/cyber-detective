'use client';

import { useState, useRef, useTransition } from 'react';
import { createClient } from '@/lib/supabase/client';
import { updateUsername, saveAvatarUrl } from '../actions';

// ─── Rank tier helper ─────────────────────────────────────────────────────────
function getRankTier(badgeCount: number) {
    if (badgeCount >= 30) return { label: 'DIAMOND',  color: 'bg-[#b9f2ff] text-[#003d4d]' };
    if (badgeCount >= 20) return { label: 'PLATINUM', color: 'bg-[#e8e0ff] text-[#21005d]' };
    if (badgeCount >= 10) return { label: 'GOLD',     color: 'bg-[#fee400] text-[#1c1b1b]' };
    if (badgeCount >= 5)  return { label: 'SILVER',   color: 'bg-[#e5e2e1] text-[#1c1b1b]' };
    return                       { label: 'BRONZE',   color: 'bg-[#ffdad6] text-[#93000a]' };
}

interface Props {
    userId:            string;
    initialUsername:   string;
    initialAvatarUrl:  string | null;
    email:             string;
    joinedAt:          string;
    totalXp:           number;
    missionsCompleted: number;
    badgeCount:        number;
    level:             number;
}

export default function ProfileClient({
    userId,
    initialUsername,
    initialAvatarUrl,
    email,
    joinedAt,
    totalXp,
    missionsCompleted,
    badgeCount,
    level,
}: Props) {
    const [username, setUsername]     = useState(initialUsername);
    const [avatarUrl, setAvatarUrl]   = useState<string | null>(initialAvatarUrl);
    const [showModal, setShowModal]   = useState(false);

    // Modal draft state
    const [draftUsername, setDraft]   = useState(initialUsername);
    const [previewUrl, setPreview]    = useState<string | null>(initialAvatarUrl);
    const [fileToUpload, setFile]     = useState<File | null>(null);

    const [feedback, setFeedback]     = useState<{ ok: boolean; msg: string } | null>(null);
    const [uploading, setUploading]   = useState(false);
    const [isPending, startTransition] = useTransition();

    const fileRef = useRef<HTMLInputElement>(null);

    const rank       = getRankTier(badgeCount);
    const xpInLevel  = totalXp % 500;
    const xpProgress = Math.round((xpInLevel / 500) * 100);

    // ── Open modal ──────────────────────────────────────────────────────────────
    function openModal() {
        setDraft(username);
        setPreview(avatarUrl);
        setFile(null);
        setFeedback(null);
        setShowModal(true);
    }

    // ── Handle file pick ────────────────────────────────────────────────────────
    function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            setFeedback({ ok: false, msg: 'Ukuran file maksimal 2MB.' });
            return;
        }
        if (!file.type.startsWith('image/')) {
            setFeedback({ ok: false, msg: 'Hanya file gambar yang diperbolehkan.' });
            return;
        }
        setFile(file);
        setPreview(URL.createObjectURL(file));
        setFeedback(null);
    }

    // ── Save handler ────────────────────────────────────────────────────────────
    async function handleSave() {
        if (!draftUsername.trim()) {
            setFeedback({ ok: false, msg: 'Username tidak boleh kosong.' });
            return;
        }

        setUploading(true);
        setFeedback(null);

        try {
            let newAvatarUrl = avatarUrl;

            // 1. Upload image if a new file was picked
            if (fileToUpload) {
                const supabase  = createClient();
                const ext       = fileToUpload.name.split('.').pop();
                const path      = `avatars/${userId}.${ext}`;

                const { error: uploadErr } = await supabase.storage
                    .from('avatars')
                    .upload(path, fileToUpload, { upsert: true, contentType: fileToUpload.type });

                if (uploadErr) {
                    setFeedback({ ok: false, msg: `Upload gagal: ${uploadErr.message}` });
                    setUploading(false);
                    return;
                }

                const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
                // Add cache-busting param so browser reloads the new image
                newAvatarUrl = `${urlData.publicUrl}?t=${Date.now()}`;
                const saveResult = await saveAvatarUrl(userId, urlData.publicUrl);
                if (!saveResult.ok) {
                    setFeedback({ ok: false, msg: saveResult.error ?? 'Gagal simpan foto.' });
                    setUploading(false);
                    return;
                }
                setAvatarUrl(newAvatarUrl);
            }

            // 2. Update username via Server Action
            startTransition(async () => {
                const result = await updateUsername(userId, draftUsername.trim());
                if (result.ok) {
                    setUsername(draftUsername.trim());
                    setShowModal(false);
                    setFeedback({ ok: true, msg: 'Profil berhasil diperbarui!' });
                    setTimeout(() => setFeedback(null), 3000);
                } else {
                    setFeedback({ ok: false, msg: result.error ?? 'Gagal menyimpan username.' });
                }
                setUploading(false);
            });
        } catch (err) {
            console.error('[profile] save error:', err);
            setFeedback({ ok: false, msg: 'Terjadi kesalahan. Coba lagi.' });
            setUploading(false);
        }
    }

    const isSaving = uploading || isPending;

    return (
        <div className="max-w-[1100px] mx-auto space-y-8">

            {/* ── Page Title ──────────────────────────────────────────────────── */}
            <h1 className="font-black text-headline-md text-on-surface uppercase">Profil Agen</h1>

            {/* ── Global feedback toast ───────────────────────────────────────── */}
            {feedback && !showModal && (
                <div className={`border-4 border-on-surface rounded-xl px-6 py-4 font-black text-[14px] uppercase tracking-wide shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center gap-3
                    ${feedback.ok ? 'bg-[#b5f0c0] text-[#003d1a]' : 'bg-[#ffdad6] text-[#93000a]'}`}>
                    <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                        {feedback.ok ? 'check_circle' : 'error'}
                    </span>
                    {feedback.msg}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* ════════════════════════════════════════════════════
                    LEFT — Profile Card
                ════════════════════════════════════════════════════ */}
                <div className="lg:col-span-1 space-y-5">

                    {/* Identity Card */}
                    <div className="border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-surface rounded-2xl overflow-hidden">
                        {/* Blue header stripe */}
                        <div className="bg-primary h-20 relative" />

                        {/* Avatar — sits between header and body */}
                        <div className="px-6 pb-6 -mt-10">
                            <div className="relative w-20 h-20 mb-4">
                                <div className="w-20 h-20 border-4 border-on-surface rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] bg-surface-container overflow-hidden">
                                    {avatarUrl ? (
                                        <img
                                            src={avatarUrl}
                                            alt="Avatar"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-[#fee400]">
                                            <span className="material-symbols-outlined text-[36px]" style={{ fontVariationSettings: "'FILL' 1" }}>person</span>
                                        </div>
                                    )}
                                </div>
                                {/* Level badge */}
                                <span className="absolute -top-2 -right-2 bg-[#fee400] border-2 border-on-surface text-on-surface text-[9px] font-black uppercase px-2 py-0.5 rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                                    Lv.{level}
                                </span>
                            </div>

                            {/* Username */}
                            <h2 className="font-black text-[22px] text-on-surface leading-tight">{username}</h2>

                            {/* Rank badge */}
                            <span className={`inline-block mt-1 px-3 py-1 border-2 border-on-surface rounded-lg text-[10px] font-black uppercase tracking-widest shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] ${rank.color}`}>
                                {rank.label}
                            </span>

                            <p className="text-[11px] font-mono text-on-surface-variant mt-3 opacity-60">
                                Bergabung {joinedAt}
                            </p>

                            {/* XP Progress bar */}
                            <div className="mt-4">
                                <div className="flex justify-between mb-1">
                                    <span className="text-[10px] font-black uppercase tracking-wide text-on-surface-variant">XP Progress</span>
                                    <span className="text-[10px] font-mono text-on-surface-variant">{xpInLevel} / 500</span>
                                </div>
                                <div className="h-3 bg-surface-container border-2 border-on-surface rounded-full overflow-hidden">
                                    <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${xpProgress}%` }} />
                                </div>
                                <p className="text-[9px] font-mono opacity-60 mt-1 text-right text-on-surface-variant">
                                    {500 - xpInLevel} XP → Lv.{level + 1}
                                </p>
                            </div>

                            {/* Edit button */}
                            <button
                                onClick={openModal}
                                className="mt-5 w-full py-3 border-4 border-on-surface rounded-xl font-black uppercase text-[13px] tracking-wide bg-primary text-on-primary shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center gap-2 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all"
                            >
                                <span className="material-symbols-outlined text-[18px]">edit</span>
                                Edit Profil
                            </button>
                        </div>
                    </div>

                    {/* Quick stats row */}
                    <div className="grid grid-cols-3 gap-3">
                        {[
                            { label: 'Total XP', value: totalXp.toLocaleString('id-ID'), bg: 'bg-[#fee400]', text: 'text-[#1c1b1b]' },
                            { label: 'Misi',     value: missionsCompleted,               bg: 'bg-primary',   text: 'text-on-primary' },
                            { label: 'Badge',    value: badgeCount,                      bg: 'bg-secondary', text: 'text-on-secondary' },
                        ].map((s) => (
                            <div key={s.label} className={`border-4 border-on-surface shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] ${s.bg} ${s.text} rounded-xl p-3 text-center`}>
                                <div className="font-black text-[20px] leading-none">{s.value}</div>
                                <div className="font-black text-[9px] uppercase tracking-wider opacity-70 mt-1">{s.label}</div>
                            </div>
                        ))}
                    </div>

                </div>

                {/* ════════════════════════════════════════════════════
                    RIGHT — Agent Dossier
                ════════════════════════════════════════════════════ */}
                <div className="lg:col-span-2 space-y-6">

                    {/* Dossier card */}
                    <div className="border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-[#fee400] rounded-2xl p-6">
                        <div className="flex items-center gap-3 mb-5">
                            <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>military_tech</span>
                            <h3 className="font-black text-[18px] uppercase tracking-wide text-[#1c1b1b]">Dossier Agen</h3>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            {[
                                { icon: 'star',                   label: 'Total XP',       value: `${totalXp.toLocaleString('id-ID')} XP` },
                                { icon: 'trending_up',            label: 'Level',          value: `Level ${level}` },
                                { icon: 'assignment_turned_in',   label: 'Misi Selesai',   value: `${missionsCompleted} Misi` },
                                { icon: 'military_tech',          label: 'Badge Diraih',   value: `${badgeCount} Badge` },
                                { icon: 'bolt',                   label: 'XP per Misi',    value: missionsCompleted > 0 ? `~${Math.round(totalXp / missionsCompleted)} XP` : '—' },
                                { icon: 'workspace_premium',      label: 'Rank',           value: rank.label },
                            ].map((item) => (
                                <div key={item.label} className="bg-white border-4 border-on-surface rounded-xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>{item.icon}</span>
                                        <span className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">{item.label}</span>
                                    </div>
                                    <div className="font-black text-[18px] text-on-surface">{item.value}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Account info card */}
                    <div className="border-4 border-on-surface shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-surface rounded-2xl p-6">
                        <div className="flex items-center gap-3 mb-5">
                            <span className="material-symbols-outlined text-[24px]">info</span>
                            <h3 className="font-black text-[18px] uppercase tracking-wide">Info Akun</h3>
                        </div>
                        <div className="space-y-3">
                            {[
                                { label: 'Username',      value: username },
                                { label: 'Email',         value: email },
                                { label: 'Bergabung',     value: joinedAt },
                                { label: 'Status Akun',   value: 'Aktif ✓' },
                            ].map((row) => (
                                <div key={row.label} className="flex items-center justify-between py-3 border-b-2 border-dashed border-outline-variant last:border-0">
                                    <span className="text-[12px] font-black uppercase tracking-widest text-on-surface-variant">{row.label}</span>
                                    <span className="font-bold text-[14px] text-on-surface">{row.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                </div>
            </div>

            {/* ════════════════════════════════════════════════════════════════════
                EDIT PROFILE MODAL
            ════════════════════════════════════════════════════════════════════ */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => !isSaving && setShowModal(false)}
                    />

                    {/* Modal box */}
                    <div className="relative w-full max-w-md border-4 border-on-surface shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] bg-surface rounded-2xl overflow-hidden">

                        {/* Modal header */}
                        <div className="bg-primary px-6 py-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-on-primary text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>edit</span>
                                <h2 className="font-black text-[18px] text-on-primary uppercase tracking-wide">Edit Profil</h2>
                            </div>
                            <button
                                onClick={() => !isSaving && setShowModal(false)}
                                disabled={isSaving}
                                className="w-8 h-8 flex items-center justify-center border-2 border-on-primary rounded-lg text-on-primary hover:bg-primary-container hover:text-on-primary-container transition-colors"
                            >
                                <span className="material-symbols-outlined text-[20px]">close</span>
                            </button>
                        </div>

                        {/* Modal body */}
                        <div className="p-6 space-y-6">

                            {/* Feedback inside modal */}
                            {feedback && (
                                <div className={`border-4 border-on-surface rounded-xl px-4 py-3 font-black text-[12px] uppercase tracking-wide flex items-center gap-2
                                    ${feedback.ok ? 'bg-[#b5f0c0] text-[#003d1a]' : 'bg-[#ffdad6] text-[#93000a]'}`}>
                                    <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                                        {feedback.ok ? 'check_circle' : 'error'}
                                    </span>
                                    {feedback.msg}
                                </div>
                            )}

                            {/* ── Avatar upload ─────────────────────────────────── */}
                            <div>
                                <label className="block text-[11px] font-black uppercase tracking-widest text-on-surface-variant mb-3">
                                    Foto Profil
                                </label>
                                <div className="flex items-center gap-5">
                                    {/* Preview */}
                                    <div className="w-20 h-20 border-4 border-on-surface rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] bg-surface-container overflow-hidden shrink-0">
                                        {previewUrl ? (
                                            <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-[#fee400]">
                                                <span className="material-symbols-outlined text-[36px]" style={{ fontVariationSettings: "'FILL' 1" }}>person</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Upload area */}
                                    <div className="flex-1">
                                        <input
                                            ref={fileRef}
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp,image/gif"
                                            onChange={handleFilePick}
                                            className="hidden"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => fileRef.current?.click()}
                                            className="w-full py-3 border-4 border-on-surface rounded-xl font-black text-[12px] uppercase tracking-wide bg-surface-container-high shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-surface-container-highest active:translate-x-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
                                        >
                                            <span className="material-symbols-outlined text-[18px]">upload</span>
                                            {fileToUpload ? 'Ganti Foto' : 'Pilih Foto'}
                                        </button>
                                        <p className="text-[10px] font-mono text-on-surface-variant mt-2 opacity-70">
                                            PNG, JPG, WebP — maks. 2MB
                                        </p>
                                        {fileToUpload && (
                                            <p className="text-[10px] font-black text-primary mt-1 truncate">
                                                ✓ {fileToUpload.name}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* ── Username ──────────────────────────────────────── */}
                            <div>
                                <label className="block text-[11px] font-black uppercase tracking-widest text-on-surface-variant mb-2">
                                    Username
                                </label>
                                <input
                                    type="text"
                                    value={draftUsername}
                                    onChange={(e) => setDraft(e.target.value)}
                                    maxLength={30}
                                    disabled={isSaving}
                                    className="w-full px-4 py-3 border-4 border-on-surface rounded-xl font-black text-[16px] outline-none bg-[#fff4d8] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] focus:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] transition-all disabled:opacity-50"
                                    placeholder="Username baru..."
                                />
                                <p className="text-[10px] font-mono text-on-surface-variant mt-1 text-right">{draftUsername.length}/30</p>
                            </div>

                            {/* ── Email (read-only) ─────────────────────────────── */}
                            <div>
                                <label className="block text-[11px] font-black uppercase tracking-widest text-on-surface-variant mb-2">
                                    Email (tidak dapat diubah)
                                </label>
                                <div className="w-full px-4 py-3 border-4 border-on-surface rounded-xl font-bold text-[14px] bg-surface-container opacity-60 text-on-surface-variant">
                                    {email}
                                </div>
                            </div>
                        </div>

                        {/* Modal footer */}
                        <div className="px-6 pb-6 flex gap-3">
                            <button
                                onClick={() => !isSaving && setShowModal(false)}
                                disabled={isSaving}
                                className="flex-1 py-3 border-4 border-on-surface rounded-xl font-black uppercase text-[13px] bg-surface text-on-surface shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50"
                            >
                                Batal
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={isSaving}
                                className="flex-1 py-3 border-4 border-on-surface rounded-xl font-black uppercase text-[13px] bg-[#b5f0c0] text-[#003d1a] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isSaving ? (
                                    <>
                                        <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                                        Menyimpan...
                                    </>
                                ) : (
                                    <>
                                        <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>save</span>
                                        Simpan
                                    </>
                                )}
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
}
