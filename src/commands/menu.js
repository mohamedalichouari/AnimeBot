export default {
  name: 'menu',
  aliases: ['اوامر'],
  description: 'قائمة الأوامر',
  async execute({ reply, list, config }) {
    const lines = list.map((c) => `• ${config.prefix}${c.name} — ${c.description}`);
    await reply(`*${config.botName}*\n\n${lines.join('\n')}`);
  },
};
