import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import MissionWorkspace, { type MissionData, type MissionOption } from './_components/MissionWorkspace';

// ─── Mission Detail Page (Server Component) ────────────────────────────────────
// Route: /mission/[slug]  — di luar dashboard layout supaya full-screen.

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function MissionDetailPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createClient();

  // Pastikan user sudah login
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/auth/sign-in');

  // Ambil data misi berdasarkan slug
  const { data: mission, error } = await supabase
    .from('missions')
    .select(
      'id, title, slug, description, content, hint, category, difficulty, xp_reward, points, time_limit_minutes, image_url, answer_type, objectives'
    )
    .eq('slug', slug)
    .eq('is_published', true)
    .single();

  if (error || !mission) notFound();

  // Ambil pilihan jawaban dari view mission_options_public
  const { data: options, error: optionsError } = await supabase
    .from('mission_options_public')
    .select('*')
    .eq('mission_id', mission.id)
    .order('sort_order', { ascending: true });

  return (
    <MissionWorkspace
      mission={mission as MissionData}
      options={(options ?? []) as MissionOption[]}
      optionsDebug={{ error: optionsError?.message ?? null, missionId: mission.id }}
    />
  );
}
