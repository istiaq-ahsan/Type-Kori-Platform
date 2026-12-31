import * as authApi from "../../auth/auth-client";

const API_URL = import.meta.env.VITE_API_URL;

export async function getPersonalBest({ mode, length, contentType = "words" }) {
  const response = await fetch(
    `${API_URL}/api/me/personal-best?mode=${encodeURIComponent(mode)}&length=${length}&contentType=${contentType}`,
    {
      headers: {
        authorization: `Bearer ${authApi.getAccessToken()}`,
      },
    },
  );

  if (response.status === 401) {
    await authApi.refresh();
    return getPersonalBest({ mode, length, contentType });
  }

  if (!response.ok) {
    throw new Error("Unable to load personal best");
  }

  return response.json();
}
