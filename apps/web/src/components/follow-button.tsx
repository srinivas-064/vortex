'use client';

import { useState } from 'react';

export function FollowButton({
  targetUserId,
  initialStatus,
}: {
  targetUserId: string;
  initialStatus: string | null;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);

  async function handleFollow() {
    if (loading) return;
    setLoading(true);
    try {
      if (status === 'ACCEPTED' || status === 'PENDING') {
        await fetch(`/api/follow/${targetUserId}`, { method: 'DELETE' });
        setStatus(null);
      } else {
        const res = await fetch('/api/follow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetUserId }),
        });
        const data = await res.json();
        setStatus(data.status);
      }
    } finally {
      setLoading(false);
    }
  }

  const label =
    status === 'ACCEPTED' ? 'Following' :
    status === 'PENDING' ? 'Requested' :
    'Follow';

  const isActive = status === 'ACCEPTED' || status === 'PENDING';

  return (
    <button
      onClick={handleFollow}
      disabled={loading}
      className={`rounded-lg px-6 py-2 text-sm font-semibold transition-all duration-200 disabled:opacity-50 ${
        isActive
          ? 'border bg-card text-foreground hover:border-destructive hover:text-destructive'
          : 'bg-primary text-primary-foreground hover:bg-primary-light shadow-sm'
      }`}
    >
      {loading ? '...' : label}
    </button>
  );
}
