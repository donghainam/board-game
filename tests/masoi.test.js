import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate, start, apply, viewFor, forceSkip, nextTimer, onTimer, SPECIAL } from '../masoi/engine.js';

const CFG = { wolves: 1, tientri: false, baove: false, phuthuy: false, thosan: false, cupid: false, soinguyen: false, soigayme: false, talkMin: 2 };
const T = 1_000_000;
const rng0 = () => 0;
// Ván với vai gán tay: roles[i] là vai của người 'P<i>'.
function game(roles, gm) {
  const ids = roles.map((_, i) => 'P' + i);
  const s = start(gm ? [...ids, gm] : ids, { config: { ...CFG, wolves: roles.filter((r) => r === 'soi').length, gm } }, rng0);
  s.players.forEach((p, i) => { p.role = roles[i]; p.wolf = ['soi', 'soinguyen', 'soigayme', 'soicon'].includes(roles[i]); });
  return s;
}
const A = (s, id, action, now = T) => {
  const r = apply(s, id, action, rng0, now);
  assert.equal(r.ok, true, `${id} ${JSON.stringify(action)}: ${r.error}`);
  return r.state;
};
const NO = (s, id, action, now = T) => assert.equal(apply(s, id, action, rng0, now).ok, false, `${id} ${JSON.stringify(action)} phải bị từ chối`);
const readyAll = (s, except = []) => s.players.filter((p) => p.alive && !except.includes(p.id)).reduce((st, p) => A(st, p.id, { type: 'night', ready: true }), s);
const alive = (s) => s.players.filter((p) => p.alive).map((p) => p.id);

test('validate', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  assert.equal(validate(ids, { ...CFG, wolves: 1 }), undefined);
  assert.match(validate(ids, { ...CFG, wolves: 3 }), /nửa/);
  assert.match(validate(ids, { ...CFG, wolves: 2, soinguyen: true }), /nửa/);
  assert.match(validate(ids.slice(0, 4), CFG), /5/);
  assert.match(validate(ids, { ...CFG, wolves: 2, tientri: true, baove: true, phuthuy: true, thosan: true }), /nhiều hơn/);
  const s = start(['a', 'b', 'c', 'd', 'e', 'f'], { config: { ...CFG, wolves: 2, tientri: true } });
  assert.deepEqual(s.players.map((p) => p.role).sort(), ['dan', 'dan', 'dan', 'soi', 'soi', 'tientri']);
});

test('sói phải thống nhất; dân phải sẵn sàng; sáng ra công bố người chết, không lật vai', () => {
  let s = game(['soi', 'soi', 'dan', 'dan', 'dan', 'dan', 'dan']);
  s = A(s, 'P0', { type: 'night', target: 'P2' });
  s = A(s, 'P1', { type: 'night', target: 'P3' });
  s = readyAll(s, ['P0', 'P1']);
  assert.equal(s.phase, 'night', 'sói chưa thống nhất');
  NO(s, 'P2', { type: 'night', target: 'P4' }); // dân không cắn được
  s = A(s, 'P1', { type: 'night', target: 'P2' });
  assert.equal(s.phase, 'elect');
  assert.deepEqual(s.news.deaths, ['P2']);
  const v = viewFor(s, 'P3');
  assert.equal(JSON.stringify(v).includes('"soi"'), false, 'không lộ vai');
});

test('dân chưa sẵn sàng thì đêm chưa xong; view của dân không lộ lựa chọn của sói', () => {
  let s = game(['soi', 'dan', 'dan', 'dan', 'dan']);
  s = A(s, 'P0', { type: 'night', target: 'P1' });
  s = readyAll(s, ['P0', 'P4']);
  assert.equal(s.phase, 'night');
  const json = JSON.stringify(viewFor(s, 'P4'));
  assert.equal(json.includes('P1"') && json.includes('target'), false);
  assert.equal(viewFor(s, 'P0').wolves.picks.P0, 'P1', 'sói thấy lựa chọn của đồng đội');
});

test('bảo vệ che đúng người thì không ai chết; không che 1 người 2 đêm liền', () => {
  let s = game(['soi', 'baove', 'dan', 'dan', 'dan', 'dan']);
  s = A(s, 'P0', { type: 'night', target: 'P2' });
  s = A(s, 'P1', { type: 'night', target: 'P2' });
  s = readyAll(s, ['P0', 'P1']);
  assert.deepEqual(s.news.deaths, []);
  s = { ...s, phase: 'night', night: 2, acts: {} };
  NO(s, 'P1', { type: 'night', target: 'P2' });
  A(s, 'P1', { type: 'night', target: 'P1' }); // tự che được
});

test('phù thuỷ: biết nạn nhân sau khi sói thống nhất; tự cứu + dùng độc cùng đêm; mỗi bình 1 lần', () => {
  let s = game(['soi', 'phuthuy', 'dan', 'dan', 'dan', 'dan', 'dan']);
  NO(s, 'P1', { type: 'night', save: false, poison: null });
  assert.equal(viewFor(s, 'P1').witch.victim, null);
  s = A(s, 'P0', { type: 'night', target: 'P1' });
  assert.equal(viewFor(s, 'P1').witch.victim, 'P1');
  assert.equal(JSON.stringify(viewFor(s, 'P2')).includes('victim'), false);
  s = readyAll(s, ['P0', 'P1']);
  s = A(s, 'P1', { type: 'night', save: true, poison: 'P0' });
  assert.deepEqual(s.news.deaths, ['P0']);
  assert.equal(s.winner?.length > 0, true, 'hết sói → dân thắng');
  assert.equal(s.winTeam, 'dan');
  let t = game(['soi', 'phuthuy', 'dan', 'dan', 'dan', 'dan', 'dan']);
  t.potions = { save: false, poison: false };
  t = A(t, 'P0', { type: 'night', target: 'P2' });
  NO(t, 'P1', { type: 'night', save: true, poison: null });
  NO(t, 'P1', { type: 'night', save: false, poison: 'P0' });
});

test('độc xuyên bảo vệ', () => {
  let s = game(['soi', 'phuthuy', 'baove', 'dan', 'dan', 'dan', 'dan']);
  s = A(s, 'P0', { type: 'night', target: 'P3' });
  s = A(s, 'P2', { type: 'night', target: 'P4' });
  s = readyAll(s, ['P0', 'P1', 'P2']);
  s = A(s, 'P1', { type: 'night', save: false, poison: 'P4' });
  assert.deepEqual(s.news.deaths.sort(), ['P3', 'P4']);
});

test('tiên tri: kết quả chỉ tiên tri thấy; người bị nguyền soi ra Sói', () => {
  let s = game(['soi', 'tientri', 'dan', 'dan', 'dan', 'dan', 'dan']);
  s = A(s, 'P1', { type: 'night', target: 'P0' });
  assert.deepEqual(viewFor(s, 'P1').seer, [{ target: 'P0', wolf: true, night: 1 }]);
  assert.equal(viewFor(s, 'P2').seer, undefined);
  NO(s, 'P1', { type: 'night', target: 'P2' }); // soi rồi không đổi
});

test('sói nguyền: biến thành sói, 1 lần; sói gây mê: người bị mê không bỏ phiếu', () => {
  let s = game(['soinguyen', 'soigayme', 'tientri', 'dan', 'dan', 'dan', 'dan']);
  s = A(s, 'P0', { type: 'night', target: 'P3', curse: true });
  s = A(s, 'P1', { type: 'night', target: 'P3', drug: 'P4' });
  s = A(s, 'P2', { type: 'night', target: 'P5' });
  s = readyAll(s, ['P0', 'P1', 'P2']);
  assert.deepEqual(s.news.deaths, []);
  assert.equal(s.players[3].wolf, true);
  assert.equal(viewFor(s, 'P3').me.converted, true);
  assert.equal(s.drugged, 'P4');
  assert.equal(s.curseUsed, true);
  // bầu già làng, thảo luận, bỏ phiếu
  for (const id of alive(s)) s = A(s, id, { type: 'vote', target: 'P5' });
  assert.equal(s.elder, 'P5');
  assert.equal(s.phase, 'talk');
  assert.equal(nextTimer(s), T + 2 * 60000);
  s = onTimer(s, T + 2 * 60000);
  assert.equal(s.phase, 'vote');
  NO(s, 'P4', { type: 'vote', target: 'P0' });
  assert.equal(viewFor(s, 'P0').waitingOn.includes('P4'), false);
  // đêm 2: không nguyền lần 2
  s = { ...s, phase: 'night', night: 2, acts: {} };
  NO(s, 'P0', { type: 'night', target: 'P5', curse: true });
});

test('hoà phiếu: già làng chọn; thợ săn bị treo thì bắn; già làng chết thì chọn người kế', () => {
  let s = game(['soi', 'thosan', 'dan', 'dan', 'dan', 'dan', 'dan']);
  s = { ...s, phase: 'vote', day: 1, elder: 'P2', news: { deaths: [] } };
  // P1 và P3 hoà 2–2, P2 bỏ trống
  s = A(s, 'P0', { type: 'vote', target: 'P1' });
  s = A(s, 'P4', { type: 'vote', target: 'P1' });
  s = A(s, 'P5', { type: 'vote', target: 'P3' });
  s = A(s, 'P6', { type: 'vote', target: 'P3' });
  s = A(s, 'P1', { type: 'vote', target: null });
  s = A(s, 'P3', { type: 'vote', target: null });
  s = A(s, 'P2', { type: 'vote', target: null });
  assert.equal(s.phase, 'tie');
  NO(s, 'P0', { type: 'pick', target: 'P1' });
  NO(s, 'P2', { type: 'pick', target: 'P4' }); // không thuộc nhóm hoà
  s = A(s, 'P2', { type: 'pick', target: 'P1' });
  assert.equal(s.phase, 'hunter');
  s = A(s, 'P1', { type: 'pick', target: 'P2' }); // bắn già làng
  assert.equal(s.phase, 'successor');
  NO(s, 'P2', { type: 'pick', target: 'P1' }); // người chết không được chọn
  s = A(s, 'P2', { type: 'pick', target: 'P4' });
  assert.equal(s.elder, 'P4');
  assert.equal(s.phase, 'night');
  assert.equal(s.night, 2);
});

test('người chết còn quyền chọn (Thợ săn chưa bắn, Trưởng làng chưa chọn người kế) thì chưa thấy vai của mọi người', () => {
  let s = game(['soi', 'thosan', 'dan', 'dan', 'dan', 'dan', 'dan']);
  s = { ...s, phase: 'vote', day: 1, elder: 'P1', news: { deaths: [] } }; // Thợ săn kiêm Trưởng làng: chọn 2 lần
  for (const id of alive(s)) s = A(s, id, { type: 'vote', target: 'P1' });
  assert.equal(s.phase, 'hunter');
  assert.equal(viewFor(s, 'P1').roles, undefined, 'chưa bắn');
  s = A(s, 'P1', { type: 'pick', target: 'P2' });
  assert.equal(s.phase, 'successor');
  assert.equal(viewFor(s, 'P1').roles, undefined, 'bắn rồi nhưng chưa chọn người kế');
  assert.equal(viewFor(s, 'P2').roles.P0, 'soi', 'chết mà hết việc thì vẫn thấy');
  s = A(s, 'P1', { type: 'pick', target: 'P3' });
  assert.equal(viewFor(s, 'P1').roles.P0, 'soi', 'chọn xong thì thấy');
});

test('cupid: chết theo; cặp khác phe còn 2 người cuối thì thắng', () => {
  let s = game(['soi', 'cupid', 'dan', 'dan', 'dan']);
  s = A(s, 'P0', { type: 'night', target: 'P3' });
  s = A(s, 'P1', { type: 'night', targets: ['P0', 'P2'] });
  s = readyAll(s, ['P0', 'P1']);
  assert.deepEqual(viewFor(s, 'P2').lover, 'P0');
  assert.equal(viewFor(s, 'P4').lover, undefined);
  // treo P2 → P0 chết theo → hết sói
  let d = { ...s, phase: 'vote' };
  for (const id of alive(d)) d = A(d, id, { type: 'vote', target: 'P2' });
  assert.deepEqual(d.news.deaths.sort(), ['P0', 'P2']);
  // cặp đôi còn lại 2 người cuối
  const two = { ...s, phase: 'vote', players: s.players.map((p) => ({ ...p, alive: ['P0', 'P2', 'P4'].includes(p.id) })) };
  let w = A(two, 'P0', { type: 'vote', target: 'P4' });
  w = A(w, 'P2', { type: 'vote', target: 'P4' });
  w = A(w, 'P4', { type: 'vote', target: null });
  assert.equal(w.winTeam, 'doi');
  assert.deepEqual([...w.winner].sort(), ['P0', 'P2']);
});

test('sói thắng khi số sói ≥ số người còn lại; winner là mảng cả phe (kể cả người đã chết)', () => {
  let s = game(['soi', 'soi', 'dan', 'dan', 'dan', 'dan', 'dan']);
  s = { ...s, players: s.players.map((p) => ({ ...p, alive: ['P0', 'P1', 'P2', 'P3'].includes(p.id) })), phase: 'vote', elder: 'P2' };
  for (const id of ['P0', 'P1', 'P3']) s = A(s, id, { type: 'vote', target: 'P2' });
  s = A(s, 'P2', { type: 'vote', target: null }); // P2 bị treo → 2 sói vs 1 dân... chờ già làng kế nhiệm
  s = A(s, 'P2', { type: 'pick', target: 'P3' });
  assert.equal(s.winTeam, 'soi');
  assert.deepEqual([...s.winner].sort(), ['P0', 'P1']);
});

test('forceSkip: đêm không thống nhất thì không ai chết; phiếu thiếu = bỏ trống', () => {
  let s = game(['soi', 'soi', 'dan', 'dan', 'dan', 'dan', 'dan']);
  s = A(s, 'P0', { type: 'night', target: 'P2' });
  s = A(s, 'P1', { type: 'night', target: 'P3' });
  s = forceSkip(s, rng0, T);
  assert.deepEqual(s.news.deaths, []);
  assert.equal(s.phase, 'elect');
  s = forceSkip(s, rng0, T); // không ai bầu → máy chọn
  assert.ok(s.elder);
  s = forceSkip(s, rng0, T); // talk → vote
  assert.equal(s.phase, 'vote');
  s = forceSkip(s, rng0, T);
  assert.equal(s.phase, 'night');
});

test('host bỏ qua thảo luận; người chết, người ngoài, đầu vào rác bị từ chối', () => {
  let s = { ...game(['soi', 'dan', 'dan', 'dan', 'dan']), phase: 'talk', until: T + 99999, elder: 'P1' };
  NO(s, 'P2', { type: 'skip-talk' });
  s = A(s, 'P0', { type: 'skip-talk' }); // P0 là chủ bàn (id đầu tiên)
  assert.equal(s.phase, 'vote');
  s.players[3].alive = false;
  NO(s, 'P3', { type: 'vote', target: 'P0' });
  NO(s, 'ZZ', { type: 'vote', target: 'P0' });
  for (const a of [null, {}, { type: 'vote', target: 'nobody' }, { type: 'pick' }, { type: 'night', target: 5 }]) NO(s, 'P1', a);
  assert.equal(viewFor(s, 'ZZ'), null);
});

test('review #1: bầy sói đã thống nhất thì không đổi người cắn được nữa', () => {
  let s = game(['soi', 'soi', 'phuthuy', 'dan', 'dan', 'dan', 'dan']);
  s = A(s, 'P0', { type: 'night', target: 'P3' });
  s = A(s, 'P1', { type: 'night', target: 'P3' });
  NO(s, 'P1', { type: 'night', target: 'P4' });
});

test('review #3: sói chưa thống nhất vẫn nằm trong danh sách chờ của chủ bàn', () => {
  let s = game(['dan', 'soi', 'soi', 'dan', 'dan', 'dan', 'dan']);
  s = A(s, 'P1', { type: 'night', target: 'P3' });
  s = A(s, 'P2', { type: 'night', target: 'P4' });
  const w = viewFor(s, 'P0').waitingOn;
  assert.ok(w.includes('P1') && w.includes('P2'));
});

// ---------- Vai thêm: Già làng, Bán Sói, Thằng ngốc, Kẻ chán đời, Tay sai, Sói con, Thám tử ----------
const D = 'dan';
const bite = (s, t, wolf = 'P0') => readyAll(A(s, wolf, { type: 'night', target: t }), s.players.filter((p) => p.wolf).map((p) => p.id)); // chỉ dùng khi không có vai đêm khác
const toVote = (s) => { let x = s; if (x.phase === 'elect') alive(x).forEach((id) => { x = A(x, id, { type: 'vote', target: 'P1' }); }); return onTimer(x, x.until); };
const hang = (s, t) => { let x = toVote(s); alive(x).filter((id) => !viewFor(x, id).players.find((p) => p.id === id).fool).forEach((id) => { x = A(x, id, { type: 'vote', target: t }); }); return x; };

test('Già làng: sống sót vết cắn đầu, chết ở vết thứ hai; chỉ mình biết đã bị cắn', () => {
  let s = bite(game(['soi', D, 'truonglao', D, D, D, D]), 'P2');
  assert.deepEqual(s.news.deaths, []);
  assert.equal(viewFor(s, 'P2').me.scarred, true);
  assert.equal(JSON.stringify(viewFor(s, 'P3')).includes('"scarred":true'), false);
  s = bite(hang(s, null), 'P2');
  assert.deepEqual(s.news.deaths, ['P2']);
});

test('Bán Sói: bị cắn thì hoá Sói; được Bảo vệ che thì vẫn là dân', () => {
  let s = bite(game(['soi', D, 'bansoi', D, D, D, D]), 'P2');
  assert.deepEqual(s.news.deaths, []);
  assert.deepEqual([viewFor(s, 'P2').me.wolf, viewFor(s, 'P2').me.converted], [true, true]);
  assert.deepEqual(viewFor(s, 'P0').wolves.ids, ['P0', 'P2']);
  s = A(game(['soi', 'baove', 'bansoi', D, D, D, D]), 'P0', { type: 'night', target: 'P2' });
  s = readyAll(A(s, 'P1', { type: 'night', target: 'P2' }), ['P0', 'P1']);
  assert.equal(viewFor(s, 'P2').me.wolf, false);
});

test('Thằng ngốc: bị treo lần đầu thì lộ mặt, sống, mất phiếu; lần sau thì chết', () => {
  let s = hang(bite(game(['soi', D, 'khongoc', D, D, D, D, D]), 'P7'), 'P2');
  assert.equal(s.phase, 'night');
  assert.ok(alive(s).includes('P2'));
  assert.equal(s.news.spared, 'P2');
  assert.equal(viewFor(s, 'P3').players[2].fool, true);
  s = toVote(bite(s, 'P6'));
  NO(s, 'P2', { type: 'vote', target: 'P0' });
  assert.equal(viewFor(s, 'P3').waitingOn.includes('P2'), false);
  s = hang(s, 'P2');
  assert.equal(alive(s).includes('P2'), false);
});

test('Kẻ chán đời: bị treo thì một mình thắng ngay (kể cả qua hoà phiếu); bị cắn chết thì không thắng cùng phe Dân', () => {
  const s0 = game(['soi', D, 'chandoi', D, D, D, D]);
  const won = hang(bite(s0, 'P6'), 'P2');
  assert.deepEqual([won.winTeam, won.winner], ['chandoi', ['P2']]);
  let t = toVote(bite(s0, 'P6'));
  for (const [v, x] of [['P0', 'P2'], ['P1', 'P2'], ['P2', 'P3'], ['P3', 'P3'], ['P4', null], ['P5', null]]) t = A(t, v, { type: 'vote', target: x });
  assert.equal(A(t, 'P1', { type: 'pick', target: 'P2' }).winTeam, 'chandoi');
  const dan = hang(bite(s0, 'P2'), 'P0');
  assert.equal(dan.winTeam, 'dan');
  assert.equal(dan.winner.includes('P2'), false);
});

test('Tay sai: biết Sói mà Sói không biết; soi ra không phải Sói; thắng theo phe Sói', () => {
  let s = game(['soi', 'tientri', 'taysai', D, D]);
  assert.deepEqual(viewFor(s, 'P2').masters, ['P0']);
  assert.deepEqual(viewFor(s, 'P0').wolves.ids, ['P0']);
  assert.equal(viewFor(s, 'P3').masters, undefined);
  s = A(A(s, 'P1', { type: 'night', target: 'P2' }), 'P0', { type: 'night', target: 'P3' });
  assert.equal(viewFor(s, 'P1').seer[0].wolf, false);
  s = readyAll(s, ['P0', 'P1']);
  s = hang(s, 'P4'); // còn P0 Sói, P1, P2 Tay sai
  s = A(A(s, 'P1', { type: 'night', target: 'P0' }), 'P0', { type: 'night', target: 'P1' });
  s = A(s, 'P2', { type: 'night', ready: true });
  s = A(s, 'P1', { type: 'pick', target: 'P2' }); // P1 đang là Trưởng làng
  assert.deepEqual([s.winTeam, s.winner], ['soi', ['P0', 'P2']]);
});

test('Sói con chết: đêm sau cả bầy cắn 2 người (thứ tự chọn không quan trọng), rồi trở lại 1 người', () => {
  let s = game(['soi', 'soicon', 'soi', 'phuthuy', D, D, D, D, D, D, D]);
  const wolvesBite = (st, ids, a) => ids.reduce((x, id, i) => A(x, id, { type: 'night', ...(Array.isArray(a) ? { targets: i ? [...a].reverse() : a } : { target: a }) }), st);
  s = wolvesBite(s, ['P0', 'P1', 'P2'], 'P10');
  s = readyAll(A(s, 'P3', { type: 'night' }), ['P0', 'P1', 'P2', 'P3']);
  s = toVote(s);
  alive(s).forEach((id) => { s = A(s, id, { type: 'vote', target: 'P1' }); });
  if (s.phase === 'successor') s = A(s, 'P1', { type: 'pick', target: 'P4' }); // P1 đang là Trưởng làng
  assert.equal(viewFor(s, 'P0').wolves.two, true);
  NO(s, 'P0', { type: 'night', target: 'P4' });
  NO(s, 'P0', { type: 'night', targets: ['P4', 'P4'] });
  NO(s, 'P0', { type: 'night', targets: ['P4', 'P2'] });
  s = wolvesBite(s, ['P0', 'P2'], ['P5', 'P4']);
  assert.deepEqual(viewFor(s, 'P3').witch.victims, ['P4', 'P5']);
  NO(s, 'P3', { type: 'night', save: 'P9' });
  s = readyAll(A(s, 'P3', { type: 'night', save: 'P5' }), ['P0', 'P2', 'P3']);
  assert.ok(alive(s).includes('P5'));
  assert.equal(alive(s).includes('P4'), false);
  if (s.phase === 'successor') s = A(s, 'P4', { type: 'pick', target: 'P5' });
  s = toVote(s);
  alive(s).forEach((id) => { s = A(s, id, { type: 'vote', target: null }); });
  assert.equal(viewFor(s, 'P0').wolves.two, false);
});

test('Thám tử: so phe 2 người, chỉ mình thấy kết quả; Tay sai cùng phe Sói', () => {
  let s = game(['soi', 'thamtu', 'taysai', D, D, D]);
  NO(s, 'P1', { type: 'night', targets: ['P1', 'P0'] });
  NO(s, 'P1', { type: 'night', targets: ['P0'] });
  const r = A(s, 'P1', { type: 'night', targets: ['P0', 'P2'] });
  assert.equal(viewFor(r, 'P1').detective[0].same, true);
  assert.equal(viewFor(r, 'P3').detective, undefined);
  s = A(s, 'P1', { type: 'night', targets: ['P0', 'P3'] });
  assert.equal(viewFor(s, 'P1').detective[0].same, false);
});

// ---------- Quản trò là người thật ----------
const act = (s, m) => Object.entries(m).reduce((st, [id, a]) => A(st, id, { type: 'night', ...a }), s);
const LANG = Object.fromEntries(['P0', 'P1', 'P2', 'P3', 'P4', 'P5'].map((id) => [id, { ready: true }])); // ai không ghi khác thì bấm sẵn sàng

test('quản trò: không tính vào số người chơi, phải đang online, không nhận vai', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  assert.equal(validate(ids, { ...CFG, gm: 'c' }), undefined);
  assert.match(validate(ids.slice(0, 5), { ...CFG, gm: 'c' }) || '', /5/);
  assert.match(validate([...ids, 'g'], { ...CFG, wolves: 3, gm: 'c' }) || '', /nửa/);
  assert.match(validate(ids, { ...CFG, gm: 'z' }) || '', /[Qq]uản trò/);
  assert.deepEqual(start(ids, { config: { ...CFG, gm: 'c' } }).players.map((p) => p.id), ['a', 'b', 'd', 'e', 'f']);
  assert.equal(start(ids, { config: { ...CFG, gm: 'a' } }).hostId, 'a', 'chủ bàn làm quản trò thì vẫn là chủ bàn');
});

test('quản trò thấy vai và việc đêm của mọi người ngay lúc đó; người chơi (cả chủ bàn) thì không', () => {
  let s = game(['dan', 'soi', 'tientri', 'thamtu', 'dan', 'dan'], 'QT');
  s = act(s, { P1: { target: 'P4' }, P2: { target: 'P1' }, P3: { targets: ['P1', 'P2'] } });
  const v = viewFor(s, 'QT');
  assert.equal(v.roles.P1, 'soi');
  assert.equal(v.acts.P1.target, 'P4');
  assert.deepEqual([v.acts.P2.target, v.acts.P2.wolf, v.acts.P3.same], ['P1', true, false]);
  assert.deepEqual(v.waitingOn, ['P0', 'P4', 'P5']);
  for (const id of ['P0', 'P4']) {
    const x = viewFor(s, id);
    assert.deepEqual([x.roles, x.acts, x.history], [undefined, undefined, undefined]);
    assert.equal(/"soi"|"tientri"|"thamtu"/.test(JSON.stringify(x)), false);
  }
});

test('trời sáng: người chơi chưa biết gì tới khi quản trò công bố', () => {
  const s0 = game(['soinguyen', 'dan', 'dan', 'dan', 'dan', 'dan'], 'QT');
  for (const curse of [false, true]) {
    const s = act(s0, { ...LANG, P0: { target: 'P1', curse } });
    assert.equal(s.phase, 'dawn');
    for (const id of ['P0', 'P1', 'P2']) {
      const a = viewFor(s0, id), b = viewFor(s, id);
      for (const k of ['me', 'players', 'news', 'drugged', 'roles', 'winner', 'history']) assert.deepEqual(b[k], a[k], `${id} lộ ${k}`);
      assert.deepEqual(b.waitingOn, ['QT']);
    }
    assert.deepEqual(viewFor(s, 'P0').wolves.ids, ['P0'], 'Sói chưa biết có đồng đội mới');
    assert.deepEqual(viewFor(s, 'QT').history[0].out, [[curse ? 'nguyen' : 'soi', 'P1']]);
    NO(s, 'P0', { type: 'announce' });
    const t = A(s, 'QT', { type: 'announce' });
    assert.equal(t.phase, 'elect');
    assert.deepEqual(viewFor(t, 'P2').news.deaths, curse ? [] : ['P1']);
    assert.equal(viewFor(t, 'P1').me.converted, curse);
    NO(t, 'QT', { type: 'announce' });
  }
});

test('hết ván sau đêm cũng chờ công bố', () => {
  let s = game(['soi', 'dan', 'dan', 'dan', 'dan'], 'QT');
  s.players[3].alive = s.players[4].alive = false;
  s = act(s, { P0: { target: 'P1' }, P1: { ready: true }, P2: { ready: true } });
  assert.deepEqual([s.phase, s.winner], ['dawn', null]);
  s = A(s, 'QT', { type: 'announce' });
  assert.deepEqual([s.phase, s.winTeam], ['end', 'soi']);
  assert.equal(viewFor(s, 'QT').history.length, 1);
});

test('quản trò biết vì sao từng người chết hoặc thoát chết', () => {
  const out = (roles, acts) => viewFor(act(game(roles, 'QT'), { ...LANG, ...acts }), 'QT').history[0].out;
  assert.deepEqual(out(['soi', 'baove', 'dan', 'dan', 'dan', 'dan'], { P0: { target: 'P2' }, P1: { target: 'P2' } }), [['che', 'P2']]);
  assert.deepEqual(out(['soi', 'phuthuy', 'dan', 'dan', 'dan', 'dan'], { P0: { target: 'P2' }, P1: { save: true, poison: 'P3' } }), [['cuu', 'P2'], ['doc', 'P3']]);
  assert.deepEqual(out(['soi', 'bansoi', 'dan', 'dan', 'dan', 'dan'], { P0: { target: 'P1' } }), [['bansoi', 'P1']]);
  assert.deepEqual(out(['soi', 'truonglao', 'dan', 'dan', 'dan', 'dan'], { P0: { target: 'P1' } }), [['gialang', 'P1']]);
  assert.deepEqual(out(['soi', 'cupid', 'dan', 'dan', 'dan', 'dan'], { P0: { target: 'P2' }, P1: { targets: ['P2', 'P3'] } }), [['soi', 'P2'], ['yeu', 'P3']]);
});

test('sổ quản trò ghi tiếp người bị Thợ săn bắn và bị treo sau đêm đó', () => {
  let s = game(['soi', 'thosan', 'dan', 'dan', 'dan', 'dan', 'dan'], 'QT');
  s = act(s, { ...LANG, P6: { ready: true }, P0: { target: 'P1' } });
  s = A(s, 'QT', { type: 'announce' });
  s = A(s, 'P1', { type: 'pick', target: 'P2' });
  alive(s).forEach((id) => { s = A(s, id, { type: 'vote', target: 'P0' }); });
  NO(s, 'P0', { type: 'skip-talk' }); // có quản trò thì quản trò cầm nhịp, không phải chủ bàn
  s = A(s, 'QT', { type: 'skip-talk' });
  NO(s, 'QT', { type: 'vote', target: 'P3' });
  alive(s).forEach((id) => { s = A(s, id, { type: 'vote', target: 'P3' }); });
  assert.deepEqual([s.phase, s.night], ['night', 2]);
  NO(s, 'QT', { type: 'night', ready: true });
  assert.deepEqual(viewFor(s, 'QT').history[0].out, [['soi', 'P1'], ['ban', 'P2'], ['treo', 'P3']]);
});

test('quản trò rớt mạng: chủ bàn bỏ qua thì tự công bố', () => {
  let s = act(game(['soi', 'dan', 'dan', 'dan', 'dan', 'dan'], 'QT'), { ...LANG, P0: { target: 'P1' } });
  assert.equal(s.phase, 'dawn');
  s = forceSkip(s, rng0, T);
  assert.deepEqual([s.phase, s.news.deaths], ['elect', ['P1']]);
});

test('mọi vai cùng bật, đánh ngẫu nhiên 200 ván: không lỗi, ván nào cũng kết thúc', () => {
  const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
  const cfg = Object.fromEntries(SPECIAL.map((r) => [r, true]));
  for (let g = 1; g <= 200; g++) {
    const rng = seeded(g), pick = (a) => a[Math.floor(rng() * a.length)];
    const ids = Array.from({ length: 16 }, (_, i) => 'P' + i);
    const gm = g % 2 ? 'P' + (g % 16) : null; // nửa số ván có quản trò
    let s = start(ids, { config: { ...cfg, wolves: 1, talkMin: 2, gm } }, rng), steps = 0;
    while (!s.winner && steps++ < 400) {
      if (gm) assert.ok(viewFor(s, gm).roles, 'quản trò luôn thấy vai');
      if (s.phase === 'dawn') { s = A(s, gm, { type: 'announce' }); continue; }
      if (s.phase === 'talk') { s = onTimer(s, s.until); continue; }
      const v0 = viewFor(s, s.hostId), id = pick(v0.waitingOn), v = viewFor(s, id), al = alive(s), non = al.filter((x) => !s.players.find((p) => p.id === x).wolf);
      const two = (a) => { const x = pick(a); return [x, pick(a.filter((y) => y !== x))]; };
      let a;
      if (s.phase === 'night') {
        const lead = v.wolves && Object.keys(v.wolves.picks).find((w) => v.wolves.picks[w]);
        a = v.wolves ? { ...(v.wolves.two ? { targets: lead ? [v.wolves.picks[lead], v.wolves.picks2[lead]] : two(non) } : { target: lead ? v.wolves.picks[lead] : pick(non) }), curse: rng() < 0.3 && !v.wolves.curseUsed, drug: pick(al) }
          : v.me.role === 'thamtu' ? { targets: two(al.filter((x) => x !== id)) } : v.me.role === 'cupid' && s.night === 1 ? { targets: two(al) }
            : v.me.role === 'tientri' ? { target: pick(al.filter((x) => x !== id)) } : v.me.role === 'baove' ? { target: pick(al.filter((x) => x !== s.guardLast)) }
              : v.me.role === 'phuthuy' ? { save: v.witch.potions.save && rng() < 0.3, poison: v.witch.potions.poison && rng() < 0.2 ? pick(al) : null } : { ready: true };
        a.type = 'night';
        if (v.me.role === 'phuthuy' && !v.witch.victims.length) continue; // chờ Sói
      } else if (s.phase === 'elect' || s.phase === 'vote') a = { type: 'vote', target: pick(al) };
      else a = { type: 'pick', target: s.phase === 'tie' ? pick(s.tieIds) : pick(al) };
      const r = apply(s, id, a, rng, T);
      assert.equal(r.ok, true, `ván ${g} ${s.phase} ${v.me.role} ${JSON.stringify(a)}: ${r.error}`);
      s = r.state;
    }
    assert.ok(s.winner, `ván ${g} không kết thúc`);
    assert.equal(s.winner.includes(gm), false, 'quản trò không tính thắng');
  }
});
