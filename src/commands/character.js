import { anilist, clean } from '../utils/http.js';

const QUERY = `query ($search: String) {
  Character(search: $search) {
    name { full native } description(asHtml: false) siteUrl
    media(perPage: 1, sort: POPULARITY_DESC) { nodes { title { romaji english } } }
  }
}`;

export default {
  name: 'character',
  description: 'معلومات عن شخصية أنمي',
  usage: 'character Luffy',
  async execute({ args, reply, config }) {
    if (!args.length) return reply(`اكتب: ${config.prefix}character Luffy`);
    const c = (await anilist(QUERY, args.join(' ')))?.Character;
    if (!c) return reply('لم أجد الشخصية. جرّب اسمها بالإنجليزية.');
    const title = c.media.nodes[0]?.title;
    await reply([
      `👤 *${c.name.full}* ${c.name.native ?? ''}`,
      `العمل: ${title?.english ?? title?.romaji ?? '—'}`,
      '', clean(c.description), '', c.siteUrl,
    ].join('\n'));
  },
};
