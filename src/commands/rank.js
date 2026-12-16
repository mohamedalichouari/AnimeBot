import { readPoints } from '../utils/points.js';

export default {
  name: 'rank',
  description: 'ترتيب اللاعبين بالنقاط',
  async execute({ sock, msg, jid, reply }) {
    const top = Object.entries(readPoints()[jid] ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 10);
    if (!top.length) return reply('لا توجد نقاط بعد. العب أولاً!');
    const lines = top.map(([user, score], i) => `${i + 1}. @${user.split('@')[0]} — ${score}`);
    await sock.sendMessage(jid, { text: `🏆 الترتيب\n${lines.join('\n')}`, mentions: top.map(([u]) => u) }, { quoted: msg });
  },
};
