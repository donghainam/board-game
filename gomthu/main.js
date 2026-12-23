// Màn chơi Gom thú: chơi một mình ngay trên máy, không cần phòng (ANam chốt). Luật ở engine.js.
import { el, store, toast } from '../shared/lobby.js';
import { play, soundButton } from '../shared/sound.js';
import { calm } from '../shared/motion.js';
import { LEVELS, THU, TRAY, HELPS, layout, start, take, undo, takeOut, mix, hint, drop, isFree, stars, restore } from './engine.js';

const pics = THU.map(({ file }) => { const p = new Image(); p.src = new URL(`../noithu/hinh/${file}.webp?v=2`, import.meta.url).href; return p; });
const app = document.getElementById('app');

// ---------------- Tiến độ lưu trên máy ----------------
const KEY = 'bg.gomthu'; // { open: cấp cao nhất đã mở, stars: sao từng cấp, game: ván đang dở }
const last = LEVELS.length - 1;
let old = {};
try { old = JSON.parse(store.get(KEY)) || {}; } catch {}
const best = LEVELS.map((_, i) => (Number.isInteger(old.stars?.[i]) ? Math.min(3, Math.max(0, old.stars[i])) : 0));
let open = Number.isInteger(old.open) ? Math.min(last, Math.max(0, old.open)) : 0;
let s = restore(old.game);
const save = () => { const { past, ...game } = s; store.set(KEY, JSON.stringify({ open, stars: best, game: s.over ? null : game })); };
const fresh = (level) => start(level, Math.floor(Math.random() * 2 ** 31));
const touched = () => !s.over && s.on.includes(false);

// ---------------- Bàn ----------------
let tiles = [], glow = [], bye = null; // glow: các ô đang được gợi ý; bye: khay lúc bộ 3 chưa bay đi { tray, gone }
let wipe = null;
const pile = el('div', { class: 'pile', role: 'group', 'aria-label': 'Bàn gom thú' }), mat = el('div', { class: 'mat' }, pile);
const side = el('div', { class: 'side', role: 'group', 'aria-label': 'Ô đã đưa ra khỏi khay' }), tray = el('div', { class: 'tray', role: 'group', 'aria-label': `Khay ${TRAY} ô` });
const starBox = el('span', { class: 'stars', role: 'img' }), left = el('span'), fill = el('i'), title = el('button', { class: 'btn btn-small', onclick: () => menu() });
const live = el('div', { class: 'muted', role: 'status', style: 'text-align:center;min-height:1.45em' });
const ICONS = { undo: ['↩️', 'Hoàn tác', '#c2567f'], out: ['📤', 'Lấy ra', '#2f8f6b'], hint: ['💡', 'Gợi ý', '#b5771a'], mix: ['🔀', 'Xáo', '#3f6fc4'] };
const helps = Object.fromEntries(Object.entries(ICONS).map(([k, [icon, name, color]]) => {
  const n = el('em');
  return [k, Object.assign(el('button', { type: 'button', style: `background:${color}`, onclick: () => help(k) }, el('b', { 'aria-hidden': 'true' }, icon), name, n), { count: n, title: name })];
}));
const screen = el('div', { class: 'play stack' }, el('div', { class: 'head' }, title, starBox, left), el('div', { class: 'bar', 'aria-hidden': 'true' }, fill), mat, side, tray, el('div', { class: 'helps' }, Object.values(helps)), live);

const face = (k) => el('span', {}, el('img', { src: pics[k].src, alt: THU[k].name, draggable: 'false' })); // hỏng hình thì còn tên
const starText = (n) => [0, 1, 2].map((i) => (i < n ? '⭐' : el('i', {}, '⭐')));

function begin(level, game = fresh(level)) {
  s = game; glow = []; bye = null;
  const { w, h } = LEVELS[level];
  screen.style.cssText = `--w:${w};--h:${h}`;
  // Lớp trên nhích lên một chút cho thấy độ cao; nhích nhiều hơn thì che cả ô sáng nằm ngay phía trên.
  tiles = layout(level).map(({ x, y, z }, i) => el('button', { type: 'button', class: 'o', style: `--x:${x};--y:${y};--z:${8 - z * 1.5}px`, onclick: () => tap(i) }));
  pile.replaceChildren(...tiles);
  mat.querySelector('.over')?.remove();
  live.textContent = level === 0 && !touched() ? 'Chạm ô sáng để lấy xuống khay, đủ 3 con giống nhau thì biến mất.' : '';
  app.replaceChildren(screen);
  paint();
  save();
}

function paint() {
  tiles.forEach((b, i) => {
    if (b.kind !== s.kinds[i]) { b.kind = s.kinds[i]; b.replaceChildren(face(b.kind)); }
    b.disabled = !!s.over || !isFree(s, i);
    b.className = 'o' + (s.on[i] ? '' : ' gone') + (glow.includes(i) ? ' hint' : '');
  });
  side.replaceChildren(...s.aside.map((i) => el('button', { type: 'button', class: 'o' + (glow.includes(i) ? ' hint' : ''), disabled: !!s.over, onclick: () => tap(i) }, face(s.kinds[i]))));
  side.style.display = s.aside.length ? '' : 'none';
  const show = bye?.tray || s.tray;
  tray.replaceChildren(...Array.from({ length: TRAY }, (_, k) => (show[k] == null ? el('div', { class: 'slot' })
    : Object.assign(el('div', { class: 'o' + (bye?.gone.includes(show[k]) ? ' bye' : '') }, face(s.kinds[show[k]])), { tile: show[k] }))));
  tray.classList.toggle('near', !s.over && !bye && s.tray.length === TRAY - 1);
  const total = s.on.length, done = total - s.on.filter(Boolean).length - s.tray.length - s.aside.length;
  title.textContent = `☰ Cấp ${s.level + 1}`;
  title.setAttribute('aria-label', `Cấp ${s.level + 1}, mở danh sách cấp`);
  left.textContent = `Còn ${total - done} ô`;
  fill.style.width = `${(done / total) * 100}%`;
  starBox.replaceChildren(...starText(stars(s)));
  starBox.setAttribute('aria-label', `Đang được ${stars(s)} sao`);
  for (const [k, b] of Object.entries(helps)) {
    b.count.textContent = s.left[k];
    b.setAttribute('aria-label', `${ICONS[k][1]}, còn ${s.left[k]} lượt`);
    b.disabled = !!s.over || !s.left[k] || (k === 'undo' && !s.past.length) || (k === 'out' && !s.tray.length) || (k === 'mix' && s.on.filter(Boolean).length < 2);
  }
}

// Cho ô bay từ chỗ cũ (khung a) về chỗ mới của nó.
function fly(node, a) {
  if (!node || !a || calm()) return;
  const b = node.getBoundingClientRect();
  node.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})`, transformOrigin: '0 0', zIndex: 2, position: 'relative' }, { transform: 'none', transformOrigin: '0 0', zIndex: 2, position: 'relative' }], { duration: 170, easing: 'ease-out' });
}
const inTray = (i) => [...tray.children].find((n) => n.tile === i);

function tap(i) {
  const next = take(s, i);
  if (next === s) return;
  const from = (s.on[i] ? tiles[i] : side.children[s.aside.indexOf(i)]).getBoundingClientRect(), full = drop(s, i), gone = full.filter((j) => !next.tray.includes(j));
  s = next;
  glow = glow.includes(i) ? glow.filter((j) => j !== i) : [];
  live.textContent = gone.length ? `Đã gom 3 ${THU[s.kinds[i]].name}.` : '';
  clearTimeout(wipe);
  bye = gone.length ? { tray: full, gone } : null; // hiện đủ 3 con một nhịp rồi mới bay đi; chạm tiếp ngay vẫn được
  if (bye) wipe = setTimeout(() => { bye = null; paint(); }, 300);
  if (s.over === 'win') { best[s.level] = Math.max(best[s.level], stars(s)); open = Math.max(open, Math.min(last, s.level + 1)); }
  paint();
  fly(inTray(i), from);
  save();
  play(s.over === 'win' ? 'win' : s.over ? 'end' : gone.length ? 'coin' : 'card');
  if (s.over) setTimeout(finish, 420, s);
}

function help(k) {
  let next, tiles3 = [];
  if (k === 'hint') {
    const h = hint(s);
    if (!h.tiles) return toast('Chưa có bộ 3 nào gom kịp trước khi đầy khay, không trừ lượt.');
    next = h.state; tiles3 = h.tiles;
  } else next = { undo, out: takeOut, mix }[k](s);
  if (next === s) return;
  clearTimeout(wipe); bye = null;
  s = next; glow = tiles3;
  live.textContent = { undo: 'Đã trả lại ô vừa lấy.', out: 'Đã đưa ô ra khỏi khay, chạm vào để lấy lại.', hint: 'Lấy các ô viền cam, ô nào sáng thì lấy trước.', mix: 'Đã xáo các con trên bàn.' }[k];
  paint();
  save();
  play({ undo: 'move', out: 'card', hint: 'turn', mix: 'dice' }[k]);
}

function finish(of) {
  if (s !== of) return; // đã sang ván khác
  const won = s.over === 'win', go = el('button', { class: 'btn btn-primary', onclick: () => begin(won && s.level < last ? s.level + 1 : s.level) }, !won || s.level === last ? 'Chơi lại' : `Cấp ${s.level + 2} →`);
  mat.append(el('div', { class: 'over' }, el('div', { class: 'card-tile stack', role: 'alertdialog', 'aria-label': won ? 'Qua cấp' : 'Thua' },
    el('h2', { style: 'margin:0' }, won ? (s.level === last ? `🏆 Phá đảo cả ${LEVELS.length} cấp!` : `🎉 Qua cấp ${s.level + 1}!`) : '😿 Đầy khay rồi!'),
    won ? el('div', { class: 'stars', role: 'img', 'aria-label': `${stars(s)} sao` }, starText(stars(s))) : el('div', {}, `Còn ${s.on.filter(Boolean).length + s.tray.length + s.aside.length} ô. Chơi lại cấp này với các con chia lại.`),
    el('div', { class: 'actions' }, go, won && s.level < last ? el('button', { class: 'btn', onclick: () => begin(s.level) }, 'Chơi lại') : null, el('button', { class: 'btn', onclick: () => menu() }, 'Chọn cấp')))));
  go.focus();
}

// ---------------- Danh sách cấp ----------------
function menu() {
  const pick = (i) => { if (!touched() || confirm(`Bỏ ván cấp ${s.level + 1} đang chơi dở?`)) begin(i); };
  app.replaceChildren(...[
    s.over ? null : el('button', { class: 'btn btn-primary', onclick: () => app.replaceChildren(screen) }, `▶ Chơi tiếp cấp ${s.level + 1}`),
    el('div', { class: 'lvs' }, LEVELS.map(({ n }, i) => el('button', { class: 'lv' + (i === s.level ? ' now' : ''), disabled: i > open, 'aria-label': i > open ? `Cấp ${i + 1}, chưa mở` : `Cấp ${i + 1}, ${n} ô, ${best[i]} sao`, onclick: () => pick(i) },
      i > open ? '🔒 ' + (i + 1) : `Cấp ${i + 1}`, el('small', { class: 'muted' }, `${n} ô`), el('span', { 'aria-hidden': 'true', style: 'font-size:12px' }, starText(best[i]))))),
    el('p', { class: 'muted', style: 'text-align:center;margin:0' }, `Đã có ${best.reduce((a, b) => a + b, 0)}/${LEVELS.length * 3} sao. Tiến độ lưu trên máy này.`)].filter(Boolean));
}

const RULES = [
  ['Mục tiêu', 'Dọn hết các ô trên bàn để qua cấp. Có 20 cấp khó dần, qua cấp này mới mở cấp sau.'],
  ['Lấy ô', 'Chạm ô sáng để đưa xuống khay. Ô tối đang bị ô khác đè, phải gỡ ô ở trên ra trước.'],
  ['Gom 3', 'Đủ 3 con giống nhau trong khay thì chúng biến mất.'],
  ['Thua', `Khay có ${TRAY} chỗ. Đầy khay mà không có bộ 3 là thua, chơi lại cấp đó với các con chia lại.`],
  ['↩️ Hoàn tác', `${HELPS.undo} lượt. Trả lại ô vừa lấy, không lùi qua lúc đã lấy ra hay xáo.`],
  ['📤 Lấy ra', `${HELPS.out} lượt. Đưa 3 ô đầu khay ra ngoài, lúc nào cần thì chạm để lấy lại.`],
  ['💡 Gợi ý', `${HELPS.hint} lượt. Viền cam các ô cần lấy để xong bộ 3 gần nhất. Không có gì để gợi ý thì không mất lượt.`],
  ['🔀 Xáo', `${HELPS.mix} lượt. Đổi chỗ các con còn trên bàn, khay giữ nguyên. Xáo xong không chắc còn dọn hết được.`],
  ['Sao', 'Không dùng trợ giúp: 3 sao. Dùng 1–3 lần: 2 sao. Nhiều hơn: 1 sao.'],
];
const rules = el('dialog', { class: 'rules', 'aria-label': 'Luật chơi', onclick: (e) => e.target === rules && rules.close() }, el('div', { class: 'stack' },
  el('div', { class: 'row', style: 'justify-content:space-between' }, el('h3', { style: 'margin:0' }, '📖 Luật chơi'), el('button', { class: 'btn btn-small', 'aria-label': 'Đóng', onclick: () => rules.close() }, '✕')),
  RULES.map(([name, text]) => el('div', { class: 'rule' }, el('b', {}, name), el('div', {}, text)))));
document.body.append(rules);
document.getElementById('tools').append(el('button', { class: 'icon-btn', type: 'button', title: 'Luật chơi', 'aria-label': 'Luật chơi', onclick: () => rules.showModal() }, '📖'), soundButton());

begin(s?.level ?? open, s ?? undefined);
