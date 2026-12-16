const games = new Map(); // لعبة واحدة لكل محادثة
const IDLE_MS = 10 * 60 * 1000;
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const EMPTY = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣'];
const MARK = { X: '❌', O: '⭕' };

const draw = (board) => [0, 3, 6]
  .map((i) => [0, 1, 2].map((j) => MARK[board[i + j]] ?? EMPTY[i + j]).join(''))
  .join('\n');

export default {
  name: 'xo',
  description: 'لعبة XO للاعبين',
  usage: 'xo ثم xo 1-9 أو xo stop',
  async execute({ jid, sender, args, reply, config }) {
    const p = config.prefix;
    let game = games.get(jid);
    if (game && Date.now() - game.time > IDLE_MS) {
      games.delete(jid);
      game = undefined;
    }

    if (args[0]?.toLowerCase() === 'stop') {
      if (!game) return reply('لا توجد لعبة حالياً.');
      if (sender !== game.X && sender !== game.O) return reply('الإيقاف للاعبين فقط.');
      games.delete(jid);
      return reply('تم إيقاف اللعبة.');
    }

    if (!args[0]) {
      if (game) return reply(`هناك لعبة جارية:\n${draw(game.board)}`);
      games.set(jid, { board: Array(9).fill(null), X: sender, O: null, turn: 'X', time: Date.now() });
      return reply(`بدأت اللعبة! أنت ❌\n${draw(Array(9).fill(null))}\nالعب هكذا: ${p}xo 5\nأول شخص آخر يلعب يصبح ⭕`);
    }

    if (!game) return reply(`ابدأ لعبة أولاً: ${p}xo`);
    if (!game.O && sender !== game.X) game.O = sender;
    if (sender !== game[game.turn]) return reply('ليس دورك.');

    const cell = Number(args[0]) - 1;
    if (!Number.isInteger(cell) || cell < 0 || cell > 8) return reply('اختر رقماً من 1 إلى 9.');
    if (game.board[cell]) return reply('هذه الخانة مشغولة.');

    game.board[cell] = game.turn;
    game.time = Date.now();
    const board = draw(game.board);

    if (LINES.some((line) => line.every((i) => game.board[i] === game.turn))) {
      games.delete(jid);
      return reply(`${board}\n🏆 فاز ${MARK[game.turn]}`);
    }
    if (game.board.every(Boolean)) {
      games.delete(jid);
      return reply(`${board}\n🤝 تعادل`);
    }
    game.turn = game.turn === 'X' ? 'O' : 'X';
    await reply(`${board}\nالدور على ${MARK[game.turn]}`);
  },
};