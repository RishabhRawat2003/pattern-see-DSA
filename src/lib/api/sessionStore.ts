export type StoredSession = {
  id: string;
  name: string;
  email: string;
  token: string;
};

const KEY = "patternsee-session-v1";

export function loadStoredSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as StoredSession;
    if (!data?.token || !data?.email || !data?.name || !data?.id) return null;
    return data;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: StoredSession) {
  window.localStorage.setItem(KEY, JSON.stringify(session));
  window.dispatchEvent(new Event("patternsee-session"));
}

export function clearStoredSession() {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("patternsee-session"));
}
