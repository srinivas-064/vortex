import { NextResponse } from 'next/server';

export async function GET() {
  const checks: Record<string, 'ok' | 'fail'> = {};

  try {
    const { prisma } = await import('@campus-commons/db');
    await prisma.section.findFirst();
    checks.database = 'ok';
  } catch (e) {
    console.error('Readiness check failed:', e);
    checks.database = 'fail';
  }

  const allOk = Object.values(checks).every((v) => v === 'ok');

  return NextResponse.json(
    { status: allOk ? 'ready' : 'degraded', checks },
    { status: allOk ? 200 : 503 },
  );
}
