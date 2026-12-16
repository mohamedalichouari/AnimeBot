const MAX_IMAGES = 7;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MS = 20_000;

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function makeUrl(base, params) {
  const url = new URL(base);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }
  return url;
}

async function searchOpenverse(query) {
  const data = await fetchJson(makeUrl('https://api.openverse.org/v1/images/', {
    q: query,
    page_size: 30,
    mature: 'false',
    filter_dead: 'true',
  }));

  return (data.results ?? []).map((item) => ({
    url: item.url || item.thumbnail,
    title: item.title || query,
    credit: [item.creator, item.license?.toUpperCase(), item.license_version]
      .filter(Boolean).join(' · '),
    sourceUrl: item.foreign_landing_url || item.detail_url,
  }));
}

async function searchWikimediaCommons(query) {
  const data = await fetchJson(makeUrl('https://commons.wikimedia.org/w/api.php', {
    action: 'query',
    generator: 'search',
    gsrsearch: `filetype:bitmap ${query}`,
    gsrnamespace: 6,
    gsrlimit: 30,
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: 1400,
    format: 'json',
    origin: '*',
  }));

  return Object.values(data.query?.pages ?? {}).map((page) => {
    const info = page.imageinfo?.[0];
    const metadata = info?.extmetadata ?? {};
    const artist = metadata.Artist?.value?.replace(/<[^>]*>/g, '').trim();
    const license = metadata.LicenseShortName?.value;
    const title = page.title?.replace(/^File:/, '') || query;
    const wikiTitle = encodeURIComponent(page.title?.replaceAll(' ', '_') || '');

    return {
      url: info?.thumburl || info?.url,
      title,
      credit: [artist, license].filter(Boolean).join(' · ') || 'Wikimedia Commons',
      sourceUrl: `https://commons.wikimedia.org/wiki/${wikiTitle}`,
    };
  });
}

async function downloadImage(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;

  const response = await fetch(parsed, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) return null;

  const contentType = (response.headers.get('content-type') || '')
    .split(';')[0]
    .trim();
  if (!contentType.startsWith('image/')) return null;

  const declaredSize = Number(response.headers.get('content-length'));
  if (declaredSize > MAX_IMAGE_BYTES) return null;

  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) return null;
  return { buffer, contentType };
}

export default {
  name: 'image',
  description: 'البحث عن الصور وإرسالها',
  usage: 'image Luffy',

  async execute({ sock, msg, jid, args, reply, config }) {
    const query = args.join(' ').trim();
    if (!query) return reply(`اكتب: ${config.prefix}image اسم الشخصية`);

    await reply(`🔎 أبحث عن صور: ${query}`);

    const searches = await Promise.allSettled([
      searchOpenverse(query),
      searchWikimediaCommons(query),
    ]);

    const candidates = searches
      .filter((result) => result.status === 'fulfilled')
      .flatMap((result) => result.value)
      .filter((item) => item.url)
      .filter((item, index, all) => all.findIndex((other) => other.url === item.url) === index);

    let sent = 0;
    for (const item of candidates) {
      if (sent >= MAX_IMAGES) break;

      try {
        const image = await downloadImage(item.url);
        if (!image) continue;

        const caption = [
          `🖼️ ${item.title}`,
          item.credit,
          item.sourceUrl,
        ].filter(Boolean).join('\n').slice(0, 1000);

        await sock.sendMessage(jid, {
          image: image.buffer,
          mimetype: image.contentType,
          caption,
        }, { quoted: msg });
        sent += 1;
      } catch {
        // تخطّي الصورة التي تعذّر تنزيلها ومتابعة بقية النتائج.
      }
    }

    if (!sent) {
      await reply('لم أجد صوراً قابلة للإرسال. جرّب كتابة الاسم بالإنجليزية أو ابحث عن شخصية أخرى.');
    }
  },
};

