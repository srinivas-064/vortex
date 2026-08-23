import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/app-shell';

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect('/auth/signin');

  const pseudonym =
    (session as { pseudonym?: string | null }).pseudonym ?? session.user?.name ?? 'Anonymous';

  return <AppShell pseudonym={pseudonym}>{children}</AppShell>;
}
