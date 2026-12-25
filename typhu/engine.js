// Luật Cờ Tỷ Phú — thuần logic. Tiền tính bằng $ ảo. Xúc xắc, thẻ Cơ hội và 3 ô tăng giá chỉ host gieo/rút.

import { shuffle, fail } from '../shared/util.js';

const K = 1000;
const L = (name, g, price) => ({ t: 'land', name, g, price: price * K });
const BEACH = (name) => ({ t: 'beach', name, price: 200 * K });
const EV = { t: 'event', name: 'Cơ hội' };

// 32 ô, 4 góc: Xuất phát (0), Đảo hoang (8), Lễ hội (16), Sân bay (24).
export const BOARD = [
  { t: 'start', name: 'Xuất phát' }, L('Hà Giang', 1, 80), L('Cao Bằng', 1, 80), L('Lạng Sơn', 1, 90),
  BEACH('Biển Trà Cổ'), L('Điện Biên', 2, 120), L('Sơn La', 2, 120), L('Ninh Bình', 2, 140),
  { t: 'jail', name: 'Đảo hoang' }, L('Thanh Hoá', 3, 150), L('Nghệ An', 3, 150), L('Huế', 3, 180),
  EV, L('Quảng Nam', 4, 200), BEACH('Biển Mỹ Khê'), L('Quảng Ngãi', 4, 210),
  { t: 'festival', name: 'Lễ hội' }, L('Bình Định', 5, 240), BEACH('Biển Mũi Né'), L('Khánh Hoà', 5, 250),
  EV, L('Lâm Đồng', 6, 260), L('An Giang', 6, 260), L('Cần Thơ', 6, 290),
  { t: 'travel', name: 'Sân bay' }, BEACH('Biển Phú Quốc'), L('Quảng Ninh', 7, 310), L('Hải Phòng', 7, 320),
  EV, L('Hà Nội', 8, 350), { t: 'tax', name: 'Thuế' }, L('TP. Hồ Chí Minh', 8, 400),
];
const N = BOARD.length, JAIL = 8, HOTEL = 5;

// 22 thẻ Cơ hội, phỏng theo Business Tour (ANam chốt). target: thẻ cho chọn 1 ô (xem targetOk, useCard).
export const EVENTS = [
  { text: 'Trúng vé số! Nhận 250.000$', cash: 250 * K },
  { text: 'Bão lũ: sửa nhà 40.000$ mỗi nhà, 150.000$ mỗi Khách sạn', repair: [40 * K, 150 * K] },
  { text: 'Đi nghỉ mát: tới bãi biển gần nhất phía trước', nextBeach: true },
  { text: 'Bị bắt quả tang trốn thuế: ra Đảo hoang!', jail: true },
  { text: 'Thẻ cứu hộ: giữ lại để rời Đảo hoang miễn phí', jailCard: true },
  { text: 'Động đất: phá 1 nhà ở 1 ô của đối thủ', target: 'quake' },
  { text: 'Sinh nhật bạn: mỗi người tặng bạn 30.000$', fromEach: 30 * K },
  { text: 'Cúp điện: 1 ô của đối thủ không thu được tiền thuê trong 3 lượt', target: 'dark' },
  { text: 'Giải toả mặt bằng: ép đối thủ bán 1 ô cho ngân hàng', target: 'evict' },
  { text: 'Nhận thưởng Tết 150.000$', cash: 150 * K },
  { text: 'Về ô Xuất phát', moveTo: 0 },
  { text: 'Bùa hộ mệnh: 1 ô của bạn chặn được 1 lần tấn công hoặc mua lại', target: 'shield' },
  { text: 'Đóng học phí 150.000$', cash: -150 * K },
  { text: 'Nhường đất: tặng 1 ô của bạn cho người ít tài sản nhất', target: 'gift' },
  { text: 'Gặp chủ nhà chặt chém: lần trả tiền thuê tới phải trả gấp đôi', rentX: 2 },
  { text: 'Đi xem Lễ hội: tới ô đang có Lễ hội', toFest: true },
  { text: 'Nâng cấp miễn phí: chọn 1 ô đất của bạn để lên thêm 1 cấp', upgrade: true },
  { text: 'Phiếu giảm giá: lần trả tiền thuê tới chỉ trả một nửa', rentX: 0.5 },
  { text: 'Cơ quan thuế mời lên làm việc: tới ngay ô Thuế', moveTo: 30 },
  { text: 'Vé máy bay: trả 50.000$ rồi bay ngay tới đất trống hoặc đất của bạn', ticket: true },
  { text: 'Đăng cai Lễ hội: chọn 1 ô đất của bạn để tổ chức', fest: true },
  { text: 'Vé mời danh dự: lần trả tiền thuê tới được miễn', rentX: 0 },
];

// Dòng thời gian hiệu ứng của 1 hành động (lăn xúc xắc → quân đi từng ô → quay Cơ hội → ...), đơn vị ms.
// Engine ghi lại để máy nào cũng vẽ giống nhau, và để chờ quân tới nơi rồi mới tính 2 giây qua lượt / cho bot đi tiếp.
export const ANIM = { roll: 800, step: 250, spin: 1200 };
export const segMs = (g) => (g.t === 'roll' ? ANIM.roll : g.t === 'spin' ? ANIM.spin : g.t === 'walk' ? g.steps * ANIM.step : 0);
const seg = (s, g) => s._segs?.push(g);
// Bàn để vẽ lúc quân còn đang đi (t = ms từ anim.at): giữ mọi thứ như prev, góc nhìn trước khi gieo, quân tới nơi mới đổi (ANam chốt).
// Chữ trên thẻ Cơ hội thì hiện khi quay xong. prev không phải góc nhìn ngay trước (máy vừa vào, lỡ mất lượt) thì đành vẽ luôn v.
export function midway(v, prev, t) {
  if (!prev || (prev.anim?.n ?? 0) !== v.anim.n - 1) return v;
  let end = 0, drawn = false;
  for (const g of v.anim.segs) { end += segMs(g); if (g.t === 'spin') drawn = t >= end; }
  return { ...prev, anim: v.anim, dice: v.dice, diceBy: v.diceBy, lastEvent: drawn ? v.lastEvent : prev.lastEvent };
}

// Lễ hội theo Business Tour (ANam chốt): mức nhân tăng chung cho cả bàn, ai tổ chức ở ô nào cũng tính.
export const FEST_MAX = 10, FEST_FEE = 50 * K;
export const nextFest = (s) => Math.min(FEST_MAX, s.festLv + 1);
export const GO = 300 * K, JAIL_FINE = 200 * K, START_CASH = 2_000 * K;
// Phí theo kiểu Business Tour trên Steam (ANam chốt): Sân bay mất phí lúc bay, ô tăng giá ×2, Thuế = 10% tổng giá trị đất đang sở hữu.
export const FLY_FEE = 50 * K, HOT_X = 2, TAX_RATE = 0.1;
export const BEACH_RENT = [0, 25 * K, 50 * K, 100 * K, 200 * K]; // theo số bãi biển cùng chủ, gấp đôi mỗi bãi thêm
const ownable = (pos) => ['land', 'beach'].includes(BOARD[pos]?.t);
const groupOf = (g) => BOARD.map((b, i) => (b.g === g ? i : -1)).filter((i) => i >= 0);
export const BEACHES = [4, 14, 18, 25];
const OWNABLE = BOARD.map((b, i) => i).filter(ownable);
const SIDES = [0, 1, 2, 3].map((k) => BOARD.map((b, i) => i).filter((i) => i > 8 * k && i < 8 * k + 8 && ownable(i)));
// Cấp cao nhất được xây: vòng đầu (chưa qua Xuất phát) tối đa 3 nhà, sau đó 4 nhà. Khách sạn có luật riêng.
const houseCap = (p) => (p.laps ? 4 : 3);

// Bộ nền (tranh vẽ ở scenes.js THEMES). Chủ phòng chọn ở sảnh chờ; để 'random' thì mỗi ván bốc một nền.
export const THEME_IDS = ['bien', 'pho', 'ruong', 'tet'];

export function start(ids, { config, lastWinner } = {}, rng = Math.random, now = Date.now()) {
  const minutes = [20, 30, 45, 60].includes(config?.minutes) ? config.minutes : 0;
  return {
    players: ids.map((id) => ({ id, cash: START_CASH, pos: 0, jail: 0, jailCard: false, out: false, laps: 0, fly: false, rentX: null })),
    own: {}, turn: ids.includes(lastWinner) ? ids.indexOf(lastWinner) : Math.floor(rng() * ids.length), phase: 'roll', dice: null, diceBy: null, rolls: 0, doubles: 0, flew: false,
    hot: shuffle([...OWNABLE], rng).slice(0, 3), // 3 ô được tăng sẵn tiền thuê ×HOT_X trong ván này
    offer: {}, debt: null, festival: null, festLv: 1, deck: shuffle([...EVENTS.keys()], rng), lastEvent: null, target: null,
    log: [], endsAt: minutes ? now + minutes * 60000 : null, winner: null, winReason: null,
    theme: THEME_IDS.includes(config?.theme) ? config.theme : THEME_IDS[Math.floor(rng() * THEME_IDS.length)],
  };
}

// ---------- Giá trị & tiền thuê ----------
const houseCost = (pos) => BOARD[pos].price / 2;
export const buildCost = (pos, level) => (level === HOTEL ? BOARD[pos].price : houseCost(pos)); // giá để lên cấp `level`
function buildingsValue(pos, level) {
  let v = 0;
  for (let l = 1; l <= level; l++) v += buildCost(pos, l);
  return v;
}
// Mua ô đất trống là mua luôn đất + `levels` nhà (1..3 vòng đầu, 4 về sau) (ANam chốt); bãi biển mua như cũ.
export const buyCost = (pos, levels = 0) => BOARD[pos].price + buildingsValue(pos, levels);
export const squareValue = (s, pos) => BOARD[pos].price + buildingsValue(pos, s.own[pos]?.level || 0);
// Bán cả ô cho ngân hàng: nhận 100% giá trị (đất + nhà) (ANam chốt); ô đang thế chấp thì đã nhận trước 50% giá đất nên trừ ra.
export const sellValue = (s, pos) => squareValue(s, pos) - (s.own[pos]?.mort ? BOARD[pos].price / 2 : 0);
export const taxOf = (s, id) => Math.round(TAX_RATE * Object.keys(s.own).filter((q) => s.own[q].owner === id).reduce((a, q) => a + squareValue(s, +q), 0));
const ownsAll = (s, id, list) => list.every((p) => s.own[p]?.owner === id);

// Tiền thuê theo kiểu Business Tour (ANam chốt): đất càng đắt càng sinh lời, 3 nhà thu 35% tiền bỏ ra ở ô rẻ nhất tới 60% ở ô đắt nhất.
// RENT: so với lúc có 3 nhà; [0] là đất trống (không xảy ra khi chơi, đất luôn mua kèm nhà), 1–4 nhà, Khách sạn. Làm tròn 5K$.
// Chỉ ô rẻ nhất và đắt nhất khớp số người chơi kể lại, các ô và cấp ở giữa là nội suy.
const RENT = [0.077, 0.27, 0.577, 1, 1.4, 1.83];
export const rentAt = (price, level) => Math.round(price * (0.89 + ((price / K - 80) / 320) * 0.61) * RENT[level] / 5000) * 5000;
export function rentOf(s, pos) {
  const o = s.own[pos];
  if (!o || o.mort || o.dark) return 0;
  const b = BOARD[pos];
  const r = b.t === 'beach' ? BEACH_RENT[BEACHES.filter((p) => s.own[p]?.owner === o.owner).length] : rentAt(b.price, o.level);
  // Các hệ số cộng phần tăng thêm chứ không nhân nhau (kiểu Business Tour, ANam chốt): trọn nhóm ×2 + Lễ hội ×2 = ×3.
  let x = 1;
  if (b.g && ownsAll(s, o.owner, groupOf(b.g))) x += 1;
  if (s.hot?.includes(pos)) x += HOT_X - 1;
  if (s.festival === pos) x += s.festLv - 1;
  return r * x;
}

export function assets(s, id) {
  const p = s.players.find((x) => x.id === id);
  let v = p.cash;
  for (const [pos, o] of Object.entries(s.own)) {
    if (o.owner !== id) continue;
    v += o.mort ? BOARD[pos].price / 2 : BOARD[pos].price;
    v += buildingsValue(Number(pos), o.level);
  }
  return v;
}

// ---------- Tiện ích trạng thái (mutate s) ----------
const cur = (s) => s.players[s.turn];
const P = (s, id) => s.players.find((p) => p.id === id);
const log = (s, text) => { s.log = [...s.log.slice(-11), text]; };

function checkMonopoly(s, id) {
  if (s.winner) return;
  const groups = [1, 2, 3, 4, 5, 6, 7, 8].filter((g) => ownsAll(s, id, groupOf(g))).length;
  if (groups >= 3 || SIDES.some((side) => ownsAll(s, id, side)) || ownsAll(s, id, BEACHES)) {
    s.winner = id; s.winReason = 'doc-quyen'; s.phase = 'end';
  }
}

// Thu tiền; thiếu thì chuyển sang trạng thái nợ. to: id người nhận, null = ngân hàng.
function charge(s, payer, amount, to) {
  if (amount <= 0) return;
  if (payer.cash >= amount) { payer.cash -= amount; if (to) P(s, to).cash += amount; return; }
  s.debt = { id: payer.id, amount, to, resume: s.phase === 'debt' ? s.debt?.resume : s.phase };
  s.phase = 'debt';
}

function settleDebt(s) {
  const d = s.debt;
  const payer = P(s, d.id);
  if (payer.cash < d.amount) return;
  payer.cash -= d.amount;
  if (d.to) P(s, d.to).cash += d.amount;
  s.debt = null;
  s.phase = d.resume || 'act';
}

function goJail(s, p) {
  if (p.pos !== JAIL) seg(s, { t: 'jump', id: p.id, from: p.pos, to: JAIL });
  p.pos = JAIL; p.jail = 1; p.fly = false; s.doubles = 0;
  log(s, `${p.id} ra Đảo hoang`);
  nextTurn(s);
}

function nextTurn(s) {
  s.offer = {}; s.doubles = 0; s.flew = false; s.passAt = null;
  if (s.winner) return;
  Object.values(s.own).forEach((o) => { if (o.dark && o.owner === cur(s).id && !--o.dark) delete o.dark; }); // cúp điện tính theo lượt của chủ ô
  const n = s.players.length;
  for (let k = 1; k <= n; k++) {
    const j = (s.turn + k) % n;
    if (!s.players[j].out) { s.turn = j; break; }
  }
  const p = cur(s);
  if (p.fly && !flyAny(s, p)) { p.fly = false; log(s, `${p.id} không bay được, gieo như thường`); }
  s.phase = p.fly ? 'fly' : 'roll';
}

// Bay tới đất trống hoặc đất của mình, trả phí lúc bay (Business Tour, ANam chốt).
const flyOk = (s, p, pos) => ownable(pos) && p.cash >= FLY_FEE && (s.own[pos]?.owner ?? p.id) === p.id;
const flyAny = (s, p) => OWNABLE.some((pos) => flyOk(s, p, pos));

// how: 'walk' = đi tiến từng ô (xúc xắc, thẻ Cơ hội), 'jump' = bay thẳng tới (Sân bay).
function moveTo(s, p, pos, rng, how = 'walk') {
  const steps = (pos - p.pos + N) % N;
  if (how === 'walk' && steps) seg(s, { t: 'walk', id: p.id, from: p.pos, to: pos, steps, dir: 1 });
  else if (pos !== p.pos) seg(s, { t: 'jump', id: p.id, from: p.pos, to: pos });
  if ((pos < p.pos || pos === 0) && pos !== p.pos) { p.cash += GO; p.laps++; }
  p.pos = pos;
  land(s, p, rng);
}

const festOk = (s, p, pos) => p.cash >= FEST_FEE && s.own[pos]?.owner === p.id && !s.own[pos].mort && BOARD[pos].t === 'land';
const canFest = (s, p) => Object.keys(s.own).some((pos) => festOk(s, p, Number(pos)));

// Ô cho phép xây ở lượt này: cấp tối đa `max` (Khách sạn chỉ khi đã đủ 4 nhà từ trước và quay lại đúng ô).
function offerBuild(s, p, pos) {
  const o = s.own[pos];
  const max = o.level === 4 ? HOTEL : houseCap(p);
  if (BOARD[pos].t === 'land' && !o.mort && o.level < max) s.offer = { build: pos, max };
}

function land(s, p, rng) {
  s.offer = {};
  s.phase = 'act';
  const b = BOARD[p.pos];
  if (ownable(p.pos)) {
    const o = s.own[p.pos];
    if (!o) {
      const land = b.t === 'land';
      if (p.cash >= buyCost(p.pos, land ? 1 : 0)) s.offer = land ? { buy: p.pos, max: houseCap(p) } : { buy: p.pos };
      return;
    }
    if (o.owner === p.id) return offerBuild(s, p, p.pos);
    let rent = rentOf(s, p.pos);
    const mien = o.mort ? 'đang thế chấp' : o.dark ? 'đang bị cúp điện' : 'dùng Vé mời'; // lý do khi tiền thuê bằng 0
    if (rent && p.rentX != null) { rent *= p.rentX; p.rentX = null; } // thẻ gấp đôi / giảm nửa / miễn: áp 1 lần trả thuê
    if (b.t === 'land' && o.level < HOTEL && !o.mort) {
      if (!o.shield) s.offer.rebuy = p.pos;
      else if (p.cash - rent >= 2 * squareValue(s, p.pos)) { delete o.shield; s._chan = `Bùa hộ mệnh chặn mua lại ${b.name}.`; } // người không đủ tiền mua lại thì bùa chưa tốn
    }
    const tien = `${rent.toLocaleString('vi-VN')}$`;
    s._thue = rent ? `Phải trả ${tien} tiền thuê ${b.name}.` : `Không mất tiền thuê ${b.name}: ${mien}.`;
    log(s, rent ? `${p.id} phải trả ${o.owner} ${tien} tiền thuê ${b.name}` : `${p.id} không mất tiền thuê ${b.name}: ${mien}`);
    charge(s, p, rent, o.owner);
    return;
  }
  // Dừng đúng ô Xuất phát: được xây thêm 1 cấp cho 1 ô đất của mình ở bất kỳ đâu, trả tiền xây như thường (ANam chốt, kiểu game "Marble").
  if (b.t === 'start') { if (Object.keys(s.own).some((pos) => remoteOk(s, p, Number(pos)))) s.phase = 'remote'; return; }
  if (b.t === 'tax') { const t = taxOf(s, p.id); log(s, `${p.id} nộp thuế ${t.toLocaleString('vi-VN')}$`); return charge(s, p, t, null); }
  if (b.t === 'jail') return goJail(s, p);
  if (b.t === 'travel') { p.fly = true; s.doubles = 0; return; } // bay ở lượt sau, hết quyền gieo tiếp
  if (b.t === 'festival') { if (canFest(s, p)) s.phase = 'festival'; else if (p.cash < FEST_FEE) s._chan = 'Không đủ tiền tổ chức Lễ hội.'; return; }
  if (b.t === 'event') return drawEvent(s, p, rng);
}

// Xây từ xa: cùng giới hạn cấp như khi dừng ở ô (vòng đầu tối đa 3 nhà; Khách sạn chỉ khi đã đủ 4 nhà) và phải đủ tiền.
export const remoteOk = (s, p, pos) => { const o = s.own[pos];
  return o?.owner === p.id && BOARD[pos].t === 'land' && !o.mort && o.level < (o.level === 4 ? HOTEL : houseCap(p)) && p.cash >= buildCost(pos, o.level + 1); };
const upgradable = (s, p, pos) => s.own[pos]?.owner === p.id && BOARD[pos].t === 'land' && !s.own[pos].mort && s.own[pos].level < (p.laps ? HOTEL : 3);

function drawEvent(s, p, rng) {
  if (!s.deck.length) s.deck = shuffle([...EVENTS.keys()], rng);
  const id = s.deck.shift();
  const e = EVENTS[id];
  seg(s, { t: 'spin' });
  s.lastEvent = { id, by: p.id, text: e.text, n: (s.lastEvent?.n || 0) + 1 }; // n: để máy khách biết có lá mới (cho vòng quay)
  log(s, `${p.id}: ${e.text}`);
  if (e.cash > 0) p.cash += e.cash;
  else if (e.cash < 0) charge(s, p, -e.cash, null);
  else if (e.repair) {
    let cost = 0;
    Object.values(s.own).forEach((o) => { if (o.owner === p.id) cost += o.level === HOTEL ? e.repair[1] : o.level * e.repair[0]; });
    charge(s, p, cost, null);
  } else if (e.nextBeach) moveTo(s, p, BEACHES.find((a) => a > p.pos) ?? BEACHES[0], rng);
  else if (e.jail) goJail(s, p);
  else if (e.jailCard) p.jailCard = true;
  // Người khác không đủ tiền thì chỉ tặng phần đang có: không đẩy người ngoài lượt vào trạng thái nợ.
  else if (e.fromEach) s.players.filter((o) => !o.out && o !== p).forEach((o) => { const x = Math.min(o.cash, e.fromEach); o.cash -= x; p.cash += x; });
  else if (e.moveTo !== undefined) moveTo(s, p, e.moveTo, rng);
  else if (e.toFest) moveTo(s, p, s.festival ?? 16, rng);
  else if (e.rentX !== undefined) p.rentX = e.rentX;
  else if (e.ticket) { if (flyAny(s, p)) s.phase = 'fly'; else s.lastEvent.text += p.cash < FLY_FEE ? ' (không đủ tiền)' : ' (hết ô để bay)'; }
  else {
    s.target = e.target ?? null;
    const ok = e.target ? Object.keys(s.own).some((pos) => targetOk(s, p, Number(pos))) : e.fest ? canFest(s, p) : Object.keys(s.own).some((pos) => upgradable(s, p, Number(pos)));
    if (ok) s.phase = e.target ? 'target' : e.fest ? 'festival' : 'upgrade'; else { s.target = null; s.lastEvent.text += e.fest && p.cash < FEST_FEE ? ' (không đủ tiền)' : ' (không có ô phù hợp)'; }
  }
}

// Ô chọn được cho thẻ đang dùng (s.target). Bãi biển không bị tấn công, Khách sạn chỉ bị cúp điện; ô có bùa vẫn chọn được nhưng chỉ làm mất bùa.
export function targetOk(s, p, pos) {
  const o = s.own[pos], k = s.target;
  if (!o || !k) return false;
  if (k === 'gift') return o.owner === p.id;
  if (BOARD[pos].t !== 'land') return false;
  if (k === 'shield') return o.owner === p.id && !o.mort && !o.shield;
  return o.owner !== p.id && (o.level !== HOTEL || k === 'dark') && (k !== 'quake' || o.level > 0) && (k !== 'dark' || (!o.mort && !o.dark));
}
// Ô chọn được ở bước đang chờ chọn 1 ô: bàn cờ sáng đúng các ô này và chỉ bật nút khi chọn trúng.
export const canPick = (s, p, pos) => !!{ festival: festOk, fly: flyOk, remote: remoteOk, upgrade: upgradable, target: targetOk }[s.phase]?.(s, p, pos);
function useCard(s, p, k, pos) {
  const o = s.own[pos], name = BOARD[pos].name, tell = (text) => { s.lastEvent.text = text; log(s, `${p.id}: ${text}`); };
  if (k === 'shield') { o.shield = true; return tell(`${name} được dán bùa hộ mệnh`); }
  if (k === 'gift') {
    const to = s.players.filter((x) => !x.out && x !== p).reduce((a, b) => (assets(s, b.id) < assets(s, a.id) ? b : a));
    o.owner = to.id;
    tell(`Nhường ${name} cho người ít tài sản nhất`); log(s, `${to.id} được tặng ${name}`);
    return checkMonopoly(s, to.id);
  }
  if (o.shield) { delete o.shield; return tell(`${name} có bùa hộ mệnh, chặn được!`); }
  if (k === 'quake') { o.level--; return tell(`Động đất: ${name} từ ${o.level + 1} nhà còn ${o.level ? `${o.level} nhà` : 'đất trống'}`); }
  if (k === 'dark') { o.dark = 3; return tell(`${name} bị cúp điện 3 lượt`); }
  P(s, o.owner).cash += sellValue(s, pos);
  delete s.own[pos];
  if (s.festival === pos) s.festival = null;
  tell(`${name} bị giải toả, chủ nhận lại đủ tiền`);
}

function bankrupt(s, p) {
  const to = s.debt?.to;
  const heir = to ? P(s, to) : null;
  if (heir) heir.cash += p.cash;
  for (const [pos, o] of Object.entries(s.own)) {
    if (o.owner !== p.id) continue;
    if (heir) o.owner = heir.id; else delete s.own[pos];
    if (s.festival === Number(pos) && !heir) s.festival = null;
  }
  p.cash = 0; p.out = true; p.jail = 0;
  s.debt = null;
  log(s, `${p.id} phá sản`);
  const left = s.players.filter((x) => !x.out);
  if (left.length === 1) { s.winner = left[0].id; s.winReason = 'pha-san'; s.phase = 'end'; return; }
  if (heir) checkMonopoly(s, heir.id);
  if (!s.winner) { s.turn = s.players.indexOf(p); nextTurn(s); }
}

// ---------- Hành động ----------
const isPos = (x) => Number.isInteger(x) && x >= 0 && x < N;

function roll(s, p, rng) {
  const d = [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)];
  const dbl = d[0] === d[1];
  s.dice = d; s.diceBy = p.id; s.rolls++; s.flew = false;
  seg(s, { t: 'roll' });
  const sum = d[0] + d[1];
  if (p.jail) {
    if (dbl) { p.jail = 0; s.doubles = 1; log(s, `${p.id} gieo đôi ${d[0]}-${d[1]}, rời Đảo hoang`); // đổ đôi: ra đảo và được gieo tiếp (ANam chốt)
      return moveTo(s, p, (p.pos + sum) % N, rng); }
    if (p.jail < 3) { p.jail++; log(s, `${p.id} gieo ${d[0]}-${d[1]}, ở lại Đảo hoang`); return nextTurn(s); }
    p.jail = 0;
    charge(s, p, JAIL_FINE, null);
    if (s.phase === 'debt') { s.debt.resume = 'act'; return; } // shortcut: nợ tiền ra tù thì trả xong là hết lượt, lượt sau đi bình thường
    return moveTo(s, p, (p.pos + sum) % N, rng);
  }
  s.doubles = dbl ? s.doubles + 1 : 0;
  if (s.doubles === 3) { log(s, `${p.id} gieo ${d[0]}-${d[1]}: đôi 3 lần liên tiếp`); return goJail(s, p); }
  log(s, `${p.id} gieo ${d[0]}-${d[1]} → ${BOARD[(p.pos + sum) % N].name}`);
  moveTo(s, p, (p.pos + sum) % N, rng);
}

// Không còn gì để chọn (mua / mua lại / xây được) thì hẹn 2 giây sau tự qua lượt (onTimer), để mọi người kịp nhìn;
// chỉ báo cho người vừa đi khi có chuyện đáng báo. Đổ đôi thì gieo tiếp luôn.
function hasChoice(s, p) {
  const { buy, rebuy, build } = s.offer;
  const o = s.own[build];
  return (buy !== undefined && p.cash >= buyCost(buy, BOARD[buy].t === 'land' ? 1 : 0)) || (rebuy !== undefined && p.cash >= 2 * squareValue(s, rebuy))
    || (build !== undefined && !o.mort && o.level < s.offer.max && p.cash >= buildCost(build, o.level + 1));
}
const DONE = { buy: 'Đã mua', rebuy: 'Đã mua lại', build: 'Đã xây nhà ở' };
export const PASS_MS = 2000;

export function apply(state, id, action, rng = Math.random, now = Date.now()) {
  const r = step(state, id, action, rng, now);
  const s = r.state;
  if (!r.ok) return r;
  const { _segs: segs, _chan: chan, _thue: thue } = s;
  delete s._segs; delete s._chan; delete s._thue;
  const bao = (text) => { if (text) s.notice = { to: id, text, n: (s.notice?.n || 0) + 1 }; };
  if (segs?.length) {
    const until = now + segs.reduce((a, g) => a + segMs(g), 0);
    s.anim = { n: (s.anim?.n || 0) + 1, at: now, until, segs };
    s.busyUntil = until; // shared/table.js: bot chờ tới mốc này mới đi tiếp
  }
  // Xây nhà xong là hết lượt luôn, kể cả khi còn đủ tiền xây thêm cấp (ANam chốt).
  if (s.phase !== 'act' || s.passAt || cur(s).id !== id || (action.type !== 'build' && hasChoice(s, cur(s)))) { bao(thue); return r; }
  const p = cur(s), here = BOARD[p.pos];
  let why = DONE[action.type] ? `${DONE[action.type]} ${here.name}${action.type === 'buy' && s.own[p.pos]?.level ? ` (${s.own[p.pos].level} nhà)` : ''}.` : '';
  if (!why && ownable(p.pos) && !s.own[p.pos] && p.cash < buyCost(p.pos, here.t === 'land' ? 1 : 0)) why = `Không đủ tiền mua ${here.name}.`;
  if (!why && s.offer.rebuy !== undefined) why = `Không đủ tiền mua lại ${here.name}.`;
  if (!why && chan) why = chan;
  if (thue) why = `${thue} ${why}`.trim();
  const again = (s.doubles || s.flew) && !p.jail;
  const text = again ? `${why} ${s.flew ? 'Bay xong! Gieo đi tiếp' : 'Đổ đôi! Gieo tiếp'} 🎲`.trim() : why;
  bao(text);
  s.offer = {};
  if (again) s.phase = 'roll'; else s.passAt = Math.max(now, s.busyUntil || 0) + PASS_MS; // 2 giây tính từ lúc quân tới nơi
  return r;
}

function step(state, id, action, rng, now) {
  if (state.winner) return fail('Ván đã kết thúc.');
  if (state.endsAt && now >= state.endsAt) return { ok: true, state: onTimer(state, now) };
  const s = structuredClone(state);
  s._segs = []; // apply() gom thành s.anim
  const p = cur(s);
  const type = action?.type;
  if (!p || p.id !== id) return fail('Chưa tới lượt bạn.');
  const mine = (pos) => isPos(pos) && s.own[pos]?.owner === id;

  // Thế chấp / chuộc: được làm trong lượt của mình (kể cả khi đang nợ). Bán ô: chỉ khi đang nợ, không tự bỏ nhà mình được (ANam chốt).
  if (type === 'mortgage' || type === 'unmortgage' || type === 'sell') {
    if (type === 'sell' && s.phase !== 'debt') return fail('Chỉ bán được ô khi thiếu tiền trả nợ.');
    // Bán: pos là 1 ô hoặc danh sách ô (đang nợ thì chọn nhiều ô bán 1 lần, ANam chốt). Kiểm tra hết rồi mới bán, sai 1 ô thì không bán ô nào.
    const list = type === 'sell' && Array.isArray(action.pos) ? action.pos : [action.pos];
    if (!list.length || new Set(list).size !== list.length || !list.every(mine)) return fail('Đây không phải đất của bạn.');
    const pos = list[0], o = s.own[pos];
    if (type === 'sell') {
      // Bán cả ô (đất + toàn bộ nhà): ô về ngân hàng, thành đất trống người khác mua được.
      for (const q of list) {
        p.cash += sellValue(s, q);
        delete s.own[q];
        if (s.festival === q) s.festival = null;
        if (s.offer.build === q) s.offer = {};
        log(s, `${id} bán ${BOARD[q].name} cho ngân hàng`);
      }
    } else if (type === 'mortgage') {
      if (o.mort || o.level) return fail(o.level ? 'Ô đã có nhà thì không thế chấp được.' : 'Đã thế chấp rồi.');
      o.mort = true; p.cash += BOARD[pos].price / 2;
      if (s.festival === pos) s.festival = null;
      if (s.offer.build === pos) s.offer = {};
    } else {
      if (!o.mort || s.phase === 'debt') return fail('Không chuộc được lúc này.');
      const cost = Math.round(BOARD[pos].price * 0.55);
      if (p.cash < cost) return fail('Không đủ tiền chuộc.');
      o.mort = false; p.cash -= cost;
    }
    if (s.phase === 'debt') settleDebt(s);
    return { ok: true, state: s };
  }

  if (s.phase === 'debt') {
    if (type !== 'bankrupt') return fail('Bạn đang nợ: bán nhà, thế chấp hoặc phá sản.');
    bankrupt(s, p);
    return { ok: true, state: s };
  }

  if (s.phase === 'roll') {
    if (type === 'roll') { roll(s, p, rng); return { ok: true, state: s }; }
    if (type === 'pay-jail' || type === 'use-card') {
      if (!p.jail) return fail('Bạn không ở Đảo hoang.');
      if (type === 'use-card') { if (!p.jailCard) return fail('Bạn không có thẻ cứu hộ.'); p.jailCard = false; } else {
        if (p.cash < JAIL_FINE) return fail('Không đủ tiền thuê thuyền.');
        p.cash -= JAIL_FINE;
      }
      p.jail = 0;
      return { ok: true, state: s };
    }
    return fail('Hãy gieo xúc xắc.');
  }

  if (s.phase === 'fly') {
    if (type !== 'fly') return fail('Hãy chọn ô để bay tới.');
    if (action.pos === null) { s.phase = p.fly ? 'roll' : 'act'; p.fly = false; return { ok: true, state: s }; } // không bay: ở Sân bay thì gieo, vé Cơ hội thì thôi
    if (!isPos(action.pos) || !flyOk(s, p, action.pos)) return fail('Chỉ bay tới đất trống hoặc đất của bạn.');
    p.cash -= FLY_FEE; p.fly = false; s.flew = true; // bay xong được gieo đi tiếp ngay trong lượt này (ANam chốt)
    log(s, `${id} bay tới ${BOARD[action.pos].name}`);
    moveTo(s, p, action.pos, rng, 'jump');
    return { ok: true, state: s };
  }

  if (s.phase === 'remote') {
    if (type !== 'remote') return fail('Chọn 1 ô đất để xây từ xa, hoặc bỏ qua.');
    if (action.pos !== null) {
      if (!isPos(action.pos) || !remoteOk(s, p, action.pos)) return fail('Ô này không xây thêm được.');
      const o = s.own[action.pos];
      p.cash -= buildCost(action.pos, o.level + 1);
      o.level++;
      log(s, `${id} xây từ xa ở ${BOARD[action.pos].name}`);
    }
    s.phase = 'act';
    return { ok: true, state: s };
  }

  if (s.phase === 'upgrade') {
    if (type !== 'upgrade') return fail('Hãy chọn 1 ô đất để nâng cấp.');
    if (!isPos(action.pos) || !upgradable(s, p, action.pos)) return fail('Ô này không nâng cấp được.');
    s.own[action.pos].level++;
    log(s, `${id} nâng cấp ${BOARD[action.pos].name}`);
    s.phase = 'act';
    return { ok: true, state: s };
  }

  if (s.phase === 'target') {
    const k = s.target;
    if (type !== 'target') return fail('Hãy chọn 1 ô cho thẻ vừa rút.');
    if (action.pos === null ? k === 'gift' : !isPos(action.pos) || !targetOk(s, p, action.pos)) return fail('Không dùng thẻ này lên ô đó được.');
    s.phase = 'act'; s.target = null;
    if (action.pos !== null) useCard(s, p, k, action.pos);
    return { ok: true, state: s };
  }

  if (s.phase === 'festival') {
    if (type !== 'festival') return fail('Hãy chọn đất để tổ chức Lễ hội.');
    if (action.pos !== null && (!isPos(action.pos) || !festOk(s, p, action.pos))) return fail('Chọn 1 ô đất (không phải bãi biển) của bạn.');
    if (action.pos !== null) {
      p.cash -= FEST_FEE;
      s.festLv = nextFest(s);
      s.festival = action.pos;
      log(s, `${id} tổ chức Lễ hội ở ${BOARD[action.pos].name} (tiền thuê ×${s.festLv})`);
    }
    s.phase = 'act';
    return { ok: true, state: s };
  }

  if (s.phase !== 'act') return fail('Thao tác không hợp lệ.');
  if (type === 'buy') {
    const pos = s.offer.buy;
    if (pos === undefined) return fail('Không có gì để mua.');
    const n = BOARD[pos].t === 'land' ? action.levels : 0;
    if (BOARD[pos].t === 'land' && (!Number.isInteger(n) || n < 1 || n > s.offer.max)) return fail('Chọn mua kèm 1 đến ' + s.offer.max + ' nhà.');
    const cost = buyCost(pos, n);
    if (p.cash < cost) return fail('Không đủ tiền.');
    p.cash -= cost;
    s.own[pos] = { owner: id, level: n, mort: false };
    s.offer = {};
    log(s, `${id} mua ${BOARD[pos].name}${n ? ` + ${n} nhà` : ''}`);
    checkMonopoly(s, id);
    return { ok: true, state: s };
  }
  if (type === 'rebuy') {
    const pos = s.offer.rebuy;
    if (pos === undefined) return fail('Không mua lại được.');
    const price = 2 * squareValue(s, pos);
    if (p.cash < price) return fail('Không đủ tiền mua lại.');
    const owner = s.own[pos].owner;
    p.cash -= price; P(s, owner).cash += price;
    s.own[pos].owner = id;
    s.offer = {};
    log(s, `${id} mua lại ${BOARD[pos].name}`);
    checkMonopoly(s, id);
    return { ok: true, state: s };
  }
  if (type === 'build') {
    const pos = s.offer.build;
    const n = action.levels;
    if (pos === undefined) return fail('Không xây được ở đây.');
    const o = s.own[pos];
    if (o.mort) return fail('Ô đang thế chấp, chuộc lại trước khi xây.');
    if (!Number.isInteger(n) || n < 1 || o.level + n > s.offer.max) return fail('Số cấp xây không hợp lệ.');
    let cost = 0;
    for (let l = o.level + 1; l <= o.level + n; l++) cost += buildCost(pos, l);
    if (p.cash < cost) return fail('Không đủ tiền xây.');
    p.cash -= cost; o.level += n;
    if (o.level >= s.offer.max) s.offer = {};
    return { ok: true, state: s };
  }
  if (type === 'end') {
    if ((s.doubles || s.flew) && !p.jail) { s.phase = 'roll'; s.offer = {}; return { ok: true, state: s }; }
    nextTurn(s);
    return { ok: true, state: s };
  }
  return fail('Thao tác không hợp lệ.');
}

export function nextTimer(s) {
  const at = [s.endsAt, s.passAt].filter(Boolean);
  return s.winner || !at.length ? null : Math.min(...at);
}

export function onTimer(state, now) {
  if (state.winner) return state;
  let s = state;
  if (s.passAt && now >= s.passAt) { s = structuredClone(s); nextTurn(s); }
  if (!s.endsAt || now < s.endsAt) return s;
  s = structuredClone(s);
  const alive = s.players.filter((p) => !p.out);
  const best = alive.reduce((a, b) => (assets(s, b.id) > assets(s, a.id) ? b : a));
  s.winner = best.id; s.winReason = 'het-gio'; s.phase = 'end';
  return s;
}

// Bỏ lượt hộ người offline: tự gieo/đi, không mua/xây; nợ thì bán nhà, thế chấp, vẫn thiếu thì phá sản.
export function forceSkip(state, rng = Math.random, now = Date.now()) {
  let s = state;
  const who = cur(s)?.id;
  for (let i = 0; i < 30 && !s.winner && cur(s).id === who; i++) {
    const p = cur(s);
    let a;
    if (s.phase === 'debt') {
      const props = Object.entries(s.own).filter(([, o]) => o.owner === p.id);
      // Thế chấp đất trống trước (giữ được ô), rồi mới bán ô có nhà / ô đã thế chấp; hết ô mới phá sản.
      const plain = props.find(([, o]) => !o.mort && !o.level);
      const any = props[0];
      a = plain ? { type: 'mortgage', pos: Number(plain[0]) } : any ? { type: 'sell', pos: Number(any[0]) } : { type: 'bankrupt' };
    } else if (s.phase === 'roll') a = { type: 'roll' };
    else if (s.phase === 'festival') a = { type: 'festival', pos: null };
    else if (s.phase === 'remote') a = { type: 'remote', pos: null };
    else if (s.phase === 'fly') a = { type: 'fly', pos: null };
    else if (s.phase === 'target') a = { type: 'target', pos: s.target === 'gift' ? Number(Object.keys(s.own).find((pos) => targetOk(s, p, Number(pos)))) : null };
    else if (s.phase === 'upgrade') a = { type: 'upgrade', pos: Number(Object.keys(s.own).find((pos) => upgradable(s, p, Number(pos)))) };
    else a = { type: 'end' };
    const r = apply(s, p.id, a, rng, now);
    if (!r.ok) break;
    s = r.state;
  }
  return s;
}

export function viewFor(s, id) {
  if (!s.players.some((p) => p.id === id)) return null;
  const { deck, ...pub } = s;
  void deck;
  return { ...pub, turn: cur(s).id, me: id };
}
