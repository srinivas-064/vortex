'use client';

import { useState } from 'react';

export function VoteButtons({
  postId,
  initialScore,
  initialUserVote,
}: {
  postId: string;
  initialScore: number;
  initialUserVote: number;
}) {
  const [score, setScore] = useState(initialScore);
  const [userVote, setUserVote] = useState(initialUserVote);
  const [isVoting, setIsVoting] = useState(false);

  async function handleVote(value: number) {
    if (isVoting) return;
    setIsVoting(true);
    const newValue = userVote === value ? 0 : value;
    try {
      const res = await fetch(`/api/posts/${postId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: newValue }),
      });
      if (res.ok) {
        const data = await res.json();
        setScore(data.score);
        setUserVote(data.userVote);
      }
    } finally {
      setIsVoting(false);
    }
  }

  return (
    <div className="flex items-center rounded-full border bg-muted/50">
      <button
        onClick={() => handleVote(1)}
        disabled={isVoting}
        className={`flex items-center gap-1 rounded-l-full px-3 py-1.5 text-sm transition-all duration-200 hover:bg-success/10 ${userVote === 1 ? 'text-success font-semibold' : 'text-muted-foreground'}`}
      >
        <svg className={`w-4 h-4 transition-transform duration-200 ${userVote === 1 ? 'scale-125' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
        </svg>
      </button>
      <span className={`text-sm font-semibold min-w-[2ch] text-center ${score > 0 ? 'text-success' : score < 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
        {score}
      </span>
      <button
        onClick={() => handleVote(-1)}
        disabled={isVoting}
        className={`flex items-center gap-1 rounded-r-full px-3 py-1.5 text-sm transition-all duration-200 hover:bg-destructive/10 ${userVote === -1 ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}
      >
        <svg className={`w-4 h-4 transition-transform duration-200 ${userVote === -1 ? 'scale-125' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
    </div>
  );
}
