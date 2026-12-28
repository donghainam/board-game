import { el, store } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { confirmBox } from '../shared/confirm.js';
import { play } from '../shared/sound.js';
import { calm } from '../shared/motion.js';
import { fmt, rankLines } from '../shared/race.js';
import { start, apply, viewFor, forceSkip, deal, mix, fall, turnDir, link, hint, LEVELS, THU, NONE, BONUS, POINTS } from './engine.js';

// Tải trước ngay từ phòng chờ để vào ván là có hình.
const pics = THU.map(({ file }) => { const p = new Image(); p.src = new URL(`./hinh/${file}.webp?v=4`, import.meta.url).href; return p; });
const nameOfLevel = ({ name, w, h, falls }) => `${name} · ${falls.length > 1 ? falls.length + ' màn ' : ''}${w}×${h}`;

// ---------------- Bàn của máy này ----------------
const KEY = 'bg.noithu'; // { seed, stage, cells, mixes, score, until }: chỗ đang chơi dở của ván gần nhất trên máy này
const MARGIN = 0.35; // phần chừa quanh bàn, tính theo cạnh ô, khớp với .thu-board trong index.html
let cur = null; // { seed, level, falls, secs, flip, stage, w, h, W, cells, mixes, score, until }; until: lúc hết giờ của màn, theo giờ máy chủ bàn
let sel = null; // ô đang chọn
let live = false; // đang được nối
let table = null; // api của runTable ở lần vẽ gần nhất
let tiles = new Map(); // ô → nút

const board = el('div', { class: 'thu-board' });
const lines = el('div', { 'aria-hidden': 'true' }), note = el('div', { class: 'thu-note', role: 'status' }), left = el('span'), where = el('span'), points = el('span');
const fill = el('i'), secsLeft = el('b'), bar = el('div', { class: 'thu-time', role: 'timer', 'aria-label': 'Thời gian còn lại của màn' }, fill, secsLeft);
const wide = window.matchMedia('(min-aspect-ratio: 1/1)'); // màn hình ngang: Cổ điển, Siêu khó hiện bàn 16×9
// Tắt xong thì gỡ hẳn: runTable gắn lại bàn vào trang làm hiệu ứng CSS chạy lại từ đầu.
board.addEventListener('animationend', (e) => e.target.closest('.thu-line, .thu-note span')?.remove());
const remain = () => cur.cells.filter(Boolean).length;
// Bàn ngang là bàn dọc đổi hàng thành cột: luật và bàn chia giữ nguyên, chỉ chỗ vẽ và tên hướng đổi theo.
const FLIP = { 'xuống': 'phải', 'phải': 'xuống', 'lên': 'trái', 'trái': 'lên', 'giữa': 'giữa-ngang', 'giữa-ngang': 'giữa', 'tách': 'tách-ngang', 'tách-ngang': 'tách' };
const spot = (i) => { const x = i % cur.W, y = Math.floor(i / cur.W); return cur.flip ? [y, x] : [x, y]; }; // [cột, hàng] trên màn hình
const MUI = { 'xuống': '↓', 'lên': '↑', 'trái': '←', 'phải': '→', 'xuống phải': '↘', 'xuống trái': '↙', 'lên trái': '↖', 'lên phải': '↗', 'giữa': '↓↑', 'giữa-ngang': '→←', 'tách': '↑↓', 'tách-ngang': '←→' };
const TEN = { '': 'đứng yên', 'giữa': 'vào giữa', 'giữa-ngang': 'vào giữa', 'tách': 'tách ra', 'tách-ngang': 'tách ra', 'đổi': 'đổi hướng', 'đổi góc': 'đổi góc', 'xuống phải': 'dồn góc' };
function stageName() {
  const kind = cur.falls[cur.stage], d = turnDir(cur.cells, cur.W, kind);
  const seen = cur.flip ? d.split(' ').map((x) => FLIP[x] || x).reverse().join(' ') : d; // hướng nhìn thấy trên màn hình
  return `Màn ${cur.stage + 1}/${cur.falls.length}: ${TEN[kind] ? [TEN[kind], MUI[seen]].filter(Boolean).join(' ') : 'dồn ' + seen}`;
}
const say = (text) => note.replaceChildren(el('span', {}, text));

const whole = (n) => Number.isInteger(n) && n >= 0;
function restore(seed, level, startAt) {
  const fresh = deal(level, seed), { falls, secs } = LEVELS[level];
  try {
    const old = JSON.parse(store.get(KEY));
    if (old.seed === seed && old.cells.length === fresh.length && Number.isInteger(old.mixes) && whole(old.stage) && old.stage < falls.length && (!secs || (whole(old.score) && Number.isFinite(old.until)))
      && old.cells.every((c, i) => c === 0 || (fresh[i] && Number.isInteger(c) && c > 0 && c <= THU.length))) return old;
  } catch {}
  return { stage: 0, cells: fresh, mixes: 0, score: 0, until: secs && startAt + secs[0] * 1000 };
}

// Giữ nguyên bàn giữa các lần runTable vẽ lại: có tin mới thì ô đang chọn và đường nối không mất.
function open({ seed, level, startAt }) {
  const { w, h, falls, secs } = LEVELS[level], { stage, cells, mixes, score, until } = restore(seed, level, startAt);
  cur = { seed, level, falls, secs, flip: false, stage, w, h, W: w + 2, cells, mixes, score, until };
  sel = null;
  layout();
}

function layout() {
  cur.flip = !!cur.secs && wide.matches;
  const [w, h] = cur.flip ? [cur.h, cur.w] : [cur.w, cur.h];
  tiles = new Map();
  for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) { const i = cur.flip ? x * cur.W + y : y * cur.W + x; tiles.set(i, el('button', { type: 'button', onclick: () => tap(i) })); }
  board.style.cssText = `--w:${w};--h:${h}`;
  lines.replaceChildren(); note.replaceChildren();
  board.replaceChildren(el('div', { class: 'thu-grid', role: 'group', 'aria-label': 'Bàn nối thú' }, [...tiles.values()]), lines, note);
  paint();
}
wide.addEventListener('change', () => { if (cur?.secs) layout(); }); // xoay máy giữa ván

function paint() {
  for (const [i, b] of tiles) {
    const k = cur.cells[i];
    if (b.kind !== k) {
      b.kind = k;
      b.className = k ? 'thu' : 'thu gone';
      b.replaceChildren(...(k ? [el('img', { src: pics[k - 1].src, alt: THU[k - 1].name, draggable: 'false' })] : [])); // hỏng hình thì còn tên
    }
    b.setAttribute('aria-pressed', String(i === sel));
    b.disabled = !live;
  }
  left.textContent = `Còn ${remain()} con`;
  points.textContent = `${cur.score} điểm`;
  where.textContent = cur.falls.length > 1 ? stageName() : nameOfLevel(LEVELS[cur.level]);
}

function trace(path) {
  const [w, h] = cur.flip ? [cur.h, cur.w] : [cur.w, cur.h], at = (v, size) => Math.min(size + 0.5 + MARGIN / 2, Math.max(0.5 - MARGIN / 2, v)); // tâm ô x là toạ độ x
  const d = 'M' + path.map(spot).map(([x, y]) => `${at(x, w)} ${at(y, h)}`).join('L'), o = 0.5 - MARGIN;
  lines.innerHTML = `<svg class="thu-line" viewBox="${o} ${o} ${w + 2 * MARGIN} ${h + 2 * MARGIN}"><path d="${d}" stroke="#1a0806" stroke-width=".16"/><path d="${d}" stroke="#ffcf4a" stroke-width=".08"/></svg>`;
}

// Cho các con vừa dồn trượt từ ô cũ tới ô mới. from: ô → ô cũ của con đang đứng đó.
function slide(from) {
  if (calm()) return;
  for (const [i, b] of tiles) {
    const o = from[i];
    if (!o || o === i) continue;
    const [x0, y0] = spot(o), [x, y] = spot(i);
    b.animate([{ transform: `translate(${(x0 - x) * 100}%, ${(y0 - y) * 100}%)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
  }
}

const timeUp = () => !!cur.secs && remain() > 0 && table.hostNow() >= cur.until;
function showTime() {
  const ms = Math.max(0, cur.until - table.hostNow()), part = ms / (cur.secs[cur.stage] * 1000);
  fill.style.width = `${Math.min(1, part) * 100}%`;
  bar.classList.toggle('low', part < 0.2);
  secsLeft.textContent = '⏳ ' + fmt(Math.ceil(ms / 1000) * 1000);
}

function tap(i) {
  if (!live || !cur.cells[i] || timeUp()) return;
  const path = sel != null && sel !== i ? link(cur.cells, cur.W, sel, i) : null;
  if (!path) { play(sel == null || sel === i ? 'tap' : 'wrong'); sel = sel === i ? null : i; return paint(); } // không nối được: con vừa chạm thành con đang chọn
  const dir = turnDir(cur.cells, cur.W, cur.falls[cur.stage]), gone = cur.cells.with(sel, 0).with(i, 0), cells = fall(gone, cur.W, dir);
  const clear = !cells.some(Boolean), next = clear && cur.stage < cur.falls.length - 1, stuck = !clear && !hint(cells, cur.W);
  sel = null;
  if (cur.secs) {
    const now = table.hostNow();
    cur.score += POINTS;
    cur.until = Math.min(cur.until + BONUS * 1000, now + cur.secs[cur.stage] * 1000);
    if (clear) cur.score += Math.floor((cur.until - now) / 1000);
    if (next) cur.until = now + cur.secs[cur.stage + 1] * 1000;
  }
  cur.cells = next ? deal(cur.level, cur.seed, ++cur.stage) : stuck ? mix(cells, cur.W, cur.seed + ++cur.mixes, LEVELS[cur.level].tries) : cells;
  store.set(KEY, JSON.stringify({ seed: cur.seed, stage: cur.stage, cells: cur.cells, mixes: cur.mixes, score: cur.score, until: cur.until }));
  trace(path);
  play(next ? 'bell' : stuck ? 'dice' : 'coin');
  if (next) { lines.replaceChildren(); say(stageName()); } // đường nối là của bàn vừa dọn
  if (stuck) say('Hết cặp nối được, đã xáo lại!');
  paint();
  if (!clear) slide(fall(gone.map((c, o) => (c ? o : 0)), cur.W, dir)); // dồn số ô thay cho con thú thì biết con nào từ đâu tới
  if (clear && !next) table.rerender(); // xong: renderTable báo cho chủ bàn
}

// ---------------- Màn chơi ----------------
let tick = null;

function renderTable(v, api) {
  table = api;
  if (cur?.seed !== v.seed) open(v);
  const { me, nameOf, hostNow, send } = api;
  const mine = v.done.findIndex((d) => d.id === me);
  const playing = v.waitingOn.includes(me), late = playing && timeUp();
  live = playing && !late;
  if (late) sel = null;
  paint();
  // Đã dọn sạch mà chủ bàn chưa ghi nhận (vừa xong, hoặc rớt mạng đúng lúc đó) thì báo; nối lại mạng màn vẽ lại nên tự báo lại.
  if (live && !remain() && !api.pending) setTimeout(() => send({ type: 'done' }));
  if (late && !api.pending) setTimeout(() => send({ type: 'out', score: cur.score, stage: cur.stage }));

  const time = () => '⏱ ' + fmt(mine >= 0 ? v.done[mine].ms : Math.max(0, hostNow() - v.startAt));
  const clock = el('b', {}, time());
  clearInterval(tick);
  if (cur.secs && (live || late)) showTime();
  if (live) tick = setInterval(() => {
    if (timeUp()) { play('boom'); return api.rerender(); }
    clock.textContent = time();
    if (cur.secs) showTime();
  }, 250);

  const ranks = v.done.map((d, i) => `${i + 1}. ${d.id === me ? 'Bạn' : nameOf(d.id)} ${fmt(d.ms)}`).join(' · ');
  const status = mine >= 0 ? `Bạn về thứ ${mine + 1}! Chờ mọi người nối nốt…` : late || v.out[me] ? `Hết giờ! Bạn dừng ở màn ${cur.stage + 1} với ${cur.score} điểm. Chờ mọi người nối nốt…` : v.quit.includes(me) ? 'Bạn đã bỏ cuộc. Chờ mọi người nối nốt…'
    : cur.secs ? '' : 'Chạm hai con giống nhau để nối.'; // mức có thanh giờ thì nhường chỗ cho nó
  return [
    el('div', { class: 'sides' }, where, cur.secs ? points : null, left, cur.secs && mine < 0 ? null : clock),
    api.endPanel || ((status || ranks) && el('div', { class: 'status' + (live ? ' me' : ''), role: 'status' }, status, ranks ? el('div', { class: 'muted' }, '🏁 ' + ranks) : null)),
    cur.secs && live ? bar : null,
    board,
    live ? el('div', { class: 'tools' }, el('button', { class: 'btn btn-small', onclick: async () => await confirmBox('Bỏ cuộc ván này? Bạn sẽ không được xếp hạng.') && send({ type: 'quit' }) }, '🏳️ Bỏ cuộc')) : null,
  ];
}

// Chủ bàn chọn mức; người khác chỉ xem lựa chọn (set = null).
function setupPanel(config, set) {
  const level = LEVELS[config?.level] ? config.level : 0;
  return el('div', { class: 'card-tile stack' },
    el('h3', { style: 'margin:0' }, 'Mức khó'),
    el('div', { class: 'row', role: 'radiogroup', 'aria-label': 'Chọn mức khó' }, LEVELS.map((l, i) => ((set || i === level) && el('button', {
      type: 'button', role: 'radio', 'aria-checked': String(i === level), class: 'btn btn-small' + (i === level ? ' btn-primary' : ''), disabled: !set, onclick: () => set({ level: i }),
    }, nameOfLevel(l))))));
}

const RULES = [
  ['Mục tiêu', 'Cả phòng nhận cùng một bàn, mỗi người dọn trên máy mình. Ai dọn sạch trước thì thắng.'],
  ['Nối', 'Chạm hai con giống nhau. Nối được khi có đường đi qua ô trống, gấp tối đa 2 lần; được vòng ra ngoài mép bàn.'],
  ['Nối sai', 'Không bị phạt, con vừa chạm thành con đang chọn. Chạm lại con đang chọn thì bỏ chọn.'],
  ['Cổ điển', 'Qua 10 màn liền: đứng yên, dồn xuống, dồn lên, dồn trái, dồn phải, trái phải ép vào giữa, trái phải tách ra hai đầu, trên dưới ép vào giữa, trên dưới tách ra hai đầu, đổi hướng sau mỗi lần nối (máy tính hiện bàn ngang nên hướng dồn đổi theo). Nối xong một cặp thì các con còn lại trượt theo kiểu của màn đó. Ai qua hết 10 màn trước thì thắng.'],
  ['Siêu khó', '4 màn, bàn chia ít cặp nối được hơn Cổ điển: đổi hướng sau mỗi lần nối, đổi góc sau mỗi lần nối, dồn vào giữa, dồn vào góc. Mũi tên ở đầu trang là hướng dồn của lần nối sắp tới.'],
  ['Thanh giờ', `Có ở Cổ điển và Siêu khó, màn sau ngắn hơn màn trước. Nối đúng được cộng ${BONUS} giây và ${POINTS} điểm, qua màn thì mỗi giây còn lại thêm 1 điểm. Hết giờ thì dừng; không ai qua hết các màn thì người nhiều điểm nhất thắng.`],
  ['Bàn bí', 'Không còn cặp nào nối được thì máy tự xáo các con còn lại.'],
  ['Xếp hạng', 'Có người xong thì những người còn lại nối tiếp để xếp hạng. Không muốn chơi nữa thì bấm Bỏ cuộc.'],
];

runTable({
  rules: RULES,
  gameCode: 'H', minPlayers: 1, maxPlayers: 8,
  setup: { initial: { level: 0 }, render: setupPanel, public: true },
  engine: { start: (ids, opts) => start(ids, opts), apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip },
  renderTable,
  soundOf: (p, v) => (v.done.length > p.done.length ? 'card' : null),
  resultOf: (v, nameOf) => {
    const outs = Object.entries(v.out).sort(([, a], [, b]) => b.score - a.score);
    return {
      title: v.winner === NONE ? (outs.length ? '⏳ Hết giờ rồi!' : 'Không ai dọn sạch bàn')
        : v.done.length ? `🏆 ${nameOf(v.winner)} dọn sạch bàn đầu tiên` : `🏆 ${[].concat(v.winner).map(nameOf).join(', ')} nhiều điểm nhất`,
      reason: nameOfLevel(LEVELS[v.level]),
      lines: [...rankLines({ done: v.done, quit: [] }, nameOf), ...outs.map(([id, o]) => `Hết giờ ở màn ${o.stage + 1}: ${nameOf(id)} (${o.score} điểm)`),
        ...rankLines({ done: [], quit: v.quit.filter((id) => !v.out[id]) }, nameOf)],
    };
  },
});
