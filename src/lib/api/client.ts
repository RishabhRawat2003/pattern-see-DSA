import { apiBaseUrl } from "./config";
import {
  clearStoredSession,
  loadStoredSession,
  saveStoredSession,
  type StoredSession,
} from "./sessionStore";
import type { TemplateLang } from "@/lib/types";

export type ApiAnswer = {
  id: string;
  patternSlug: string;
  problemId: string;
  lang: TemplateLang;
  code: string;
  updatedAt: string;
};

async function request<T>(
  path: string,
  init: RequestInit = {},
  auth = false,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (auth) {
    const session = loadStoredSession();
    if (!session?.token) throw new Error("Login required.");
    headers.set("Authorization", `Bearer ${session.token}`);
  }

  let res: Response;
  try {
    res = await fetch(`${apiBaseUrl()}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new Error(
      "Cannot reach the backend. Start it with npm run dev in /backend.",
    );
  }

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
  } & T;

  if (!res.ok) {
    if (res.status === 401) clearStoredSession();
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function createOrLoginSession(input: {
  name?: string;
  email: string;
  mode: "create" | "login";
}) {
  try {
    const data = await request<{
      created: boolean;
      token: string;
      session: { id: string; name: string; email: string };
    }>("/api/sessions", {
      method: "POST",
      body: JSON.stringify(input),
    });
    const stored: StoredSession = {
      id: data.session.id,
      name: data.session.name,
      email: data.session.email,
      token: data.token,
    };
    saveStoredSession(stored);
    return { ...data, stored };
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error(
        "Cannot reach the backend. Start it with npm run dev in /backend.",
      );
    }
    throw err;
  }
}

export async function fetchMe() {
  return request<{ session: { id: string; name: string; email: string } }>(
    "/api/sessions/me",
    {},
    true,
  );
}

export async function logoutSession() {
  try {
    await request<{ ok: boolean }>("/api/sessions/logout", { method: "POST" }, true);
  } catch {
    // still clear local session
  }
  clearStoredSession();
}

export async function listAnswers(patternSlug: string) {
  return request<{ answers: ApiAnswer[] }>(
    `/api/answers?patternSlug=${encodeURIComponent(patternSlug)}`,
    {},
    true,
  );
}

export async function saveAnswer(input: {
  patternSlug: string;
  problemId: string;
  lang: TemplateLang;
  code: string;
}) {
  return request<{ answer: ApiAnswer }>(
    "/api/answers",
    {
      method: "PUT",
      body: JSON.stringify(input),
    },
    true,
  );
}
