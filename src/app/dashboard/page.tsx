import { redirect } from 'next/navigation';

// /dashboard → redirect otomatis ke halaman misi
export default function DashboardPage() {
  redirect('/dashboard/mission');
}
