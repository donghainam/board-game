import { cardMaker, rulesPanel } from '../shared/cardui.js';
import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { deckPile, dealFx } from '../shared/deal.js'; // chồng bài giữa bàn + hiệu ứng chia / bốc bài
import { handRows } from '../shared/endview.js'; // hết ván: khung lộ bài mọi người
import { roundTable, seatPos, sideLayout, fitTable, fanHand, logOverlay, seatFace } from '../shared/roundtable.js';
import { handOrder, dragAttrs, sortButton } from '../shared/handsort.js'; // kéo thả và nút Xếp bài trên tay
import { startRun, playRun } from '../shared/motion.js'; // lá được chuyển trượt sang chỗ mới
import { newGame, applyAction, forceSkip, viewFor, arrange, points, RANKS, SUITS } from './engine.js';
import { botAction } from './bot.js';

const REASON = { u: 'Ù!', 'u-khan': 'Ù khan (không có cạ nào)', diem: 'ít điểm rác nhất' };
const PLACE = ['Nhất', 'Nhì', 'Ba', 'Bét'];

let sel = null; // chạm lá để chọn (lá rút lên), bấm Đánh mới đánh
let slid = null; // lần chuyển lá đã cho trượt rồi: vẽ lại không trượt nữa

const lb = (c) => RANKS[c >> 2] + SUITS[c & 3];
const pc = cardMaker(RANKS, (attrs) => (attrs.onclick ? 'button' : 'span'));

const RULES = [
  ['Chia bài', 'Mỗi người 9 lá, người đi trước 10 lá và đánh luôn.'],
  ['Lượt', 'Ăn lá người trước vừa đánh (nếu ghép thành phỏm với 2 lá trên tay) hoặc bốc 1 lá, rồi đánh 1 lá.'],
  ['Phỏm', '3+ lá cùng số, hoặc 3+ lá liên tiếp cùng chất. A nhỏ nhất (không có Q-K-A).'],
  ['Lá đã ăn', 'Nằm ngửa ở chỗ người ăn, 2 lá phỏm úp lên trên; trên tay có viền vàng. Không được đánh, phải nằm trong phỏm; 2 lá ăn không chung 1 phỏm.'],
  ['Chuyển lá', 'Lá bị ăn thì hàng lá đó hụt 1 lá: người đi đầu vòng chuyển lá mình vừa đánh gần nhất sang bù, người kế tiếp thành người đi đầu vòng. Lá bị ăn là của chính người đi đầu vòng thì không ai phải bù.'],
  ['Hạ', 'Đánh đủ 4 lá (không tính lá đã bị ăn, đã chuyển đi), máy tự hạ phỏm (cách ít điểm rác nhất) và gửi lá rác vào phỏm người hạ trước. Ván dừng khi hàng nào cũng đủ 4 lá.'],
  ['Đánh thêm', 'Đã hạ mà hàng lá tụt về 3 lá thì được đánh thêm 1 lượt: ăn hoặc bốc, đánh 1 lá, hạ và gửi thêm.'],
  ['Điểm', 'A = 1 … K = 13. Ít điểm rác nhất thắng; bằng điểm thì ai hạ trước hơn. Không có phỏm: Móm, xếp cuối.'],
  ['Ù', 'Bốc / ăn xong mà 9 lá (trừ 1 lá) đều thành phỏm: thắng ngay. Ăn lá thứ 3 rồi ù thì người bị ăn lá đó đền. Ù ở lượt đánh thêm (kể cả ù tròn: hết sạch lá, không còn lá để đánh) thì người ăn lá làm mình được đánh thêm đền.'],
  ['Ù khan', 'Chia ra không có cạ nào (2 lá cùng số, hoặc cùng chất cách 1–2 số): thắng ngay.'],
];

function renderTable(v, { me, fresh, nameOf, avatarOf, online, send, pending, rerender, endPanel }) {
  if (fresh || !v.me.hand.includes(sel)) sel = null;
  const myTurn = v.turn === me;
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const info = Object.fromEntries(v.seats.map((x) => [x.id, x]));
  const eatenUp = (x) => x.eaten.filter((c) => !x.melds?.flat().includes(c)); // lá đã ăn chưa hạ
  const again = (x) => x.melds && x.discards.length < 4 && !v.winner; // đã hạ, được đánh thêm 1 lượt
  dealFx({ order: v.order, me, counts: Object.fromEntries(v.seats.map((x) => [x.id, (x.count || x.dead?.length || 0) - eatenUp(x).length])) /* lá ăn nằm sẵn ở chỗ người ăn, không bay; đã hạ thì đếm lá rác, kẻo cầm lại để đánh thêm cũng bay */, deck: v.deckCount, logs: v.logs });

  // Bài trên bàn ở chỗ mỗi người (ANam chốt): phỏm đã hạ lật ngửa, hoặc lá đã ăn bị 2 lá phỏm úp lên (chỉ để nhìn, lá vẫn trên tay,
  // không theo số lá thật của phỏm kẻo lộ bài); rồi tới các lá người ngồi trước đánh xuống.
  const n = v.order.length;
  const spot = (id) => {
    const x = info[id], i = v.order.indexOf(id), seatNo = (i - v.order.indexOf(me) + n) % n;
    const [left, top] = seatPos(seatNo, n);
    const side = Math.abs(left - 50) < 1 ? (top > 50 ? 'up' : 'down') : left < 50 ? 'right' : 'left'; // phía quay vào giữa bàn
    const open = (c) => pc(c, { class: 'pc' + ((c & 3) >= 2 ? ' red' : '') + (x.eaten.includes(c) ? ' eat' : '') + (v.last?.card === c ? ' last' : '') + (v.moved?.card === c ? ' moved' : ''), 'data-m': c });
    const groups = [...(x.melds || []).map((m) => m.map(open)),
      ...eatenUp(x).map((c) => [open(c), ...[1, 2].map(() => el('span', { class: 'pc back', 'aria-label': 'lá úp' }))])];
    const thrown = info[v.order[(i - 1 + n) % n]].discards.map(open);
    return el('div', { class: 'spot ' + side }, groups.map((g) => el('span', { class: 'grp' }, g)), thrown.length ? el('span', { class: 'thrown' }, thrown) : null);
  };
  const seat = (id) => {
    const x = info[id];
    const st = again(x) ? 'đánh thêm' : x.melds ? (x.mom ? 'Móm' : `hạ · ${points(x.dead)} điểm`) : `vòng ${Math.min(4, x.turns + 1)}/4`;
    return [
      seatFace(avatarOf(id), v.order.indexOf(id), el('span', { class: 'rt-cnt' }, `🂠${x.count}`), x.eaten.length ? el('span', { class: 'rt-flag' }, '⭐'.repeat(x.eaten.length)) : null),
      el('div', { class: 'rt-nm' }, el('span', { class: 'dot' + (online(id) ? ' on' : '') }), ' ', who(id)),
      el('div', { class: 'rt-sub' }, st),
      spot(id),
    ];
  };
  const seatAttrs = (id) => ({ cls: v.turn === id ? 'turn' : '' });
  const center = [
    deckPile(v.deckCount),
    el('div', { class: 'msg' }, v.last ? `${who(v.last.by)} đánh ${lb(v.last.card)} · Nọc: ${v.deckCount}`
      : v.moved ? `${who(v.moved.from)} bù ${lb(v.moved.card)}` /* câu ngắn: vòng cuối hai bên chật bài */ : `Nọc: ${v.deckCount}`),
  ];

  const status = el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' },
    !myTurn ? `Đang chờ ${nameOf(v.turn)}…` : v.phase === 'draw' ? (v.canEat ? 'Ăn lá vừa đánh hoặc bốc.' : 'Bốc 1 lá.') : 'Chọn 1 lá để đánh.');

  const eaten = v.me.eaten;
  // Phỏm đã thành (cách xếp ít điểm rác nhất): viền xanh, và hở ra ở chỗ đổi nhóm để các phỏm nằm gọn từng cụm (ANam chốt).
  const meldOf = new Map((arrange(v.me.hand, eaten)?.melds || []).flatMap((m, k) => m.map((c) => [c, k])));
  const shown = handOrder(v.me.hand, fresh);
  // Chỉ hở ra khi mỗi phỏm đang nằm liền một cụm (vd vừa bấm Xếp theo phỏm); xếp theo số thì phỏm rải rác, hở sẽ lộn xộn.
  const grouped = shown.every((c, i) => !meldOf.has(c) || i === 0 || meldOf.get(shown[i - 1]) === meldOf.get(c) || shown.slice(0, i).every((d) => meldOf.get(d) !== meldOf.get(c)));
  const gap = (c, i) => grouped && i > 0 && (meldOf.has(c) || meldOf.has(shown[i - 1])) && meldOf.get(c) !== meldOf.get(shown[i - 1]);
  const hand = fanHand(shown.map((c, i) => pc(c, { ...dragAttrs(c, rerender),
    class: 'pc' + ((c & 3) >= 2 ? ' red' : '') + (sel === c ? ' sel' : '') + (meldOf.has(c) ? ' meld' : '') + (gap(c, i) ? ' gapl' : '') + (eaten.includes(c) ? ' eat' : ''),
    'aria-pressed': String(sel === c), 'aria-label': lb(c) + (eaten.includes(c) ? ' (đã ăn)' : ''),
    onclick: () => { sel = sel === c ? null : c; rerender(); },
  })), 46);

  // Cùng luật với engine.discardError: không đánh lá đã ăn, không làm vỡ phỏm chứa lá đã ăn.
  const why = sel === null ? null : eaten.includes(sel) ? 'Không được đánh lá đã ăn.'
    : !arrange(v.me.hand.filter((x) => x !== sel), eaten) ? 'Đánh lá này thì vỡ phỏm chứa lá đã ăn.' : null;
  const hint = myTurn && v.phase === 'discard' && why ? why
    : myTurn && again(info[me]) ? 'Hàng lá của bạn tụt về 3 lá: được đánh thêm 1 lượt, xong máy hạ và gửi thêm.'
    : myTurn && v.phase === 'discard' && v.lastTurn ? 'Lá đánh thứ 4: đánh xong máy tự hạ phỏm và gửi bài.' : null;
  const actions = el('div', { class: 'actions' }, v.phase === 'draw' && myTurn
    ? [el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'draw' }) }, 'Bốc'),
      v.last ? el('button', { class: 'btn btn-primary', disabled: !v.canEat || pending, onclick: () => send({ type: 'eat' }) }, `Ăn ${lb(v.last.card)}`) : null]
    : [el('button', { class: 'btn btn-primary', disabled: !myTurn || v.phase !== 'discard' || sel === null || !!why || pending,
      onclick: () => { const card = sel; sel = null; send({ type: 'discard', card }); } }, 'Đánh')]);

  const laid = v.seats.filter((x) => x.melds);
  const right = { icon: '🂡', title: 'Đã hạ', body: laid.length ? laid.map((x) => el('div', { class: 'chr' }, el('b', {}, `${who(x.id)} · ${x.mom ? 'Móm' : ''} ${points(x.dead)} điểm`),
    el('small', {}, [...x.melds.map((m) => '[' + m.map(lb).join(' ') + ']'), x.dead.length ? 'rác: ' + x.dead.map(lb).join(' ') : ''].join(' ')))) : [el('p', { class: 'muted' }, 'Chưa ai hạ.')] };
  const left = rulesPanel(RULES);
  const table = roundTable({ order: v.order, me, seat, seatAttrs, center });
  // Lá được chuyển trượt từ chỗ cũ (đo trên bàn đang hiện) sang chỗ mới (đo khi bàn vừa vẽ đã nằm trong trang).
  const key = v.moved && Object.values(v.moved).join(), at = (root) => root.querySelector(`.spot [data-m="${v.moved.card}"]`)?.getBoundingClientRect();
  const old = key && key !== slid ? at(document) : null;
  slid = key;
  queueMicrotask(() => {
    const now = old && at(table);
    if (now) startRun([{ id: v.moved.card, ms: 700, frames: [{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, { transform: 'none' }] }]);
    playRun(table);
  });
  return [sideLayout({ left, right, main: [fitTable({ table, over: [logOverlay(v.logs, v.order, who, rerender)],
    ctrl: endPanel ? [endPanel] : [el('div', { class: 'row', style: 'justify-content:center;flex-wrap:nowrap' }, status, sortButton(v.me.hand, rerender, { groups: (h) => arrange(h, v.me.eaten)?.melds || [], kinds: ['bo', 'so', 'chat'], names: { bo: 'phỏm' } })), hand, hint && el('small', { class: 'muted', style: 'text-align:center' }, hint), actions].filter(Boolean) })] })];
}

runTable({
  gameCode: 'F', minPlayers: 2, maxPlayers: 4,
  engine: {
    start: (ids, { lastWinner }) => newGame(ids, { leader: lastWinner }),
    apply: applyAction, viewFor, forceSkip,
  },
  renderTable,
  reveal: (v, nameOf) => handRows(v.seats.map((x) => {
    const p = (v.left || []).find((y) => y.id === x.id);
    const a = x.melds ? { melds: x.melds, dead: x.dead } : arrange(p?.hand || [], p?.eaten || []) || { melds: [], dead: p?.hand || [] };
    const note = x.id === v.winner ? (v.endReason === 'diem' ? `thắng · ${points(a.dead)} điểm` : REASON[v.endReason]) : x.mom ? 'Móm' : `${points(a.dead)} điểm`;
    return { name: nameOf(x.id), note, groups: a.melds.map((m) => m.map((c) => pc(c))), cards: a.dead.map((c) => pc(c)) };
  })),
  bot: botAction,
  resultOf: (v, nameOf) => ({
    reason: REASON[v.endReason] || '',
    lines: [
      ...(v.ranking || []).map((r, i) => `${i === v.ranking.length - 1 && i ? 'Bét' : PLACE[i]}: ${nameOf(r.id)} · ${r.mom ? 'Móm' : r.points + ' điểm'}`),
      v.den ? `${nameOf(v.den)} đền` : null,
    ].filter(Boolean),
  }),
});
