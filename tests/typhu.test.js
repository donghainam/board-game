import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIM, BOARD, EVENTS, GO, JAIL_FINE, PASS_MS, START_CASH as S, start, apply, viewFor, forceSkip, nextTimer, onTimer, rentOf, assets, THEME_IDS, FLY_FEE, taxOf } from '../typhu/engine.js';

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
  own(s, 1, 'A');
  assert.equal(rentOf(s, 1), 8_000);
  own(s, 2, 'A'); own(s, 3, 'A');
  assert.equal(rentOf(s, 1), 8_000, 'không còn luật đất trống trọn nhóm ×2 (đất luôn mua kèm nhà)');
  own(s, 1, 'A', 2);
  assert.equal(rentOf(s, 1), 60_000);
  own(s, 1, 'A', 5);
  assert.equal(rentOf(s, 1), 240_000);
  s.festival = 1;
  assert.equal(rentOf(s, 1), 480_000);
  own(s, 4, 'B'); own(s, 14, 'B');
  assert.equal(rentOf(s, 4), 100_000);
  own(s, 14, 'A');
  assert.equal(rentOf(s, 4), 50_000, '1 bãi biển: 50K$');
  own(s, 14, 'B');
  s.hot = [4, 1];
  assert.equal(rentOf(s, 4), 200_000, 'ô tăng giá: tiền thuê ×2 (cả bãi biển)');
  assert.equal(rentOf(s, 1), 960_000, 'ô tăng giá cộng dồn với lễ hội');
  s.hot = [];
  own(s, 1, 'A', 0, true);
  assert.equal(rentOf(s, 1), 0, 'thế chấp không thu');
});

test('dừng đất người khác: trả thuê rồi được mua lại gấp đôi; Khách sạn không mua lại được', () => {
  let s = own(mk(), 6, 'B', 1);
  s = A(s, 'A', { type: 'roll' }, dice(2, 4));
  assert.equal(s.players[0].pos, 6);
  const rent = 49_000;
  assert.equal(cash(s, 'A'), S - rent);
  assert.equal(cash(s, 'B'), S + rent);
  const value = 140_000 + 70_000;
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
  assert.equal(cash(s, 'A'), S - 140_000 - 3 * 70_000);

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
  assert.equal(cash(h, 'A'), S - 140_000);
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

test('Sân bay: lượt sau chọn bay tới ô bất kỳ, bay qua Xuất phát được lương', () => {
  let s = mk();
  s.players[0].pos = 21;
  s = A(s, 'A', { type: 'roll' }, dice(1, 2)); // 21 → 24
  assert.equal(s.players[0].fly, true);
  assert.equal(cash(s, 'A'), S - FLY_FEE, 'vào Sân bay trả phí');
  s = pass(s);
  assert.equal(s.players[s.turn].id, 'B', 'ô Sân bay không có gì để chọn → tự qua lượt');
  s = A(s, 'B', { type: 'roll' }, dice(1, 2));
  s = A(s, 'B', { type: 'end' });
  assert.equal(s.players[s.turn].id, 'A');
  assert.equal(s.phase, 'fly');
  NO(s, 'A', { type: 'roll' });
  NO(s, 'A', { type: 'fly', pos: 24 });
  NO(s, 'A', { type: 'fly', pos: 32 });
  const f = A(s, 'A', { type: 'fly', pos: 5 });
  assert.equal(f.players[0].pos, 5);
  assert.equal(f.players[0].fly, false);
  assert.equal(f.players[0].laps, 1);
  assert.equal(cash(f, 'A'), S - FLY_FEE + GO);
  assert.equal(f.offer.buy, 5);
  const g = A(s, 'A', { type: 'fly', pos: 29 });
  assert.equal(cash(g, 'A'), S - FLY_FEE, 'không qua Xuất phát');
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
  s = A(s, 'A', { type: 'roll' }, dice(1, 1)); // tới 31, thuê 1.62M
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
  t = A(t, 'A', { type: 'roll' }, dice(1, 1)); // thuê 189K
  NO(t, 'A', { type: 'mortgage', pos: 6 }); // ô có nhà không thế chấp được
  t = A(t, 'A', { type: 'sell', pos: 6 }); // bán cả ô: 140K đất + 2 × 70K nhà = 280K
  assert.equal(t.own[6], undefined);
  assert.notEqual(t.phase, 'debt');
  assert.equal(cash(t, 'A'), 10_000 + 280_000 - 189_000);
});

test('độc quyền: 4 nhóm màu / trọn 1 cạnh / 4 bãi biển', () => {
  const s = mk();
  [1, 2, 3, 13, 15, 17, 19, 26].forEach((p) => own(s, p, 'A'));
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
  let s = start(['A', 'B'], { config: { minutes: 30 } }, () => 0, T);
  assert.equal(nextTimer(s), T + 30 * 60000);
  own(s, 31, 'B', 1);
  s.hot = [];
  assert.equal(assets(s, 'B'), S + 540_000 + 270_000);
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
  assert.equal(cash(r, 'A'), S - 121_000);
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

test('dòng thời gian hiệu ứng: lăn, đi từng ô, quay Cơ hội, lùi, bay, ra Đảo hoang', () => {
  // gieo 1-2 từ ô 0 → đi 3 ô tới Lạng Sơn
  const a = A(mk(), 'A', { type: 'roll' }, dice(1, 2));
  assert.deepEqual(a.anim.segs, [{ t: 'roll' }, { t: 'walk', id: 'A', from: 0, to: 3, steps: 3, dir: 1 }]);
  assert.deepEqual([a.anim.at, a.anim.until], [T, T + ANIM.roll + 3 * ANIM.step]);
  // qua Xuất phát: đi vòng qua ô 0
  const g = mk(); g.players[0].pos = 30;
  assert.deepEqual(A(g, 'A', { type: 'roll' }, dice(1, 2)).anim.segs[1], { t: 'walk', id: 'A', from: 30, to: 1, steps: 3, dir: 1 });
  // tới Cơ hội, thẻ "lùi 3 ô" → quay rồi đi lùi
  const b = mk(); b.deck = [EVENTS.findIndex((e) => e.back)]; b.players[0].pos = 9;
  assert.deepEqual(A(b, 'A', { type: 'roll' }, dice(1, 2)).anim.segs.slice(2), [{ t: 'spin' }, { t: 'walk', id: 'A', from: 12, to: 9, steps: 3, dir: -1 }]);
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

test('bán ô: nhận 100% giá trị (đất + nhà), ô về ngân hàng, người khác dừng vào mua được', () => {
  let s = own(own(mk(), 11, 'A', 2), 9, 'A', 0, true);
  s.festival = 11;
  s = A(s, 'A', { type: 'sell', pos: 11 }); // Huế 220K + 2 nhà × 110K
  assert.equal(cash(s, 'A'), S + 440_000);
  assert.equal(s.own[11], undefined);
  assert.equal(s.festival, null, 'bán ô đang Lễ hội thì mất Lễ hội');
  s = A(s, 'A', { type: 'sell', pos: 9 }); // Thanh Hoá đang thế chấp: đã nhận 50% đất trước, giờ nhận nốt 50%
  assert.equal(cash(s, 'A'), S + 440_000 + 90_000);
  NO(s, 'A', { type: 'sell', pos: 11 });
  // B đi vào Huế: được mua như đất trống, không phải trả thuê
  s = { ...s, turn: 1 }; s.players[1].pos = 8;
  const b = A(s, 'B', { type: 'roll' }, dice(1, 2));
  assert.equal(b.offer.buy, 11);
  assert.equal(cash(b, 'B'), S);
});

test('Lễ hội tổ chức lại đúng ô đang Lễ hội: tiền thuê cộng dần ×2 → ×3 → ×4 → ×5, ô khác về ×2', () => {
  const at = (s0, pos) => { const s = own(own(s0, 21, 'A', 1), 23, 'A', 1); s.players[0].pos = 13; s.turn = 0; s.phase = 'roll'; s.offer = {}; return A(A(s, 'A', { type: 'roll' }, dice(1, 2)), 'A', { type: 'festival', pos }); };
  const base = rentOf(own(mk(), 21, 'A', 1), 21);
  let s = at(mk(), 21);
  assert.deepEqual([s.festival, s.festLv, rentOf(s, 21)], [21, 2, base * 2]);
  s = at(s, 21);
  assert.deepEqual([s.festLv, rentOf(s, 21)], [3, base * 3]);
  s = at(at(at(s, 21), 21), 21);
  assert.equal(s.festLv, 5, 'tối đa ×5');
  s = at(s, 23);
  assert.deepEqual([s.festival, s.festLv], [23, 2], 'sang ô khác thì về ×2');
  assert.equal(rentOf(s, 21), base);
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
  t = A(t, 'A', { type: 'roll' }, dice(1, 1)); // thuê TP.HCM 1 nhà: 189K
  assert.equal(t.debt.amount, 189_000);
  NO(t, 'A', { type: 'sell', pos: [1, 1] });
  NO(t, 'A', { type: 'sell', pos: [1, 31] });
  NO(t, 'A', { type: 'sell', pos: [] });
  assert.ok(t.own[1] && t.own[2] && t.own[3], 'không bán ô nào khi danh sách sai');
  const r = A(t, 'A', { type: 'sell', pos: [1, 2, 3] });
  assert.deepEqual([r.own[1], r.own[2], r.own[3]], [undefined, undefined, undefined]);
  const gain = (80_000 + 40_000) * 2 + 100_000; // Hà Giang, Cao Bằng (đất + 1 nhà) + Lạng Sơn (đất)
  assert.notEqual(r.phase, 'debt', 'đủ tiền thì tự trả nợ');
  assert.equal(cash(r, 'A'), 10_000 + gain - 189_000);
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
  const r = A(s, 'A', { type: 'remote', pos: 5 }); // Điện Biên 1 → 2 nhà, 70K
  assert.equal(r.own[5].level, 2);
  assert.equal(cash(r, 'A'), S + GO - 70_000);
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
  poor = A(poor, 'A', { type: 'roll' }, dice(1, 2)); // nhận lương 300K vẫn đủ xây 70K → được hỏi
  assert.equal(poor.phase, 'remote');
  let none = mk();
  none.players[0].pos = 29;
  none = A(none, 'A', { type: 'roll' }, dice(1, 2));
  assert.notEqual(none.phase, 'remote', 'không có đất thì không hỏi');
});
