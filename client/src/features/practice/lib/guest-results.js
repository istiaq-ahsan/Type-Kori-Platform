const STORAGE_KEY = "typing-platform:guest-results";

export function readGuestResults() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function saveGuestResult(result) {
  const results = readGuestResults();
  const record = {
    ...result,
    clientId: crypto.randomUUID(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...results, record]));
  return record;
}

export function clearGuestResults() {
  localStorage.removeItem(STORAGE_KEY);
}
