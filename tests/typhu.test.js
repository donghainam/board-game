import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIM, BOARD, EVENTS, GO, JAIL_FINE, PASS_MS, START_CASH as S, start, apply, viewFor, forceSkip, nextTimer, onTimer, rentOf, rentAt, buyCost, assets, THEME_IDS, FLY_FEE, FEST_FEE, taxOf, canPick, midway } from '../typhu/engine.js';

const T = 1_000_000;
// rng cho ra lần lượt các mặt xúc xắc trong mảng (mỗi phần tử là 1 mặt 1..6).
const dice = (...faces) => { let i = 0; return () => (faces[i++ % faces.length] - 1) / 6 + 0.01; };
// hot: [] để các phép tính tiền thuê không bị 3 ô tăng giá ngẫu nhiên làm lệch.
const mk = (n = 2, extra = {}) => ({ ...start(Array.from({ length: n }, (_, i) => 'ABCD'[i]), { config: { minutes: 0 } }, () => 0, T), hot: [], ...extra });
const A = (s, id, action, rng = () => 0) => {
  const r = apply(s, id, action, rng, T);
  assert.equal(r.ok, true, `${id} ${JSON.stringify(action)}: ${r.error}`);
  return r.state;
};
const NO = (s, id, action, rng = () => 0) => assert.equal(apply(s, id, action, rng, T).ok, false, `${JSON.stringify(action)} phải bị từ chối`);
const own = (s, pos, owner, level = 0, mort = false) => { s.own[pos] = { owner, level, mort }; return s; };
const cash = (s, id) => s.players.find((p) => p.id === id).cash;
const UPGRADE = EVENTS.findIndex((e) => e.upgrade);
// Hết việc để làm thì engine hẹn passAt (2 giây); chạy tới mốc đó để lượt chuyển sang người sau.
const pass = (s) => { assert.ok(s.passAt, 'phải đang chờ tự qua lượt'); return onTimer(s, s.passAt); };

test('người đi trước: ván đầu bốc ngẫu nhiên, ván sau là người thắng ván trước', () => {
  const dau = (r, lastWinner) => start(['A', 'B', 'C'], { lastWinner }, () => r, T).turn;
  assert.deepEqual([dau(0), dau(.5), dau(.99)], [0, 1, 2]);
  assert.equal(dau(0, 'C'), 2);
  assert.equal(dau(.5, 'đã rời phòng'), 1);
});

test('canPick: ô sáng ở mỗi bước chọn 1 ô đúng bằng ô engine nhận', () => {
  const s0 = () => { const s = own(own(own(own(own(own(mk(), 1, 'A', 1), 2, 'A', 0, true), 3, 'A', 5), 4, 'A'), 5, 'B', 1), 6, 'B', 5); s.turn = 0; s.players[0].laps = 1; return s; };
  const steps = [['festival', null, [1, 3]], ['fly', null, BOARD.map((b, i) => (b.price && i !== 5 && i !== 6 ? i : -1)).filter((i) => i >= 0)], ['remote', null, [1]], ['upgrade', null, [1]], ['target', 'shield', [1, 3]], ['target', 'gift', [1, 2, 3, 4]], ['target', 'quake', [5]], ['target', 'dark', [5, 6]], ['act', null, []]];
  for (const [phase, target, want] of steps) {
    const s = { ...s0(), phase, target, lastEvent: {} }, all = BOARD.map((_, i) => i);
    assert.deepEqual(all.filter((i) => canPick(s, s.players[0], i)), want, target || phase);
    if (phase !== 'act') assert.deepEqual(all.filter((pos) => apply(s, 'A', { type: phase, pos }, () => 0, T).ok), want, `engine: ${target || phase}`);
  }
});

test('bàn cờ 32 ô: 20 tỉnh (4 nhóm 3 + 4 nhóm 2), 4 biển, 3 cơ hội, 1 thuế, 4 góc', () => {
  assert.equal(BOARD.length, 32);
  const c = (t) => BOARD.filter((b) => b.t === t).length;
  assert.deepEqual([c('land'), c('beach'), c('event'), c('tax')], [20, 4, 3, 1]);
  assert.deepEqual([0, 8, 16, 24].map((i) => BOARD[i].t), ['start', 'jail', 'festival', 'travel']);
  assert.deepEqual(BOARD.map((b, i) => (b.t === 'beach' ? i : -1)).filter((i) => i >= 0), [4, 14, 18, 25]);
  assert.deepEqual(BOARD.map((b, i) => (b.t === 'event' ? i : -1)).filter((i) => i >= 0), [12, 20, 28]);
  const sizes = [1, 2, 3, 4, 5, 6, 7, 8].map((g) => BOARD.filter((b) => b.g === g).length);
  assert.deepEqual(sizes.sort(), [2, 2, 2, 2, 3, 3, 3, 3]);
  assert.ok(BOARD.some((b) => b.name === 'Ninh Bình'));
  const s = mk(3);
  assert.deepEqual(s.players.map((p) => p.cash), [S, S, S]);
  assert.equal(S, 2_000_000);
  assert.equal(GO, 300_000);
  assert.equal(BOARD[4].price, 200_000);
  assert.equal(s.phase, 'roll');
  assert.equal(BOARD[8].name, 'Đảo hoang');
  for (let k = 0; k < 20; k++) {
    const hot = start(['A', 'B'], {}, Math.random, T).hot;
    assert.equal(new Set(hot).size, 3);
    assert.ok(hot.every((i) => ['land', 'beach'].includes(BOARD[i].t)));
  }
});

test('gieo, đi, qua Xuất phát +2tr và tính 1 vòng, mua đất kèm nhà', () => {
  let s = mk();
  s.players[0].pos = 30;
  s = A(s, 'A', { type: 'roll' }, dice(1, 2)); // 30 → 1 (Hà Giang), qua Xuất phát
  assert.equal(s.players[0].pos, 1);
  assert.equal(s.players[0].laps, 1);
  assert.equal(s.rolls, 1);
  assert.equal(cash(s, 'A'), S + GO);
  assert.equal(s.offer.buy, 1);
  NO(s, 'A', { type: 'buy' }); // đất phải chọn mua kèm số nhà
  s = A(s, 'A', { type: 'buy', levels: 1 });
  assert.deepEqual(s.own[1], { owner: 'A', level: 1, mort: false });
  assert.equal(cash(s, 'A'), S + GO - BOARD[1].price - 40_000);
  NO(s, 'B', { type: 'roll' });
  s = A(s, 'A', { type: 'end' });
  assert.equal(s.players[s.turn].id, 'B');
  assert.deepEqual(s.dice, [1, 2], 'sang lượt người khác vẫn thấy xúc xắc vừa gieo');
  assert.equal(s.diceBy, 'A');
  assert.ok(s.log.includes('A gieo 1-2 → Hà Giang'));
});

test('tiền thuê: nhà, khách sạn, đủ bộ màu, lễ hội, bãi biển', () => {
  const s = mk();
  own(s, 1, 'A', 3);
  assert.equal(rentOf(s, 1), 70_000);
  own(s, 1, 'A', 5);
  assert.equal(rentOf(s, 1), 130_000);
  own(s, 2, 'A'); own(s, 3, 'B');
  assert.equal(rentOf(s, 1), 130_000, 'thiếu 1 ô thì chưa trọn nhóm');
  own(s, 3, 'A');
  assert.equal(rentOf(s, 1), 2 * 130_000, 'trọn nhóm màu ×2');
  s.festival = 1; s.festLv = 2;
  assert.equal(rentOf(s, 1), 3 * 130_000, 'trọn nhóm + Lễ hội ×2 = ×3, cộng chứ không nhân');
  s.festLv = 10;
  assert.equal(rentOf(s, 1), 11 * 130_000);
  own(s, 4, 'B');
  assert.equal(rentOf(s, 4), 25_000, '1 bãi biển: 25K$');
  own(s, 14, 'B');
  assert.equal(rentOf(s, 4), 50_000);
  own(s, 18, 'B');
  assert.equal(rentOf(s, 4), 100_000);
  s.hot = [4, 1];
  assert.equal(rentOf(s, 4), 200_000, 'ô tăng giá: tiền thuê ×2 (cả bãi biển)');
  assert.equal(rentOf(s, 1), 12 * 130_000, 'ô tăng giá cộng thêm 1 nữa');
  s.hot = [];
  own(s, 1, 'A', 0, true);
  assert.equal(rentOf(s, 1), 0, 'thế chấp không thu');
});

// Vài con số người chơi Business Tour kể lại: Granada 3 nhà giá 210K thu 75K, Tokyo 3 nhà giá 1.000K thu 600K, Khách sạn Tokyo thu 1.100K.
test('giá kiểu Business Tour: ô đắt nhất khớp Tokyo, đất càng đắt càng sinh lời, thuê luôn tăng theo cấp', () => {
  const s = mk(), loi = (i) => { own(s, i, 'A', 3); return rentOf(s, i) / buyCost(i, 3); }, dat = BOARD.map((b, i) => i).filter((i) => BOARD[i].t === 'land');
  assert.equal(buyCost(31, 3), 1_000_000); own(s, 31, 'A', 3); assert.equal(rentOf(s, 31), 600_000); own(s, 31, 'A', 5); assert.equal(rentOf(s, 31), 1_100_000);
  assert.ok(Math.abs(loi(1) - .36) < .02 && Math.abs(loi(31) - .6) < .001);
  dat.forEach((i, k) => {
    if (k) assert.ok(BOARD[i].price >= BOARD[dat[k - 1]].price, BOARD[i].name);
    for (let l = 1; l <= 5; l++) { assert.ok(rentAt(BOARD[i].price, l) > rentAt(BOARD[i].price, l - 1), BOARD[i].name); assert.equal(rentAt(BOARD[i].price, l) % 5000, 0); }
  });
});

test('dừng đất người khác: trả thuê rồi được mua lại gấp đôi; Khách sạn không mua lại được', () => {
  let s = own(mk(), 6, 'B', 1);
  s = A(s, 'A', { type: 'roll' }, dice(2, 4));
  assert.equal(s.players[0].pos, 6);
  const rent = 30_000;
  assert.equal(cash(s, 'A'), S - rent);
  assert.equal(cash(s, 'B'), S + rent);
  const value = 120_000 + 60_000;
  s = A(s, 'A', { type: 'rebuy' });
  assert.equal(s.own[6].owner, 'A');
  assert.equal(s.own[6].level, 1);
  assert.equal(cash(s, 'B'), S + rent + 2 * value);
  let t = own(mk(), 6, 'B', 5);
  t = A(t, 'A', { type: 'roll' }, dice(2, 4));
  NO(t, 'A', { type: 'rebuy' });
});

test('vòng đầu tối đa 3 nhà; qua Xuất phát được nhà 4; Khách sạn chỉ khi quay lại ô đã đủ 4 nhà', () => {
  // vòng đầu: mua đất kèm tối đa 3 nhà
  let s = A(mk(), 'A', { type: 'roll' }, dice(2, 4));
  assert.equal(s.offer.max, 3);
  NO(s, 'A', { type: 'buy', levels: 4 });
  NO(s, 'A', { type: 'buy', levels: 0 });
  s = A(s, 'A', { type: 'buy', levels: 3 });
  assert.equal(s.own[6].level, 3);
  assert.deepEqual(s.offer, {});
  assert.equal(cash(s, 'A'), S - 120_000 - 3 * 60_000);

  // vòng đầu, quay lại ô 3 nhà: không có gì để xây
  const r = own(mk(), 6, 'A', 3);
  assert.equal(A(r, 'A', { type: 'roll' }, dice(2, 4)).offer.build, undefined);

  // đã qua Xuất phát: lên được 4 nhà, nhưng chưa lên Khách sạn trong cùng lượt
  const t0 = own(mk(), 6, 'A', 0);
  t0.players[0].laps = 1;
  let t = A(t0, 'A', { type: 'roll' }, dice(2, 4));
  assert.equal(t.offer.max, 4);
  NO(t, 'A', { type: 'build', levels: 5 });
  t = A(t, 'A', { type: 'build', levels: 4 });
  assert.equal(t.own[6].level, 4);
  assert.deepEqual(t.offer, {});

  // quay lại ô đã có 4 nhà → được lên Khách sạn (giá = giá đất)
  const h0 = own(mk(), 6, 'A', 4);
  h0.players[0].laps = 1;
  let h = A(h0, 'A', { type: 'roll' }, dice(2, 4));
  assert.equal(h.offer.max, 5);
  h = A(h, 'A', { type: 'build', levels: 1 });
  assert.equal(h.own[6].level, 5);
  assert.equal(cash(h, 'A'), S - 120_000);
});

test('đổ đôi được đi tiếp; 3 lần đôi vào tù', () => {
  let s = mk();
  s = A(s, 'A', { type: 'roll' }, dice(1, 1));
  s = A(s, 'A', { type: 'end' });
  assert.equal(s.players[s.turn].id, 'A', 'đôi → gieo tiếp');
  let j = { ...mk(), doubles: 2 };
  j = A(j, 'A', { type: 'roll' }, dice(3, 3));
  assert.equal(j.players[0].pos, 8);
  assert.equal(j.players[0].jail, 1);
  assert.equal(j.players[j.turn].id, 'B');
});

test('bước vào ô Nhà tù là vào tù', () => {
  const s = mk();
  s.players[0].pos = 5;
  const j = A(s, 'A', { type: 'roll' }, dice(1, 2));
  assert.equal(j.players[0].pos, 8);
  assert.equal(j.players[0].jail, 1);
  assert.equal(j.players[j.turn].id, 'B');
});

test('nhà tù: trả 500k, đổ đôi để ra, lượt 3 bắt buộc trả', () => {
  const s = mk();
  s.deck = [0];
  Object.assign(s.players[0], { pos: 8, jail: 1 });
  const paid = A(s, 'A', { type: 'pay-jail' });
  assert.equal(paid.players[0].jail, 0);
  assert.equal(cash(paid, 'A'), S - JAIL_FINE);
  const fail = A(s, 'A', { type: 'roll' }, dice(1, 2));
  assert.equal(fail.players[0].jail, 2);
  assert.equal(fail.players[fail.turn].id, 'B');
  const out = A(s, 'A', { type: 'roll' }, dice(2, 2));
  assert.equal(out.players[0].jail, 0);
  assert.equal(out.players[0].pos, 12);
  assert.deepEqual([out.players[out.turn].id, out.phase], ['A', 'roll'], 'đổ đôi ra đảo thì được gieo tiếp');
  Object.assign(s.players[0], { jail: 3 });
  const forced = A(s, 'A', { type: 'roll' }, dice(1, 2));
  assert.equal(forced.players[0].jail, 0);
  assert.equal(forced.players[0].pos, 11);
  assert.equal(cash(forced, 'A') <= S - JAIL_FINE, true);
});

test('Sân bay: lượt sau trả phí bay tới đất trống hoặc đất của mình, bay qua Xuất phát được lương', () => {
  let s = mk();
  s.players[0].pos = 21;
  s = A(s, 'A', { type: 'roll' }, dice(1, 2)); // 21 → 24
  assert.equal(s.players[0].fly, true);
  assert.equal(cash(s, 'A'), S, 'vào Sân bay chưa mất phí, bay mới trả');
  s = pass(s);
  assert.equal(s.players[s.turn].id, 'B', 'ô Sân bay không có gì để chọn → tự qua lượt');
  s = A(s, 'B', { type: 'roll' }, dice(1, 2));
  s = A(s, 'B', { type: 'end' });
  assert.equal(s.players[s.turn].id, 'A');
  assert.equal(s.phase, 'fly');
  NO(s, 'A', { type: 'roll' });
  own(s, 6, 'B', 1); own(s, 7, 'A', 1);
  for (const pos of [24, 32, 0, 8, 12, 6]) NO(s, 'A', { type: 'fly', pos }); // ô đặc biệt, đất người khác
  assert.equal(A(s, 'A', { type: 'fly', pos: 7 }).offer.build, 7, 'bay về đất mình thì được xây');
  const f = A(s, 'A', { type: 'fly', pos: 5 });
  assert.equal(f.players[0].pos, 5);
  assert.equal(f.players[0].fly, false);
  assert.equal(f.players[0].laps, 1);
  assert.equal(cash(f, 'A'), S - FLY_FEE + GO);
  assert.equal(f.offer.buy, 5);
  const g = A(s, 'A', { type: 'fly', pos: 29 });
  assert.equal(cash(g, 'A'), S - FLY_FEE, 'không qua Xuất phát');
  const h = A(s, 'A', { type: 'fly', pos: null });
  assert.deepEqual([h.phase, h.turn, h.players[0].fly, cash(h, 'A')], ['roll', s.turn, false, S], 'không bay thì gieo như thường, không mất phí');
});

test('Sân bay: không đủ phí hoặc hết ô để bay thì tới lượt được gieo luôn', () => {
  const toi = (sua) => { const s = mk(); s.turn = 1; s.phase = 'act'; s.passAt = T; Object.assign(s.players[0], { fly: true, pos: 24 }); sua(s); return pass(s); };
  assert.equal(toi(() => {}).phase, 'fly');
  for (const s of [toi((x) => { x.players[0].cash = FLY_FEE - 1; }), toi((x) => BOARD.forEach((b, i) => b.price && own(x, i, 'B')))]) {
    assert.deepEqual([s.turn, s.phase, s.players[0].fly], [0, 'roll', false]);
  }
});

test('Sân bay: bay xong được gieo đi tiếp ngay trong lượt đó, một lần', () => {
  const s = { ...mk(), phase: 'fly' };
  Object.assign(s.players[0], { fly: true, pos: 24 });
  let t = A(A(s, 'A', { type: 'fly', pos: 5 }), 'A', { type: 'buy', levels: 1 }); // mua xong
  assert.deepEqual([t.phase, t.turn, t.passAt], ['roll', 0, undefined], 'vẫn lượt A, được gieo');
  assert.match(t.notice.text, /Bay xong/);
  t = A(t, 'A', { type: 'roll' }, dice(1, 2)); // 5 → 8 là Đảo hoang
  assert.deepEqual([t.players[0].jail, t.turn, t.flew], [1, 1, false]);
  t = A(A(s, 'A', { type: 'fly', pos: 5 }), 'A', { type: 'end' }); // không mua, bấm đi tiếp
  assert.equal(t.phase, 'roll');
  t = A(A(t, 'A', { type: 'roll' }, dice(1, 3)), 'A', { type: 'end' }); // gieo không ra đôi: hết lượt như thường
  assert.equal(t.turn, 1, 'chỉ được đi tiếp một lần');
});

test('thẻ Cơ hội nâng cấp: +1 cấp miễn phí, vòng đầu tối đa 3 nhà', () => {
  const base = (level, laps) => {
    const s = own(mk(), 6, 'A', level);
    s.deck = [UPGRADE];
    Object.assign(s.players[0], { pos: 9, laps });
    return A(s, 'A', { type: 'roll' }, dice(1, 2)); // 9 → 12 (Cơ hội)
  };
  const none = pass(base(3, 0));
  assert.equal(none.own[6].level, 3, 'vòng đầu, đã 3 nhà → thẻ không có tác dụng');
  assert.equal(none.players[none.turn].id, 'B');
  const u = base(2, 0);
  assert.equal(u.phase, 'upgrade');
  NO(u, 'A', { type: 'upgrade', pos: 5 });
  NO(u, 'A', { type: 'end' });
  assert.equal(A(u, 'A', { type: 'upgrade', pos: 6 }).own[6].level, 3);
  const h = A(base(4, 1), 'A', { type: 'upgrade', pos: 6 });
  assert.equal(h.own[6].level, 5, '4 nhà → Khách sạn');
  assert.equal(cash(h, 'A'), S);
});

test('nợ: thế chấp để trả; không đủ thì phá sản, tài sản về chủ nợ', () => {
  let s = own(own(mk(3), 31, 'B', 5), 1, 'A');
  s.players[0].cash = 100_000;
  s.players[0].pos = 29;
  s = A(s, 'A', { type: 'roll' }, dice(1, 1)); // tới 31, thuê 1,1M
  assert.equal(s.phase, 'debt');
  NO(s, 'A', { type: 'end' });
  s = A(s, 'A', { type: 'mortgage', pos: 1 });
  assert.equal(s.phase, 'debt');
  s = A(s, 'A', { type: 'bankrupt' });
  assert.equal(s.players[0].out, true);
  assert.equal(s.own[1].owner, 'B');
  assert.equal(s.own[1].mort, true);
  assert.equal(cash(s, 'B'), S + 100_000 + 40_000);
  assert.equal(s.players[s.turn].id, 'B');
  let t = own(own(mk(), 31, 'B', 1), 6, 'A', 2);
  t.players[0].cash = 10_000;
  t.players[0].pos = 29;
  t = A(t, 'A', { type: 'roll' }, dice(1, 1)); // thuê 160K
  NO(t, 'A', { type: 'mortgage', pos: 6 }); // ô có nhà không thế chấp được
  t = A(t, 'A', { type: 'sell', pos: 6 }); // bán cả ô: 120K đất + 2 × 60K nhà = 240K
  assert.equal(t.own[6], undefined);
  assert.notEqual(t.phase, 'debt');
  assert.equal(cash(t, 'A'), 10_000 + 240_000 - 160_000);
});

test('độc quyền: 3 nhóm màu / trọn 1 cạnh / 4 bãi biển', () => {
  const s = mk();
  [1, 2, 3, 13, 15, 26].forEach((p) => own(s, p, 'A'));
  s.players[0].pos = 25;
  let w = A(s, 'A', { type: 'roll' }, dice(1, 1)); // 27 Hải Phòng
  assert.equal(w.winner, null);
  w = A(w, 'A', { type: 'buy', levels: 1 });
  assert.equal(w.winner, 'A');
  assert.equal(w.winReason, 'doc-quyen');
  const sea = mk();
  [4, 14, 18].forEach((p) => own(sea, p, 'B'));
  sea.turn = 1; sea.players[1].pos = 23;
  let a = A(sea, 'B', { type: 'roll' }, dice(1, 1));
  a = A(a, 'B', { type: 'buy' });
  assert.equal(a.winner, 'B');
  const side = mk();
  [25, 26, 27, 29].forEach((p) => own(side, p, 'A'));
  side.players[0].pos = 28;
  let c = A(side, 'A', { type: 'roll' }, dice(1, 2));
  c = A(c, 'A', { type: 'buy', levels: 1 });
  assert.equal(c.winner, 'A');
});

test('hết giờ: tổng tài sản cao nhất thắng', () => {
  assert.equal(start(['A', 'B'], { config: { minutes: 20 } }, () => 0, T).endsAt, T + 20 * 60000);
  let s = start(['A', 'B'], { config: { minutes: 30 } }, () => 0, T);
  assert.equal(nextTimer(s), T + 30 * 60000);
  own(s, 31, 'B', 1);
  s.hot = [];
  assert.equal(assets(s, 'B'), S + 400_000 + 200_000);
  s = onTimer(s, T + 30 * 60000);
  assert.equal(s.winner, 'B');
  assert.equal(s.winReason, 'het-gio');
});

test('cơ hội: vé số, vào tù, sinh nhật; viewFor không lộ chồng thẻ', () => {
  const s = mk(3);
  s.deck = [0, 3, 6];
  s.players[0].pos = 9;
  const a = A(s, 'A', { type: 'roll' }, dice(1, 2)); // ô 12: Cơ hội → thẻ 0 vé số
  assert.equal(a.lastEvent.id, 0);
  assert.equal(cash(a, 'A'), S + 250_000);
  assert.equal(a.lastEvent.n, 1);
  assert.equal(JSON.stringify(viewFor(a, 'B')).includes('"deck"'), false);
  const b = { ...structuredClone(s), deck: [3] };
  const j = A(b, 'A', { type: 'roll' }, dice(1, 2));
  assert.equal(j.players[0].pos, 8);
  assert.equal(j.players[0].jail, 1);
  const c = { ...structuredClone(s), deck: [6] };
  const g = A(c, 'A', { type: 'roll' }, dice(1, 2));
  assert.equal(cash(g, 'A'), S + 60_000);
  assert.equal(cash(g, 'B'), S - 30_000);
});

// ---------- Thẻ Cơ hội theo Business Tour (ANam chốt 25/12/2026) ----------
// A đang ở ô 9, gieo 1-2 tới ô Cơ hội 12 và rút đúng thẻ có trường `k` (giá trị `v` nếu thẻ cùng loại).
const rut = (s, k, v) => { s.deck = [EVENTS.findIndex((e) => e[k] !== undefined && (v === undefined || e[k] === v))]; assert.ok(s.deck[0] >= 0, k); s.players[0].pos = 9; return A(s, 'A', { type: 'roll' }, dice(1, 2)); };
const chon = (s, pos) => A(s, 'A', { type: 'target', pos });

test('bộ thẻ: 22 thẻ, thẻ nào cũng có tác dụng', () => {
  assert.equal(EVENTS.length, 22);
  assert.equal(new Set(EVENTS.map((e) => e.text)).size, 22);
  const loai = ['cash', 'repair', 'nextBeach', 'jail', 'jailCard', 'fromEach', 'moveTo', 'upgrade', 'target', 'rentX', 'toFest', 'ticket', 'fest'];
  for (const e of EVENTS) assert.equal(Object.keys(e).filter((k) => loai.includes(k)).length, 1, e.text);
});

test('động đất: phá 1 nhà đối thủ; Khách sạn, bãi biển, đất của mình, đất chưa có nhà thì không chọn được', () => {
  const s = rut(own(own(own(own(own(mk(), 6, 'B', 2), 31, 'B', 5), 4, 'B'), 7, 'A', 2), 1, 'B', 0), 'target', 'quake');
  assert.equal(s.phase, 'target');
  for (const pos of [31, 4, 7, 1, 5, 12, 99, undefined]) NO(s, 'A', { type: 'target', pos });
  NO(s, 'A', { type: 'end' }); NO(s, 'B', { type: 'target', pos: 6 });
  const t = chon(s, 6);
  assert.equal(t.own[6].level, 1);
  assert.equal(pass(t).turn, 1, 'dùng xong thì hết lượt');
  assert.equal(chon(s, null).own[6].level, 2, 'được bỏ qua');
  assert.notEqual(rut(own(mk(), 31, 'B', 5), 'target', 'quake').phase, 'target', 'không có ô hợp lệ thì thẻ mất tác dụng');
  assert.match(chon(rut(own(mk(), 6, 'B', 3), 'target', 'quake'), 6).lastEvent.text, /3 nhà còn 2 nhà/, 'nói rõ còn mấy nhà: nhà chỉ nhỏ đi 1 cấp chứ không biến mất');
  assert.match(chon(rut(own(mk(), 6, 'B', 1), 'target', 'quake'), 6).lastEvent.text, /1 nhà còn đất trống/);
});

test('cúp điện: không thu tiền thuê trong 3 lượt của chủ ô', () => {
  let s = chon(rut(own(mk(), 6, 'B', 3), 'target', 'dark'), 6);
  assert.deepEqual([s.own[6].dark, rentOf(s, 6)], [3, 0]);
  for (const con of [2, 1, undefined]) {
    s = forceSkip(pass(s).turn === 1 ? pass(s) : s, dice(1, 2)); // B đi xong một lượt
    assert.equal(s.own[6].dark, con);
    s = { ...s, turn: 0, phase: 'act', passAt: T, offer: {} };
  }
  assert.ok(rentOf(s, 6) > 0, 'có điện lại');
  assert.equal(rentOf(chon(rut(own(mk(), 31, 'B', 5), 'target', 'dark'), 31), 31), 0, 'Khách sạn cũng bị cúp điện');
});

test('giải toả: chủ ô nhận 100% giá trị, ô về ngân hàng, mất Lễ hội', () => {
  const s = own(mk(), 6, 'B', 2); s.festival = 6;
  const t = chon(rut(s, 'target', 'evict'), 6);
  assert.deepEqual([t.own[6], t.festival, cash(t, 'B')], [undefined, null, S + 240_000]);
});

test('bùa hộ mệnh: chặn 1 lần tấn công hoặc 1 lần mua lại rồi mất', () => {
  const base = chon(rut(own(own(mk(), 6, 'A', 2), 31, 'A', 5), 'target', 'shield'), 6);
  assert.equal(base.own[6].shield, true);
  const ks = chon(rut(own(own(mk(), 6, 'A', 2), 31, 'A', 5), 'target', 'shield'), 31);
  assert.deepEqual([ks.own[31].shield, ks.own[31].level], [true, 5], 'dán được cho Khách sạn, để chặn cúp điện');
  const dien = own(mk(), 31, 'B', 5); dien.own[31].shield = true;
  assert.ok(rentOf(chon(rut(dien, 'target', 'dark'), 31), 31) > 0, 'Khách sạn có bùa thì không bị cúp điện');
  for (const k of ['quake', 'dark', 'evict']) {
    const s = own(mk(), 6, 'B', 2); s.own[6].shield = true;
    const t = chon(rut(s, 'target', k), 6);
    assert.deepEqual(t.own[6], { owner: 'B', level: 2, mort: false }, `${k}: ô còn nguyên, bùa mất`);
  }
  // A dừng ở ô của B có bùa: vẫn trả thuê, không mua lại được, bùa mất; lần sau thì mua lại được
  const s = own(mk(), 6, 'B', 1); s.own[6].shield = true;
  const t = A(s, 'A', { type: 'roll' }, dice(2, 4));
  assert.deepEqual([t.offer.rebuy, t.own[6].shield, cash(t, 'A')], [undefined, undefined, S - 30_000]);
  assert.match(t.notice.text, /bùa/i);
  // không đủ tiền mua lại thì bùa chưa tốn
  const ngheo = own(mk(), 6, 'B', 1); ngheo.own[6].shield = true; ngheo.players[0].cash = 100_000;
  assert.equal(A(ngheo, 'A', { type: 'roll' }, dice(2, 4)).own[6].shield, true);
});

test('nhường đất: ô về người ít tài sản nhất, không bỏ qua được, có thể làm người đó thắng', () => {
  const s = own(own(mk(3), 6, 'A', 1), 4, 'A'); s.players[1].cash = S + 1;
  const t = rut(s, 'target', 'gift');
  NO(t, 'A', { type: 'target', pos: null }); NO(t, 'A', { type: 'target', pos: 5 });
  assert.equal(chon(t, 4).own[4].owner, 'C');
  const w = own(mk(), 25, 'A'); [4, 14, 18].forEach((q) => own(w, q, 'B')); w.players[1].cash = 0;
  const x = chon(rut(w, 'target', 'gift'), 25);
  assert.deepEqual([x.winner, x.winReason, x.phase], ['B', 'doc-quyen', 'end']);
  assert.notEqual(rut(mk(), 'target', 'gift').phase, 'target', 'chưa có đất thì thôi');
});

test('thuê gấp đôi / giảm nửa / miễn: áp đúng 1 lần trả thuê kế tiếp', () => {
  for (const [x, tra] of [[2, 60_000], [.5, 15_000], [0, 0]]) {
    let s = rut(own(mk(), 6, 'B', 1), 'rentX', x);
    assert.equal(s.players[0].rentX, x);
    s = { ...s, turn: 0, phase: 'roll', passAt: null }; s.players[0].pos = 0;
    s = A(s, 'A', { type: 'roll' }, dice(2, 4));
    assert.deepEqual([cash(s, 'A'), cash(s, 'B'), s.players[0].rentX], [S - tra, S + tra, null]);
    s = { ...s, turn: 0, phase: 'roll', passAt: null, offer: {} }; s.players[0].pos = 0;
    assert.equal(cash(A(s, 'A', { type: 'roll' }, dice(2, 4)), 'A'), S - tra - 30_000, 'lần sau giá thường');
  }
});

test('midway: quân chưa tới nơi thì bàn giữ nguyên như trước khi gieo, chỉ có xúc xắc và đường đi là mới', () => {
  const s = own(mk(), 21, 'B', 2); s.players[0].pos = 18;
  const a = viewFor(s, 'A'), b = viewFor(A(s, 'A', { type: 'roll' }, dice(1, 2)), 'A');
  const m = midway(b, a, 100);
  assert.deepEqual([m.dice, m.diceBy, m.anim], [b.dice, 'A', b.anim]);
  assert.deepEqual([m.players, m.own, m.log, m.phase, m.offer, m.notice], [a.players, a.own, a.log, 'roll', {}, a.notice], 'tiền, đất, nhật ký, nút, thông báo: chưa đổi');
  assert.equal(midway(b, null, 100), b, 'máy vừa vào giữa chừng thì không có gì để giữ');
  assert.equal(midway(b, { ...a, anim: { n: 5 } }, 100), b, 'lỡ mất lượt trước thì không vẽ lại bàn quá cũ');
  // Cơ hội: chữ trên thẻ hiện khi quay xong, việc của thẻ thì đợi quân tới nơi
  const e = mk(); e.players[0].pos = 9; e.deck = [EVENTS.findIndex((x) => x.moveTo === 30)];
  const c = viewFor(e, 'A'), d = viewFor(A(e, 'A', { type: 'roll' }, dice(1, 2)), 'A'), quay = ANIM.roll + 3 * ANIM.step + ANIM.spin;
  assert.equal(midway(d, c, quay - 1).lastEvent, null);
  assert.match(midway(d, c, quay).lastEvent.text, /ô Thuế/);
  assert.equal(midway(d, c, quay).players[0].pos, 9);
});

test('trả tiền thuê: luôn báo cho người vừa đi và ghi nhật ký, kể cả khi được miễn', () => {
  const toi = (sua) => { const s = own(mk(), 21, 'B', 2); Object.assign(s, { festival: 21, festLv: 2 }); s.players[0].pos = 18; sua?.(s); return A(s, 'A', { type: 'roll' }, dice(1, 2)); };
  let s = toi(); // còn quyền mua lại, chưa qua lượt: vẫn phải báo
  assert.deepEqual([cash(s, 'A'), cash(s, 'B'), s.offer.rebuy], [S - 370_000, S + 370_000, 21]);
  assert.match(s.notice.text, /370\.000\$ tiền thuê Lâm Đồng/);
  assert.match(s.log.at(-1), /A .*B 370\.000\$/);
  s = toi((x) => { x.players[0].cash = 1000; });
  assert.equal(s.phase, 'debt'); assert.match(s.notice.text, /370\.000\$/);
  for (const [sua, vi] of [[(x) => { x.own[21].dark = 2; }, /cúp điện/], [(x) => { x.own[21].mort = true; }, /thế chấp/], [(x) => { x.players[0].rentX = 0; }, /Vé mời/]]) {
    s = toi(sua);
    assert.equal(cash(s, 'A'), S); assert.match(s.notice.text, vi); assert.match(s.log.at(-1), vi);
  }
  s = toi((x) => { x.own[21].shield = true; });
  assert.match(s.notice.text, /tiền thuê.*Bùa/, 'hai việc cùng lúc thì báo cả hai');
});

test('thẻ đi chỗ khác: ô đang có Lễ hội, ô Thuế; vé máy bay; đăng cai Lễ hội', () => {
  const f = own(mk(), 21, 'B', 1); f.festival = 21;
  assert.equal(rut(f, 'toFest').players[0].pos, 21);
  assert.equal(rut(mk(), 'toFest').players[0].pos, 16, 'chưa ai tổ chức: tới góc Lễ hội');
  assert.equal(rut(mk(), 'moveTo', 30).players[0].pos, 30);
  let v = rut(mk(), 'ticket');
  assert.deepEqual([v.phase, cash(v, 'A')], ['fly', S]);
  const thoi = A(v, 'A', { type: 'fly', pos: null });
  assert.deepEqual([thoi.phase, !!thoi.passAt, cash(thoi, 'A')], ['act', true, S], 'bỏ vé thì hết lượt, không mất phí');
  v = A(A(v, 'A', { type: 'fly', pos: 5 }), 'A', { type: 'end' });
  assert.deepEqual([v.phase, cash(v, 'A')], ['roll', S - FLY_FEE + GO], 'bay xong được gieo đi tiếp như ở Sân bay');
  const n = mk(); n.players[0].cash = 10_000;
  const k = rut(n, 'ticket');
  assert.deepEqual([k.phase === 'fly', cash(k, 'A')], [false, 10_000], 'không đủ tiền thì không bay');
  assert.equal(A(rut(own(mk(), 5, 'A', 1), 'fest'), 'A', { type: 'festival', pos: 5 }).festival, 5);
  assert.notEqual(rut(mk(), 'fest').phase, 'festival', 'chưa có đất thì thôi');
  const x = own(mk(), 5, 'A', 1); x.players[0].cash = FEST_FEE - 1;
  assert.match(rut(x, 'fest').lastEvent.text, /không đủ tiền/);
});

test('bỏ lượt hộ khi đang phải chọn ô cho thẻ: thẻ nào cũng qua được lượt', () => {
  for (const k of ['quake', 'dark', 'evict', 'shield', 'gift']) {
    const s = rut(own(own(mk(), 6, 'B', 1), 7, 'A', 1), 'target', k);
    assert.equal(s.phase, 'target', k);
    assert.equal(forceSkip(s, dice(1, 2)).turn, 1, k);
  }
});

test('lễ hội: chọn đất của mình', () => {
  let s = own(mk(), 21, 'A');
  s.players[0].pos = 13;
  s = A(s, 'A', { type: 'roll' }, dice(1, 2));
  assert.equal(s.phase, 'festival');
  NO(s, 'A', { type: 'festival', pos: 23 });
  s = A(s, 'A', { type: 'festival', pos: 21 });
  assert.equal(s.festival, 21);
  assert.equal(pass(s).players[pass(s).turn].id, 'B');
});

test('forceSkip chuyển lượt (kể cả khi đang chờ bay); đầu vào rác bị từ chối', () => {
  const s = mk();
  const f = forceSkip(s, dice(1, 2));
  assert.equal(f.players[f.turn].id, 'B');
  const fl = { ...mk(), phase: 'fly' };
  Object.assign(fl.players[0], { fly: true, pos: 24 });
  const ff = forceSkip(fl, dice(1, 2));
  assert.equal(ff.players[ff.turn].id, 'B');
  for (const a of [null, {}, { type: 'buy' }, { type: 'build', levels: 'x' }, { type: 'mortgage', pos: 99 }, { type: 'festival', pos: -1 }, { type: 'fly', pos: 3 }, { type: 'upgrade', pos: 1 }]) NO(s, 'A', a);
  NO(s, 'Z', { type: 'roll' });
});

test('sinh nhật: người không đủ tiền chỉ tặng phần đang có, không làm kẹt ván', () => {
  const s = mk(3);
  s.deck = [6];
  s.players[0].pos = 9;
  s.players[1].cash = 5_000;
  const g = A(s, 'A', { type: 'roll' }, dice(1, 2));
  assert.equal(pass(g).phase, 'roll');
  assert.equal(cash(g, 'B'), 0);
  assert.equal(cash(g, 'A'), S + 5_000 + 30_000);
});

test('review: không xây trên ô thế chấp; chuộc ra số nguyên; thẻ bão lũ đúng giá; lễ hội chỉ trên ô đất', () => {
  let s = A(own(mk(), 6, 'A', 0, true), 'A', { type: 'roll' }, dice(3, 3)); // tới Sơn La của mình đang thế chấp
  assert.equal(s.offer.build, undefined);
  NO(s, 'A', { type: 'build', levels: 1 });
  const m = A(mk(), 'A', { type: 'roll' }, dice(3, 3));
  NO(A(m, 'A', { type: 'buy', levels: 1 }), 'A', { type: 'mortgage', pos: 6 }); // ô có nhà không thế chấp được
  const u = own(mk(), 11, 'A', 0, true);
  const r = A(u, 'A', { type: 'unmortgage', pos: 11 });
  assert.equal(Number.isInteger(cash(r, 'A')), true);
  assert.equal(cash(r, 'A'), S - 99_000);
  const b = own(own(mk(), 6, 'A', 5), 7, 'A', 2);
  b.deck = [1];
  b.players[0].pos = 9;
  const g = A(b, 'A', { type: 'roll' }, dice(1, 2));
  assert.equal(cash(g, 'A'), S - 150_000 - 2 * 40_000);
  const f = own(mk(), 4, 'A');
  f.players[0].pos = 13;
  const ff = A(f, 'A', { type: 'roll' }, dice(1, 2));
  assert.notEqual(ff.phase, 'festival', 'chỉ có bãi biển → không vào chọn lễ hội');
  const f2 = own(own(mk(), 4, 'A'), 21, 'A');
  f2.players[0].pos = 13;
  const fe = A(f2, 'A', { type: 'roll' }, dice(1, 2));
  NO(fe, 'A', { type: 'festival', pos: 4 });
});

test('hết việc để làm: chờ 2 giây rồi mới qua lượt, chỉ báo khi có chuyện; đổ đôi thì gieo tiếp ngay', () => {
  // mua đất kèm nhà xong → báo, chờ 2 giây rồi qua lượt
  let s = A(mk(), 'A', { type: 'roll' }, dice(1, 2)); // Lạng Sơn 100K$ + 50K$ mỗi nhà
  assert.equal(s.offer.buy, 3);
  s = A(s, 'A', { type: 'buy', levels: 2 });
  assert.deepEqual([s.notice.to, s.notice.text], ['A', 'Đã mua Lạng Sơn (2 nhà).']);
  assert.equal(s.players[s.turn].id, 'A', 'chưa qua lượt ngay');
  const arrive = T + ANIM.roll + 3 * ANIM.step; // lăn xúc xắc rồi đi 3 ô
  assert.equal(s.busyUntil, arrive);
  assert.equal(s.passAt, arrive + PASS_MS, '2 giây tính từ lúc quân tới nơi');
  assert.equal(nextTimer(s), arrive + PASS_MS);
  assert.equal(onTimer(s, arrive + PASS_MS - 1), s, 'chưa tới 2 giây thì giữ nguyên');
  const after = onTimer(s, arrive + PASS_MS);
  assert.equal(after.players[after.turn].id, 'B');
  assert.equal(after.phase, 'roll');
  assert.equal(after.passAt, null);
  // trong lúc chờ vẫn bấm Kết thúc lượt để qua nhanh được
  const quick = A(s, 'A', { type: 'end' });
  assert.equal(quick.players[quick.turn].id, 'B');
  // không đủ tiền mua → báo
  const poor = mk();
  poor.players[0].cash = 50_000;
  const p = A(poor, 'A', { type: 'roll' }, dice(1, 2));
  assert.equal(p.notice.text, 'Không đủ tiền mua Lạng Sơn.');
  assert.equal(pass(p).players[pass(p).turn].id, 'B');
  // ô không có gì để báo (Thuế) → không thông báo, vẫn chờ 2 giây
  const tax = mk();
  tax.players[0].pos = 27;
  const t = A(tax, 'A', { type: 'roll' }, dice(1, 2)); // 30 Thuế
  assert.equal(t.notice, undefined);
  assert.equal(pass(t).players[pass(t).turn].id, 'B');
  // đổ đôi, mua xong hết tiền → về bước gieo ngay, không chờ
  const d0 = mk();
  d0.players[0].cash = 120_000;
  let d = A(d0, 'A', { type: 'roll' }, dice(1, 1)); // Cao Bằng 80K$ + 1 nhà 40K$
  d = A(d, 'A', { type: 'buy', levels: 1 });
  assert.equal(d.players[d.turn].id, 'A');
  assert.equal(d.phase, 'roll');
  assert.equal(d.passAt, undefined);
  assert.equal(d.notice.text, 'Đã mua Cao Bằng (1 nhà). Đổ đôi! Gieo tiếp 🎲');
  // chưa mua (còn đủ tiền mua) → chưa hẹn qua lượt
  const rich = A(mk(), 'A', { type: 'roll' }, dice(1, 2));
  assert.equal(rich.phase, 'act');
  assert.equal(rich.passAt, undefined);
  // không đủ tiền mua cả đất + 1 nhà → báo không đủ tiền
  const p1 = mk(); p1.players[0].cash = 120_000;
  assert.equal(A(p1, 'A', { type: 'roll' }, dice(1, 2)).notice.text, 'Không đủ tiền mua Lạng Sơn.');
});

test('dòng thời gian hiệu ứng: lăn, đi từng ô, quay Cơ hội, bay, ra Đảo hoang', () => {
  // gieo 1-2 từ ô 0 → đi 3 ô tới Lạng Sơn
  const a = A(mk(), 'A', { type: 'roll' }, dice(1, 2));
  assert.deepEqual(a.anim.segs, [{ t: 'roll' }, { t: 'walk', id: 'A', from: 0, to: 3, steps: 3, dir: 1 }]);
  assert.deepEqual([a.anim.at, a.anim.until], [T, T + ANIM.roll + 3 * ANIM.step]);
  // qua Xuất phát: đi vòng qua ô 0
  const g = mk(); g.players[0].pos = 30;
  assert.deepEqual(A(g, 'A', { type: 'roll' }, dice(1, 2)).anim.segs[1], { t: 'walk', id: 'A', from: 30, to: 1, steps: 3, dir: 1 });
  // thẻ ra Đảo hoang → nhảy thẳng
  const j = mk(); j.deck = [EVENTS.findIndex((e) => e.jail)]; j.players[0].pos = 9;
  assert.deepEqual(A(j, 'A', { type: 'roll' }, dice(1, 2)).anim.segs.slice(2), [{ t: 'spin' }, { t: 'jump', id: 'A', from: 12, to: 8 }]);
  // bay từ Sân bay → nhảy thẳng, không lăn
  const f = { ...mk(), phase: 'fly' }; Object.assign(f.players[0], { fly: true, pos: 24 });
  assert.deepEqual(A(f, 'A', { type: 'fly', pos: 5 }).anim.segs, [{ t: 'jump', id: 'A', from: 24, to: 5 }]);
  // hành động không di chuyển (mua) giữ nguyên dòng thời gian cũ
  assert.equal(A(a, 'A', { type: 'buy', levels: 1 }).anim.n, a.anim.n);
});

test('xây nhà xong là hết lượt luôn, kể cả khi còn đủ tiền xây thêm', () => {
  let s = A(own(mk(), 6, 'A', 1), 'A', { type: 'roll' }, dice(2, 4)); // tới Sơn La của mình (1 nhà), vòng đầu tối đa 3
  assert.equal(s.offer.build, 6);
  s = A(s, 'A', { type: 'build', levels: 1 });
  assert.equal(s.own[6].level, 2);
  assert.deepEqual(s.offer, {}, 'không còn mời xây thêm');
  assert.equal(s.notice.text, 'Đã xây nhà ở Sơn La.');
  NO(s, 'A', { type: 'build', levels: 1 });
  assert.equal(pass(s).players[pass(s).turn].id, 'B');
  // đổ đôi: xây xong về bước gieo luôn
  let d = A(own(mk(), 6, 'A', 1), 'A', { type: 'roll' }, dice(3, 3));
  d = A(d, 'A', { type: 'build', levels: 1 });
  assert.deepEqual([d.players[d.turn].id, d.phase], ['A', 'roll']);
});

test('dừng ở nhà mình: còn lên cấp được thì mới mời xây; không nợ thì không tự bán được', () => {
  const toi = (level, laps = 1, sua) => { const s = own(mk(), 6, 'A', level); s.players[0].laps = laps; sua?.(s); return A(s, 'A', { type: 'roll' }, dice(2, 4)); };
  assert.deepEqual([toi(1).offer, toi(4).offer, toi(2, 0).offer], [{ build: 6, max: 4 }, { build: 6, max: 5 }, { build: 6, max: 3 }]);
  for (const s of [toi(5), toi(3, 0), toi(1, 1, (x) => { x.players[0].cash = 1000; }), toi(0, 1, (x) => { x.own[6].mort = true; })]) {
    assert.deepEqual([s.offer, !!s.passAt], [{}, true], 'hết cấp / vòng đầu đủ 3 nhà / thiếu tiền / đang thế chấp: không có gì để chọn');
  }
  for (const s of [own(mk(), 6, 'A', 2), toi(1), toi(5)]) NO(s, 'A', { type: 'sell', pos: 6 });
});

test('bán ô khi nợ: nhận 100% giá trị (đất + nhà), ô về ngân hàng, người khác dừng vào mua được', () => {
  let s = own(own(own(mk(), 11, 'A', 2), 9, 'A', 0, true), 31, 'B', 1);
  Object.assign(s.players[0], { cash: 10_000, pos: 29 });
  s = A(s, 'A', { type: 'roll' }, dice(1, 1)); // thuê TP.HCM 1 nhà: 160K
  s.festival = 11;
  s = A(s, 'A', { type: 'sell', pos: 9 }); // Thanh Hoá đang thế chấp: đã nhận 50% đất trước, giờ nhận nốt 50%
  assert.deepEqual([s.phase, cash(s, 'A')], ['debt', 10_000 + 75_000]);
  s = A(s, 'A', { type: 'sell', pos: 11 }); // Huế 180K + 2 nhà × 90K, đủ tiền nên tự trả nợ
  assert.equal(cash(s, 'A'), 10_000 + 75_000 + 360_000 - 160_000);
  assert.equal(s.own[11], undefined);
  assert.equal(s.festival, null, 'bán ô đang Lễ hội thì mất Lễ hội');
  // B đi vào Huế: được mua như đất trống, không phải trả thuê
  s = { ...s, turn: 1, phase: 'roll', passAt: null, offer: {} }; s.players[1].pos = 8;
  const b = A(s, 'B', { type: 'roll' }, dice(1, 2));
  assert.equal(b.offer.buy, 11);
  assert.equal(cash(b, 'B'), S + 160_000);
});

test('Lễ hội: mỗi lần tổ chức cả bàn tăng thêm 1 (×2 → ×3 … ×10), ai, ở ô nào cũng tính; phí mỗi lần 50K$', () => {
  const at = (s0, pos) => { const s = own(own(s0, 21, 'A', 1), 23, 'A', 1); s.players[0].pos = 13; s.turn = 0; s.phase = 'roll'; s.offer = {}; return A(A(s, 'A', { type: 'roll' }, dice(1, 2)), 'A', { type: 'festival', pos }); };
  const base = rentOf(own(mk(), 21, 'A', 1), 21);
  let s = at(mk(), 21);
  assert.deepEqual([s.festival, s.festLv, rentOf(s, 21)], [21, 2, base * 2]);
  assert.equal(cash(s, 'A'), S - FEST_FEE);
  s = at(s, 23);
  assert.deepEqual([s.festival, s.festLv, rentOf(s, 21)], [23, 3, base], 'sang ô khác vẫn tăng tiếp');
  s = own(s, 19, 'B', 1); s.players[1].pos = 13; Object.assign(s, { turn: 1, phase: 'roll', offer: {}, passAt: null });
  s = A(A(s, 'B', { type: 'roll' }, dice(1, 2)), 'B', { type: 'festival', pos: 19 });
  assert.deepEqual([s.festival, s.festLv], [19, 4], 'người khác tổ chức cũng tăng tiếp');
  for (let k = 0; k < 8; k++) s = at(s, 21);
  assert.equal(s.festLv, 10, 'tối đa ×10');
  const het = own(mk(), 21, 'A', 1); Object.assign(het.players[0], { pos: 13, cash: FEST_FEE - 1 });
  const h = A(het, 'A', { type: 'roll' }, dice(1, 2));
  assert.notEqual(h.phase, 'festival'); assert.match(h.notice.text, /Không đủ tiền/);
  const skip = A(A({ ...mk(), festival: 23, festLv: 3, own: { 21: { owner: 'A', level: 1, mort: false } }, players: mk().players.map((p, k) => (k ? p : { ...p, pos: 13 })) }, 'A', { type: 'roll' }, dice(1, 2)), 'A', { type: 'festival', pos: null });
  assert.deepEqual([skip.festival, skip.festLv], [23, 3], 'bỏ qua thì giữ nguyên');
});

test('bộ nền: chủ phòng chọn thì giữ đúng; để ngẫu nhiên / giá trị lạ thì bốc một nền hợp lệ; người chơi đều thấy', async () => {
  const { THEMES } = await import('../typhu/scenes.js');
  assert.deepEqual(Object.keys(THEMES).sort(), [...THEME_IDS].sort(), 'mỗi id ở engine có tranh ở scenes.js');
  assert.equal(start(['A', 'B'], { config: { theme: 'tet' } }, () => 0, T).theme, 'tet');
  assert.equal(start(['A', 'B'], { config: { theme: 'random' } }, () => 0.99, T).theme, THEME_IDS.at(-1));
  assert.ok(THEME_IDS.includes(start(['A', 'B'], { config: { theme: '<x>' } }, Math.random, T).theme));
  assert.equal(viewFor(start(['A', 'B'], { config: { theme: 'pho' } }, () => 0, T), 'B').theme, 'pho');
});

test('Thuế: nộp 10% tổng giá trị đất đang sở hữu (đất + nhà), chưa có đất thì không mất gì', () => {
  const s = mk();
  s.players[0].pos = 27;
  assert.equal(cash(A(s, 'A', { type: 'roll' }, dice(1, 2)), 'A'), S, 'chưa có đất: thuế 0');
  const r = mk(2, { own: { 1: { owner: 'A', level: 2, mort: false }, 4: { owner: 'A', level: 0, mort: false }, 5: { owner: 'B', level: 1, mort: false } } });
  r.players[0].pos = 27;
  // Hà Giang 80K + 2 nhà × 40K = 160K; Biển Trà Cổ 200K → 360K × 10% = 36K (ô của B không tính)
  assert.equal(taxOf(r, 'A'), 36_000);
  assert.equal(cash(A(r, 'A', { type: 'roll' }, dice(1, 2)), 'A'), S - 36_000);
});

test('nợ: chọn nhiều ô bán 1 lần; sai 1 ô (trùng / không phải của mình) thì không bán ô nào', () => {
  let t = own(own(own(own(mk(), 31, 'B', 1), 1, 'A', 1), 2, 'A', 1), 3, 'A');
  t.players[0].cash = 10_000;
  t.players[0].pos = 29;
  t = A(t, 'A', { type: 'roll' }, dice(1, 1)); // thuê TP.HCM 1 nhà: 160K
  assert.equal(t.debt.amount, 160_000);
  NO(t, 'A', { type: 'sell', pos: [1, 1] });
  NO(t, 'A', { type: 'sell', pos: [1, 31] });
  NO(t, 'A', { type: 'sell', pos: [] });
  assert.ok(t.own[1] && t.own[2] && t.own[3], 'không bán ô nào khi danh sách sai');
  const r = A(t, 'A', { type: 'sell', pos: [1, 2, 3] });
  assert.deepEqual([r.own[1], r.own[2], r.own[3]], [undefined, undefined, undefined]);
  const gain = (80_000 + 40_000) * 2 + 90_000; // Hà Giang, Cao Bằng (đất + 1 nhà) + Lạng Sơn (đất)
  assert.notEqual(r.phase, 'debt', 'đủ tiền thì tự trả nợ');
  assert.equal(cash(r, 'A'), 10_000 + gain - 160_000);
});

test('Xây từ xa: dừng đúng Xuất phát thì chọn 1 ô của mình xây thêm 1 cấp (trả tiền), hoặc bỏ qua; đi qua thì không', () => {
  let s = own(own(mk(), 5, 'A', 1), 13, 'A');
  s.players[0].pos = 29;
  s.players[0].laps = 1;
  s = A(s, 'A', { type: 'roll' }, dice(1, 2)); // 29 → 0
  assert.equal(s.phase, 'remote');
  assert.equal(cash(s, 'A'), S + GO);
  NO(s, 'A', { type: 'remote', pos: 31 }); // không phải ô của mình
  NO(s, 'A', { type: 'end' });
  const r = A(s, 'A', { type: 'remote', pos: 5 }); // Điện Biên 1 → 2 nhà, 60K
  assert.equal(r.own[5].level, 2);
  assert.equal(cash(r, 'A'), S + GO - 60_000);
  assert.equal(pass(r).players[pass(r).turn].id, 'B', 'xây xong thì hết lượt');
  const k = A(s, 'A', { type: 'remote', pos: null });
  assert.equal(k.own[5].level, 1);
  assert.equal(cash(k, 'A'), S + GO);
  let q = own(mk(), 5, 'A', 1);
  q.players[0].pos = 29;
  q = A(q, 'A', { type: 'roll' }, dice(2, 2)); // 29 → 1: đi qua Xuất phát
  assert.notEqual(q.phase, 'remote');
  let poor = own(mk(), 5, 'A', 1);
  poor.players[0].pos = 29; poor.players[0].cash = 0;
  poor = A(poor, 'A', { type: 'roll' }, dice(1, 2)); // nhận lương 300K vẫn đủ xây 60K → được hỏi
  assert.equal(poor.phase, 'remote');
  let none = mk();
  none.players[0].pos = 29;
  none = A(none, 'A', { type: 'roll' }, dice(1, 2));
  assert.notEqual(none.phase, 'remote', 'không có đất thì không hỏi');
});
