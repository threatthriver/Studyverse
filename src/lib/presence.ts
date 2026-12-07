import { useEffect, useState } from 'react';
import { PublicRoom, RoomPresenceEntry } from '@/types/study';

/**
 * Room presence is a heartbeat, not a join/leave flag.
 *
 * A client inside a room rewrites `presence.<uid>.lastSeen` every
 * HEARTBEAT_MS. Anyone whose lastSeen is older than STALE_AFTER_MS is
 * treated as offline, so a closed tab, a crash, a sleeping laptop or a
 * dropped network all disappear on their own without needing a "leave"
 * write to succeed.
 *
 * STALE_AFTER_MS allows for background tabs: Chrome throttles timers in
 * hidden tabs to about once a minute, so two missed beats must still count
 * as online.
 */
export const PRESENCE_HEARTBEAT_MS = 30_000;
export const PRESENCE_STALE_AFTER_MS = 120_000;

export interface OnlineMember extends RoomPresenceEntry {
  uid: string;
}

function lastSeenMs(entry: RoomPresenceEntry): number | null {
  const ts = entry.lastSeen;
  // A local write that the server has not stamped yet comes back as null.
  if (ts == null) return null;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  return null;
}

export function getOnlineMembers(room: PublicRoom, nowMs: number): OnlineMember[] {
  const presence = room.presence ?? {};
  const out: OnlineMember[] = [];
  for (const [uid, entry] of Object.entries(presence)) {
    if (!entry) continue;
    const seen = lastSeenMs(entry);
    // Pending (null) means this client just wrote it, so it is live.
    if (seen == null || nowMs - seen <= PRESENCE_STALE_AFTER_MS) {
      out.push({ uid, ...entry });
    }
  }
  return out;
}

/** Re-renders on an interval so stale members drop off without new snapshots. */
export function useNow(intervalMs = 15_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
