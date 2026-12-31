import * as authApi from "../../auth/auth-client";

const API_URL = import.meta.env.VITE_API_URL;

class SessionRequestError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, options = {}, retry = true) {
  const headers = new Headers(options.headers);
  const accessToken = authApi.getAccessToken();

  if (accessToken) {
    headers.set("authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_URL}/api/sessions${path}`, {
    credentials: "include",
    ...options,
    headers,
  });

  if (response.status === 401 && retry) {
    await authApi.refresh();
    return request(path, options, false);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new SessionRequestError(body.error || "Session request failed", response.status);
  }

  return response.status === 204 ? null : response.json();
}

export function startSession(payload) {
  const { signal, ...body } = payload;
  return request("/start", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
}

export function finishSession(payload) {
  return request("/finish", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function importGuestResults(results) {
  return request("/import", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ results }),
  });
}
