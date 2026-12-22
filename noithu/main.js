import { el, store } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { play } from '../shared/sound.js';
import { calm } from '../shared/motion.js';
import { fmt, rankLines } from '../shared/race.js';
import { start, apply, viewFor, forceSkip, deal, mix, fall, link, hint, LEVELS, THU, NONE } from './engine.js';

// Tải trước ngay từ phòng chờ để vào ván là có hình.
const pics = THU.map(({ file }) => { const p = new Image(); p.src = new URL(`./hinh/${file}.webp`, import.meta.url).href; return p; });
const nameOfLevel = ({ name, w, h, falls }) => `${name} · ${falls.length > 1 ? falls.length + ' màn ' : ''}${w}×${h}`;

// ---------------- Bàn của máy này ----------------
const KEY = 'bg.noithu'; // { seed, stage, cells, mixes }: chỗ đang chơi dở của ván gần nhất trên máy này
const MARGIN = 0.35; // phần chừa quanh bàn, tính theo cạnh ô, khớp với .thu-board trong index.html
let cur = null; // { seed, level, falls, stage, w, h, W, cells, mixes }
let sel = null; // ô đang chọn
let live = false; // đang được nối
let table = null; // api của runTable ở lần vẽ gần nhất
let tiles = new Map(); // ô → nút

const board = el('div', { class: 'thu-board' });
const lines = el('div', { 'aria-hidden': 'true' }), note = el('div', { class: 'thu-note', role: 'status' }), left = el('span'), where = el('span');
// Tắt xong thì gỡ hẳn: runTable gắn lại bàn vào trang làm hiệu ứng CSS chạy lại từ đầu.
board.addEventListener('animationend', (e) => e.target.closest('.thu-line, .thu-note span')?.remove());
const remain = () => cur.cells.filter(Boolean).length;
const stageName = () => `Màn ${cur.stage + 1}/${cur.falls.length}: ${cur.falls[cur.stage] ? 'dồn ' + cur.falls[cur.stage] : 'đứng yên'}`;
const say = (text) => note.replaceChildren(el('span', {}, text));

function restore(seed, level) {
  const fresh = deal(level, seed);
  try {
    const old = JSON.parse(store.get(KEY));
    if (old.seed === seed && old.cells.length === fresh.length && Number.isInteger(old.mixes) && old.stage in LEVELS[level].falls
      && old.cells.every((c, i) => c === 0 || (fresh[i] && Number.isInteger(c) && c > 0 && c <= THU.length))) return old;
  } catch {}
  return { stage: 0, cells: fresh, mixes: 0 };
}

// Giữ nguyên bàn giữa các lần runTable vẽ lại: có tin mới thì ô đang chọn và đường nối không mất.
function open({ seed, level }) {
  const { w, h, falls } = LEVELS[level], { stage, cells, mixes } = restore(seed, level);
  cur = { seed, level, falls, stage, w, h, W: w + 2, cells, mixes };
  sel = null;
  tiles = new Map();
  for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) { const i = y * cur.W + x; tiles.set(i, el('button', { type: 'button', onclick: () => tap(i) })); }
  board.style.cssText = `--w:${w};--h:${h}`;
  lines.replaceChildren(); note.replaceChildren();
  board.replaceChildren(el('div', { class: 'thu-grid', role: 'group', 'aria-label': 'Bàn nối thú' }, [...tiles.values()]), lines, note);
  paint();
}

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
  where.textContent = cur.falls.length > 1 ? stageName() : nameOfLevel(LEVELS[cur.level]);
}

function trace(path) {
  const { w, h, W } = cur, at = (v, size) => Math.min(size + 0.5 + MARGIN / 2, Math.max(0.5 - MARGIN / 2, v)); // tâm ô x là toạ độ x
  const d = 'M' + path.map((i) => `${at(i % W, w)} ${at(Math.floor(i / W), h)}`).join('L'), o = 0.5 - MARGIN;
  lines.innerHTML = `<svg class="thu-line" viewBox="${o} ${o} ${w + 2 * MARGIN} ${h + 2 * MARGIN}"><path d="${d}" stroke="#5a1e00" stroke-width=".24"/><path d="${d}" stroke="#ffd43b" stroke-width=".13"/></svg>`;
}

// Cho các con vừa dồn trượt từ ô cũ tới ô mới. from: ô → ô cũ của con đang đứng đó.
function slide(from) {
  if (calm()) return;
  for (const [i, b] of tiles) {
    const o = from[i];
    if (o && o !== i) b.animate([{ transform: `translate(${(o % cur.W - i % cur.W) * 100}%, ${(Math.floor(o / cur.W) - Math.floor(i / cur.W)) * 100}%)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
  }
}

function tap(i) {
  if (!live || !cur.cells[i]) return;
  const path = sel != null && sel !== i ? link(cur.cells, cur.W, sel, i) : null;
  if (!path) { sel = sel === i ? null : i; play('tap'); return paint(); } // không nối được: con vừa chạm thành con đang chọn
  const dir = cur.falls[cur.stage], gone = cur.cells.with(sel, 0).with(i, 0), cells = fall(gone, cur.W, dir);
  const clear = !cells.some(Boolean), next = clear && cur.stage < cur.falls.length - 1, stuck = !clear && !hint(cells, cur.W);
  sel = null;
  cur.cells = next ? deal(cur.level, cur.seed, ++cur.stage) : stuck ? mix(cells, cur.W, cur.seed + ++cur.mixes) : cells;
  store.set(KEY, JSON.stringify({ seed: cur.seed, stage: cur.stage, cells: cur.cells, mixes: cur.mixes }));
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
  live = v.waitingOn.includes(me);
  paint();
  // Đã dọn sạch mà chủ bàn chưa ghi nhận (vừa xong, hoặc rớt mạng đúng lúc đó) thì báo; nối lại mạng màn vẽ lại nên tự báo lại.
  if (live && !remain() && !api.pending) setTimeout(() => send({ type: 'done' }));

  const time = () => '⏱ ' + fmt(mine >= 0 ? v.done[mine].ms : Math.max(0, hostNow() - v.startAt));
  const clock = el('b', {}, time());
  clearInterval(tick);
  if (live) tick = setInterval(() => { clock.textContent = time(); }, 250);

  const ranks = v.done.map((d, i) => `${i + 1}. ${d.id === me ? 'Bạn' : nameOf(d.id)} ${fmt(d.ms)}`).join(' · ');
  const status = mine >= 0 ? `Bạn về thứ ${mine + 1}! Chờ mọi người nối nốt…` : v.quit.includes(me) ? 'Bạn đã bỏ cuộc. Chờ mọi người nối nốt…'
    : 'Chạm hai con giống nhau để nối.';
  return [
    el('div', { class: 'sides' }, where, left, clock),
    api.endPanel || el('div', { class: 'status' + (live ? ' me' : ''), role: 'status' }, status, ranks ? el('div', { class: 'muted' }, '🏁 ' + ranks) : null),
    board,
    live ? el('div', { class: 'tools' }, el('button', { class: 'btn btn-small', onclick: () => confirm('Bỏ cuộc ván này? Bạn sẽ không được xếp hạng.') && send({ type: 'quit' }) }, '🏳️ Bỏ cuộc')) : null,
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
  ['Cổ điển', 'Qua 5 màn liền: đứng yên, dồn xuống, dồn lên, dồn trái, dồn phải. Nối xong một cặp thì các con còn lại trượt về hướng đó. Ai qua hết 5 màn trước thì thắng.'],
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
  resultOf: (v, nameOf) => ({
    title: v.winner === NONE ? 'Không ai dọn sạch bàn' : `🏆 ${nameOf(v.winner)} dọn sạch bàn đầu tiên`,
    reason: nameOfLevel(LEVELS[v.level]),
    lines: rankLines(v, nameOf),
  }),
});
