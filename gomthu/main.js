// Màn chơi Gom thú: chơi một mình ngay trên máy, không cần phòng (ANam chốt). Luật ở engine.js.
import { el, store, toast } from '../shared/lobby.js';
import { play, soundButton } from '../shared/sound.js';
import { calm } from '../shared/motion.js';
import { confirmBox } from '../shared/confirm.js';
import { LEVELS, THU, TRAY, HELPS, layout, start, take, undo, takeOut, mix, hint, drop, isFree, stars, unlocked, restore } from './engine.js';

const pics = THU.map(({ file }) => { const p = new Image(); p.src = new URL(`../noithu/hinh/${file}.webp?v=3`, import.meta.url).href; return p; });
const app = document.getElementById('app'), name = (i) => THU[s.kinds[i]].name;

// ---------------- Tiến độ lưu trên máy ----------------
const KEY = 'bg.gomthu'; // { open: cấp cao nhất đã mở, stars: sao từng cấp, game: ván đang dở }
const last = LEVELS.length - 1;
let old = {};
try { old = JSON.parse(store.get(KEY)) || {}; } catch {}
const best = LEVELS.map((_, i) => (Number.isInteger(old.stars?.[i]) ? Math.min(3, Math.max(0, old.stars[i])) : 0));
let open = unlocked(Number.isInteger(old.open) ? old.open : 0, best);
let s = restore(old.game);
const save = () => { const { past, ...game } = s; store.set(KEY, JSON.stringify({ open, stars: best, game: s.over ? null : game })); };
const fresh = (level) => start(level, Math.floor(Math.random() * 2 ** 31));
const touched = () => !s.over && s.on.includes(false);

// ---------------- Bàn ----------------
let cells = [], glow = [], bye = null; // cells: chỗ các ô của cấp; glow: các ô đang được gợi ý; bye: khay lúc bộ 3 chưa biến mất
let wipe = null;
const buttons = new Map(); // ô bấm được trên bàn → nút trong suốt đặt trên hình (để chạm, dùng bàn phím và trình đọc màn hình)
const pile = el('div', { class: 'pile', role: 'group', 'aria-label': 'Bàn gom thú' }), mat = el('div', { class: 'mat' }, pile);
const side = el('div', { class: 'side', role: 'group', 'aria-label': 'Ô đã đưa ra khỏi khay' }), tray = el('div', { class: 'tray', role: 'img' }, Array.from({ length: TRAY }, () => el('div', { class: 'slot' })));
const canvas = el('canvas', { 'aria-hidden': 'true' }), stage = el('div', { class: 'stage stack' }, mat, side, tray, canvas);
const starBox = el('span', { class: 'stars', role: 'img' }), left = el('span'), fill = el('i'), title = el('button', { class: 'btn btn-small', onclick: () => menu() });
const live = el('div', { class: 'muted', role: 'status', style: 'text-align:center;min-height:1.45em' });
const ICONS = { undo: ['↩️', 'Hoàn tác', '#c2567f'], out: ['📤', 'Lấy ra', '#2f8f6b'], hint: ['💡', 'Gợi ý', '#b5771a'], mix: ['🔀', 'Xáo', '#3f6fc4'] };
const helps = Object.fromEntries(Object.entries(ICONS).map(([k, [icon, name, color]]) => {
  const n = el('em');
  return [k, Object.assign(el('button', { type: 'button', style: `background:${color}`, onclick: () => help(k) }, el('b', { 'aria-hidden': 'true' }, icon), name, n), { count: n, title: name })];
}));
const screen = el('div', { class: 'play stack' }, el('div', { class: 'head' }, title, starBox, left), el('div', { class: 'bar', 'aria-hidden': 'true' }, fill), stage, el('div', { class: 'helps' }, Object.values(helps)), live);

const starText = (n) => [0, 1, 2].map((i) => (i < n ? '⭐' : el('i', {}, '⭐')));

function begin(level, game = fresh(level)) {
  s = game; glow = []; bye = null;
  const { w, h } = LEVELS[level];
  screen.style.cssText = `--w:${w};--h:${h}`;
  cells = layout(level);
  view.clear(); buttons.clear(); pile.replaceChildren();
  mat.querySelector('.over')?.remove();
  live.textContent = level === 0 && !touched() ? 'Chạm ô sáng để lấy xuống khay, đủ 3 con giống nhau thì biến mất.' : '';
  app.replaceChildren(screen);
  paint();
  rise();
  save();
}

function paint() {
  cells.forEach(({ x, y }, i) => {
    const can = !s.over && s.on[i] && isFree(s, i);
    let b = buttons.get(i);
    if (!can) { b?.remove(); buttons.delete(i); return; }
    if (!b) { buttons.set(i, b = el('button', { type: 'button', class: 'o', style: `--x:${x};--y:${y}`, onclick: () => tap(i) })); pile.append(b); }
    if (b.kind !== s.kinds[i]) { b.kind = s.kinds[i]; b.setAttribute('aria-label', name(i)); }
  });
  side.replaceChildren(...s.aside.map((i) => el('button', { type: 'button', class: 'o', 'aria-label': name(i), disabled: !!s.over, onclick: () => tap(i) })));
  side.style.display = s.aside.length ? '' : 'none';
  tray.setAttribute('aria-label', `Khay ${s.tray.length}/${TRAY} ô${s.tray.length ? ': ' + s.tray.map(name).join(', ') : ''}`);
  tray.classList.toggle('near', !s.over && !bye && s.tray.length === TRAY - 1);
  const total = s.on.length, done = total - s.on.filter(Boolean).length - s.tray.length - s.aside.length;
  title.textContent = `☰ Cấp ${s.level + 1}`;
  title.setAttribute('aria-label', `Cấp ${s.level + 1}, mở danh sách cấp`);
  left.textContent = `Còn ${total - done} ô`;
  fill.style.transform = `scaleX(${done / total})`;
  starBox.replaceChildren(...starText(stars(s)));
  starBox.setAttribute('aria-label', `Đang được ${stars(s)} sao`);
  for (const [k, b] of Object.entries(helps)) {
    b.count.textContent = s.left[k];
    b.setAttribute('aria-label', `${ICONS[k][1]}, còn ${s.left[k]} lượt`);
    b.disabled = !!s.over || !s.left[k] || (k === 'undo' && !s.past.length) || (k === 'out' && !s.tray.length) || (k === 'mix' && s.on.filter(Boolean).length < 2);
  }
  place();
}

// ---------------- Hình (canvas) ----------------
// Vẽ các ô bằng thẻ HTML thì mỗi lần chạm trình duyệt phải vẽ lại cả trăm ô nên bị giật. Ở đây mỗi con được vẽ sẵn thành ảnh (sprite),
// các ô đứng yên gộp vào một ảnh (still), mỗi khung hình chỉ vẽ ảnh đó cộng vài ô đang động. Không có gì động thì không vẽ.
const FLY = 230, LIT = 180, BYE = 260, FLIP = 300, PAD = 0.16; // ms; PAD: lề quanh ô trong sprite cho cạnh và bóng, tính theo cạnh ô
const view = new Map(); // ô → { at: chỗ phải đứng { x, y, s }, go: chuyến đang bay, free, lit, die, flip: các mốc giờ của hiệu ứng }
const ctx = canvas.getContext('2d'), still = document.createElement('canvas'), sprites = new Map();
let geo = null, stale = true, raf = 0, sparks = [];
for (const p of pics) p.addEventListener('load', () => { sprites.clear(); wake(); });

function measure() {
  const o = stage.getBoundingClientRect(), box = (n) => { const r = n.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, s: r.width }; };
  const p = box(pile), dpr = Math.min(3, window.devicePixelRatio || 1), c = p.s / LEVELS[s.level].w;
  const same = geo && geo.w === o.width && geo.h === o.height && geo.c === c && geo.dpr === dpr;
  if (!same) {
    if (geo?.c !== c || geo.dpr !== dpr) sprites.clear();
    for (const k of [canvas, still]) { k.width = Math.round(o.width * dpr); k.height = Math.round(o.height * dpr); }
  }
  geo = { w: o.width, h: o.height, dpr, c, pile: p, tray: [...tray.children].map(box), side: [...side.children].map(box) };
  return !same;
}

// Lớp trên nhích lên một chút cho thấy độ cao; nhích nhiều hơn thì che cả ô sáng nằm ngay phía trên.
function spot(i) {
  if (s.on[i]) return { x: geo.pile.x + (cells[i].x * geo.c) / 2, y: geo.pile.y + (cells[i].y * geo.c) / 2 + 8 - cells[i].z * 1.5, s: geo.c };
  const k = (bye?.tray || s.tray).indexOf(i);
  return k >= 0 ? geo.tray[k] : geo.side[s.aside.indexOf(i)] || null;
}

// So chỗ của từng ô với ván hiện tại: ô nào đổi chỗ thì cho bay tới chỗ mới. jump: đặt thẳng vào chỗ, không bay.
function place(jump = calm()) {
  measure();
  const now = performance.now();
  cells.forEach((_, i) => {
    const at = spot(i), old = view.get(i), free = isFree(s, i) || !s.on[i];
    if (!at) { if (!(old?.die > now - BYE)) view.delete(i); return; } // ô đang biến mất thì để nó diễn nốt
    if (!old) return view.set(i, { at, free });
    if (old.die && !bye?.gone.includes(i)) old.die = 0; // hoàn tác đúng lúc bộ 3 đang biến mất
    if (at.x !== old.at.x || at.y !== old.at.y || at.s !== old.at.s) { old.go = jump ? null : { from: where(old, now), t0: now }; old.at = at; }
    if (free && !old.free && s.on[i] && !jump) old.lit = now;
    old.free = free;
  });
  wake();
}
const wake = () => { stale = true; raf ||= requestAnimationFrame(frame); };
const part = (now, t0, ms) => Math.min(1, Math.max(0, (now - t0) / ms));
function where({ at, go }, now) {
  if (!go) return at;
  const p = part(now, go.t0, go.ms || FLY), e = 1 - (1 - p) ** 3, mid = (a, b) => a + (b - a) * e;
  return { x: mid(go.from.x, at.x), y: mid(go.from.y, at.y), s: mid(go.from.s, at.s) };
}

function sprite(k, dark) {
  const id = k * 2 + (dark ? 1 : 0);
  if (sprites.has(id)) return sprites.get(id);
  const px = Math.ceil(geo.c * geo.dpr), pad = Math.ceil(px * PAD), out = document.createElement('canvas'), g = out.getContext('2d'), u = px / 48, r = px * 0.16;
  const box = (x, y, w, h, color) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = color; g.fill(); };
  out.width = out.height = px + pad * 2;
  g.translate(pad, pad);
  g.shadowColor = 'rgb(40 20 0 / .4)'; g.shadowBlur = 5 * u; g.shadowOffsetY = 2 * u;
  box(u, 5 * u, px - 2 * u, px - 2 * u, '#1c6349'); // cạnh xanh ngọc như quân mạt chược
  g.shadowColor = 'transparent';
  box(u, 4 * u, px - 2 * u, px - 2 * u, '#2f8f6b');
  box(0.5 * u, 0.5 * u, px - u, px - u, '#17573f');
  box(1.3 * u, 1.3 * u, px - 2.6 * u, px - 2.6 * u, '#fbf3e2');
  g.save(); g.clip();
  g.imageSmoothingQuality = 'high';
  if (pics[k].naturalWidth) g.drawImage(pics[k], u, u, px - 2 * u, px - 2 * u);
  else { g.fillStyle = '#2a2118'; g.font = `600 ${11 * u}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(THU[k].name, px / 2, px / 2, px * 0.9); } // hỏng hình thì còn tên
  g.restore();
  if (dark) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgb(16 14 10 / .55)'; g.fillRect(-pad, -pad, out.width, out.height); }
  sprites.set(id, out);
  return out;
}

function stamp(g, i, { x, y, s: size }, { dark = false, alpha = 1, zoom = 1, flat = 1, kind = s.kinds[i] } = {}) {
  const w = size * (1 + PAD * 2) * zoom, h = w;
  g.globalAlpha = alpha;
  g.drawImage(sprite(kind, dark), x + size / 2 - (w * flat) / 2, y + size / 2 - h / 2, w * flat, h);
  if (glow.includes(i)) { g.beginPath(); g.roundRect(x + 1, y + 1, size - 2, size - 2, size * 0.16); g.lineWidth = 3.5; g.strokeStyle = '#ff7a1a'; g.stroke(); }
  g.globalAlpha = 1;
}
const wipeCanvas = (g) => { g.setTransform(geo.dpr, 0, 0, geo.dpr, 0, 0); g.clearRect(0, 0, geo.w, geo.h); };

function frame() {
  raf = 0;
  if (!geo || !screen.isConnected) return;
  const now = performance.now(), busy = [];
  for (const [i, v] of view) {
    if (v.go && now >= v.go.t0 + (v.go.ms || FLY)) { v.go = null; stale = true; }
    if (v.lit && now >= v.lit + LIT) { v.lit = 0; stale = true; }
    if (v.flip && now >= v.flip.t0 + FLIP) { v.flip = null; stale = true; }
    if (v.die && now >= v.die + BYE) { view.delete(i); stale = true; continue; }
    if (v.go || v.lit || v.flip || v.die) busy.push(i);
  }
  if (stale) {
    stale = false;
    const g = still.getContext('2d');
    wipeCanvas(g);
    for (let i = 0; i < cells.length; i++) { const v = view.get(i); if (v && !v.go && !v.flip && !v.die) stamp(g, i, v.at, { dark: !v.free || !!v.lit }); }
  }
  wipeCanvas(ctx);
  ctx.drawImage(still, 0, 0, geo.w, geo.h);
  busy.sort((a, b) => !s.on[a] - !s.on[b] || a - b); // ô dưới vẽ trước, ô rời bàn nằm trên cùng
  for (const i of busy) {
    const v = view.get(i), at = where(v, now);
    if (v.die) { const p = part(now, v.die, BYE); stamp(ctx, i, at, { zoom: p < 0.35 ? 1 + p * 0.5 : 1.175 * (1 - (p - 0.35) / 0.65), alpha: 1 - p ** 3 }); }
    else if (v.flip) { const p = part(now, v.flip.t0, FLIP); stamp(ctx, i, at, { dark: !v.free, flat: Math.max(0.04, Math.abs(1 - 2 * p)), kind: p < 0.5 ? v.flip.kind : s.kinds[i] }); }
    else if (v.go) stamp(ctx, i, at, { dark: !v.free, alpha: v.go.fade ? part(now, v.go.t0, v.go.ms) : 1 });
    else stamp(ctx, i, at, { alpha: part(now, v.lit, LIT) });
  }
  sparks = sparks.filter((k) => now < k.t0 + 420);
  for (const k of sparks) {
    const p = part(now, k.t0, 420);
    if (now < k.t0) continue;
    ctx.globalAlpha = 1 - p; ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.arc(k.x + k.dx * p, k.y + k.dy * p + 26 * p * p, 3.2 * (1 - p * 0.6), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (busy.length || sparks.length) raf = requestAnimationFrame(frame);
}

// Vào ván: các lớp lần lượt rơi xuống bàn.
function rise() {
  if (calm()) return;
  const now = performance.now();
  for (const [i, v] of view) if (s.on[i]) v.go = { from: { ...v.at, y: v.at.y - 26 }, t0: now + cells[i].z * 55, ms: 240, fade: true };
  wake();
}
// Bộ 3 vừa đủ: chờ con cuối bay tới nơi rồi mới bung ra.
function burst(ids) {
  if (calm()) return ids.forEach((i) => view.delete(i));
  const t0 = performance.now() + FLY - 40;
  for (const i of ids) {
    const v = view.get(i);
    v.die = t0;
    for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.28 + i; sparks.push({ x: v.at.x + v.at.s / 2, y: v.at.y + v.at.s / 2, dx: Math.cos(a) * 34, dy: Math.sin(a) * 34, t0: t0 + 90, color: ['#ffd43b', '#ff922b', '#69db7c'][k % 3] }); }
  }
}
new ResizeObserver(() => { if (screen.isConnected && measure()) place(true); }).observe(stage);

function tap(i) {
  const next = take(s, i);
  if (next === s) return;
  const full = drop(s, i), gone = full.filter((j) => !next.tray.includes(j));
  s = next;
  glow = glow.includes(i) ? glow.filter((j) => j !== i) : [];
  live.textContent = gone.length ? `Đã gom 3 ${THU[s.kinds[i]].name}.` : '';
  clearTimeout(wipe);
  bye = gone.length ? { tray: full, gone } : null; // hiện đủ 3 con một nhịp rồi mới bay đi; chạm tiếp ngay vẫn được
  if (bye) wipe = setTimeout(() => { bye = null; paint(); }, FLY + BYE - 60);
  if (s.over === 'win') { best[s.level] = Math.max(best[s.level], stars(s)); open = unlocked(open, best); }
  paint();
  if (gone.length) burst(gone);
  save();
  play(s.over === 'win' ? 'win' : s.over ? 'end' : gone.length ? 'coin' : 'card');
  if (s.over) setTimeout(finish, FLY + BYE + 60, s);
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
  const kinds = s.kinds, now = performance.now();
  s = next; glow = tiles3;
  live.textContent = { undo: 'Đã trả lại ô vừa lấy.', out: 'Đã đưa ô ra khỏi khay, chạm vào để lấy lại.', hint: 'Lấy các ô viền cam, ô nào sáng thì lấy trước.', mix: 'Đã xáo các con trên bàn.' }[k];
  if (k === 'mix' && !calm()) for (const [i, v] of view) if (s.on[i]) v.flip = { t0: now + Math.random() * 140, kind: kinds[i] };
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
  const pick = async (i) => { if (!touched() || await confirmBox(`Bỏ ván cấp ${s.level + 1} đang chơi dở?`)) begin(i); };
  app.replaceChildren(...[
    s.over ? null : el('button', { class: 'btn btn-primary', onclick: () => { app.replaceChildren(screen); place(true); } }, `▶ Chơi tiếp cấp ${s.level + 1}`),
    el('div', { class: 'lvs' }, LEVELS.map(({ n }, i) => el('button', { class: 'lv' + (i === s.level ? ' now' : ''), disabled: i > open, 'aria-label': i > open ? `Cấp ${i + 1}, chưa mở` : `Cấp ${i + 1}, ${n} ô, ${best[i]} sao`, onclick: () => pick(i) },
      i > open ? '🔒 ' + (i + 1) : `Cấp ${i + 1}`, el('small', { class: 'muted' }, `${n} ô`), el('span', { 'aria-hidden': 'true', style: 'font-size:12px' }, starText(best[i]))))),
    el('p', { class: 'muted', style: 'text-align:center;margin:0' }, `Đã có ${best.reduce((a, b) => a + b, 0)}/${LEVELS.length * 3} sao. Tiến độ lưu trên máy này.`)].filter(Boolean));
  app.querySelector('.lv.now').scrollIntoView({ block: 'center' }); // nhiều cấp quá một màn hình
}

const RULES = [
  ['Mục tiêu', `Dọn hết các ô trên bàn để qua cấp. Có ${LEVELS.length} cấp khó dần, qua cấp này mới mở cấp sau.`],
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
