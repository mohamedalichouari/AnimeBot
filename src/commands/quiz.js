import { addPoints, pick } from '../utils/points.js';

// [السؤال، الخيارات، رقم الإجابة الصحيحة]
const QUESTIONS = {
  general: [
    ['ما عاصمة المغرب؟', ['الدار البيضاء', 'الرباط', 'فاس'], 2],
    ['ما أكبر محيط في العالم؟', ['الهادئ', 'الأطلسي', 'الهندي'], 1],
    ['كم عدد قارات العالم في التقسيم الشائع؟', ['5', '6', '7'], 3],
    ['ما أقرب كوكب إلى الشمس؟', ['الزهرة', 'عطارد', 'المريخ'], 2],
    ['ما الغاز الذي تمتصه النباتات في البناء الضوئي؟', ['ثاني أكسيد الكربون', 'النيتروجين', 'الهيدروجين'], 1],
    ['من مؤلف "مقدمة ابن خلدون"؟', ['ابن رشد', 'ابن بطوطة', 'ابن خلدون'], 3],
  ],
  anime: [
    ['ما اسم قرية ناروتو؟', ['قرية الرمل', 'قرية الورق', 'قرية الضباب'], 2],
    ['من قائد طاقم قبعة القش؟', ['لوفي', 'زورو', 'سانجي'], 1],
    ['ما اسم شينيغامي "مذكرة الموت" الذي أسقط الدفتر؟', ['ريم', 'ريوك', 'جيلوس'], 2],
    ['ما اسم أخت تانجيرو التي تحولت إلى شيطانة؟', ['نيزوكو', 'كاناو', 'شينوبو'], 1],
    ['ما الرياضة في أنمي "هايكيو"؟', ['كرة السلة', 'كرة القدم', 'الكرة الطائرة'], 3],
    ['من والد غوهان؟', ['فيجيتا', 'غوكو', 'بيكولو'], 2],
  ],
};
const active = new Map();

export default {
  name: 'quiz',
  description: 'أسئلة ثقافة عامة وأنمي',
  usage: 'quiz أو quiz anime، ثم quiz 1-3',
  async execute({ jid, sender, args, reply, config }) {
    const p = config.prefix;
    const arg = args[0]?.toLowerCase();
    let q = active.get(jid);

    if (/^[1-3]$/.test(arg ?? '')) {
      if (!q) return reply(`لا يوجد سؤال. اكتب ${p}quiz`);
      if (q.tried.has(sender)) return reply('لديك محاولة واحدة لكل سؤال.');
      q.tried.add(sender);
      if (Number(arg) !== q.answer) return reply('❌ إجابة خاطئة.');
      active.delete(jid);
      return reply(`✅ صحيح! +10 (مجموعك ${addPoints(jid, sender, 10)})`);
    }

    if (!q || Date.now() - q.time > 60_000) {
      const [text, options, answer] = pick(QUESTIONS[arg === 'anime' ? 'anime' : 'general']);
      q = { text, options, answer, tried: new Set(), time: Date.now() };
      active.set(jid, q);
    }
    await reply(`❓ ${q.text}\n${q.options.map((o, i) => `${i + 1}) ${o}`).join('\n')}\nأجب: ${p}quiz 2`);
  },
};
