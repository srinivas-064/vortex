'use client';

import { useState, useEffect } from 'react';

type FollowUser = { userId: string; pseudonym: string };

export default function ProfilePage() {
  const [bio, setBio] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [pseudonym, setPseudonym] = useState('');
  const [followers, setFollowers] = useState<FollowUser[]>([]);
  const [following, setFollowing] = useState<FollowUser[]>([]);
  const [pendingRequests, setPendingRequests] = useState<{ id: string; userId: string; pseudonym: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<'followers' | 'following' | 'requests'>('followers');

  useEffect(() => {
    Promise.all([
      fetch('/api/follow?type=followers').then((r) => r.json()),
      fetch('/api/follow?type=following').then((r) => r.json()),
      fetch('/api/follow?type=pending').then((r) => r.json()),
    ]).then(([f1, f2, p]) => {
      setFollowers(f1);
      setFollowing(f2);
      setPendingRequests(p);
      setLoaded(true);
    });
  }, []);

  async function handleSave() {
    setSaving(true);
    await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bio, isPrivate }),
    });
    setSaving(false);
  }

  async function handleRequest(senderId: string, action: 'accept' | 'reject') {
    await fetch(`/api/follow/${senderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    setPendingRequests((prev) => prev.filter((r) => r.userId !== senderId));
    if (action === 'accept') {
      const accepted = pendingRequests.find((r) => r.userId === senderId);
      if (accepted) setFollowers((prev) => [...prev, { userId: accepted.userId, pseudonym: accepted.pseudonym }]);
    }
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <h1 className="text-xl font-bold">Your Profile</h1>

      {/* Settings */}
      <div className="rounded-xl border bg-card p-5 space-y-4">
        <div>
          <label className="text-sm font-medium">Bio</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={200}
            rows={3}
            placeholder="Tell others about yourself (optional)"
            className="mt-1 w-full resize-none rounded-lg border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
          <p className="mt-1 text-[11px] text-muted-foreground">{bio.length}/200</p>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Private Account</p>
            <p className="text-xs text-muted-foreground">Others must request to follow you</p>
          </div>
          <button
            onClick={() => setIsPrivate(!isPrivate)}
            className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${isPrivate ? 'bg-primary' : 'bg-muted-foreground/30'}`}
          >
            <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${isPrivate ? 'translate-x-5' : ''}`} />
          </button>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-light disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg border bg-muted p-1">
        {(['followers', 'following', 'requests'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
              tab === t ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t === 'followers' && `Followers (${followers.length})`}
            {t === 'following' && `Following (${following.length})`}
            {t === 'requests' && `Requests (${pendingRequests.length})`}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="space-y-2">
        {!loaded ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 rounded-lg border p-3 animate-pulse">
                <div className="h-8 w-8 rounded-full bg-muted" />
                <div className="h-3 w-24 rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : tab === 'requests' ? (
          pendingRequests.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No pending requests</p>
          ) : (
            pendingRequests.map((req) => (
              <div key={req.id} className="flex items-center gap-3 rounded-lg border bg-card p-3 transition-all hover:shadow-sm">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {req.pseudonym.charAt(0)}
                </div>
                <span className="flex-1 text-sm font-medium">{req.pseudonym}</span>
                <button
                  onClick={() => handleRequest(req.userId, 'accept')}
                  className="rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground transition-all hover:bg-primary-light"
                >
                  Accept
                </button>
                <button
                  onClick={() => handleRequest(req.userId, 'reject')}
                  className="rounded-lg border px-3 py-1 text-xs font-medium text-muted-foreground transition-all hover:bg-muted"
                >
                  Decline
                </button>
              </div>
            ))
          )
        ) : (
          (tab === 'followers' ? followers : following).length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {tab === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
            </p>
          ) : (
            (tab === 'followers' ? followers : following).map((u) => (
              <a
                key={u.userId}
                href={`/user/${u.pseudonym}`}
                className="flex items-center gap-3 rounded-lg border bg-card p-3 transition-all hover:shadow-sm hover:border-primary/20"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {u.pseudonym.charAt(0)}
                </div>
                <span className="text-sm font-medium">{u.pseudonym}</span>
              </a>
            ))
          )
        )}
      </div>
    </div>
  );
}
