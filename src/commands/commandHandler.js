import { readdir } from 'node:fs/promises';
import { normalizeMessageContent } from 'baileys';

// ===== الذكاء الاصطناعي المحلي (Ollama) =====
const SYSTEM = 'أنت AnimeBot، مساعد في واتساب مهتم بالأنمي. أجب بالعربية باختصار (3 جمل على الأكثر). إن لم تكن متأكداً من معلومة فقل إنك لا تعرف، ولا تخترع.';
const SESSION_MS = 30 * 60 * 1000;
const sessions = new Map(); // من شغّل الذكاء الاصطناعي: محادثة + شخص
let busy = false;

async function askAI(question) {
  const res = await fetch('http://127.0.0.1:11434/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(180_000),
    body: JSON.stringify({
      model: process.env.OLLAMA_MODEL || 'qwen3.5:2b',
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: question.slice(0, 1000) }],
      stream: false,
      think: false,
      keep_alive: '30m',
      options: { temperature: 0.4, num_predict: 300 },
    }),
  });
  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
  const answer = (await res.json()).message?.content?.trim();
  if (!answer) throw new Error('جواب فارغ');
  return answer;
}

const aiCommand = {
  name: 'ai',
  description: 'تشغيل أو إيقاف الذكاء الاصطناعي',
  usage: 'ai on أو ai off',
  async execute({ args, reply, sessionKey, config }) {
    const option = args[0]?.toLowerCase();
    if (option === 'on') {
      sessions.set(sessionKey, Date.now());
      return reply(`🤖 الذكاء الاصطناعي يعمل لك. اكتب سؤالك مباشرة، وللإيقاف ${config.prefix}ai off`);
    }
    if (option === 'off') {
      sessions.delete(sessionKey);
      return reply('تم إيقاف الذكاء الاصطناعي.');
    }
    await reply(`اكتب ${config.prefix}ai on أو ${config.prefix}ai off`);
  },
};

// ===== الأوامر =====
export async function loadCommands() {
  const dir = new URL('./', import.meta.url);
  const commands = new Map();
  const list = [];
  const files = (await readdir(dir))
    .filter((f) => f.endsWith('.js') && f !== 'commandHandler.js')
    .sort();
  const loaded = [aiCommand];
  for (const file of files) loaded.push((await import(new URL(file, dir))).default);
  for (const command of loaded) {
    if (!command?.name || typeof command.execute !== 'function') throw new Error('ملف أمر غير صالح');
    for (const key of [command.name, ...(command.aliases ?? [])]) {
      if (commands.has(key)) throw new Error(`اسم أمر مكرر: ${key}`);
      commands.set(key, command);
    }
    list.push(command);
  }
  return { commands, list };
}

export function parseCommand(text, prefix) {
  if (!text.startsWith(prefix)) return null;
  const [name, ...args] = text.slice(prefix.length).trim().split(/\s+/);
  return name ? { name: name.toLowerCase(), args } : null;
}

export function createHandler({ commands, list, config, logger, allowSelf = false, cooldownMs = 2000, now = Date.now }) {
  const lastUse = new Map();
  const ownIds = new Set(); // رسائل البوت نفسه، حتى لا يرد على نفسه
  const settings = { botName: config.botName, prefix: config.commandPrefix };

  return async function handleMessage(sock, msg) {
    const jid = msg.key?.remoteJid;
    if (!jid || jid === 'status@broadcast' || jid.endsWith('@newsletter')) return;
    if (ownIds.has(msg.key.id) || (msg.key.fromMe && !allowSelf)) return;

    const m = normalizeMessageContent(msg.message);
    const text = (m?.conversation || m?.extendedTextMessage?.text ||
      m?.imageMessage?.caption || m?.videoMessage?.caption || '').trim();
    if (!text) return;

    const sender = msg.key.participant || jid;
    const sessionKey = `${jid}|${msg.key.fromMe ? 'me' : sender}`;
    const send = async (content, options) => {
      const sent = await sock.sendMessage(jid, content, options);
      if (sent?.key?.id) ownIds.add(sent.key.id);
      if (ownIds.size > 500) ownIds.delete(ownIds.values().next().value);
    };
    const reply = (body) => send({ text: body }, { quoted: msg });
    const parsed = parseCommand(text, settings.prefix);

    if (!parsed) {
      const since = sessions.get(sessionKey);
      if (since && now() - since < SESSION_MS) {
        sessions.set(sessionKey, now());
        if (busy) return reply('⏳ أجيب عن سؤال آخر، أعد سؤالك بعد قليل.');
        busy = true;
        try {
          await reply(await askAI(text));
        } catch (error) {
          logger.error('خطأ في الذكاء الاصطناعي', { error: error.message });
          await reply('⚠️ تعذر الوصول إلى الذكاء الاصطناعي. تأكد أن Ollama يعمل.');
        } finally {
          busy = false;
        }
        return;
      }
      // الردود الجاهزة إن كانت مثبتة
      const auto = await import('../utils/autoReply.js').catch(() => null);
      const answer = !msg.key.fromMe && await auto?.autoReply(jid, text);
      if (answer) await send({ text: answer });
      return;
    }

    const command = commands.get(parsed.name);
    if (!command) return;
    const time = now();
    if (time - (lastUse.get(sender) ?? -Infinity) < cooldownMs) return;
    lastUse.set(sender, time);
    try {
      await command.execute({ sock, msg, jid, sender, sessionKey, args: parsed.args, reply, config: settings, commands, list });
    } catch (error) {
      logger.error(`خطأ في الأمر ${command.name}`, { error: error.message });
      await reply('⚠️ حدث خطأ أثناء تنفيذ الأمر.').catch(() => {});
    }
  };
}