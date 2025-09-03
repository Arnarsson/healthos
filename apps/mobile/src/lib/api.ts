const DEFAULT_BASE_URL = 'http://localhost:4000';

export const API_BASE = process.env.EXPO_PUBLIC_API_BASE || DEFAULT_BASE_URL;

export async function getDailyTotals(dateISO?: string) {
  const url = new URL(`${API_BASE}/api/daily-totals`);
  if (dateISO) url.searchParams.set('date', dateISO.substring(0, 10));
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('Failed to fetch daily totals');
  return res.json();
}

export async function suggestFromPhoto(file: any) {
  const form = new FormData();
  // @ts-ignore
  form.append('image', file);
  const res = await fetch(`${API_BASE}/api/food/suggest`, { method: 'POST', body: form as any });
  if (!res.ok) throw new Error('Failed to suggest');
  return res.json();
}

export async function saveMeal(payload: any) {
  const res = await fetch(`${API_BASE}/api/meals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Failed to save meal');
  return res.json();
}

