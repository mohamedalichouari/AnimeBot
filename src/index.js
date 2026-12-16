import makeWASocket, { useMultiFileAuthState, DisconnectReason, Browsers } from 'baileys';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import { config } from './config/config.js';
import { createLogger } from './utils/logger.js';
import { loadCommands, createHandler } from './commands/commandHandler.js';

const logger = pino({ level: 'silent' }); // لا نطبع بيانات الجلسة أو الرسائل
const { commands, list } = await loadCommands();
const log = createLogger(config.logLevel);
const handleMessage = createHandler({
  commands, list, config, logger: log,
  allowSelf: process.env.ALLOW_SELF === 'true',
});
let attempts = 0;

async function connect() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const sock = makeWASocket({ auth: state, logger, browser: Browsers.windows('Desktop') });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      log.info('امسح الرمز من: واتساب ← الأجهزة المرتبطة ← ربط جهاز');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'open') {
      attempts = 0;
      log.info(`✅ ${config.botName} متصل (${list.length} أوامر)`);
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        log.info('تم تسجيل الخروج. احذف مجلد auth ثم شغّل البوت من جديد.');
        return;
      }
      if (code === DisconnectReason.connectionReplaced || code === DisconnectReason.forbidden) {
        log.info(`توقف الاتصال (رمز ${code}). تأكد من عدم تشغيل نسختين ومن حالة الحساب.`);
        return;
      }
      const delay = code === DisconnectReason.restartRequired ? 0 : Math.min(60_000, 2000 * 2 ** attempts++);
      log.info(`انقطع الاتصال (رمز ${code ?? 'غير معروف'}). إعادة المحاولة بعد ${delay / 1000}ث`);
      setTimeout(start, delay);
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      await handleMessage(sock, msg).catch((e) => log.error('خطأ في معالجة رسالة', { error: e.message }));
    }
  });
}

function start() {
  connect().catch((e) => {
    log.error('تعذر بدء الاتصال', { error: e.message });
    setTimeout(start, 10_000);
  });
}

process.on('unhandledRejection', (e) => log.error('خطأ غير معالج', { error: e?.message }));
start();
