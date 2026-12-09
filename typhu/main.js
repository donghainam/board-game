import { el, toast } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { BOARD, RENT, BEACH_RENT, JAIL_FINE, start, apply, viewFor, forceSkip, nextTimer, onTimer, rentOf, buildCost, squareValue } from './engine.js';
import { botAction } from './bot.js';

const ICON = { tax: '💸' };
// Hình đứng trên ô (Xuất phát có biển hiệu riêng).
const STAND_ART = { jail: '🌴', festival: '🎪', travel: '✈️', beach: '⛱️' };
// Nhà isometric 3D vẽ bằng SVG, nằm trên ô theo đúng góc nghiêng của bàn (xoay 45°, nghiêng ~55° ≈ isometric).
// Toạ độ ô: u, v ∈ [-1, 1] (tâm ô = 0,0), h = độ cao. Tường be (không trùng màu kem của ô), mái / thân Khách sạn tô màu chủ (--own).
// Chuỗi SVG chỉ ghép từ số và màu cố định, không chứa dữ liệu người chơi.
const iso = (u, v, h) => `${((u - v) * 25).toFixed(1)},${((u + v) * 14.5 - h).toFixed(1)}`;
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map((p) => iso(...p)).join(' ')}" fill="${fill}" ${extra} stroke="#3f2f1f" stroke-width="1" stroke-linejoin="round"/>`;
// Mặt nhìn thấy của khối hộp: mặt trên, mặt v = v1 (trái, sáng), mặt u = u1 (phải, tối).
function box(u0, v0, u1, v1, h0, h1, left, right, top) {
  return poly([[u0, v1, h0], [u1, v1, h0], [u1, v1, h1], [u0, v1, h1]], left)
    + poly([[u1, v1, h0], [u1, v0, h0], [u1, v0, h1], [u1, v1, h1]], right)
    + (top ? poly([[u0, v0, h1], [u1, v0, h1], [u1, v1, h1], [u0, v1, h1]], top) : '');
}
// Nhà mái dốc, tâm (cu, cv), nửa cạnh r.
function house(cu, cv, r) {
  const [u0, u1, v0, v1, w, t] = [cu - r, cu + r, cv - r, cv + r, 44 * r, 70 * r];
  const vm = cv;
  const door = poly([[cu - r * .25, v1, 0], [cu + r * .25, v1, 0], [cu + r * .25, v1, w * .6], [cu - r * .25, v1, w * .6]], 'var(--own)');
  const win = poly([[u1, cv + r * .45, w * .35], [u1, cv - r * .1, w * .35], [u1, cv - r * .1, w * .75], [u1, cv + r * .45, w * .75]], '#8ec5e8');
  return box(u0, v0, u1, v1, 0, w, '#f2d9a6', '#c4a36f') + door + win
    + poly([[u0, v0, w], [u1, v0, w], [u1, vm, t], [u0, vm, t]], 'var(--own)') + poly([[u0, v0, w], [u1, v0, w], [u1, vm, t], [u0, vm, t]], '#000', 'fill-opacity=".25"') // mái sau (tối)
    + poly([[u0, v1, w], [u1, v1, w], [u1, vm, t], [u0, vm, t]], 'var(--own)') // mái trước
    + poly([[u1, v1, w], [u1, v0, w], [u1, vm, t]], '#c4a36f'); // đầu hồi
}
function hotel() {
  const [a, b, H] = [-.62, .62, 74];
  let s = box(a, a, b, b, 0, H, 'var(--own)', 'var(--own)', '#fbf7f0') + poly([[b, b, 0], [b, a, 0], [b, a, H], [b, b, H]], '#000', 'fill-opacity=".22"');
  for (let f = 0; f < 4; f++) {
    const h = 12 + f * 15;
    for (const x of [-.4, 0, .4]) {
      s += poly([[x - .12, b, h], [x + .12, b, h], [x + .12, b, h + 8], [x - .12, b, h + 8]], '#fbf7f0'); // cửa sổ mặt trái
      s += poly([[b, -x + .12, h], [b, -x - .12, h], [b, -x - .12, h + 8], [b, -x + .12, h + 8]], '#d9e9f5'); // mặt phải
    }
  }
  return s + box(-.25, -.25, .25, .25, H, H + 10, '#fbf7f0', '#ddd0b8', 'var(--own)'); // tầng mái
}
// Vị trí các căn theo cấp: 1 căn to ở giữa; 2–4 căn xếp 2×2, vẽ từ sau ra trước.
const SPOTS = [[], [[0, 0, .6]], [[-.45, .45, .4], [.45, -.45, .4]], [[-.48, -.48, .36], [-.48, .48, .36], [.48, -.48, .36]],
  [[-.48, -.48, .36], [-.48, .48, .36], [.48, -.48, .36], [.48, .48, .36]]];
function building(level) {
  const body = level === 5 ? hotel() : SPOTS[level].map(([u, v, r]) => house(u, v, r)).join('');
  const e = el('span', { class: `bld lv${level}` });
  e.innerHTML = `<svg viewBox="-52 -122 104 154">${body}</svg>`; // tâm ô ở (0,0); phần dưới 32 đơn vị để mép ô không bị cắt
  return e;
}
// Quân cờ chibi: đầu to thân nhỏ, áo màu người chơi (--c), mỗi ghế một kiểu tóc / mũ để không cần nhìn màu cũng nhận ra.
// Chuỗi SVG cố định, không chứa dữ liệu người chơi.
const INK = 'stroke="#3f2f1f" stroke-width="1.3"';
const CHIBI_BODY = '<ellipse cx="0" cy="96" rx="22" ry="5" fill="#000" fill-opacity=".18"/>'
  + '<rect x="-9" y="74" width="7" height="20" rx="3" fill="#3b3b4f"/><rect x="2" y="74" width="7" height="20" rx="3" fill="#3b3b4f"/>'
  + `<path d="M-18 78Q-18 52 0 52Q18 52 18 78Z" fill="var(--c)" ${INK}/>`
  + `<circle cx="-19" cy="68" r="5" fill="#ffd8b5" ${INK}/><circle cx="19" cy="68" r="5" fill="#ffd8b5" ${INK}/>`
  + `<circle cx="0" cy="28" r="27" fill="#ffd8b5" ${INK}/>`
  + '<ellipse cx="-9" cy="32" rx="3" ry="4" fill="#2b2118"/><ellipse cx="9" cy="32" rx="3" ry="4" fill="#2b2118"/>'
  + '<circle cx="-8" cy="30.5" r="1.1" fill="#fff"/><circle cx="10" cy="30.5" r="1.1" fill="#fff"/>'
  + '<ellipse cx="-15" cy="40" rx="4" ry="2.4" fill="#ff8fa3" fill-opacity=".7"/><ellipse cx="15" cy="40" rx="4" ry="2.4" fill="#ff8fa3" fill-opacity=".7"/>'
  + '<path d="M-4 42Q0 46 4 42" fill="none" stroke="#3f2f1f" stroke-width="1.5" stroke-linecap="round"/>';
const CHIBI_HAIR = [
  `<path d="M-27 26Q-26-2 0-2Q26-2 27 26Q18 12 6 14Q-4 6-14 16Q-22 14-27 26Z" fill="#4a2c1a" ${INK}/>`, // tóc ngắn
  `<path d="M-28 22Q-26-4 0-4Q26-4 28 22Z" fill="var(--c)" ${INK}/><path d="M-6 18H34Q34 24-6 24Z" fill="var(--c)" ${INK}/>`, // mũ lưỡi trai
  `<path d="M-27 30Q-30-4 0-3Q30-4 27 30Q24 14 20 12Q0 18-20 12Q-24 14-27 30Z" fill="#e8b84a" ${INK}/><circle cx="-26" cy="8" r="7" fill="#e8b84a" ${INK}/><circle cx="26" cy="8" r="7" fill="#e8b84a" ${INK}/>`, // búi hai bên
  `<path d="M-27 24Q-24-2 0-2Q24-2 27 24Q14 8 0 10Q-14 8-27 24Z" fill="#222" ${INK}/><path d="M-36 8Q0-2 36 8L0-14Z" fill="#f4e2b0" ${INK}/>`, // nón lá
  `<path d="M-28 46Q-34-4 0-3Q34-4 28 46Q26 20 18 12Q0 4-18 12Q-26 20-28 46Z" fill="#b5462e" ${INK}/><circle cx="14" cy="-2" r="5" fill="#ffd43b" stroke="#3f2f1f"/>`, // tóc dài, kẹp
  `<path d="M-27 26Q-26-2 0-2Q26-2 27 26Q16 6-2 8Q-20 6-27 26Z" fill="#6b6b6b" ${INK}/><rect x="-18" y="26" width="14" height="10" rx="4" fill="none" stroke="#3f2f1f" stroke-width="1.6"/><rect x="4" y="26" width="14" height="10" rx="4" fill="none" stroke="#3f2f1f" stroke-width="1.6"/><path d="M-4 30H4" stroke="#3f2f1f" stroke-width="1.6"/>`, // kính cận
];
function chibi(seat, color, now) {
  const e = el('span', { class: 'pawn' + (now ? ' now' : ''), style: `--c:${color}` });
  e.innerHTML = `<svg viewBox="-38 -16 76 118">${CHIBI_BODY}${CHIBI_HAIR[seat % CHIBI_HAIR.length]}</svg>`;
  return e;
}
const fmt = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M$` : `${+(n / 1000).toFixed(1)}K$`);
const money = (n) => `${n.toLocaleString('vi-VN')}$`;
const shortName = (b) => b.name.replace('Biển ', '').replace('TP. Hồ Chí Minh', 'TP.HCM');
const LEVEL_NAME = ['', '1 nhà', '2 nhà', '3 nhà', '4 nhà', 'Khách sạn'];
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const ROLL_MS = 800, SPIN_MS = 1200;

// Vị trí ô trên lưới 9×9: 0 ở góc dưới phải; bàn xoay 45° nên ô 0 nằm dưới cùng, Đảo hoang bên trái, Sân bay bên phải.
// Toạ độ tâm ô (r, c) trên sân khấu, đơn vị cqw, tính từ tâm bàn — khớp phép biến đổi của .board3d trong index.html
// (rộng 66cqw, padding .4, gap .3, rotateZ(45°) rồi rotateX(55°)). Lớp nhà / quân cờ vẽ phẳng tại đây, không dựa vào
// trình duyệt tự xếp chiều sâu 3D (mỗi máy xếp một kiểu, có máy giấu nhà ra sau mặt bàn).
const CELL = (66 - 0.8 - 8 * 0.3) / 9;
const off = (k) => 0.4 + k * (CELL + 0.3) + CELL / 2 - 33;
function screenOf(r, c) {
  const x = off(c), y = off(r);
  return [(x - y) * Math.SQRT1_2, (x + y) * Math.SQRT1_2 * Math.cos((55 * Math.PI) / 180)];
}

function cellOf(i) {
  if (i <= 8) return [8, 8 - i];
  if (i <= 16) return [16 - i, 0];
  if (i <= 24) return [0, i - 16];
  return [i - 24, 8];
}

const die = (n, rolling, delay) => el('div', { class: 'die' + (rolling ? ' rolling' : ''), style: rolling ? `animation-delay:${delay}ms` : null, 'aria-label': `Xúc xắc ${n}` },
  [...Array(9).keys()].map((k) => el('i', { class: PIPS[n].includes(k) ? 'pip' : '' })));

let selected = null, logOpen = false;
let hostNow = () => Date.now();
// Hiệu ứng: xúc xắc lăn khi có lần gieo mới, sau đó vòng quay Cơ hội nếu có lá mới. Vẽ lại giữa chừng thì chạy tiếp (delay âm).
let seenRolls = null, rollAt = 0, seenEvent = null, spinAt = 0, seenNotice = null;
setInterval(() => {
  const e = document.getElementById('clock');
  if (e) {
    const left = Math.max(0, Number(e.dataset.end) - hostNow());
    e.textContent = `⏱ ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
  }
  // Đang lăn: đổi mặt ngẫu nhiên cho có cảm giác xúc xắc quay.
  document.querySelectorAll('.die.rolling').forEach((d) => d.replaceChildren(...die(1 + Math.floor(Math.random() * 6)).children));
}, 90);

function renderTable(v, api) {
  const { me, nameOf, send, pending, rerender } = api;
  hostNow = api.hostNow;
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const color = (id) => `var(--p${v.players.findIndex((p) => p.id === id)})`;
  const myTurn = v.turn === me;
  const meP = v.players.find((p) => p.id === me);
  const can = myTurn && !pending;

  const now = Date.now();
  if (seenRolls !== null && v.rolls !== seenRolls && v.dice) { rollAt = now; setTimeout(rerender, ROLL_MS); }
  seenRolls = v.rolls;
  const evN = v.lastEvent?.n ?? 0;
  if (seenEvent !== null && evN !== seenEvent) { spinAt = Math.max(now, rollAt + ROLL_MS); setTimeout(rerender, spinAt + SPIN_MS - now); }
  seenEvent = evN;
  // Thông báo khi tự qua lượt: chỉ người vừa đi thấy, hiện sau khi xúc xắc / vòng quay chạy xong.
  const nt = v.notice;
  if (seenNotice !== null && nt && nt.n !== seenNotice && nt.to === me) setTimeout(() => toast(nt.text), Math.max(rollAt + ROLL_MS, spinAt + SPIN_MS) - now);
  seenNotice = nt?.n ?? 0;
  const rolling = now < rollAt + ROLL_MS;
  const spinning = !rolling && now < spinAt + SPIN_MS;

  // ----- Bàn cờ nghiêng: lớp ô phẳng (bấm được) + lớp nhà/quân/cờ đứng (chỉ để nhìn) -----
  const tiles = [], standing = [];
  BOARD.forEach((b, i) => {
    const [r, c] = cellOf(i);
    const at = `grid-row:${r + 1};grid-column:${c + 1}`;
    const o = v.own[i];
    const corner = i % 8 === 0;
    const side = 1 + Math.floor(i / 8); // 1..4; cạnh 2 và 4 xoay chữ dọc theo cạnh bàn
    const hot = v.hot?.includes(i);
    tiles.push(el('button', {
      class: `sq ${corner ? `corner k-${b.t}` : `s${side}`}${b.t === 'beach' ? ' beach' : ''}${o?.mort ? ' mort' : ''}${hot ? ' hot' : ''}${selected === i ? ' sel' : ''}`,
      style: at + (o ? `;--own:${color(o.owner)}` : ''), 'aria-label': b.name + (hot ? ', tiền thuê ×1.5' : '') + (o ? `, chủ ${who(o.owner)}` : ''),
      onclick: () => { selected = selected === i ? null : i; rerender(); },
    },
    b.t === 'land' ? el('span', { class: `bar g${b.g}` }) : null,
    el('span', { class: 'in' },
      b.t === 'event' ? el('span', { class: 'wheel' }) : ICON[b.t] ? el('span', { class: 'ic' }, ICON[b.t]) : null,
      b.t === 'start' ? null : el('span', { class: 'nm' }, shortName(b)),
      o && !o.mort ? el('span', { class: 'rent' }, fmt(rentOf(v, i))) : null)));
    const toks = v.players.filter((p) => !p.out && p.pos === i);
    const bld = o?.level ? building(o.level) : null;
    const art = STAND_ART[b.t];
    if (bld || toks.length || v.festival === i || hot || art || b.t === 'start') {
      const [sx, sy] = screenOf(r, c);
      standing.push([r + c, el('div', { class: 'stand', style: `--x:${sx.toFixed(2)};--y:${sy.toFixed(2)}` + (o ? `;--own:${color(o.owner)}` : ''), 'aria-hidden': 'true' }, bld, el('div', { class: 'up' },
        b.t === 'start' ? el('span', { class: 'sign' }, '🏁 XUẤT PHÁT 🏁') : null,
        art ? el('span', { class: 'art' + (b.t === 'beach' ? ' small' : '') }, art) : null,
        hot ? el('span', { class: 'banners' }, el('i'), el('i')) : null,
        v.festival === i ? el('span', { class: 'flag' }, '🎉') : null,
        toks.length ? el('span', { class: 'toks' }, toks.map((p) => chibi(v.players.indexOf(p), color(p.id), p.id === v.turn))) : null))]);
    }
  });
  const board = el('div', { class: 'board3d' }, tiles, el('div', { class: 'field' }));
  // Vẽ từ xa tới gần (r + c tăng dần) để nhà phía trước che nhà phía sau.
  const standLayer = el('div', { class: 'standing' }, standing.sort((a, b) => a[0] - b[0]).map(([, e]) => e));

  // ----- Thẻ người chơi ở 4 góc -----
  const cards = v.players.map((p, k) => el('div', { class: `pcard c${k}${p.id === v.turn ? ' turn' : ''}${p.out ? ' out' : ''}`, style: `--c:${color(p.id)}` },
    el('span', { class: 'ava' }, (nameOf(p.id) || '?').trim().charAt(0).toUpperCase()),
    el('span', { class: 'pinfo' }, el('b', {}, who(p.id), p.jail ? ' 🏝️' : '', p.fly ? ' ✈️' : '', p.jailCard ? ' 🛟' : ''), el('span', {}, money(p.cash)))));

  // ----- Nhật ký: nút giữa cạnh trên, bấm xổ xuống (giống Loạn Đả) -----
  const lines = v.log.map((t) => v.players.reduce((x, p) => x.split(p.id).join(who(p.id)), t));
  const logBox = el('div', { class: 'logbox' + (logOpen ? ' open' : '') },
    el('button', { class: 'log-btn', 'aria-expanded': String(logOpen), onclick: () => { logOpen = !logOpen; rerender(); } }, `📜 Nhật ký ${logOpen ? '▴' : '▾'}`),
    logOpen ? el('ul', {}, lines.length ? lines.map((t) => el('li', {}, t)) : el('li', { class: 'muted' }, 'Chưa có gì.')) : null);

  const center = el('div', { class: 'center' },
    spinning
      ? el('div', { class: 'spinner', 'aria-label': 'Đang quay Cơ hội' }, el('span', { class: 'wheel big', style: `animation-delay:${spinAt - now}ms` }), el('span', { class: 'pointer' }))
      : el('div', { class: 'dice' }, v.dice ? v.dice.map((d) => die(d, rolling, rollAt - now)) : [die(6), die(6)]),
    v.dice && !rolling && !spinning ? el('span', { class: 'who-rolled' }, `${who(v.diceBy)} gieo ${v.dice[0]}-${v.dice[1]}`) : null,
    el('b', { class: 'whose' }, myTurn ? 'Lượt của bạn' : `Lượt của ${nameOf(v.turn)}`),
    v.lastEvent && !rolling && !spinning ? el('div', { class: 'bubble' }, `🎡 ${who(v.lastEvent.by)}: ${v.lastEvent.text}`) : null);
  const stage = el('div', { class: 'stage' }, board, standLayer, cards, logBox, center);

  // ----- Hành động -----
  const actions = el('div', { class: 'actions' });
  const btn = (label, action, primary = false) => el('button', { class: 'btn' + (primary ? ' btn-primary' : ''), disabled: !can, onclick: () => send(action) }, label);
  let status = myTurn ? '' : `Đang chờ ${nameOf(v.turn)}…`;
  if (myTurn) {
    if (v.phase === 'roll') {
      status = meP.jail ? `Bạn đang ở Đảo hoang (lượt ${meP.jail}/3). Gieo ra đôi để rời đảo.` : v.doubles ? '🎲 Đổ đôi! Gieo tiếp.' : 'Gieo xúc xắc!';
      actions.append(btn('Gieo 🎲', { type: 'roll' }, true));
      if (meP.jail) actions.append(btn(`Thuê thuyền ${fmt(JAIL_FINE)}`, { type: 'pay-jail' }), meP.jailCard ? btn('Dùng thẻ cứu hộ', { type: 'use-card' }) : '');
    } else if (v.phase === 'festival') {
      status = '🎉 Chọn 1 ô đất của bạn để tổ chức Lễ hội (tiền thuê ×2). Chạm ô rồi bấm chọn.';
      const ok = selected !== null && v.own[selected]?.owner === me && !v.own[selected].mort;
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => send({ type: 'festival', pos: selected }) }, ok ? `Tổ chức ở ${BOARD[selected].name}` : 'Chạm 1 ô đất của bạn'),
        btn('Bỏ qua', { type: 'festival', pos: null }));
    } else if (v.phase === 'fly') {
      status = '✈️ Chạm 1 ô bất kỳ trên bàn cờ rồi bấm Bay.';
      const ok = selected !== null && selected !== meP.pos;
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => send({ type: 'fly', pos: selected }) }, ok ? `✈️ Bay tới ${BOARD[selected].name}` : 'Chạm 1 ô để chọn'));
    } else if (v.phase === 'upgrade') {
      status = '⬆️ Thẻ nâng cấp: chạm 1 ô đất của bạn rồi bấm Nâng cấp.';
      const o = selected !== null ? v.own[selected] : null;
      const ok = o?.owner === me && BOARD[selected].t === 'land' && !o.mort && o.level < (meP.laps ? 5 : 3);
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => send({ type: 'upgrade', pos: selected }) }, ok ? `⬆️ Nâng ${BOARD[selected].name} lên ${LEVEL_NAME[o.level + 1]}` : 'Chạm 1 ô đất của bạn'));
    } else if (v.phase === 'debt') {
      status = `⚠️ Bạn đang nợ ${fmt(v.debt.amount)} (đang có ${fmt(meP.cash)}). Bán nhà hoặc thế chấp để trả, hết cách mới phá sản.`;
      // Danh sách ô của mình ngay tại chỗ: bàn cờ trên điện thoại quá nhỏ để dò từng ô.
      Object.entries(v.own).filter(([, o]) => o.owner === me).forEach(([pos, o]) => {
        pos = Number(pos);
        const name = shortName(BOARD[pos]);
        if (o.level) actions.append(btn(`Bán 1 cấp ${name} (+${fmt(buildCost(pos, o.level) / 2)})`, { type: 'sell', pos }));
        else if (!o.mort) actions.append(btn(`Thế chấp ${name} (+${fmt(BOARD[pos].price / 2)})`, { type: 'mortgage', pos }));
      });
      actions.append(el('button', { class: 'btn', disabled: !can, onclick: () => confirm('Phá sản? Bạn sẽ bị loại khỏi ván.') && send({ type: 'bankrupt' }) }, '💀 Phá sản'));
    } else if (v.phase === 'act') {
      const here = BOARD[meP.pos];
      status = `Bạn đang ở ${here.name}.`;
      if (v.offer.buy !== undefined) actions.append(btn(`Mua ${shortName(BOARD[v.offer.buy])} (${fmt(BOARD[v.offer.buy].price)})`, { type: 'buy' }, true));
      if (v.offer.rebuy !== undefined) {
        const price = 2 * squareValue(v, v.offer.rebuy);
        actions.append(el('button', { class: 'btn', disabled: !can || meP.cash < price, onclick: () => send({ type: 'rebuy' }) }, `Mua lại (${fmt(price)})`));
      }
      if (v.offer.build !== undefined) {
        const pos = v.offer.build;
        const lv = v.own[pos].level;
        let cost = 0;
        for (let n = 1; lv + n <= v.offer.max; n++) {
          cost += buildCost(pos, lv + n);
          const label = lv + n === 5 ? `🏨 Khách sạn (${fmt(cost)})` : `🏠 Lên ${lv + n} nhà (${fmt(cost)})`;
          actions.append(el('button', { class: 'btn', disabled: !can || meP.cash < cost, onclick: () => send({ type: 'build', levels: n }) }, label));
        }
        if (v.offer.max === 3) actions.append(el('p', { class: 'muted', style: 'width:100%;text-align:center;margin:0' }, 'Vòng đầu chỉ được xây tối đa 3 nhà.'));
      }
      actions.append(btn(v.doubles ? 'Gieo tiếp (đổ đôi) ➜' : 'Kết thúc lượt ➜', { type: 'end' }));
    }
  }

  // ----- Chi tiết ô đang chọn -----
  let detail = null;
  if (selected !== null) {
    const b = BOARD[selected];
    const o = v.own[selected];
    const rows = [el('h3', {}, b.name)];
    if (b.price) rows.push(el('div', {}, `Giá: ${fmt(b.price)}`));
    if (b.t === 'land') rows.push(el('div', { class: 'muted' }, `Thuê: ${RENT.map((k) => fmt(b.price * k)).join(' / ')} (đất / 1–4 nhà / Khách sạn)`));
    if (b.t === 'beach') rows.push(el('div', { class: 'muted' }, `Thuê theo số bãi biển cùng chủ: ${BEACH_RENT.slice(1).map(fmt).join(' / ')}`));
    if (v.hot?.includes(selected)) rows.push(el('div', {}, '🎏 Ô tăng giá ván này: tiền thuê ×1.5'));
    if (o) {
      rows.push(el('div', {}, `Chủ: ${who(o.owner)}${o.mort ? ' · đang thế chấp' : ''}${o.level ? ` · ${LEVEL_NAME[o.level]}` : ''}`),
        o.mort ? null : el('div', {}, `Tiền thuê hiện tại: ${fmt(rentOf(v, selected))}`));
      if (o.owner === me && myTurn && !['festival', 'fly', 'upgrade'].includes(v.phase)) {
        const row = el('div', { class: 'actions' });
        if (o.level) row.append(btn(`Bán 1 cấp (+${fmt(buildCost(selected, o.level) / 2)})`, { type: 'sell', pos: selected }));
        else if (!o.mort) row.append(btn(`Thế chấp (+${fmt(b.price / 2)})`, { type: 'mortgage', pos: selected }));
        else if (v.phase !== 'debt') row.append(btn(`Chuộc (−${fmt(Math.round(b.price * 0.55))})`, { type: 'unmortgage', pos: selected }));
        rows.push(row);
      }
    } else if (b.price) rows.push(el('div', { class: 'muted' }, 'Chưa có chủ'));
    detail = el('div', { class: 'card-tile stack detail', style: 'gap:4px' }, rows);
  }

  return [
    v.endsAt ? el('div', { class: 'clock', id: 'clock', 'data-end': v.endsAt }, '⏱') : null,
    stage, el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, status), actions, detail,
  ];
}

function setupPanel(config, set) {
  const m = config?.minutes ?? 45;
  return el('div', { class: 'card-tile stack' }, el('h3', {}, 'Giới hạn thời gian (chủ bàn)'),
    el('select', { class: 'input', onchange: (e) => set({ minutes: Number(e.target.value) }) },
      [[30, '30 phút'], [45, '45 phút'], [60, '60 phút'], [0, 'Không giới hạn']].map(([v, t]) => el('option', { value: v, selected: m === v }, t))));
}

const REASON = { 'doc-quyen': 'độc quyền', 'pha-san': 'các người chơi khác đã phá sản', 'het-gio': 'hết giờ – tổng tài sản cao nhất' };

runTable({
  gameCode: 'P', minPlayers: 2, maxPlayers: 6,
  setup: { initial: { minutes: 45 }, render: setupPanel },
  engine: { start, apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip: (s) => forceSkip(s), nextTimer, onTimer },
  renderTable,
  bot: botAction,
  resultOf: (v) => ({ reason: REASON[v.winReason] || '' }),
});
