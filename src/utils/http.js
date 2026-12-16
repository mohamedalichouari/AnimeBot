export async function getJson(url, options = {}) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(10_000) });
  // AniList يرد بـ 404 عندما لا يجد نتيجة
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function anilist(query, search) {
  const json = await getJson('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { search } }),
  });
  return json?.data ?? null;
}

export const clean = (text, max = 500) => {
  const t = (text ?? '')
    .replace(/~![\s\S]*?!~/g, '') // إخفاء الحرق
    .replace(/<[^>]+>/g, '').replace(/__|\*\*/g, '').trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
};
