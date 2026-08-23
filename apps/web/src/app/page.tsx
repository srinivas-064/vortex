import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';

const FEATURES = [
  {
    icon: '🎭',
    title: 'Anonymous by Default',
    desc: 'Every student gets a unique pseudonym. Your real identity is never shown to peers.',
  },
  {
    icon: '🔒',
    title: 'Campus Verified',
    desc: 'Only verified @kgpian.iitkgp.ac.in students can join. No outsiders, ever.',
  },
  {
    icon: '🛡️',
    title: 'Safe & Moderated',
    desc: 'Strong moderation with audited safety processes. Privacy from peers, not from policy.',
  },
  {
    icon: '💬',
    title: 'Real Discussions',
    desc: 'Confessions, Q&A, debates, resources, events — all in one campus-wide platform.',
  },
  {
    icon: '✉️',
    title: 'Private Messaging',
    desc: 'Follow friends and chat privately. Send requests, just like Instagram.',
  },
  {
    icon: '📚',
    title: 'Shared Resources',
    desc: 'Notes, guides, links, and opportunities curated by fellow students.',
  },
];

const SECTIONS = [
  { icon: '🏠', name: 'Campus Feed' },
  { icon: '🎭', name: 'Confessions' },
  { icon: '❓', name: 'Questions' },
  { icon: '💬', name: 'Discussions' },
  { icon: '📚', name: 'Resources' },
  { icon: '📅', name: 'Events' },
  { icon: '🏛️', name: 'Clubs' },
];

export default async function LandingPage() {
  const session = await auth();
  if (session) redirect('/home');

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <header className="fixed top-0 z-50 w-full border-b bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <span className="text-xl">🏛️</span>
            <span className="text-base font-bold">Campus Commons</span>
          </div>
          <Link
            href="/auth/signin"
            className="rounded-lg bg-green-600 px-4 py-1.5 text-sm font-semibold text-white transition-all hover:bg-green-700 hover:shadow-md"
          >
            Sign In
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-14">
        <div className="mx-auto max-w-5xl px-6 pb-16 pt-20 text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-4 py-1.5 text-sm font-medium text-green-700">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
            IIT Kharagpur Exclusive
          </div>
          <h1 className="mx-auto max-w-2xl text-4xl font-black tracking-tight text-gray-900 sm:text-5xl">
            Your campus.
            <br />
            <span className="text-green-600">Your voice.</span>
            <br />
            Your pseudonym.
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-gray-500">
            Speak freely under a generated identity. Verified students only. No real names exposed.
            Moderated for safety, designed for honesty.
          </p>
          <Link
            href="/auth/signin"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-green-600 px-7 py-3 text-sm font-semibold text-white shadow-md shadow-green-600/20 transition-all hover:bg-green-700 hover:shadow-lg"
          >
            Get Started
            <span aria-hidden="true">&rarr;</span>
          </Link>

          {/* Section pills */}
          <div className="mt-12 flex flex-wrap justify-center gap-2">
            {SECTIONS.map((s) => (
              <div
                key={s.name}
                className="flex items-center gap-1.5 rounded-full border bg-white px-3.5 py-1.5 text-sm shadow-sm transition-all duration-200 hover:shadow-md hover:border-green-200 hover:-translate-y-0.5"
              >
                <span>{s.icon}</span>
                {s.name}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t bg-gray-50 py-16">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="text-center text-2xl font-bold text-gray-900">Everything campus life needs</h2>
          <p className="mt-2 text-center text-sm text-gray-500">
            One platform for discussions, confessions, events, resources, messaging, and more.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group rounded-xl border bg-white p-5 transition-all duration-300 hover:shadow-md hover:border-green-200 hover:-translate-y-0.5"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-gray-900">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="text-center text-2xl font-bold text-gray-900">How it works</h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {[
              { step: '01', title: 'Sign in with campus email', desc: "Use your @kgpian.iitkgp.ac.in Google account. That's it." },
              { step: '02', title: 'Get your pseudonym', desc: "You're assigned a unique anonymous name like BlueComet482." },
              { step: '03', title: 'Join the conversation', desc: 'Post, discuss, vote, message friends — all anonymously.' },
            ].map((item) => (
              <div key={item.step} className="text-center group">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-green-600 font-bold text-white text-sm transition-transform duration-300 group-hover:scale-110">
                  {item.step}
                </div>
                <h3 className="font-semibold text-gray-900">{item.title}</h3>
                <p className="mt-1.5 text-sm text-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t bg-green-50 py-16">
        <div className="mx-auto max-w-lg px-6 text-center">
          <h2 className="text-2xl font-bold text-gray-900">Ready to join?</h2>
          <p className="mt-2 text-sm text-gray-500">
            Campus Commons is free and exclusive to IIT Kharagpur students.
          </p>
          <Link
            href="/auth/signin"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-green-600 px-7 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-green-700 hover:shadow-lg"
          >
            Sign in with Google &rarr;
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 text-xs text-gray-400">
          <span>Campus Commons</span>
          <span>IIT Kharagpur</span>
        </div>
      </footer>
    </div>
  );
}
