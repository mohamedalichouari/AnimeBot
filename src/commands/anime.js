import { anilist, clean } from '../utils/http.js';

const QUERY = `query ($search: String) {
  Media(search: $search, type: ANIME, isAdult: false) {
    title { romaji english } episodes status averageScore seasonYear genres
    description(asHtml: false) siteUrl
  }
}`;

export default {
  name: 'anime',
  description: 'معلومات عن أنمي',
  usage: 'anime Naruto',
  async execute({ args, reply, config }) {
    if (!args.length) return reply(`اكتب: ${config.prefix}anime Naruto`);
    const a = (await anilist(QUERY, args.join(' ')))?.Media;
    if (!a) return reply('لم أجد هذا الأنمي. جرّب اسمه بالإنجليزية.');
    await reply([
      `🎬 *${a.title.english ?? a.title.romaji}*`,
      `السنة: ${a.seasonYear ?? '—'} | الحلقات: ${a.episodes ?? '—'}`,
      `التقييم: ${a.averageScore ? `${a.averageScore}/100` : '—'}`,
      `التصنيف: ${a.genres.join(', ')}`,
      '', clean(a.description), '', a.siteUrl,
    ].join('\n'));
  },
};
