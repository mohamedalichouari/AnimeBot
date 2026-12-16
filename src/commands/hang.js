import { addPoints, normalize, pick } from '../utils/points.js';

const NAMES = ['ناروتو', 'ساسكي', 'لوفي', 'غوكو', 'ليفاي', 'كونان', 'تانجيرو', 'كيلوا', 'ايتاتشي', 'زورو'];
const active = new Map();
const show = (g) => [...g.word].map((c) => (g.letters.has(c) ? c : '▫️')).join(' ');

export default {
  name: 'hang',
  description: 'الرجل المشنوق بأسماء شخصيات الأنمي',
  usage: 'hang ثم hang حرف',
  async execute({ jid, sender, args, reply, config }) {
    let g = active.get(jid);
    if (!g) {
      g = { word: normalize(pick(NAMES)), letters: new Set(), lives: 6 };
      active.set(jid, g);
      return reply(`خمّن الشخصية: ${show(g)}\nاكتب: ${config.prefix}hang ا`);
    }
    const letter = normalize(args[0] ?? '');
    if ([...letter].length !== 1) return reply(`${show(g)}\nأرسل حرفاً واحداً. المحاولات: ${g.lives}`);
    if (g.letters.has(letter)) return reply('هذا الحرف جُرّب من قبل.');
    g.letters.add(letter);
    if (!g.word.includes(letter)) g.lives -= 1;

    if ([...g.word].every((c) => g.letters.has(c))) {
      active.delete(jid);
      return reply(`🎉 ${g.word} — +15 (مجموعك ${addPoints(jid, sender, 15)})`);
    }
    if (g.lives === 0) {
      active.delete(jid);
      return reply(`💀 انتهت المحاولات. الإجابة: ${g.word}`);
    }
    await reply(`${show(g)}\nالمحاولات: ${g.lives}`);
  },
};
