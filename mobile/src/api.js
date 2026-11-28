import { API_BASE_URL } from "./config";

async function request(path, { token, method = "GET", body } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Token ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const raw = await response.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch { data = { detail: raw || "The server returned an unreadable response." }; }
    if (!response.ok) {
      const message = data.detail || data.non_field_errors?.[0] || `Request failed (${response.status}).`;
      throw new Error(message);
    }
    return data;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("The request timed out. Check the connection and try again.");
    if (error instanceof TypeError) throw new Error("Could not reach LinguaFlow. Check API_BASE_URL and make sure the server is online.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  health: () => request("/health/"),
  login: (username, password) => request("/auth/login/", { method: "POST", body: { username, password } }),
  me: (token) => request("/auth/me/", { token }),
  lessons: () => request("/lessons/"),
  vocabulary: () => request("/vocabulary/"),
  progress: (token) => request("/progress/", { token }),
  certificates: (token) => request("/certificates/", { token }),
  blockchainConfig: () => request("/blockchain/config/"),
  submitExercise: (token, exerciseId, answer) => request(`/exercises/${exerciseId}/submit/`, {
    token, method: "POST", body: { answer },
  }),
  tutor: (token, message, level, history) => request("/tutor/chat/", {
    token, method: "POST", body: { message, level, history },
  }),
};

export function listFromResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}
