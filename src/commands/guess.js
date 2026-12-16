import { addPoints, normalize, pick } from '../utils/points.js';

const PUZZLES = [
  ['🏴‍☠️👒🍖', ['ون بيس', 'one piece']],
  ['🍥🦊🍜', ['ناروتو', 'naruto']],
  ['📓🍎💀', ['مذكرة الموت', 'ديث نوت', 'death note']],
  ['🧱👹⚔️', ['هجوم العمالقة', 'attack on titan']],
  ['🐉🟠⭐', ['دراغون بول', 'dragon ball']],
  ['🔍👓👦', ['المحقق كونان', 'كونان', 'detective conan']],
  ['👹🗡️📦', ['قاتل الشياطين', 'demon slayer']],
  ['⚽👦🏆', ['الكابتن ماجد', 'captain tsubasa']],
];
const active = new Map();

export default {
  name: 'guess',
  description: 'خمّن الأنمي من الإيموجي',
  usage: 'guess ثم guess اسم الأنمي',
  async execute({ jid, sender, args, reply, config }) {
    let puzzle = active.get(jid);
    if (args.length && puzzle) {
      if (!puzzle[1].some((a) => normalize(a) === normalize(args.join(' ')))) return reply('❌ حاول مرة أخرى.');
      active.delete(jid);
      return reply(`✅ صحيح! +10 (مجموعك ${addPoints(jid, sender, 10)})`);
    }
    if (!puzzle) active.set(jid, (puzzle = pick(PUZZLES)));
    await reply(`خمّن الأنمي: ${puzzle[0]}\nأجب: ${config.prefix}guess الاسم`);
  },
};
