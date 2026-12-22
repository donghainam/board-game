// Luật BANG! — thuần logic. Lá = {t: loại, s: chất 0♥ 1♦ 2♣ 3♠, r: số 1(A)…13(K), id}. deck: phần tử cuối là lá trên cùng.

import { shuffle, fail } from '../shared/util.js';

export const GUN_RANGE = { sung2: 2, sung3: 3, sung4: 4, sung5: 5, lienthanh: 1, lemat: 1, shotgun: 1 };
// Trang bị dùng 1 lần: đặt ra trước mặt, bỏ đi để kích hoạt. DODGE_EQ: chỉ dùng khi bị bắn (né 1 phát).
export const DODGE_EQ = ['mu', 'mucao', 'tamthep', 'bua'];
export const ONESHOT = ['sunggiau', 'binhnuoc', 'xetho', 'dao', 'sungbo', 'oquay', 'daibac', 'vucong', 'ngutram', ...DODGE_EQ];
const EQUIP = ['sung2', 'sung3', 'sung4', 'sung5', 'lienthanh', 'ngua', 'ongnhom', 'thung', 'tu', 'no', 'kinhvien', 'chonap', 'treo', 'daudoc', 'lemat', 'shotgun', 'ghost', ...ONESHOT];
// Lá nâu phải bỏ kèm 1 lá trên tay
const NEEDS_EXTRA = ['ruoumanh', 'audai', 'bantia', 'taydai', 'ruounong'];
// Bộ bài theo bản gốc: 80 lá cơ bản + 40 lá Dodge City + 16 lá Valley of Shadows. Mỗi lá ghi chất + số thật
// (H♥ D♦ C♣ S♠, A = 1, J Q K = 11 12 13); "D1-13" là đủ dãy.
const DECK = {
  ban: 'S1 D1-13 C2-9 H12 H13 H1 S8 C5 C6 C13', ne: 'C10-13 C1 S2-8 D8', bangbo: 'H6-11 H6 S6', ruou: 'H5', cuop: 'H11 H12 H1 D8 H11', pha: 'H13 D9-11 C8',
  duel: 'D12 S11 C8', loat: 'H10', phuckich: 'D13 D1 D5', tiepte: 'S9 S9', tieptelon: 'H3', chophien: 'C9 S12 S1',
  dam: 'S10', lach: 'D7 H13', ruoumanh: 'C9', audai: 'S11', bantia: 'S13', taydai: 'H9', ruounong: 'H12',
  sung2: 'C11 C12 S13', sung3: 'C13 D6', sung4: 'C1 S5', sung5: 'S8', lienthanh: 'S10 C10', ngua: 'H8 H9 H5', ongnhom: 'S1', thung: 'S12 S13 C1',
  tu: 'S11 H4 S10', no: 'H2 C10', kinhvien: 'D10', chonap: 'D13',
  sunggiau: 'S7', binhnuoc: 'H7', mu: 'C7', xetho: 'D9', dao: 'H8', bua: 'H10', sungbo: 'C12', daibac: 'S9', vucong: 'C11', ngutram: 'D12',
  mucao: 'D11', tamthep: 'D1 S12', oquay: 'H1',
  treo: 'C9', daudoc: 'H7', ghost: 'S9-10', lemat: 'D4', shotgun: 'S13', lastcall: 'D8', tomahawk: 'D1', fanning: 'S2', bandidos: 'D12',
  aim: 'C6', poker: 'H11', backfire: 'C12', tornado: 'C1', escape: 'H3', saved: 'H5',
};
const NAME = { ban: 'Bang!', ne: 'Missed!', lach: 'Dodge', mu: 'Sombrero', mucao: 'Ten Gallon Hat', tamthep: 'Iron Plate', bua: 'Bible', backfire: 'Backfire', escape: 'Escape', saved: 'Saved!' };
const ROLES = {
  4: ['cst', 'pho', 'cuop', 'cuop'],
  5: ['cst', 'pho', 'phanboi', 'cuop', 'cuop'],
  6: ['cst', 'pho', 'phanboi', 'cuop', 'cuop', 'cuop'],
  7: ['cst', 'pho', 'pho', 'phanboi', 'cuop', 'cuop', 'cuop'],
  8: ['cst', 'pho', 'pho', 'phanboi', 'phanboi', 'cuop', 'cuop', 'cuop'],
};
export const MAX_PLAYERS = 8; // giới hạn theo bảng vai; 36 chức năng đủ chia mỗi người 2 mà vẫn còn nhân vật cho Greygory Deck rút
// Số vai mặc định theo số người (Sheriff luôn 1, không tính ở đây).
export function defaultRoles(n) {
  const r = ROLES[Math.min(MAX_PLAYERS, Math.max(4, n))];
  const c = (k) => r.filter((x) => x === k).length;
  return { pho: c('pho'), cuop: c('cuop'), phanboi: c('phanboi') };
}
const okCount = (x) => Number.isInteger(x) && x >= 0 && x <= MAX_PLAYERS;
// config.roles: số vai chủ phòng tự chỉnh {pho, cuop, phanboi}; null = mặc định theo số người.
function roleList(n, config) {
  const c = config?.roles;
  if (!c) return ROLES[n];
  return ['cst', ...['pho', 'cuop', 'phanboi'].flatMap((k) => Array(c[k]).fill(k))];
}
// 36 chức năng: mỗi người được chia 2, chọn giữ 1, công khai khi cả bàn chọn xong.
export const CHARS = {
  gapthoi: { name: 'Black Jack', hp: 4, text: 'Bốc đầu lượt: lật lá thứ 2 cho cả bàn xem, ra ♥/♦ thì bốc thêm 1 lá.' },
  haisung: { name: 'Calamity Janet', hp: 4, text: 'Dùng Bang! thay Missed! và Missed! thay Bang!' },
  moctui: { name: 'Jesse Jones', hp: 4, text: 'Lá bốc đầu tiên mỗi lượt được rút ngẫu nhiên từ tay một người tự chọn.' },
  langvuon: { name: 'Sid Ketchum', hp: 4, text: 'Bỏ 2 lá bất kỳ để hồi 1 máu, lúc nào cũng được.' },
  thep: { name: 'Slab the Killer', hp: 4, text: 'Muốn né Bang! của người này phải đánh 2 lá Missed!' },
  langthang: { name: 'Suzy Lafayette', hp: 4, text: 'Hết bài trên tay thì bốc ngay 1 lá.' },
  laoluyen: { name: 'Willy the Kid', hp: 4, text: 'Bắn không giới hạn số lần mỗi lượt (vẫn phải trong tầm bắn).' },
  lieumang: { name: 'Chuck Wengam', hp: 4, text: 'Trong lượt mình: chịu mất 1 máu để bốc 2 lá (dùng được tới khi còn 1 máu).' },
  bacsi: { name: 'Lemonade Jim', hp: 4, text: 'Khi người khác đánh Beer: bỏ 1 lá để hồi 1 máu theo (trong 3 giây).' },
  thamtu: { name: 'Kit Carlson', hp: 4, text: 'Bốc đầu lượt: xem 3 lá trên cùng, giữ 2 lá, trả 1 lá về đầu chồng bài.' },
  thayboi: { name: 'Lucky Duke', hp: 4, text: 'Mỗi lần phải lật bài kiểm tra (Jail, Dynamite, Rattlesnake, Barrel…): lật 2 lá, chọn lá có lợi.' },
  khonglo: { name: 'Big Spencer', hp: 9, text: '9 máu nhưng chỉ được chia 5 lá lúc đầu và không dùng được lá Missed! (Barrel vẫn được).' },
  nhatrac: { name: 'Gary Looter', hp: 5, text: 'Người khác phải bỏ bài thừa cuối lượt thì mình nhặt hết số bài đó về tay.' },
  nhatdo: { name: 'Vulture Sam', hp: 4, text: 'Có người gục thì lấy hết bài của người đó về tay mình, cả trên tay lẫn trang bị.' },
  lankhuat: { name: 'Paul Regret', hp: 3, text: 'Người khác nhìn mình xa thêm 1 (cộng dồn với Mustang).' },
  mathieu: { name: 'Rose Doolan', hp: 4, text: 'Mình nhìn người khác gần lại 1 (cộng dồn với Scope).' },
  taybuon: { name: 'Flint Westwood', hp: 4, text: 'Mỗi lượt 1 lần: đưa 1 lá trên tay cho một người bất kỳ, rút ngẫu nhiên 2 lá trên tay người đó.' },
  tichtru: { name: 'Sean Mallory', hp: 3, text: 'Trên tay giữ tối đa 10 lá, không phụ thuộc máu.' },
  lidon: { name: 'Bart Cassidy', hp: 4, text: 'Mỗi lần mất máu mà còn sống: bốc 1 lá cho mỗi máu vừa mất.' },
  tradua: { name: 'El Gringo', hp: 3, text: 'Mất máu vì đòn của ai thì rút ngẫu nhiên 1 lá trên tay người đó.' },
  napgioi: { name: 'Jourdonnais', hp: 4, text: 'Như luôn có sẵn 1 Barrel: bị bắn thì lật bài, ra ♥ là né được. Có thêm Barrel thật thì được lật 2 lần.' },
  boibai: { name: 'Pedro Ramirez', hp: 4, text: 'Bốc đầu lượt: lá đầu tiên được lấy lá trên cùng của chồng bài bỏ thay vì bốc.' },
  apache: { name: 'Apache Kid', hp: 3, text: 'Lá chất ♦ của người khác không có tác dụng với bạn (trừ Duel).' },
  belle: { name: 'Belle Star', hp: 4, text: 'Trong lượt mình, mọi trang bị trước mặt người khác đều vô hiệu (Barrel, Mustang, Sombrero…).' },
  noface: { name: 'Bill Noface', hp: 4, text: 'Bốc đầu lượt: 1 lá, cộng thêm 1 lá cho mỗi máu đang mất.' },
  holyday: { name: 'Doc Holyday', hp: 4, text: 'Mỗi lượt 1 lần: bỏ 2 lá trên tay để bắn 1 người trong tầm súng. Không tính vào lượt Bang!' },
  elena: { name: 'Elena Fuente', hp: 3, text: 'Dùng lá nào trên tay cũng được thay Missed!' },
  digger: { name: 'Greg Digger', hp: 4, text: 'Mỗi khi có người khác gục thì hồi 2 máu.' },
  herb: { name: 'Herb Hunter', hp: 4, text: 'Mỗi khi có người khác gục thì bốc 2 lá.' },
  jose: { name: 'José Delgado', hp: 4, text: 'Mỗi lượt tối đa 2 lần: bỏ 1 lá trang bị trên tay (không tính loại dùng 1 lần) để bốc 2 lá.' },
  molly: { name: 'Molly Stark', hp: 4, text: 'Mỗi lần đánh 1 lá trên tay ngoài lượt mình (Missed!, Bang!, Beer) thì bốc 1 lá. Trong Duel thì đợi đấu xong mới bốc.' },
  pat: { name: 'Pat Brennan', hp: 4, text: 'Đầu lượt, thay vì bốc 2 lá, được lấy 1 trang bị đang đặt trước mặt bất kỳ ai về tay.' },
  pixie: { name: 'Pixie Pete', hp: 3, text: 'Bốc đầu lượt: 3 lá thay vì 2.' },
  joe: { name: 'Tequila Joe', hp: 4, text: 'Uống Beer hồi 2 máu thay vì 1.' },
  vera: { name: 'Vera Custer', hp: 3, text: 'Đầu mỗi lượt của mình chọn 1 người còn sống, có khả năng của người đó tới lượt sau.' },
  datai: { name: 'Greygory Deck', hp: 4, text: 'Đầu mỗi lượt của mình rút ngẫu nhiên 2 nhân vật bản cơ bản, có khả năng của cả 2 tới đầu lượt sau.' },
};
const kindOf = (t) => (GUN_RANGE[t] ? 'gun' : t);

export function buildDeck() {
  return Object.entries(DECK).flatMap(([t, list]) => list.split(' ').flatMap((x) => {
    const [from, to = from] = x.slice(1).split('-').map(Number);
    return Array.from({ length: to - from + 1 }, (_, k) => ({ t, s: 'HDCS'.indexOf(x[0]), r: from + k }));
  })).map((c, id) => ({ ...c, id }));
}

export function validate(ids, config) {
  const n = ids.length;
  if (!ROLES[n]) return `Cần 4–${MAX_PLAYERS} người.`;
  const c = config?.roles;
  if (!c) return undefined;
  if (!['pho', 'cuop', 'phanboi'].every((k) => okCount(c[k]))) return 'Số vai không hợp lệ.';
  const total = 1 + c.pho + c.cuop + c.phanboi;
  return total === n ? undefined : `Tổng số vai (${total}) phải bằng số người (${n}).`;
}

export function start(ids, ctx = {}, rng = Math.random) {
  const order = shuffle(roleList(ids.length, ctx.config).slice(1), rng);
  const sheriff = Math.floor(rng() * ids.length); // Sheriff ngẫu nhiên, lộ mặt, đi trước
  const chars = shuffle(Object.keys(CHARS), rng);
  const players = ids.map((id, i) => ({
    id, role: i === sheriff ? 'cst' : order.pop(), char: null, offer: chars.splice(0, 2),
    hp: 0, max: 0, hand: [], eq: [], alive: true,
  }));
  return {
    players, deck: shuffle(buildDeck(), rng), discard: [], turn: sheriff, phase: 'pick',
    bangUsed: 0, pending: null, lastFlip: null, log: [], winner: null, winTeam: null,
  };
}

// Greygory Deck: đầu lượt rút 2 nhân vật bản cơ bản mà chưa ai trong ván đang cầm.
const BASIC = ['gapthoi', 'haisung', 'moctui', 'langvuon', 'thep', 'langthang', 'laoluyen', 'thamtu', 'thayboi', 'nhatdo', 'lankhuat', 'mathieu', 'lidon', 'tradua', 'napgioi', 'boibai'];
function redeal(s, p, rng) {
  if (p.char !== 'datai') return;
  p.extra = shuffle(BASIC.filter((c) => !s.players.some((q) => q.char === c)), rng).slice(0, 2);
  log(s, `${p.id} (Greygory Deck) rút ${p.extra.map((c) => CHARS[c].name).join(' và ')}`);
}
const charsOf = (p) => (p.char ? [p.char, ...(p.extra || [])] : []);

// Cả bàn chọn xong chức năng → đặt máu, chia bài, bắt đầu lượt Sheriff.
function begin(s, rng) {
  s.players.forEach((p, i) => {
    p.max = p.hp = CHARS[p.char].hp + (p.role === 'cst' ? 1 : 0);
    delete p.offer;
    draw(s, i, p.char === 'khonglo' ? 5 : p.hp, rng);
  });
  log(s, 'Cả bàn đã chọn chức năng. Bắt đầu!');
  startTurn(s, rng);
}

// ---------- Tiện ích ----------
const log = (s, t) => { s.log = [...s.log.slice(-7), t]; };
const idx = (s, id) => s.players.findIndex((p) => p.id === id);
const has = (p, kind) => p.eq.find((c) => kindOf(c.t) === kind);
const is = (p, ch) => p?.char === ch || !!p?.extra?.includes(ch); // tính cả chức năng thêm của Greygory Deck
// Ghost: người đã gục quay lại chơi, 0 máu, không mất và không hồi máu; mất lá Ghost thì lại ra khỏi ván.
const ghost = (p) => !!has(p, 'ghost');
const hurt = (p) => !ghost(p) && p.hp < p.max;
// Lượt của Belle Star thì trang bị trước mặt người khác vô hiệu.
const works = (s, p) => s.players[s.turn] === p || !is(s.players[s.turn], 'belle');
// Apache Kid: lá ♦ của người khác không có tác dụng (Duel không tính).
const immune = (p, c) => c.s === 1 && is(p, 'apache');
const aliveIdx = (s) => s.players.map((p, i) => (p.alive ? i : -1)).filter((i) => i >= 0);

function refill(s, rng) {
  if (s.deck.length) return;
  const top = s.discard.pop();
  s.deck = shuffle(s.discard, rng);
  s.discard = top ? [top] : [];
}
function draw(s, pi, n, rng) {
  const got = [];
  for (let k = 0; k < n; k++) { refill(s, rng); const c = s.deck.pop(); if (c) { s.players[pi].hand.push(c); got.push(c); } }
  return got;
}
function flip(s, pi, why, rng) {
  refill(s, rng);
  const c = s.deck.pop();
  if (!c) return null;
  s.discard.push(c);
  s.lastFlip = { by: s.players[pi].id, why, card: c };
  return c;
}
// Suzy Lafayette: hết bài thì bốc ngay 1 lá.
function wanderers(s, rng) {
  s.players.forEach((p, i) => { if (p.alive && is(p, 'langthang') && !p.hand.length && s.phase !== 'pick') draw(s, i, 1, rng); });
}

export function distance(s, a, b) {
  const seats = aliveIdx(s);
  const i = seats.indexOf(a), j = seats.indexOf(b);
  if (i < 0 || j < 0 || i === j) return 0;
  const n = seats.length;
  let d = Math.min(Math.abs(i - j), n - Math.abs(i - j));
  const [pa, pb] = [s.players[a], s.players[b]];
  if (works(s, pb)) d += ['ngua', 'chonap'].filter((t) => has(pb, t)).length;
  if (works(s, pa)) d -= ['ongnhom', 'kinhvien'].filter((t) => has(pa, t)).length;
  if (is(pb, 'lankhuat')) d++;
  if (is(pa, 'mathieu')) d--;
  return Math.max(1, d);
}
const rangeOf = (p) => (GUN_RANGE[has(p, 'gun')?.t] || 1);
const bangLimit = (p) => (has(p, 'gun')?.t === 'lienthanh' || is(p, 'laoluyen') ? Infinity : 1);
const handLimit = (p) => (ghost(p) ? 0 : is(p, 'tichtru') ? 10 : p.hp);
const OFFER_MS = 3000;
const NO_DIAMOND = 'Apache Kid không bị lá ♦ ảnh hưởng.';
const isFresh = (s, c) => !!s.fresh?.includes(c.id); // trang bị 1 lần vừa đặt trong lượt này: chưa dùng được
const isHeart = (p, c) => !!c && c.s === 0;
// Lật bài kiểm tra (Jail, Dynamite, Rattlesnake, Barrel). Lucky Duke lật 2 lá, lấy lá có lợi (good) — cả bàn thấy cả 2 lá.
function check(s, pi, why, good, rng) {
  const a = flip(s, pi, why, rng);
  if (!is(s.players[pi], 'thayboi')) return a;
  const b = flip(s, pi, why, rng);
  const pick = a && good(a) ? a : b && good(b) ? b : a || b;
  s.lastFlip = { by: s.players[pi].id, why, card: pick, alt: pick === a ? b : a };
  return pick;
}
const boom = (c) => !!c && c.s === 3 && c.r >= 2 && c.r <= 9; // Dynamite: ♠ từ 2 đến 9
// Bài thừa phải bỏ cuối lượt: Gary Looter (người khác) nhặt hết, không thì vào chồng bỏ.
function dropExcess(s, pi, cards) {
  const q = s.players.find((x, i) => i !== pi && x.alive && is(x, 'nhatrac'));
  if (q && cards.length) { q.hand.push(...cards); log(s, `${q.id} nhặt ${cards.length} lá bài bỏ`); } else s.discard.push(...cards);
}
const beer = (p) => (is(p, 'joe') ? 2 : 1); // số máu 1 lá Beer hồi được
function heal(s, p, n) { if (!ghost(p)) p.hp = Math.min(p.max, p.hp + n); }
// Có người đánh Beer: Lemonade Jim (nếu đang mất máu và có bài) được mời hồi theo trong 3 giây.
function inviteJim(s, p) {
  const doc = s.players.find((x) => x.alive && is(x, 'bacsi') && x !== p && hurt(x) && x.hand.length);
  if (doc) s.docOffer = { id: doc.id, until: (s.clock || 0) + OFFER_MS };
}

// ---------- Máu, chết, thắng thua ----------
function damage(s, pi, n, rng) {
  const p = s.players[pi];
  if (!p.alive || ghost(p)) return;
  p.hp -= n;
  while (p.hp <= 0 && aliveIdx(s).length > 2) {
    const k = p.hand.findIndex((c) => c.t === 'bangbo');
    if (k < 0) break;
    s.discard.push(...p.hand.splice(k, 1));
    p.hp += beer(p);
    if (is(p, 'molly') && s.turn !== pi) draw(s, pi, 1, rng);
    log(s, `${p.id} dùng Beer để sống sót`);
  }
  while (p.hp <= 0 && is(p, 'langvuon') && p.hand.length >= 2) { // Sid Ketchum tự bỏ 2 lá để sống
    s.discard.push(...p.hand.splice(0, 2));
    p.hp++;
    log(s, `${p.id} bỏ 2 lá để hồi máu`);
  }
  if (p.hp > 0) {
    if (is(p, 'lidon')) draw(s, pi, n, rng);
    return;
  }
  eliminate(s, pi, rng);
}

function eliminate(s, pi, rng) {
  const p = s.players[pi];
  p.alive = false; p.hp = 0;
  const after = othersQueue(s, pi).map((x) => s.players[idx(s, x)]);
  // Vulture Sam lấy hết bài; Vera Custer đang mượn khả năng này thì hai người chia lần lượt từng lá, người ngồi gần người gục lấy trước.
  const heirs = after.filter((x) => is(x, 'nhatdo'));
  const loot = heirs.length ? [...p.eq.splice(0), ...p.hand.splice(0)] : [];
  loot.forEach((c, k) => heirs[k % heirs.length].hand.push(c));
  if (loot.length) log(s, `${heirs.map((x) => x.id).join(' và ')} nhặt ${loot.length} lá của người vừa gục`);
  s.discard.push(...p.hand.splice(0), ...p.eq.splice(0));
  log(s, `${p.id} gục ngã`);
  after.forEach((x) => { if (is(x, 'digger')) heal(s, x, 2); if (is(x, 'herb')) draw(s, idx(s, x.id), 2, rng); });
  checkWin(s);
}

// Người chơi nhờ Ghost mà vừa bị lấy / phá mất lá đó thì ra khỏi ván ngay.
function sweep(s, rng) {
  s.players.forEach((p, i) => { if (p.alive && p.hp <= 0 && !ghost(p) && !s.winner) eliminate(s, i, rng); });
  if (!s.winner && s.phase === 'play' && !s.players[s.turn].alive) endTurn(s, rng);
}

function checkWin(s) {
  const alive = s.players.filter((p) => p.alive);
  const ids = (roles) => s.players.filter((p) => roles.includes(p.role)).map((p) => p.id);
  if (!alive.some((p) => p.role === 'cst')) {
    if (alive.length === 1 && alive[0].role === 'phanboi') { s.winner = [alive[0].id]; s.winTeam = 'phanboi'; } else { s.winner = ids(['cuop']); s.winTeam = 'cuop'; }
  } else if (!alive.some((p) => p.role === 'cuop' || p.role === 'phanboi')) { s.winner = ids(['cst', 'pho']); s.winTeam = 'luat'; }
  if (s.winner) { s.phase = 'end'; s.pending = null; }
}

// ---------- Lượt ----------
function startTurn(s, rng) {
  s.fresh = []; // trang bị 1 lần đặt ở lượt trước: từ giờ dùng được
  s.lastFlip = null; // dòng "vừa lật bài" chỉ giữ trong lượt của nó
  for (let guard = 0; guard < 20 && !s.winner; guard++) {
    const pi = s.turn;
    const p = s.players[pi];
    redeal(s, p, rng);
    const no = has(p, 'no');
    if (no) {
      const c = check(s, pi, 'Dynamite', (x) => !boom(x), rng);
      p.eq.splice(p.eq.indexOf(no), 1);
      if (boom(c)) {
        s.discard.push(no);
        log(s, `💥 Dynamite phát nổ trước mặt ${p.id}`);
        damage(s, pi, 3, rng);
        if (s.winner) return;
        if (!p.alive) { advance(s); continue; }
      } else { // chuyền cho người kế tiếp chưa có Dynamite; ai cũng có rồi thì nằm lại
        let j = nextAlive(s, pi);
        while (j !== pi && has(s.players[j], 'no')) j = nextAlive(s, j);
        s.players[j].eq.push(no);
      }
    }
    const tu = has(p, 'tu');
    if (tu) {
      const c = check(s, pi, 'Jail', (x) => isHeart(p, x), rng);
      p.eq.splice(p.eq.indexOf(tu), 1);
      s.discard.push(tu);
      if (!isHeart(p, c)) { log(s, `${p.id} bị giam, mất lượt`); advance(s); continue; }
      log(s, `${p.id} vượt ngục thành công`);
    }
    if (!ghost(p) && has(p, 'daudoc')) { // Rattlesnake: lật ra ♠ thì mất 1 máu, lá vẫn nằm đó
      const c = check(s, pi, 'Rattlesnake', (x) => x.s !== 3, rng);
      if (c && c.s === 3) {
        log(s, `☠️ ${p.id} trúng độc, mất 1 máu`);
        damage(s, pi, 1, rng);
        if (s.winner) return;
        if (!p.alive) { advance(s); continue; }
      }
    }
    s.bangUsed = 0; s.swapUsed = false; s.holyUsed = false; s.joseUsed = 0;
    if (is(p, 'vera')) { s.phase = 'copy'; return; }
    drawStep(s, pi, rng);
    return;
  }
}

// Bước bốc bài: ai có khả năng phải chọn trước khi bốc thì dừng lại chờ chọn.
function drawStep(s, pi, rng) {
  const p = s.players[pi];
  if (is(p, 'moctui') && s.players.some((q, i) => i !== pi && q.alive && q.hand.length)) { s.phase = 'steal'; return; }
  if (is(p, 'thamtu')) { // Kit Carlson: rút 3 lá trên cùng ra xem (chỉ mình thấy), giữ 2 trả 1
    s.scoutCards = [];
    for (let k = 0; k < 3; k++) { refill(s, rng); const c = s.deck.pop(); if (c) s.scoutCards.push(c); }
    if (s.scoutCards.length) { s.phase = 'scout'; return; }
  }
  if (is(p, 'boibai') && s.discard.length) { s.phase = 'dig'; return; } // Pedro Ramirez: chọn lấy lá trên cùng chồng bỏ hay bốc thường
  if (is(p, 'pat') && s.players.some((q) => q.alive && q.eq.length)) { s.phase = 'pat'; return; }
  drawPhase(s, pi, rng, null);
}

// Bốc đầu lượt (thường là 2 lá), áp dụng các chức năng liên quan. from: id người bị Jesse Jones rút lá đầu; dug: Pedro Ramirez lấy lá đầu từ chồng bỏ.
function drawPhase(s, pi, rng, from, dug = false) {
  const p = s.players[pi];
  let n = is(p, 'noface') ? 1 + p.max - p.hp : is(p, 'pixie') ? 3 : 2;
  if (from) {
    const q = s.players[idx(s, from)];
    p.hand.push(q.hand.splice(Math.floor(rng() * q.hand.length), 1)[0]);
    log(s, `${p.id} móc túi ${q.id}`);
    n--;
  }
  if (dug) {
    p.hand.push(s.discard.pop());
    log(s, `${p.id} bới 1 lá từ chồng bỏ`);
    n--;
  }
  const got = draw(s, pi, n, rng);
  if (is(p, 'gapthoi') && got.length === 2) {
    s.lastFlip = { by: p.id, why: 'Black Jack', card: got[1] };
    if (got[1].s <= 1) draw(s, pi, 1, rng);
  }
  s.phase = 'play';
  wanderers(s, rng);
}
function nextAlive(s, from) {
  const n = s.players.length;
  for (let k = 1; k <= n; k++) { const j = (from + k) % n; if (s.players[j].alive) return j; }
  return from;
}
function advance(s) { s.turn = nextAlive(s, s.turn); }
function endTurn(s, rng) { advance(s); startTurn(s, rng); }

// ---------- Phản ứng ----------
function responder(s) {
  const pd = s.pending;
  if (!pd) return null;
  return pd.kind === 'duel' ? pd.turnOf : pd.kind === 'brawl' ? pd.from : pd.queue[0];
}
// Né được 1 lần (bằng lá hoặc Barrel): đòn của Slab the Killer cần 2 lần.
function dodged(s, pi, rng) {
  const pd = s.pending;
  pd.left = (pd.left ?? pd.need2 ?? 1) - 1;
  if (pd.left <= 0) { pd.queue.shift(); delete pd.left; }
}

// s.pending có thể lồng nhau: việc phải hỏi xen ngang (Backfire, Saved!, Escape, Shotgun…) giữ việc đang dở ở `back`, xong thì quay lại.
const HURTS = ['ban', 'loat', 'phuckich', 'bandidos']; // đòn gây mất máu: hồn ma được bỏ qua
const TOSS = ['poker', 'tornado', 'shotgun']; // bắt bỏ 1 lá: ai hết bài thì được bỏ qua
function settle(s, rng) {
  while (s.pending && s.pending.kind !== 'duel') {
    const pd = s.pending;
    if (!pd.queue.length) {
      s.pending = pd.back || null;
      if (pd.kind === 'poker' && pd.pot.length) {
        if (pd.pot.some((c) => c.r === 1)) { s.discard.push(...pd.pot); log(s, 'Poker: có người bỏ lá A, không ai được lấy bài'); }
        else s.pending = { kind: 'pokerpick', from: pd.from, queue: [pd.from], pot: pd.pot, back: s.pending };
      }
      continue;
    }
    const pi = idx(s, pd.queue[0]);
    const p = s.players[pi];
    const skip = () => { pd.queue.shift(); delete pd.left; };
    if (!p.alive || (ghost(p) && HURTS.includes(pd.kind))) { skip(); continue; }
    if (TOSS.includes(pd.kind) && !p.hand.length) { skip(); if (pd.kind === 'tornado') draw(s, pi, 2, rng); continue; }
    if (pd.kind === 'brawl' && !p.eq.length) { skip(); if (p.hand.length) tryGrab(s, idx(s, pd.from), p, 'hand', 'pha', rng); continue; } // chỉ có bài trên tay thì khỏi hỏi
    const barrels = (works(s, p) && has(p, 'thung') ? 1 : 0) + (is(p, 'napgioi') ? 1 : 0); // mỗi Barrel (thật / của Jourdonnais) lật 1 lần
    if (pd.need === 'ne' && pd.barrel.filter((x) => x === p.id).length < barrels) {
      pd.barrel.push(p.id);
      const c = check(s, pi, 'Barrel', (x) => isHeart(p, x), rng);
      if (isHeart(p, c)) { log(s, `${p.id} núp sau Barrel`); dodged(s, pi, rng); }
      continue;
    }
    break;
  }
  if (!s.pending && !s.winner) {
    s.phase = 'play';
    if (!s.players[s.turn].alive) endTurn(s, rng); // người đang tới lượt gục (vd thua đấu tay đôi)
  }
}

function takeHit(s, pi, rng) {
  const pd = s.pending; // damage() có thể kết thúc ván và xoá s.pending
  const p = s.players[pi];
  // Saved!: người khác đang ngoài lượt mà cầm lá này thì được hỏi trước khi mất máu.
  // shortcut: chỉ cứu được đòn đánh, chưa cứu được Dynamite / Rattlesnake (lật ngay đầu lượt, không dừng lại hỏi)
  const saver = !pd.asked && !ghost(p) && s.players.find((x, i) => x.alive && x !== p && i !== s.turn && x.hand.some((c) => c.t === 'saved'));
  if (saver) { pd.asked = true; s.pending = { kind: 'save', from: p.id, queue: [saver.id], back: pd }; return; }
  const n = ghost(p) ? 0 : (pd.dmg || 1) - (pd.cut || 0);
  delete pd.asked; delete pd.cut;
  const foe = s.players[idx(s, pd.from)];
  if (n > 0) {
    log(s, `${p.id} mất ${n} máu`);
    const wanted = works(s, p) && has(p, 'treo'); // xem trước khi mất máu: gục thì lá Bounty bị bỏ
    damage(s, pi, n, rng);
    if (wanted && foe !== p && foe.alive && !s.winner) bounty(s, idx(s, foe.id), rng);
    for (let k = 0; k < n && is(p, 'tradua') && p.alive && foe !== p && foe.hand.length; k++) { // tự thách đấu rồi thua thì không tính
      p.hand.push(grab(foe, 'hand', rng));
      log(s, `${p.id} trả đũa, rút 1 lá của ${foe.id}`);
    }
    if (s.pending !== pd) return;
  }
  if (pd.kind === 'duel') {
    s.pending = pd.back || null;
    const bi = idx(s, pd.b); // Molly Stark: đấu xong mới bốc, mỗi lá Bang! đã đánh 1 lá
    if (pd.owed && s.players[bi].alive) draw(s, bi, pd.owed, rng);
  } else { pd.queue.shift(); delete pd.left; }
  if (n > 0 && p.alive && foe !== p && foe.alive && works(s, foe) && has(foe, 'gun')?.t === 'shotgun') s.pending = { kind: 'shotgun', from: foe.id, queue: [p.id], back: s.pending };
}

// Lấy (mode 'cuop') hoặc phá ('pha') 1 lá của tp. Người bị nhắm cầm Escape thì được hỏi trước.
const canGrab = (tp, which) => (which === 'hand' ? tp.hand.length > 0 : tp.eq.some((c) => c.id === which));
function snatch(s, pi, tp, which, mode, rng) {
  const c = grab(tp, which, rng);
  if (mode === 'cuop') s.players[pi].hand.push(c); else s.discard.push(c);
  log(s, `${s.players[pi].id} ${mode === 'cuop' ? 'lấy' : 'phá'} 1 lá của ${tp.id}`);
}
function tryGrab(s, pi, tp, which, mode, rng) {
  if (!tp.hand.some((c) => c.t === 'escape')) { snatch(s, pi, tp, which, mode, rng); return; }
  s.pending = { kind: 'grab', from: s.players[pi].id, queue: [tp.id], which, mode, brown: true, back: s.pending };
  s.phase = 'react';
}

// Trả lời các câu hỏi không phải "né hay chịu đòn". Trả về câu báo lỗi, hoặc undefined nếu xong.
function answer(s, pi, action, played, rng) {
  const pd = s.pending, p = s.players[pi];
  const toss = (n) => { // rút đúng n lá khác nhau trên tay theo action.cards
    const ids = Array.isArray(action.cards) ? [...new Set(action.cards)] : [];
    return ids.length === n && ids.every((x) => p.hand.some((c) => c.id === x)) ? ids.map((x) => take(p.hand, x)) : null;
  };
  if (pd.kind === 'save') {
    if (action.card != null) {
      const c = p.hand.find((x) => x.id === action.card && x.t === 'saved');
      if (!c) return 'Cần lá Saved!';
      played(c);
      pd.back.cut = 1;
      log(s, `${p.id} cứu ${pd.from} khỏi mất 1 máu`);
    }
    s.pending = pd.back;
    takeHit(s, idx(s, pd.from), rng);
  } else if (pd.kind === 'grab') {
    pd.queue.shift();
    snatch(s, idx(s, pd.from), p, pd.which, pd.mode, rng);
  } else if (pd.kind === 'brawl') { // người đánh Brawl chọn lá của từng người
    const tp = s.players[idx(s, pd.queue[0])];
    if (!canGrab(tp, action.which)) return 'Chọn 1 lá trên tay hoặc 1 trang bị.';
    pd.queue.shift();
    tryGrab(s, pi, tp, action.which, 'pha', rng);
  } else if (pd.kind === 'bandidos') {
    if (action.cards == null) { takeHit(s, pi, rng); return undefined; }
    const n = Math.min(2, p.hand.length), cards = n ? toss(n) : null;
    if (!cards) return n ? `Bỏ đúng ${n} lá, hoặc chịu mất 1 máu.` : 'Hết bài rồi, phải chịu mất 1 máu.';
    s.discard.push(...cards);
    log(s, `${p.id} bỏ ${n} lá để thoát Bandidos`);
    pd.queue.shift();
  } else if (pd.kind === 'pokerpick') {
    const ids = Array.isArray(action.cards) ? [...new Set(action.cards)] : [];
    if (ids.length > 2 || !ids.every((x) => pd.pot.some((c) => c.id === x))) return 'Lấy tối đa 2 lá trong số các lá vừa bỏ.';
    p.hand.push(...ids.map((x) => take(pd.pot, x)));
    s.discard.push(...pd.pot.splice(0));
    log(s, `${p.id} thắng Poker, lấy ${ids.length} lá`);
    pd.queue.shift();
  } else { // poker, tornado, shotgun: bỏ 1 lá tự chọn
    const cards = toss(1);
    if (!cards) return 'Chọn 1 lá trên tay để bỏ.';
    (pd.kind === 'poker' ? pd.pot : s.discard).push(...cards);
    log(s, `${p.id} bỏ 1 lá${pd.kind === 'shotgun' ? ' (Shotgun)' : ''}`);
    if (pd.kind === 'tornado') draw(s, pi, 2, rng);
    pd.queue.shift();
  }
  return undefined;
}

// Mọi người còn sống trừ pi, theo thứ tự ghế tính từ người kế pi; card: lá đánh cả bàn (bỏ người không bị lá đó ảnh hưởng).
function othersQueue(s, pi, card = null) {
  const n = s.players.length;
  return Array.from({ length: n - 1 }, (_, k) => s.players[(pi + 1 + k) % n]).filter((q) => q.alive && !(card && immune(q, card))).map((q) => q.id);
}

// Fanning: những người ở khoảng cách 1 tính từ mục tiêu đầu, trừ người đánh.
const beside = (s, pi, ti) => s.players.filter((q, i) => q.alive && i !== pi && i !== ti && distance(s, ti, i) === 1).map((q) => q.id);

function startPending(s, pd, rng) {
  s.pending = { barrel: [], ...pd };
  s.phase = 'react';
  settle(s, rng);
}

const canEscape = (pd) => !!pd.brown && pd.kind !== 'brawl' && !pd.fought; // Duel: chỉ huỷ được lúc mới bị thách
// Lá này dùng được như loại `need` không (Calamity Janet: Bang! ↔ Missed!).
const lemat = (s, p) => s.players[s.turn] === p && has(p, 'gun')?.t === 'lemat'; // LeMat: trong lượt mình lá nào cũng dùng như Bang!
const counts = (s, p, c, need) => {
  if (is(p, 'khonglo') && need === 'ne') return false; // Big Spencer: không dùng Missed! và các lá thay Missed!
  if (need === 'ban' && lemat(s, p)) return true;
  if (c.t === need || (need === 'ne' && (c.t === 'lach' || c.t === 'backfire' || is(p, 'elena')))) return true; // Elena Fuente: lá nào cũng thay được Missed!
  return is(p, 'haisung') && ((need === 'ne' && c.t === 'ban') || (need === 'ban' && c.t === 'ne'));
};

// ---------- Hành động ----------
const take = (arr, id) => { const k = arr.findIndex((c) => c.id === id); return k < 0 ? null : arr.splice(k, 1)[0]; };
// Lấy 1 lá của người khác: 'hand' = ngẫu nhiên trên tay, hoặc id 1 trang bị.
const grab = (tp, which, rng) => (which === 'hand'
  ? (tp.hand.length ? tp.hand.splice(Math.floor(rng() * tp.hand.length), 1)[0] : null)
  : take(tp.eq, which));
// Đang bỏ bài thừa mà hồi máu / bớt bài đủ mức thì xong lượt luôn.
function discardDone(s, pi, rng) {
  const p = s.players[pi];
  if (s.phase === 'discard' && s.turn === pi && p.hand.length <= handLimit(p)) endTurn(s, rng);
}
const done = (s, rng) => { sweep(s, rng); wanderers(s, rng); return { ok: true, state: s }; };

export function apply(state, id, action, rng = Math.random, now = Date.now()) {
  if (state.winner) return fail('Ván đã kết thúc.');
  const s = structuredClone(state);
  s.clock = now;
  if (s.docOffer && now >= s.docOffer.until) s.docOffer = null;
  const pi = idx(s, id);
  const p = s.players[pi];
  if (!p || !p.alive) return fail('Bạn không còn trong ván.');
  const type = action?.type;

  if (s.phase === 'pick') {
    if (type !== 'pick' || p.char || !p.offer.includes(action.char)) return fail('Hãy chọn 1 trong 2 chức năng được chia.');
    p.char = action.char;
    if (s.players.every((x) => x.char)) begin(s, rng);
    return { ok: true, state: s };
  }

  // Lemonade Jim: hồi theo người khác (bỏ 1 lá) hoặc bỏ qua.
  if (type === 'doc') {
    if (!s.docOffer || s.docOffer.id !== id) return fail('Không có lời mời hồi máu.');
    s.docOffer = null;
    if (action.card == null) return done(s, rng);
    if (!p.hand.some((c) => c.id === action.card)) return fail('Bạn không có lá này.');
    s.discard.push(take(p.hand, action.card));
    heal(s, p, 1);
    log(s, `${id} hồi máu theo (Lemonade Jim)`);
    discardDone(s, pi, rng);
    return done(s, rng);
  }

  // Sid Ketchum: bỏ 2 lá hồi 1 máu, lúc nào cũng được.
  if (type === 'heal2') {
    const ids = [...new Set(action.cards || [])];
    if (!is(p, 'langvuon') || ids.length !== 2 || !ids.every((x) => p.hand.some((c) => c.id === x))) return fail('Chọn đúng 2 lá trên tay.');
    if (!hurt(p)) return fail('Không hồi máu được lúc này.');
    ids.forEach((x) => s.discard.push(take(p.hand, x)));
    heal(s, p, 1);
    discardDone(s, pi, rng);
    return done(s, rng);
  }

  // General Store: lần lượt mỗi người lấy 1 lá trên quầy; người cuối nhận lá còn lại.
  if (s.phase === 'store') {
    if (type !== 'store' || s.store.queue[0] !== id) return fail('Đang chờ người khác chọn ở General Store.');
    const c = take(s.store.cards, action.card);
    if (!c) return fail('Chọn 1 lá trên quầy.');
    p.hand.push(c);
    s.store.queue.shift();
    if (s.store.queue.length === 1) s.players[idx(s, s.store.queue.shift())].hand.push(s.store.cards.pop());
    if (!s.store.queue.length) { s.store = null; s.phase = 'play'; }
    return done(s, rng);
  }

  if (s.phase === 'react') {
    if (type !== 'respond' || responder(s) !== id) return fail('Đang chờ người bị nhắm phản ứng.');
    const pd = s.pending;
    const need = pd.kind === 'duel' ? 'ban' : pd.need;
    const foe = pd.kind === 'duel' ? (id === pd.a ? pd.b : pd.a) : pd.from;
    // Đánh 1 lá trên tay hoặc trang bị né để phản ứng; cho cả bàn thấy lá đó.
    const played = (c, hat = false) => {
      s.discard.push(take(hat ? p.eq : p.hand, c.id));
      if (!hat && is(p, 'molly') && s.turn !== pi) { if (pd.kind === 'duel') pd.owed = (pd.owed || 0) + 1; else draw(s, pi, 1, rng); }
      s.lastPlay = { by: id, card: { t: c.t, s: c.s, r: c.r }, target: foe };
      log(s, `${id} đánh ${NAME[c.t] || `1 lá thay ${NAME[need]}`}${pd.kind === 'duel' ? ' (đấu tay đôi)' : ''}`);
    };
    const esc = action.card != null && canEscape(pd) && p.hand.find((x) => x.id === action.card && x.t === 'escape');
    if (esc) { // Escape: huỷ tác dụng của lá nâu (không phải Bang!) đang nhắm vào mình
      played(esc);
      if (pd.kind === 'duel') s.pending = pd.back || null; else { pd.queue.shift(); delete pd.left; }
    } else if (!need) {
      const err = answer(s, pi, action, played, rng);
      if (err) return fail(err);
    } else if (action.card != null) {
      const hat = need === 'ne' && works(s, p) && p.eq.find((x) => x.id === action.card && DODGE_EQ.includes(x.t) && !isFresh(s, x));
      const c = hat || p.hand.find((x) => x.id === action.card);
      if (!c || !(hat || counts(s, p, c, need))) return fail(need === 'ne' ? 'Cần lá Missed!' : 'Cần lá Bang!');
      played(c, !!hat);
      if (c.t === 'lach' || c.t === 'bua') draw(s, pi, 1, rng); // Dodge / Bible: né rồi bốc 1
      if (pd.kind === 'duel') { pd.turnOf = pd.turnOf === pd.a ? pd.b : pd.a; pd.fought = true; } else if (need === 'ne') {
        dodged(s, pi, rng);
        if (c.t === 'backfire') { log(s, `${id} bắn trả ${pd.from}`); s.pending = { kind: 'ban', how: 'bắn trả', from: id, queue: [pd.from], need: 'ne', barrel: [], back: pd }; }
      } else pd.queue.shift();
    } else takeHit(s, pi, rng);
    settle(s, rng);
    return done(s, rng);
  }

  if (s.turn !== pi) return fail('Chưa tới lượt bạn.');

  if (s.phase === 'copy') { // Vera Custer (mượn của Greygory Deck thì được 2 nhân vật Greygory đang cầm)
    const q = s.players[idx(s, action?.target)];
    if (type !== 'copy' || !q || !q.alive || q === p) return fail('Chọn 1 người khác còn sống để mượn khả năng.');
    p.extra = charsOf(q).filter((c) => c !== 'datai');
    log(s, `${id} (Vera Custer) mượn khả năng ${p.extra.map((c) => CHARS[c].name).join(' và ')}`);
    drawStep(s, pi, rng);
    return done(s, rng);
  }

  if (s.phase === 'pat') { // Pat Brennan: lấy 1 trang bị đang đặt trên bàn thay cho bốc bài
    if (type !== 'pat') return fail('Chọn 1 trang bị trên bàn hoặc bốc bình thường.');
    if (action.target == null) { drawPhase(s, pi, rng, null); return done(s, rng); }
    const q = s.players[idx(s, action.target)];
    const c = q?.alive && take(q.eq, action.card);
    if (!c) return fail('Chọn 1 trang bị đang đặt trên bàn.');
    p.hand.push(c);
    s.phase = 'play';
    log(s, `${id} lấy 1 trang bị trước mặt ${q.id} thay vì bốc bài`);
    return done(s, rng);
  }

  if (s.phase === 'steal') {
    if (type !== 'steal') return fail('Chọn người để móc túi (hoặc bốc bình thường).');
    const t = action.target ?? null;
    if (t !== null) {
      const q = s.players[idx(s, t)];
      if (!q || !q.alive || q.id === id || !q.hand.length) return fail('Người này không có bài để móc.');
    }
    drawPhase(s, pi, rng, t);
    return done(s, rng);
  }

  if (s.phase === 'dig') {
    if (type !== 'dig') return fail('Chọn lấy lá từ chồng bỏ hoặc bốc bình thường.');
    drawPhase(s, pi, rng, null, action.take === true && s.discard.length > 0);
    return done(s, rng);
  }

  if (s.phase === 'scout') {
    if (type !== 'scout') return fail('Chọn 1 lá trả về đầu chồng bài.');
    const cards = s.scoutCards;
    const back = cards.length >= 3 ? take(cards, action.back) : null;
    if (cards.length >= 3 && !back) return fail('Chọn 1 trong 3 lá để trả về.');
    if (back) s.deck.push(back);
    p.hand.push(...cards.splice(0));
    s.scoutCards = null;
    s.phase = 'play';
    return done(s, rng);
  }

  if (s.phase === 'discard') {
    if (type !== 'discard' || !Array.isArray(action.cards)) return fail('Hãy chọn lá để bỏ.');
    const need = p.hand.length - handLimit(p);
    const ids = [...new Set(action.cards)];
    if (ids.length !== need || !ids.every((x) => p.hand.some((c) => c.id === x))) return fail(`Bỏ đúng ${need} lá.`);
    dropExcess(s, pi, ids.map((x) => take(p.hand, x)));
    endTurn(s, rng);
    return done(s, rng);
  }

  if (s.phase !== 'play') return fail('Thao tác không hợp lệ.');
  if (type === 'end') {
    if (ghost(p)) dropExcess(s, pi, p.hand.splice(0)); // hồn ma phải bỏ hết bài
    if (p.hand.length > handLimit(p)) s.phase = 'discard'; else endTurn(s, rng);
    return done(s, rng);
  }
  if (type === 'swap') { // Flint Westwood: đưa 1 lá, rút ngẫu nhiên 2 lá của người khác
    const ti = idx(s, action.target);
    const tp = s.players[ti];
    if (!is(p, 'taybuon') || s.swapUsed) return fail('Lượt này không đổi bài được nữa.');
    if (!tp || !tp.alive || ti === pi || !tp.hand.length) return fail('Chọn người còn bài trên tay.');
    if (!p.hand.some((c) => c.id === action.card)) return fail('Chọn 1 lá trên tay để đưa.');
    const got = [];
    for (let k = 0; k < 2 && tp.hand.length; k++) got.push(grab(tp, 'hand', rng));
    tp.hand.push(take(p.hand, action.card));
    p.hand.push(...got);
    s.swapUsed = true;
    log(s, `${id} đổi 1 lá lấy ${got.length} lá của ${tp.id}`);
    return done(s, rng);
  }
  if (type === 'jose') { // José Delgado: bỏ 1 trang bị thường (viền xanh dương ở bản gốc) để bốc 2
    const c = p.hand.find((x) => x.id === action.card);
    if (!is(p, 'jose') || (s.joseUsed || 0) >= 2) return fail('Lượt này không dùng được nữa.');
    if (!c || !EQUIP.includes(c.t) || ONESHOT.includes(c.t)) return fail('Chọn 1 lá trang bị trên tay (không phải loại dùng 1 lần).');
    s.discard.push(take(p.hand, c.id));
    s.joseUsed = (s.joseUsed || 0) + 1;
    draw(s, pi, 2, rng);
    log(s, `${id} bỏ 1 trang bị để bốc 2 lá`);
    return done(s, rng);
  }
  if (type === 'holyday') { // Doc Holyday: bỏ 2 lá để bắn, không tính vào lượt Bang!
    const ids = [...new Set(Array.isArray(action.cards) ? action.cards : [])];
    const cards = ids.map((x) => p.hand.find((c) => c.id === x));
    const ti = idx(s, action.target), tp = s.players[ti];
    if (!is(p, 'holyday') || s.holyUsed) return fail('Lượt này không dùng được nữa.');
    if (cards.length !== 2 || cards.some((c) => !c)) return fail('Chọn đúng 2 lá trên tay.');
    if (!tp || !tp.alive || ti === pi || distance(s, pi, ti) > rangeOf(p)) return fail('Chọn người trong tầm bắn.');
    if (cards.every((c) => immune(tp, c))) return fail('Apache Kid không bị ảnh hưởng nếu cả 2 lá đều là ♦.');
    ids.forEach((x) => s.discard.push(take(p.hand, x)));
    s.holyUsed = true;
    log(s, `${id} bỏ 2 lá để bắn ${tp.id}`);
    startPending(s, { kind: 'ban', from: id, queue: [tp.id], need: 'ne' }, rng);
    return done(s, rng);
  }
  if (type === 'gamble') {
    if (!is(p, 'lieumang') || p.hp <= 1) return fail('Không dùng được (cần còn hơn 1 máu).');
    p.hp--;
    draw(s, pi, 2, rng);
    log(s, `${id} liều mạng: mất 1 máu, bốc 2 lá`);
    return done(s, rng);
  }
  if (type === 'use') {
    const c = p.eq.find((x) => x.id === action.card && ONESHOT.includes(x.t));
    if (!c) return fail('Bạn không có trang bị này.');
    if (isFresh(s, c)) return fail('Vừa đặt ra, từ lượt sau mới dùng được.');
    if (DODGE_EQ.includes(c.t)) return fail(`${NAME[c.t]} chỉ dùng khi bị bắn.`);
    const ti = typeof action.target === 'string' ? idx(s, action.target) : -1;
    const tp = s.players[ti];
    const ok = tp && tp.alive && ti !== pi;
    if (ok && immune(tp, c)) return fail(NO_DIAMOND);
    if (c.t === 'binhnuoc' && !hurt(p)) return fail('Không hồi máu được lúc này.');
    if (c.t === 'sunggiau' && (!ok || distance(s, pi, ti) > 1)) return fail('Derringer chỉ bắn người ở khoảng cách 1.');
    if (c.t === 'dao' && (!ok || distance(s, pi, ti) > 1)) return fail('Knife chỉ đánh người ở khoảng cách 1.');
    if ((c.t === 'xetho' || c.t === 'vucong' || c.t === 'sungbo') && !ok) return fail('Chọn người.');
    if (c.t === 'oquay' && (!ok || distance(s, pi, ti) > rangeOf(p))) return fail('Ngoài tầm.');
    if ((c.t === 'xetho' || c.t === 'vucong') && action.which === 'hand' && !tp.hand.length) return fail('Người đó không còn bài trên tay.');
    s.discard.push(take(p.eq, c.id));
    s.lastPlay = { by: id, card: { t: c.t, s: c.s, r: c.r }, target: ok ? tp.id : null };
    if (c.t === 'binhnuoc') { heal(s, p, 1); log(s, `${id} uống Canteen`); }
    if (c.t === 'xetho' || c.t === 'vucong') {
      const got = grab(tp, action.which, rng);
      if (!got) return fail('Chọn 1 lá trên tay hoặc 1 trang bị.');
      if (c.t === 'xetho') { p.hand.push(got); log(s, `${id} dùng Conestoga lấy 1 lá của ${tp.id}`); } else { s.discard.push(got); log(s, `${id} dùng Can Can phá 1 lá của ${tp.id}`); }
    }
    if (c.t === 'ngutram') { draw(s, pi, 3, rng); log(s, `${id} dùng Pony Express bốc 3 lá`); }
    if (c.t === 'sungbo' || c.t === 'oquay') {
      const how = c.t === 'sungbo' ? 'bắn từ xa' : 'bắn ổ quay vào';
      log(s, `${id} ${how} ${tp.id}`);
      startPending(s, { kind: 'ban', how, from: id, queue: [tp.id], need: 'ne' }, rng);
    }
    if (c.t === 'daibac') {
      log(s, `${id} nã Howitzer cả làng`);
      startPending(s, { kind: 'loat', from: id, queue: othersQueue(s, pi, c), need: 'ne' }, rng);
    }
    if (c.t === 'sunggiau' || c.t === 'dao') {
      if (c.t === 'sunggiau') draw(s, pi, 1, rng);
      log(s, `${id} ${c.t === 'dao' ? 'phóng dao vào' : 'bắn lén'} ${tp.id}`);
      startPending(s, { kind: 'ban', how: c.t === 'dao' ? 'phóng dao vào' : 'bắn lén', from: id, queue: [tp.id], need: 'ne' }, rng);
    }
    return done(s, rng);
  }
  if (type !== 'play') return fail('Thao tác không hợp lệ.');
  const card = p.hand.find((c) => c.id === action.card);
  if (!card) return fail('Bạn không có lá này.');
  const ti = typeof action.target === 'string' ? idx(s, action.target) : -1;
  const tp = s.players[ti];
  const needTarget = () => tp && tp.alive && ti !== pi;
  const use = () => { s.discard.push(take(p.hand, card.id)); };
  const t = (action.as === 'ban' && lemat(s, p)) || (card.t === 'ne' && is(p, 'haisung')) ? 'ban' : card.t; // Calamity Janet: Missed! dùng như Bang!; LeMat: lá nào cũng được
  if (t !== 'duel' && needTarget() && immune(tp, card)) return fail(NO_DIAMOND);
  const ex = NEEDS_EXTRA.includes(t) && action.extra !== card.id && p.hand.find((c) => c.id === action.extra);
  if (NEEDS_EXTRA.includes(t) && !ex) return fail('Chọn thêm 1 lá trên tay để bỏ kèm.');
  const useExtra = () => { use(); s.discard.push(take(p.hand, ex.id)); };

  switch (t) {
    case 'ban': case 'fanning': {
      if (!needTarget()) return fail('Chọn người để bắn.');
      if (s.bangUsed >= bangLimit(p)) return fail('Lượt này bạn đã bắn đủ số lần.');
      if (distance(s, pi, ti) > rangeOf(p)) return fail('Ngoài tầm bắn.');
      const aim = action.aim != null && t === 'ban' && action.aim !== card.id && p.hand.find((c) => c.id === action.aim && c.t === 'aim');
      if (action.aim != null && !aim) return fail('Aim chỉ đánh kèm Bang!');
      const second = t === 'fanning' ? beside(s, pi, ti) : [];
      if (second.length && !second.includes(action.target2)) return fail('Chọn thêm 1 người ở cạnh mục tiêu đầu.');
      use(); s.bangUsed++;
      if (aim) s.discard.push(take(p.hand, aim.id));
      log(s, `${id} bắn ${tp.id}${aim ? ' (kèm Aim)' : ''}${second.length ? ` và ${action.target2}` : ''}`);
      startPending(s, { kind: 'ban', from: id, queue: [tp.id], need: 'ne', need2: t === 'ban' && is(p, 'thep') ? 2 : 1, dmg: aim ? 2 : 1,
        back: second.length ? { kind: 'ban', from: id, queue: [action.target2], need: 'ne', barrel: [] } : null }, rng);
      break;
    }
    case 'ne': case 'lach': case 'backfire': return fail('Chỉ đánh lá này khi bị bắn.');
    case 'escape': return fail('Escape chỉ đánh khi bị người khác nhắm vào.');
    case 'saved': return fail('Saved! chỉ đánh ngoài lượt mình, khi người khác sắp mất máu.');
    case 'aim': return fail('Aim phải đánh kèm lá Bang!');
    case 'ghost':
      if (!tp || tp.alive) return fail('Chọn 1 người đã gục.');
      take(p.hand, card.id);
      Object.assign(tp, { alive: true, hp: 0, eq: [card] });
      log(s, `👻 ${tp.id} quay lại chơi nhờ Ghost`);
      break;
    case 'lastcall':
      if (!hurt(p)) return fail('Không hồi máu được lúc này.');
      use(); heal(s, p, 1);
      log(s, `${id} dùng Last Call`);
      break;
    case 'tomahawk':
      if (!needTarget() || distance(s, pi, ti) > 2) return fail('Tomahawk chỉ đánh người trong khoảng cách 2.');
      use();
      log(s, `${id} ném Tomahawk vào ${tp.id}`);
      startPending(s, { kind: 'ban', how: 'ném rìu vào', from: id, queue: [tp.id], need: 'ne', brown: true }, rng);
      break;
    case 'bandidos': case 'poker': case 'tornado': // Tornado: cả người đánh cũng bỏ 1 bốc 2
      use();
      log(s, `${id} đánh ${{ bandidos: 'Bandidos', poker: 'Poker', tornado: 'Tornado' }[t]}`);
      startPending(s, { kind: t, from: id, queue: [...(t === 'tornado' ? [id] : []), ...othersQueue(s, pi, card)], pot: [], brown: t !== 'tornado' }, rng);
      break;
    case 'bangbo': // ngoài lượt mình thì Beer chỉ tự dùng khi sắp gục (xem damage)
      if (aliveIdx(s).length <= 2) return fail('Chỉ còn 2 người: Beer không có tác dụng.');
      if (!hurt(p)) return fail('Không hồi máu được lúc này.');
      use(); heal(s, p, beer(p)); inviteJim(s, p);
      log(s, `${id} dùng Beer`);
      break;
    case 'ruou':
      use(); s.players.forEach((x) => { if (x.alive) heal(s, x, 1); });
      log(s, `${id} mời cả làng Saloon`);
      break;
    case 'dam':
      if (!needTarget() || distance(s, pi, ti) > 1) return fail('Chỉ đấm được người ở khoảng cách 1.');
      use();
      log(s, `${id} đấm ${tp.id}`);
      startPending(s, { kind: 'ban', how: 'đấm', from: id, queue: [tp.id], need: 'ne', brown: true }, rng);
      break;
    case 'ruoumanh': case 'audai': {
      if (t === 'ruoumanh' && (!tp || !tp.alive || !hurt(tp))) return fail('Chọn người đang mất máu.');
      useExtra();
      if (t === 'ruoumanh') { heal(s, tp, 1); log(s, `${id} mời ${tp.id} Tequila`); } else {
        log(s, `${id} gây Brawl: mỗi người khác mất 1 lá`);
        startPending(s, { kind: 'brawl', from: id, queue: othersQueue(s, pi, card) }, rng);
      }
      break;
    }
    case 'bantia':
      if (!needTarget()) return fail('Chọn người để bắn.');
      useExtra();
      log(s, `${id} bắn tỉa ${tp.id}`);
      startPending(s, { kind: 'ban', how: 'bắn tỉa', from: id, queue: [tp.id], need: 'ne', brown: true }, rng);
      break;
    case 'taydai': {
      if (!needTarget()) return fail('Chọn người.');
      if (!canGrab(tp, action.which)) return fail('Chọn 1 lá trên tay hoặc 1 trang bị.');
      useExtra();
      tryGrab(s, pi, tp, action.which, 'cuop', rng);
      break;
    }
    case 'ruounong':
      if (!hurt(p)) return fail('Không hồi máu được lúc này.');
      useExtra(); heal(s, p, 2);
      log(s, `${id} uống Whisky`);
      break;
    case 'chophien': {
      use();
      const seats = aliveIdx(s);
      const k = seats.indexOf(pi);
      const queue = [...seats.slice(k), ...seats.slice(0, k)].map((i) => s.players[i].id);
      const cards = [];
      for (let n = 0; n < queue.length; n++) { refill(s, rng); const c = s.deck.pop(); if (c) cards.push(c); }
      log(s, `${id} mở General Store`);
      if (cards.length) { s.store = { cards, queue: queue.slice(0, cards.length) }; s.phase = 'store'; }
      break;
    }
    case 'cuop': case 'pha': {
      if (!needTarget()) return fail('Chọn người.');
      if (t === 'cuop' && distance(s, pi, ti) > 1) return fail('Ngoài tầm cướp.');
      if (!canGrab(tp, action.which)) return fail('Chọn 1 lá trên tay hoặc 1 trang bị.');
      use();
      tryGrab(s, pi, tp, action.which, t, rng);
      break;
    }
    case 'duel':
      if (!needTarget()) return fail('Chọn người để thách đấu.');
      use();
      log(s, `${id} thách ${tp.id} đấu tay đôi`);
      startPending(s, { kind: 'duel', from: id, a: id, b: tp.id, turnOf: tp.id, brown: true }, rng);
      break;
    case 'loat': case 'phuckich': {
      use();
      log(s, `${id} ${t === 'loat' ? 'bắn loạt' : 'phục kích'} cả làng`);
      startPending(s, { kind: t, from: id, queue: othersQueue(s, pi, card), need: t === 'loat' ? 'ne' : 'ban', brown: true }, rng);
      break;
    }
    case 'tiepte': case 'tieptelon':
      use(); draw(s, pi, t === 'tiepte' ? 2 : 3, rng);
      break;
    case 'tu':
      if (!needTarget() || tp.role === 'cst' || has(tp, 'tu')) return fail('Không bỏ tù người này được.');
      take(p.hand, card.id); tp.eq.push(card);
      log(s, `${id} tống ${tp.id} vào tù`);
      break;
    case 'treo': case 'daudoc': // đặt trước mặt 1 người khác
      if (!needTarget() || has(tp, t)) return fail(t === 'treo' ? 'Người này đã bị treo thưởng.' : 'Người này đã bị đầu độc.');
      take(p.hand, card.id); tp.eq.push(card);
      log(s, `${id} ${t === 'treo' ? 'treo thưởng' : 'đầu độc'} ${tp.id}`);
      break;
    default: {
      if (!EQUIP.includes(t)) return fail('Lá không hợp lệ.');
      const kind = kindOf(t);
      const old = has(p, kind);
      if (old && kind !== 'gun') return fail('Bạn đã có trang bị này.');
      if (old) { p.eq.splice(p.eq.indexOf(old), 1); s.discard.push(old); }
      take(p.hand, card.id); p.eq.push(card);
      if (ONESHOT.includes(t)) (s.fresh ||= []).push(card.id);
    }
  }
  s.lastPlay = { by: id, card: { t: card.t, s: card.s, r: card.r }, target: tp && ti !== pi ? tp.id : null };
  return done(s, rng);
}

// Bounty: làm người bị treo thưởng mất máu thì được bốc 1 lá.
function bounty(s, pi, rng) {
  draw(s, pi, 1, rng);
  log(s, `💰 ${s.players[pi].id} nhận thưởng: bốc 1 lá`);
}

// Bỏ qua người offline: chưa chọn chức năng → chọn lá đầu; đang bị nhắm → chịu mất máu;
// Jesse Jones → bốc bình thường; đến lượt → kết thúc lượt, bỏ bài thừa.
// stuck: id những người đang offline (do chủ bàn bỏ qua); không truyền thì áp dụng cho mọi người còn thiếu.
export function forceSkip(state, rng = Math.random, stuck = null) {
  if (state.winner) return state;
  const s = structuredClone(state);
  if (s.phase === 'pick') {
    s.players.forEach((p) => { if (!p.char && (!stuck || stuck.includes(p.id))) p.char = p.offer[0]; });
    if (s.players.every((p) => p.char)) begin(s, rng);
    return s;
  }
  if (s.phase === 'react') {
    const pd = s.pending, id = responder(s), one = (a) => [a[Math.floor(rng() * a.length)].id];
    const tp = pd.kind === 'brawl' && s.players[idx(s, pd.queue[0])];
    return apply(s, id, { type: 'respond', // mặc định: chịu đòn / không dùng lá
      ...(tp ? { which: tp.hand.length ? 'hand' : tp.eq[0].id } : {}),
      ...(TOSS.includes(pd.kind) ? { cards: one(s.players[idx(s, id)].hand) } : pd.kind === 'pokerpick' ? { cards: pd.pot.slice(0, 2).map((c) => c.id) } : {}) }, rng).state;
  }
  if (s.phase === 'copy') { drawStep(s, s.turn, rng); return s; } // giữ khả năng đang mượn
  if (['steal', 'dig', 'pat'].includes(s.phase)) { drawPhase(s, s.turn, rng, null); return s; }
  if (s.phase === 'scout') return apply(s, s.players[s.turn].id, { type: 'scout', back: s.scoutCards[0]?.id }, rng).state;
  if (s.phase === 'store') return apply(s, s.store.queue[0], { type: 'store', card: s.store.cards[0].id }, rng).state;
  const p = s.players[s.turn];
  const extra = [];
  while (p.hand.length > handLimit(p)) extra.push(p.hand.pop());
  dropExcess(s, s.turn, extra);
  endTurn(s, rng);
  wanderers(s, rng);
  return s;
}

export const nextTimer = (s) => (s.docOffer && !s.winner ? s.docOffer.until : null);
export function onTimer(state, now) {
  if (!state.docOffer || now < state.docOffer.until) return state;
  return { ...state, docOffer: null };
}

export function viewFor(s, id) {
  const mi = idx(s, id);
  if (mi < 0) return null;
  const me = s.players[mi];
  // Vai chỉ lộ: Sheriff, chính mình, hoặc khi ván kết thúc (người gục không lật vai)
  const reveal = (p) => p.role === 'cst' || p.id === id || s.winner;
  const picking = s.phase === 'pick';
  return {
    me: { id, role: me.role, hand: me.hand, alive: me.alive, range: rangeOf(me), char: me.char, chars: charsOf(me), offer: picking && !me.char ? me.offer : null, bangLimit: Math.min(99, bangLimit(me)), handLimit: handLimit(me) },
    players: s.players.map((p, i) => ({
      id: p.id, hp: p.hp, max: p.max, alive: p.alive, handCount: p.hand.length, eq: p.eq,
      role: reveal(p) ? p.role : null, dist: me.alive && p.alive && !picking ? distance(s, mi, i) : null,
      char: picking ? null : p.char, chars: picking ? [] : charsOf(p), picked: !!p.char, // chức năng chỉ công khai khi cả bàn chọn xong
    })),
    turn: picking ? null : s.phase === 'react' ? responder(s) : s.phase === 'store' ? s.store.queue[0] : s.players[s.turn].id,
    turnPlayer: s.players[s.turn].id,
    waitingOn: picking ? s.players.filter((p) => !p.char).map((p) => p.id) : undefined,
    phase: s.phase, bangUsed: s.bangUsed, swapUsed: !!s.swapUsed, holyUsed: !!s.holyUsed, joseUsed: s.joseUsed || 0, eqOff: !works(s, me), deckCount: s.deck.length,
    // General Store: chỉ người đang tới lượt chọn mới thấy các lá trên quầy; người khác chỉ biết còn mấy lá
    store: s.store ? { cards: s.store.queue[0] === id ? s.store.cards : null, count: s.store.cards.length, turn: s.store.queue[0] } : null,
    pending: s.pending && { kind: s.pending.kind, how: s.pending.how, from: s.pending.from, need: s.pending.need, a: s.pending.a, b: s.pending.b, responder: responder(s), victim: s.pending.queue?.[0], dmg: s.pending.back?.dmg || s.pending.dmg || 1,
      escape: canEscape(s.pending), which: s.pending.which, mode: s.pending.mode, pot: s.pending.kind === 'pokerpick' ? s.pending.pot : null, // Poker: bài bỏ ra chỉ lộ khi mọi người bỏ xong
      left: s.pending.left ?? s.pending.need2 ?? 1 },
    lastFlip: s.lastFlip, lastPlay: s.lastPlay || null, log: s.log,
    scout: s.phase === 'scout' && s.turn === mi ? s.scoutCards : null, // 3 lá Kit Carlson đang xem: chỉ mình thấy
    dig: s.phase === 'dig' ? s.discard.at(-1) : null, // lá trên cùng chồng bỏ: vốn ai cũng thấy
    lemat: lemat(s, me), fan: s.turn === mi && me.hand.some((c) => c.t === 'fanning') ? Object.fromEntries(s.players.map((q, i) => [q.id, q.alive && i !== mi ? beside(s, mi, i) : []])) : null,
    fresh: s.fresh || [], docOffer: s.docOffer?.id === id ? true : null, winner: s.winner, winTeam: s.winTeam,
  };
}
