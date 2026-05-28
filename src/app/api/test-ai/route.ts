import { NextResponse } from 'next/server';

export async function GET() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return NextResponse.json({ error: 'GEMINI_API_KEY not set' }, { status: 500 });
    }

    const results: Record<string, unknown> = {};

    // Test 1: List available models (v1beta)
    try {
        const r = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
        );
        const data = await r.json();
        results['list_models_v1beta'] = {
            status: r.status,
            models: (data.models ?? []).map((m: { name: string }) => m.name).slice(0, 20),
        };
    } catch (e) {
        results['list_models_v1beta'] = { error: String(e) };
    }

    // Test 2: List available models (v1)
    try {
        const r = await fetch(
            `https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`,
        );
        const data = await r.json();
        results['list_models_v1'] = {
            status: r.status,
            models: (data.models ?? []).map((m: { name: string }) => m.name).slice(0, 20),
        };
    } catch (e) {
        results['list_models_v1'] = { error: String(e) };
    }

    // Test 3: Quick generate with gemini-2.0-flash (v1beta)
    try {
        const r = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: 'Say "OK" in one word.' }] }],
                }),
            },
        );
        const data = await r.json();
        results['generate_gemini-2.0-flash_v1beta'] = {
            status: r.status,
            text:   data?.candidates?.[0]?.content?.parts?.[0]?.text ?? data,
        };
    } catch (e) {
        results['generate_gemini-2.0-flash_v1beta'] = { error: String(e) };
    }

    // Test 4: Quick generate with gemini-1.5-flash (v1)
    try {
        const r = await fetch(
            `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: 'Say "OK" in one word.' }] }],
                }),
            },
        );
        const data = await r.json();
        results['generate_gemini-1.5-flash_v1'] = {
            status: r.status,
            text:   data?.candidates?.[0]?.content?.parts?.[0]?.text ?? data,
        };
    } catch (e) {
        results['generate_gemini-1.5-flash_v1'] = { error: String(e) };
    }

    // Test 5: gemini-2.0-flash-exp (v1beta)
    try {
        const r = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: 'Say "OK" in one word.' }] }],
                }),
            },
        );
        const data = await r.json();
        results['generate_gemini-2.0-flash-exp_v1beta'] = {
            status: r.status,
            text:   data?.candidates?.[0]?.content?.parts?.[0]?.text ?? data,
        };
    } catch (e) {
        results['generate_gemini-2.0-flash-exp_v1beta'] = { error: String(e) };
    }

    return NextResponse.json(results, { status: 200 });
}
