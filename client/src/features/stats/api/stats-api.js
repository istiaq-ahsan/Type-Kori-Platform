import * as authApi from "../../auth/auth-client";

const API_URL = import.meta.env.VITE_API_URL;

export async function getStats({ days = 30, page = 1, pageSize = 10 } = {}) {
  const response = await fetch(
    `${API_URL}/api/me/stats?days=${days}&page=${page}&pageSize=${pageSize}`,
    {
      headers: {
        authorization: `Bearer ${authApi.getAccessToken()}`,
      },
    },
  );

  if (response.status === 401) {
    await authApi.refresh();
    return getStats({ days, page, pageSize });
  }

  if (!response.ok) {
    throw new Error("Unable to load stats");
  }

  return response.json();
}

export async function getWeakKeys() {
  const response = await fetch(`${API_URL}/api/me/weak-keys`, {
    headers: {
      authorization: `Bearer ${authApi.getAccessToken()}`,
    },
  });

  if (response.status === 401) {
    await authApi.refresh();
    return getWeakKeys();
  }

  if (!response.ok) {
    throw new Error("Unable to load weak keys");
  }

  return response.json();
}

export async function getDrill() {
  const response = await fetch(`${API_URL}/api/me/drill?wordCount=25`, {
    headers: {
      authorization: `Bearer ${authApi.getAccessToken()}`,
    },
  });

  if (response.status === 401) {
    await authApi.refresh();
    return getDrill();
  }

  if (!response.ok) {
    throw new Error("Unable to load drill");
  }

  return response.json();
}
