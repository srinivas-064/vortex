import Link from 'next/link';

const ERROR_CONFIG: Record<string, { title: string; message: string; icon: string }> = {
  AccessDenied: {
    title: 'Access Denied',
    message: 'Only students with an @kgpian.iitkgp.ac.in email address can access Campus Commons.',
    icon: '🚫',
  },
  Configuration: {
    title: 'Server Error',
    message: 'There is a server configuration issue. Please try again later or contact support.',
    icon: '⚙️',
  },
  Default: {
    title: 'Something went wrong',
    message: 'An unexpected authentication error occurred. Please try signing in again.',
    icon: '⚠️',
  },
};

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const config = ERROR_CONFIG[error ?? ''] ?? ERROR_CONFIG['Default']!;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white px-6">
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-3xl">
          {config.icon}
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-gray-900">{config.title}</h1>
          <p className="text-sm leading-relaxed text-gray-500">{config.message}</p>
        </div>
        <div className="flex flex-col items-center gap-3 pt-2">
          <Link
            href="/auth/signin"
            className="rounded-lg bg-green-600 px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-green-700 hover:shadow-md"
          >
            Try Again
          </Link>
          <Link href="/" className="text-sm text-gray-400 transition-colors hover:text-gray-600">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
