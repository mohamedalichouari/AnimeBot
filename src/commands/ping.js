export default {
  name: 'ping',
  description: 'التأكد من أن البوت يعمل',
  async execute({ reply }) {
    await reply('🏓 pong');
  },
};
