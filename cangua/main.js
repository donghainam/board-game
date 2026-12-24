import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { startRun, playRun, calm } from '../shared/motion.js';
import { start, apply, viewFor, forceSkip, DOOR } from './engine.js';
import { botAction } from './bot.js';
import { boardSvg, horseSteps, horseRun, center, moves, dieImg, pic, PICS, S } from './board.js';

const COLOR_NAME = ['Đỏ', 'Xanh lá', 'Vàng', 'Xanh dương'];
const ROLL_MS = 600;

const pics = PICS.map((name) => { const i = new Image(); i.src = pic(name); return i; }); // tải trước từ phòng chờ, lúc xúc xắc lăn đổi mặt không bị trống
let drawn = null; // người chơi + ngựa của lần vẽ trước, để biết con nào vừa đi
let rolls = null, rolledAt = -Infinity, tick = null; // lần gieo đã thấy, lúc bắt đầu lăn

function board(v, go, list, avatarOf, send) {
  const steps = horseSteps(drawn, v.players);
  if (drawn && drawn !== v.players && JSON.stringify(drawn) !== JSON.stringify(v.players)) startRun(steps ? horseRun(steps, v.players) : []);
  drawn = v.players;
  const wrap = el('div');
  wrap.innerHTML = boardSvg(v, { go, avatarOf, label: (p, h) => {
    const kick = p.id === v.turn && list.find((m) => m.h === h)?.kick;
    return `Ngựa ${h + 1} màu ${COLOR_NAME[p.color]}${kick ? `, đá được ngựa ${COLOR_NAME[v.players[kick.pi].color]}` : ''}`;
  } });
  const svg = wrap.firstElementChild;
  playRun(svg);
  if (!go.length) return svg;
  const move = (h) => send({ type: 'move', horse: h });
  const { color, horses } = v.players.find((p) => p.id === v.turn);
  // Ô trên điện thoại chỉ ~24px nên không bắt chạm trúng hẳn con ngựa: lấy con đi được có chỗ đứng hoặc ô sẽ tới gần chỗ chạm nhất, trong vòng 1,3 ô.
  svg.addEventListener('click', (e) => {
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const [best] = list.flatMap(({ h, to }) => [horses[h], to].map((pos) => { const [hx, hy] = center(color, pos, h); return { h, d: Math.hypot(hx - x, hy - y) }; })).sort((a, b) => a.d - b.d);
    if (best.d < 1.3 * S) move(best.h);
  });
  svg.addEventListener('keydown', (e) => {
    const h = e.target.dataset?.h;
    if (h != null && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); move(Number(h)); }
  });
  return svg;
}

function renderTable(v, { me, nameOf, avatarOf, send, pending, rerender, endPanel }) {
  const myTurn = v.turn === me && !v.winner;
  if (v.rolls !== rolls) { // lần đầu mở bàn (rolls = null) hoặc ván mới (đếm lại từ 0) thì không lăn
    if (rolls !== null && v.rolls && !document.hidden && !calm()) rolledAt = performance.now();
    rolls = v.rolls;
  }
  const spun = performance.now() - rolledAt, rolling = spun < ROLL_MS;
  clearTimeout(tick);
  if (rolling) tick = setTimeout(rerender, Math.min(90, ROLL_MS - spun + 5)); // đổi mặt xúc xắc trong lúc lăn, lần cuối ra số thật

  const plist = el('div', { class: 'plist' }, v.players.map((p) => el('span', {
    class: `p${p.color}${v.turn === p.id ? ' turn' : ''}`,
  }, `${p.id === me ? 'Bạn' : nameOf(p.id)} · ${p.horses.filter((x) => x > DOOR).length}/4`)));

  const go = myTurn && !pending && !rolling ? v.movable : [], list = moves(v, go);
  const prey = [...new Set(list.filter((m) => m.kick).map((m) => nameOf(v.players[m.kick.pi].id)))];
  const by = v.lastRoll && (v.lastRoll.by === me ? 'Bạn' : nameOf(v.lastRoll.by));
  let statusText;
  if (rolling) statusText = `${by} đang gieo…`;
  else if (!myTurn) statusText = `Đang chờ ${nameOf(v.turn)}…`;
  else if (v.roll === null) statusText = 'Tới lượt bạn! Gieo xúc xắc đi.';
  else statusText = `Bạn ra ${v.roll} – chọn ngựa đang nhấp nháy.${prey.length ? ` Đá được ngựa của ${prey.join(', ')}!` : ''}`;

  const die = el('span', { class: 'die' + (rolling ? ' rolling' : ''), style: rolling ? `animation-delay:${-spun}ms` : null });
  die.innerHTML = dieImg(rolling ? 1 + Math.floor(Math.random() * 6) : v.lastRoll?.value || 6);
  const info = el('div', { class: 'info' }, die,
    el('span', { class: 'said' + (v.lastRoll ? '' : ' muted') }, !v.lastRoll ? 'Chưa ai gieo' : rolling ? '' : `${by} ra ${v.lastRoll.value}`),
    el('button', { class: 'btn btn-primary', disabled: !myTurn || v.roll !== null || pending || rolling, onclick: () => send({ type: 'roll' }) }, 'Gieo 🎲'));

  return [plist, board(v, go, list, avatarOf, send),
    ...(endPanel ? [endPanel] : [el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, statusText), info])];
}

const RULES = [
  ['Mục tiêu', 'Ai đưa đủ 4 ngựa vào chuồng trước thì thắng.'],
  ['Xuất chuồng', 'Ra 6 mới được xuất ngựa ra ô ★ của mình.'],
  ['Ra 6', 'Đi xong được gieo thêm, kể cả khi không có ngựa nào đi được.'],
  ['Cản và đá', 'Không được nhảy qua ngựa khác. Dừng đúng ô có ngựa đối thủ thì đá nó về chuồng; ô có ngựa mình thì không đi được.'],
  ['Cửa chuồng', 'Phải gieo đúng số để dừng ở cửa chuồng (ô tô màu nhạt ở đầu cánh của mình).'],
  ['Leo chuồng', 'Từ cửa chuồng, ra số nào thì vào bậc đó, các bậc phía trước phải trống. Đã ở trong chuồng thì ra 1, hoặc ra đúng số của bậc kế tiếp, để lên 1 bậc.'],
];

runTable({
  rules: RULES,
  gameCode: 'N', minPlayers: 2, maxPlayers: 4,
  engine: { start, apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip },
  renderTable,
  soundOf: (p, v) => {
    if (v.rolls && v.rolls !== p.rolls) return 'dice';
    const s = horseSteps(p.players, v.players);
    return s && (s.kick ? 'kick' : 'gallop');
  },
  bot: botAction,
  resultOf: () => ({ reason: 'đưa đủ 4 ngựa vào chuồng' }),
});
