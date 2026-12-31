let accessToken = null;
let refreshPromise = null;
let refreshChannel = null;
let csrfToken = null;
let refreshBroadcastPromise = null;

const API_URL = import.meta.env.VITE_API_URL;

function getCsrfToken() {
  return csrfToken;
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers);

  if (accessToken) {
    headers.set("authorization", `Bearer ${accessToken}`);
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(options.method || "POST")) {
    const token = getCsrfToken();
    if (token) {
      headers.set("x-csrf-token", token);
    }
  }

  const response = await fetch(`${API_URL}/api/auth${path}`, {
    credentials: "include",
    ...options,
    headers,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "Request failed");
  }

  return response.status === 204 ? null : response.json();
}

export function initializeAuth() {
  return refresh().catch(() => null);
}

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function clearAuth() {
  accessToken = null;
  csrfToken = null;
}

export async function refresh() {
  if (refreshPromise) {
    return refreshPromise;
  }

  if (typeof BroadcastChannel !== "undefined") {
    if (!refreshChannel) {
      refreshChannel = new BroadcastChannel("typing-platform-auth");
      refreshChannel.addEventListener("message", (event) => {
        if (event.data?.type === "refresh-complete") {
          refreshBroadcastPromise = null;
        }
      });
    }

    if (refreshBroadcastPromise) {
      await refreshBroadcastPromise;
      if (accessToken) {
        return { accessToken };
      }
    }
  }

  refreshPromise = (async () => {
    refreshBroadcastPromise = new Promise((resolve) => {
      window.setTimeout(resolve, 100);
    });
    const response = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: {
        "x-csrf-token": getCsrfToken() || "",
      },
    });
    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
      clearAuth();
      throw new Error(body.error || "Refresh failed");
    }

    accessToken = body.accessToken;
    csrfToken = body.csrfToken;
    broadcastRefresh();
    return body;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

function broadcastRefresh() {
  if (!refreshChannel) {
    refreshChannel = new BroadcastChannel("typing-platform-auth");
  }
  refreshChannel.postMessage({ type: "refresh-complete" });
}

export async function authenticatedRequest(path, options = {}) {
  try {
    return await request(path, options);
  } catch (error) {
    if (error.message !== "Invalid or expired access token") {
      throw error;
    }

    await refresh();
    return request(path, options);
  }
}

export async function register(payload) {
  const body = await request("/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  accessToken = body.accessToken;
  csrfToken = body.csrfToken;
  return body;
}

export async function login(payload) {
  const body = await request("/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  accessToken = body.accessToken;
  csrfToken = body.csrfToken;
  return body;
}

export async function google(payload) {
  const body = await request("/google", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  accessToken = body.accessToken;
  csrfToken = body.csrfToken;
  return body;
}

export async function logout() {
  await request("/logout", { method: "POST" }).catch(() => undefined);
  clearAuth();
}

export async function me() {
  return authenticatedRequest("/me");
}
