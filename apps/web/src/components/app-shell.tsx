import { signOut } from '@/lib/auth';
import { AppShellClient } from './app-shell-client';

export function AppShell({
  pseudonym,
  children,
}: {
  pseudonym: string;
  children: React.ReactNode;
}) {
  const signOutButton = (
    <form
      action={async () => {
        'use server';
        await signOut({ redirectTo: '/' });
      }}
    >
      <button
        type="submit"
        className="rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive dark:hover:bg-red-950"
      >
        Sign out
      </button>
    </form>
  );

  return (
    <AppShellClient pseudonym={pseudonym} signOutButton={signOutButton}>
      {children}
    </AppShellClient>
  );
}
