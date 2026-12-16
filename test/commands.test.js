import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCommands, createHandler } from '../src/commands/commandHandler.js';

const config = { botName: 'AnimeBot', commandPrefix: '.' };
const loaded = await loadCommands();

test('menu و help و ping وتجاهل رسائل البوت', async () => {
  const sent = [];
  let time = 0;
  const handle = createHandler({ ...loaded, config, logger: console, now: () => (time += 3000) });
  const sock = { sendMessage: async (_, c) => sent.push(c.text) };
  const send = (text, fromMe = false) =>
    handle(sock, { key: { remoteJid: '1@g.us', fromMe }, message: { conversation: text } });

  await send('.menu');
  await send('.help ping');
  await send('.ping');
  await send('.ping', true);
  assert.equal(sent.length, 3);
  assert.match(sent[0], /\.help/);
  assert.equal(sent[2], '🏓 pong');
});

test('xo يضيف اللاعب الثاني ويكمل اللعب', async () => {
  const { default: xo } = await import('../src/commands/xo.js');
  const replies = [];
  const reply = async (text) => replies.push(text);
  const config = { prefix: '.' };

  await xo.execute({ jid: 'xo-test@g.us', sender: 'player1@s.whatsapp.net', args: [], reply, config });
  await xo.execute({ jid: 'xo-test@g.us', sender: 'player1@s.whatsapp.net', args: ['5'], reply, config });
  await xo.execute({ jid: 'xo-test@g.us', sender: 'player2@s.whatsapp.net', args: ['1'], reply, config });
  await xo.execute({ jid: 'xo-test@g.us', sender: 'player1@s.whatsapp.net', args: ['2'], reply, config });

  assert.equal(replies.length, 4);
  assert.match(replies[1], /الدور على ⭕/);
  assert.match(replies[2], /الدور على ❌/);
  assert.match(replies[3], /الدور على ⭕/);
});
