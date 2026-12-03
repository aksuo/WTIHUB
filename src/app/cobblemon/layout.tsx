import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function CobblemonLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!await getCurrentUser()) redirect('/login');
  return children;
}
