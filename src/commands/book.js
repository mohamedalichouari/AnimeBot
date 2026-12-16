import { getJson } from '../utils/http.js';

const MAX_BYTES = 50 * 1024 * 1024;
const TYPES = { pdf: 'application/pdf', epub: 'application/epub+zip' };

// الملك العام (نُشر 1930 أو قبلها) أو ترخيص Creative Commons
const isFree = (m) => /creativecommons\.org/.test([m.licenseurl].flat().join(' ')) ||
  (parseInt([m.date ?? m.year].flat()[0], 10) <= 1930);
const isRestricted = (m) => String(m['access-restricted-item']) === 'true';

const pickFile = (files) => ['.pdf', '.epub']
  .map((ext) => files.find((f) => f.name.toLowerCase().endsWith(ext) &&
    String(f.private) !== 'true' && Number(f.size) <= MAX_BYTES))
  .find(Boolean);

export default {
  name: 'book',
  description: 'تحميل كتاب حر من Internet Archive',
  usage: 'book sherlock holmes',
  async execute({ sock, msg, jid, args, reply, config }) {
    const words = args.join(' ').replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').trim().toLowerCase();
    if (!words) return reply(`اكتب: ${config.prefix}book اسم الكتاب`);

    const url = new URL('https://archive.org/advancedsearch.php');
    url.searchParams.set('q', `title:(${words}) AND mediatype:texts AND -access-restricted-item:true AND (date:[0001-01-01 TO 1930-12-31] OR licenseurl:*creativecommons*)`);
    url.searchParams.append('fl[]', 'identifier');
    url.searchParams.append('sort[]', 'downloads desc');
    url.searchParams.set('rows', '5');
    url.searchParams.set('output', 'json');
    const docs = (await getJson(url))?.response?.docs ?? [];

    for (const { identifier } of docs) {
      const item = await getJson(`https://archive.org/metadata/${encodeURIComponent(identifier)}`);
      const meta = item?.metadata;
      if (!meta || isRestricted(meta) || !isFree(meta)) continue;
      const file = pickFile(item.files ?? []);
      if (!file) continue;

      await reply('⏳ جارٍ تحميل الكتاب...');
      const path = file.name.split('/').map(encodeURIComponent).join('/');
      const res = await fetch(`https://archive.org/download/${encodeURIComponent(identifier)}/${path}`,
        { signal: AbortSignal.timeout(180_000) });
      if (!res.ok) continue;
      const ext = file.name.split('.').pop().toLowerCase();
      const title = String([meta.title].flat()[0] ?? identifier);
      return sock.sendMessage(jid, {
        document: Buffer.from(await res.arrayBuffer()),
        mimetype: TYPES[ext],
        fileName: `${title.replace(/[\\/:*?"<>|]/g, ' ').slice(0, 80)}.${ext}`,
        caption: `📚 ${title}\n${[meta.creator ?? ''].flat().join('، ')}`,
      }, { quoted: msg });
    }
    await reply('لم أجد كتاباً حراً بهذا العنوان وبحجم أقل من 50MB.');
  },
};