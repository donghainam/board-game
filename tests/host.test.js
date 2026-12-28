import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createHost } from '../shared/host.js';
import { rng } from '../shared/util.js';
import * as T from '../tienlen/engine.js';
import * as V from '../covua/engine.js';

// Game nhỏ nhất đủ các chỗ host.js cần: action là phần state muốn đổi, { sai } là thao tác bị từ chối, { hong } làm engine ném lỗi.
const mini = {
  start: (ids, ctx) => ({ ids, ctx, winner: null }),
  apply: (s, id, a) => { if (a.hong) throw new Error('hỏng'); return a.sai ? { ok: false, error: a.sai } : { ok: true, state: { ...s, ...a, by: id } }; },
  viewFor: (s, id) => (s.ids.includes(id) ? { turn: s.turn ?? null, winner: s.winner, busyUntil: s.busyUntil, passAt: s.passAt } : null),
};
const wins = (winner, points) => ({ t: 'act', action: { winner, points } });

// Phòng giả: ids là ghế trong phòng, ghế đầu là chủ bàn, mã bắt đầu bằng "bot" là bot. box[id]: các tin máy đó đã nhận.
function room(ids, opts = {}) {
  const r = { seats: ids.map((id) => ({ id, online: true, bot: id.startsWith('bot') })), saved: null };
  r.last = (id) => r.box[id].at(-1);
  r.reload = () => { // chủ bàn tải lại trang: bản cũ chết hẳn, hẹn giờ của nó có chạy cũng không gửi hay lưu được gì
    const box = r.box = {}, live = () => box === r.box;
    r.host = createHost({ engine: mini, me: ids[0], seats: () => r.seats, minPlayers: 2, maxPlayers: 4, config: null, saved: r.saved,
      post: (id, m) => live() && (box[id] ??= []).push(structuredClone(m)), save: (s) => { if (live()) r.saved = structuredClone(s); }, ...opts });
    r.host.resume();
  };
  r.reload();
  return r;
}
async function clock(f) {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_800_000_000_000 });
  try { await f(async (ms) => { mock.timers.tick(ms); for (let i = 0; i < 9; i++) await null; }); } finally { mock.timers.reset(); }
}

test('mỗi máy chỉ nhận bài của mình; người vào giữa ván thì chờ, không nhận gì của ván', () => {
  const r = room(['A', 'B', 'C'], { engine: { start: (ids) => T.newGame(ids, { rng: rng(1) }) /* bài cố định: gặp ván tới trắng thì hết ván ngay, lộ bài mọi người */, apply: T.applyAction, viewFor: T.viewFor } });
  r.host.start();
  r.seats.push({ id: 'D', online: true });
  r.host.seatsChanged();
  assert.equal(r.saved.state.winner, null);
  const hands = Object.fromEntries(r.saved.state.players.map((p) => [p.id, p.hand]));
  for (const id of 'ABC') {
    assert.deepEqual(r.last(id).view.me.hand, hands[id]);
    for (const other of 'ABC') if (other !== id) assert.equal(JSON.stringify(r.box[id]).includes(JSON.stringify(hands[other]).slice(1, -1)), false, `${id} thấy bài của ${other}`);
  }
  assert.equal(r.last('D').t, 'wait');
  assert.equal('view' in r.last('D') || 'state' in r.last('D'), false);
});

test('bảng điểm: thắng +1, cả phe mỗi người +1, game tự tính điểm thì cộng điểm đó, hoà không ai được', () => {
  const r = room(['A', 'B', 'C']);
  const play = (m) => { r.host.start(); r.host.onMessage('A', m); return r.last('B').scores; };
  assert.deepEqual(play(wins('B')), { B: 1 });
  assert.deepEqual(play(wins(['B', 'C'])), { B: 2, C: 1 });
  assert.deepEqual(play(wins('A', { A: 4, B: -1, C: 0 })), { A: 4, B: 1, C: 1 });
  assert.deepEqual(play(wins([])), { A: 4, B: 1, C: 1 });
  r.host.onMessage('A', wins('C')); // ván đã xong: không cộng thêm lần nữa
  assert.deepEqual(r.last('B').scores, { A: 4, B: 1, C: 1 });
});

test('người thắng ván trước được báo cho engine để đi trước ván sau', () => {
  const r = room(['A', 'B']);
  r.host.start();
  assert.equal(r.saved.state.ctx.lastWinner, null);
  r.host.onMessage('B', wins(['B', 'A']));
  r.host.start();
  assert.equal(r.saved.state.ctx.lastWinner, 'B');
});

test('thao tác sai hoặc làm engine ném lỗi: chỉ người gửi được báo, ván giữ nguyên', () => {
  const r = room(['A', 'B']);
  r.host.start();
  const truoc = r.saved, a = r.box.A.length;
  r.host.onMessage('B', { t: 'act', action: { sai: 'Chưa tới lượt bạn.' } });
  assert.deepEqual(r.last('B'), { t: 'err', error: 'Chưa tới lượt bạn.' });
  r.host.onMessage('B', { t: 'act', action: { hong: true } });
  assert.deepEqual(r.last('B'), { t: 'err', error: 'Thao tác không hợp lệ.' });
  assert.equal(r.box.A.length, a);
  assert.equal(r.saved, truoc);
});

test('bắt đầu: chỉ tính người đang online, thiếu người hoặc cài đặt sai thì trả câu báo lỗi', () => {
  const r = room(['A', 'B', 'C'], { minPlayers: 3, config: 1, engine: { ...mini, validate: (ids, c) => (c === 9 ? 'Cài đặt sai.' : undefined) } });
  r.seats[2].online = false;
  assert.equal(r.host.canStart(), false);
  assert.equal(r.host.start(), 'Cần 3–4 người đang online.');
  r.seats[2].online = true;
  assert.equal(r.host.start(9), 'Cài đặt sai.');
  assert.equal(r.saved.state, null);
  assert.equal(r.host.start(2), undefined);
  assert.deepEqual([r.saved.state.ids, r.saved.state.ctx.config], [['A', 'B', 'C'], 2]);
});

test('số ván tăng mỗi lần bắt đầu, kể cả sau khi huỷ: các máy dựa vào đó để bỏ lá đang chọn của ván trước', () => {
  const r = room(['A', 'B']);
  const so = [];
  for (let i = 0; i < 3; i++) { r.host.start(); so.push(r.last('B').round); r.host.cancel(); }
  assert.deepEqual(so, [1, 2, 3]);
  assert.equal(r.last('B').t, 'lobby');
  assert.deepEqual(r.last('B').scores, {});
});

test('cài đặt phòng: chỉ gửi cho cả bàn khi game cho xem', () => {
  const kin = room(['A', 'B'], { config: { wolves: 1 } }), mo = room(['A', 'B'], { config: { stack: false }, publicConfig: true });
  kin.host.setConfig({ wolves: 2 }); mo.host.setConfig({ stack: true });
  assert.equal('config' in kin.last('B'), false);
  assert.deepEqual(mo.last('B').config, { stack: true });
  assert.deepEqual(kin.host.config, { wolves: 2 });
});

// ---------------- Hàng chờ (cờ vua, cờ tướng, ca rô, dò mìn) ----------------
const co = { queue: true, maxPlayers: 2, engine: { ...mini, start: (ids, ctx) => ({ ...mini.start(ids, ctx), ...V.start(ids, ctx) }) } };
const seat = (r, id, op) => { r.host.onMessage(id, { t: 'seat', op }); return r.saved; };

test('hàng chờ: phòng mới chủ phòng ngồi sẵn; vào chơi, xếp hàng, rời ghế; đủ ghế hay đang ván thì không chen được', () => {
  const r = room(['A', 'B', 'C', 'D'], co);
  assert.deepEqual(r.saved.seated, ['A']);
  assert.deepEqual(seat(r, 'B', 'sit').seated, ['B', 'A']);
  assert.deepEqual(seat(r, 'C', 'sit').seated, ['B', 'A'], 'đủ ghế');
  assert.deepEqual(seat(r, 'C', 'line').line, ['C']);
  seat(r, 'D', 'line');
  assert.deepEqual(seat(r, 'C', 'line').line, ['D'], 'bấm lần nữa là bỏ xếp hàng');
  assert.deepEqual([seat(r, 'B', 'leave').seated, r.saved.line], [['D', 'A'], []], 'có người rời thì đầu hàng vào ngay');
  r.host.start();
  assert.deepEqual(seat(r, 'A', 'leave').seated, ['D', 'A'], 'đang ván');
  assert.deepEqual(seat(r, 'la', 'line').line, [], 'người không ở trong phòng');
  assert.deepEqual(r.last('B').queue, { seated: ['D', 'A'], line: [] });
});

test('hàng chờ: hết ván người thua nhường ghế, người thắng ở lại; hoà hoặc không ai chờ thì giữ nguyên', () => {
  const r = room(['A', 'B', 'C', 'D'], co);
  seat(r, 'B', 'sit');
  const play = (winner) => { r.host.start(); r.host.onMessage(winner[0] ?? 'A', wins(winner)); return [r.saved.seated, r.saved.line]; };
  assert.deepEqual(play('A'), [['B', 'A'], []], 'không ai chờ');
  seat(r, 'C', 'line'); seat(r, 'D', 'line');
  assert.deepEqual(play([]), [['B', 'A'], ['C', 'D']], 'hoà');
  assert.deepEqual(play('B'), [['C', 'B'], ['D']]);
  assert.deepEqual(play('C'), [['D', 'C'], []]);
});

test('hàng chờ: cùng một cặp thì đổi bên mỗi ván, có người mới thì tính lại từ đầu', () => {
  const r = room(['A', 'B', 'C'], co);
  seat(r, 'B', 'sit');
  const trang = () => { r.host.start(); const { white } = r.saved.state; r.host.onMessage('A', wins('A')); return white; };
  assert.deepEqual([trang(), trang()], ['B', 'A']);
  seat(r, 'C', 'line');
  assert.equal(trang(), 'B'); // ván thứ 3 của cặp A, B; hết ván thì C vào thay B
  assert.equal(trang(), 'C', 'người mới cầm Trắng, dù cặp trước đã chơi số ván lẻ');
});

test('hàng chờ: bot mới thêm tự vào ghế trống, người rời phòng thì mất ghế và mất chỗ trong hàng', () => {
  const r = room(['A', 'B', 'C'], co);
  r.seats.push({ id: 'bot1', online: true, bot: true }, { id: 'bot2', online: true, bot: true });
  r.host.seatsChanged();
  assert.deepEqual([r.saved.seated, r.saved.line], [['bot1', 'A'], ['bot2']]);
  seat(r, 'B', 'line');
  r.seats = r.seats.filter((s) => !['bot1', 'B'].includes(s.id));
  r.host.seatsChanged();
  assert.deepEqual([r.saved.seated, r.saved.line], [['bot2', 'A'], []]);
});

// ---------------- Bot và hẹn giờ ----------------
test('bot: nghĩ 0,9 giây rồi mới đi, chờ hiệu ứng chạy xong, đứng yên khi engine đang tự qua lượt', () => clock(async (tick) => {
  const r = room(['A', 'bot1'], { bot: () => ({ turn: 'A' }) });
  r.host.start();
  const toi = (them) => r.host.onMessage('A', { t: 'act', action: { turn: 'bot1', busyUntil: undefined, passAt: undefined, ...them } });
  toi({}); await tick(899); assert.equal(r.saved.state.by, 'A');
  await tick(1); assert.equal(r.saved.state.by, 'bot1');
  toi({ busyUntil: Date.now() + 3000 }); await tick(3899); assert.equal(r.saved.state.by, 'A', 'quân còn đang chạy');
  await tick(1); assert.equal(r.saved.state.by, 'bot1');
  toi({ passAt: Date.now() + 2000 }); await tick(9000); assert.equal(r.saved.state.by, 'A', 'chờ engine tự qua lượt');
}));

test('bot: nhận đúng mức ở ghế; đi hỏng thì bỏ lượt của chính nó; đang nghĩ mà ván bị huỷ thì bỏ nước đó', () => clock(async (tick) => {
  const muc = [], bo = [];
  let nghi = null;
  const r = room(['A', 'bot1'], { engine: { ...mini, forceSkip: (s, ids) => { bo.push(ids); return { ...s, turn: 'A' }; } },
    bot: (v, level) => { muc.push(level); return new Promise((ok) => { nghi = ok; }); } });
  r.seats[1].level = 'Khó';
  const toi = async () => { r.host.start(); r.host.onMessage('A', { t: 'act', action: { turn: 'bot1' } }); await tick(900); };
  await toi(); nghi({ sai: 'Nước sai.' }); await tick(0);
  assert.deepEqual([muc, bo, r.saved.state.turn], [['Khó'], [['bot1']], 'A']);
  await toi(); r.host.cancel(); nghi({ winner: 'bot1' }); await tick(0);
  assert.deepEqual([r.saved.state, r.saved.scores], [null, {}]);
}));

test('hẹn giờ của engine: tới giờ thì chạy, huỷ ván thì thôi', () => clock(async (tick) => {
  const r = room(['A', 'B'], { engine: { ...mini, start: (ids) => ({ ids, winner: null, at: Date.now() + 3000 }), nextTimer: (s) => s.at, onTimer: (s, now) => ({ ...s, at: null, het: now - s.at }) } });
  r.host.start();
  await tick(2999); assert.equal(r.saved.state.het, undefined);
  await tick(1); assert.equal(r.saved.state.het, 0);
  r.host.start(); r.host.cancel(); await tick(9000);
  assert.equal(r.saved.state, null);
}));

test('chủ bàn tải lại trang: ván, điểm, hàng chờ như cũ, bot và hẹn giờ chạy tiếp', () => clock(async (tick) => {
  const r = room(['A', 'bot1', 'C'], { ...co, engine: { ...co.engine, nextTimer: (s) => s.at ?? null, onTimer: (s) => ({ ...s, at: null, het: true }) }, bot: () => ({ turn: 'A', at: Date.now() + 5000 }) });
  r.host.seatsChanged(); r.host.start(); r.host.onMessage('A', wins('A')); r.host.start();
  seat(r, 'C', 'line');
  r.host.onMessage('A', { t: 'act', action: { turn: 'bot1' } });
  const truoc = r.saved;
  r.reload();
  assert.deepEqual(r.saved, truoc);
  assert.deepEqual([r.last('C').scores, r.last('C').round, r.last('C').queue.line], [{ A: 1 }, 2, ['C']]);
  await tick(900); assert.equal(r.saved.state.by, 'bot1');
  r.reload(); await tick(5000); assert.equal(r.saved.state.het, true);
}));

test('bản lưu hỏng thì mở phòng như mới', () => {
  for (const saved of [null, 'rác', 7, {}]) {
    const box = [];
    createHost({ engine: mini, me: 'A', seats: () => [{ id: 'A', online: true }], minPlayers: 1, maxPlayers: 2, config: null, post: (id, m) => box.push(m), save() {}, saved }).resume();
    assert.deepEqual([box[0].t, box[0].scores, box[0].round], ['lobby', {}, 0]);
  }
});

test('bỏ lượt hộ: chuyển đúng những người đang offline cho engine, không có ván thì thôi', () => {
  const r = room(['A', 'B', 'C'], { engine: { ...mini, forceSkip: (s, ids) => ({ ...s, bo: ids }) } });
  r.host.skip(['B']);
  assert.equal(r.saved.state, null);
  r.host.start(); r.host.skip(['B', 'C']);
  assert.deepEqual(r.saved.state.bo, ['B', 'C']);
});
