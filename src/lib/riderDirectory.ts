const RIDER_DIRECTORY_KEY = "ridepulse:rider_directory:v1";

/**
 * Lightweight client-side cache mapping `username.toLowerCase() -> numeric riderId`.
 * Keeps UI URLs human-friendly (`/riders/<username>`) while allowing the frontend
 * to query the backend database by numeric `riderId` (`GET /api/riders/{riderId}`).
 */
export function rememberRiderIds(
  entries: Array<{ username: string; riderId: number }>
): void {
  if (typeof window === "undefined" || entries.length === 0) return;
  try {
    const raw = window.localStorage.getItem(RIDER_DIRECTORY_KEY);
    const map: Record<string, number> = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    let changed = false;
    for (const { username, riderId } of entries) {
      if (!username || !Number.isInteger(riderId) || riderId <= 0) continue;
      const key = username.trim().toLowerCase();
      if (map[key] !== riderId) {
        map[key] = riderId;
        changed = true;
      }
    }
    if (changed) {
      window.localStorage.setItem(RIDER_DIRECTORY_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function lookupCachedRiderId(username: string): number | null {
  if (typeof window === "undefined" || !username) return null;
  try {
    const raw = window.localStorage.getItem(RIDER_DIRECTORY_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, number>;
    const id = map[username.trim().toLowerCase()];
    return typeof id === "number" && Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}
