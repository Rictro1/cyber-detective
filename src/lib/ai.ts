/**
 * AI Analysis Engine — Google Gemini via REST API (fetch)
 *
 * Menggunakan fetch langsung ke Gemini REST API, bukan SDK,
 * untuk kontrol penuh terhadap API version dan model name.
 *
 * Model list diperbarui 2026-05 berdasarkan hasil list_models API:
 * - gemini-2.0-flash → DIHAPUS dari CANDIDATES (quota free tier = 0)
 * - gemini-1.5-flash v1 → NOT_FOUND (sudah deprecated)
 * - gemini-2.0-flash-exp → NOT_FOUND (sudah dihapus)
 * Gunakan /api/test-ai untuk verifikasi ulang jika ada error.
 */

import { createAdminClient } from '@/lib/supabase/server';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AIAnalysisInput {
    submissionId:  string;
    missionTitle:  string;
    missionDesc:   string;
    isCorrect:     boolean;
    selectedKey:   string;
    correctKey:    string;
    correctText:   string;
    reasoningText: string;
}

interface AIAnalysisResult {
    ai_score:         number;
    ai_feedback:      string;
    improvement_tips: string[];
}

// ─── Model candidates (tried in order) ───────────────────────────────────────
// Urutan: coba yang paling cepat/murah dulu, fallback ke yang lebih besar.
// Diverifikasi tersedia via GET /api/test-ai → list_models_v1beta.

// Model yang DIKONFIRMASI tersedia dari GET /api/test-ai → list_models:
//   v1beta: gemini-2.0-flash-lite, gemini-2.0-flash-lite-001, gemini-2.5-flash-lite,
//           gemini-2.5-flash, gemini-3.1-flash-lite-preview
//   v1:     gemini-2.0-flash-lite, gemini-2.0-flash-lite-001, gemini-2.5-flash-lite,
//           gemini-2.5-flash, gemini-3.1-flash-lite, gemini-3.5-flash
//
// gemini-2.0-flash DIHILANGKAN → quota free tier = 0 (selalu 429)
const CANDIDATES = [
    { version: 'v1beta', model: 'gemini-2.0-flash-lite' },         // ringan, gratis, tercepat
    { version: 'v1',     model: 'gemini-2.0-flash-lite' },         // fallback v1
    { version: 'v1beta', model: 'gemini-2.0-flash-lite-001' },     // versi stabil
    { version: 'v1',     model: 'gemini-2.0-flash-lite-001' },
    { version: 'v1beta', model: 'gemini-2.5-flash-lite' },         // generasi baru
    { version: 'v1',     model: 'gemini-2.5-flash-lite' },
    { version: 'v1beta', model: 'gemini-2.5-flash' },              // lebih powerful
    { version: 'v1',     model: 'gemini-2.5-flash' },
    { version: 'v1',     model: 'gemini-3.5-flash' },              // terbaru (v1 only)
    { version: 'v1',     model: 'gemini-3.1-flash-lite' },         // last resort
];

// ─── Prompt builder ───────────────────────────────────────────────────────────

function buildPrompt(input: AIAnalysisInput): string {
    return `Kamu adalah AI evaluator untuk platform edukasi keamanan siber "Cyber Detective".
Tugasmu: analisis jawaban user pada misi di bawah ini dan berikan feedback dalam Bahasa Indonesia.

## Informasi Misi
Judul: ${input.missionTitle}
Deskripsi: ${input.missionDesc}

## Jawaban User
- Pilihan: ${input.selectedKey} ${input.isCorrect ? '(BENAR ✓)' : '(SALAH ✗)'}
- Jawaban yang benar: ${input.correctKey} — ${input.correctText}
- Alasan/analisis yang ditulis user:
"""
${input.reasoningText || '(User tidak menulis alasan)'}
"""

## Instruksi
Berikan evaluasi dalam format JSON yang valid (HANYA JSON, tidak ada teks lain):
{
  "ai_score": <integer 0-100, nilai kualitas reasoning user, bukan benar/salah>,
  "ai_feedback": "<2-3 kalimat evaluasi analisis user, spesifik, konstruktif, dalam Bahasa Indonesia>",
  "improvement_tips": [
    "<tip 1 yang spesifik, actionable, Bahasa Indonesia>",
    "<tip 2>",
    "<tip 3>"
  ]
}

Catatan penilaian ai_score:
- 90-100: Reasoning sangat tajam, logis, dan detail
- 70-89: Reasoning baik dengan sedikit kekurangan
- 50-69: Reasoning cukup tapi masih dangkal
- 30-49: Reasoning ada tapi tidak relevan
- 0-29: Tidak ada reasoning atau sama sekali tidak relevan`;
}

// ─── Single-model REST call ───────────────────────────────────────────────────

async function callGeminiRest(
    apiKey: string,
    version: string,
    model: string,
    prompt: string,
): Promise<string> {
    const url = `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${apiKey}`;

    const resp = await fetch(url, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                temperature:     0.4,
                maxOutputTokens: 512,
            },
        }),
    });

    if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(`HTTP ${resp.status}: ${JSON.stringify(err)}`);
    }

    const data = await resp.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
        throw new Error(`Empty response: ${JSON.stringify(data)}`);
    }

    return text.trim();
}

// ─── Main function ────────────────────────────────────────────────────────────

export async function analyzeSubmission(input: AIAnalysisInput): Promise<void> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.warn('[ai] GEMINI_API_KEY tidak ditemukan — AI analysis dilewati.');
        return;
    }

    let rawText: string | null = null;
    const prompt = buildPrompt(input);

    console.log(`[ai] ▶ Analyzing submission ${input.submissionId}...`);

    // Try each candidate until one succeeds
    for (const { version, model } of CANDIDATES) {
        try {
            console.log(`[ai] Trying ${version}/${model}...`);
            rawText = await callGeminiRest(apiKey, version, model, prompt);
            console.log(`[ai] ✓ ${version}/${model} succeeded`);
            break;
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.warn(`[ai] ✗ ${version}/${model} failed: ${msg.slice(0, 120)}`);
        }
    }

    if (!rawText) {
        console.error('[ai] ✗ Semua model gagal. Periksa API key dan koneksi internet.');
        return;
    }

    // Strip markdown fences jika ada
    const jsonText = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

    let parsed: AIAnalysisResult;
    try {
        parsed = JSON.parse(jsonText);
    } catch {
        console.error('[ai] ✗ Gagal parse JSON response:', jsonText.slice(0, 200));
        return;
    }

    const aiScore    = Math.max(0, Math.min(100, Math.round(Number(parsed.ai_score) || 0)));
    const aiFeedback = String(parsed.ai_feedback || '').slice(0, 2000);
    const tips       = Array.isArray(parsed.improvement_tips) ? parsed.improvement_tips : [];

    const feedbackPayload = JSON.stringify({
        feedback: aiFeedback,
        tips:     tips.slice(0, 3).map(String),
    });

    const admin = createAdminClient();
    const { error } = await admin
        .from('submissions')
        .update({
            ai_score:       aiScore,
            ai_feedback:    feedbackPayload,
            ai_reviewed_at: new Date().toISOString(),
        })
        .eq('id', input.submissionId);

    if (error) {
        console.error('[ai] ✗ Gagal simpan ke DB:', error.message);
    } else {
        console.log(`[ai] ✓ Selesai — ai_score: ${aiScore}`);
    }
}
