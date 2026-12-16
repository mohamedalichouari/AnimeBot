export default {
  name: 'help',
  aliases: ['مساعدة'],
  description: 'شرح أمر معين',
  usage: 'help <اسم الأمر>',
  async execute({ reply, args, commands, config }) {
    const p = config.prefix;
    if (!args[0]) return reply(`اكتب ${p}help ثم اسم الأمر، أو ${p}menu لعرض القائمة.`);
    const wanted = args[0].toLowerCase();
    const c = commands.get(wanted.startsWith(p) ? wanted.slice(p.length) : wanted);
    if (!c) return reply('لا يوجد أمر بهذا الاسم.');
    await reply(`*${p}${c.name}*\n${c.description}\nالاستخدام: ${p}${c.usage ?? c.name}`);
  },
};
