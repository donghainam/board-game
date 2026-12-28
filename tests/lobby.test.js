import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { dropOldRooms, mountLobby } from '../shared/lobby.js';

// localStorage giả: khoá là thuộc tính của chính nó như Storage thật, hàm nằm ở prototype.
class FakeStorage {
  getItem(k) { return this[k] ?? null; }
  setItem(k, v) { this[k] = String(v); }
  removeItem(k) { delete this[k]; }
}
class FakePeer extends EventEmitter {
  constructor(id) { super(); FakePeer.last = this; setTimeout(() => this.emit('open', id), 0); }
  destroy() {}
}
class FakeConn extends EventEmitter {
  constructor() { super(); this.open = true; this.sent = []; }
  send(m) { this.sent.push(structuredClone(m)); }
  close() { this.open = false; this.emit('close'); }
}
// Đặt tạm các thứ của trình duyệt mà lobby.js đụng tới, xong thì trả lại.
async function browser(data, f) {
  const node = () => ({ addEventListener() {}, setAttribute() {}, append() {} });
  const st = Object.assign(new FakeStorage(), data);
  const env = { localStorage: st, window: { Peer: FakePeer }, document: { createElement: node }, history: { replaceState() {} }, location: { href: 'https://x/tienlen/', origin: 'https://x', pathname: '/tienlen/' } };
  const cu = Object.fromEntries(Object.keys(env).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  for (const [k, value] of Object.entries(env)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1_800_000_000_000 });
  try { await f(st); } finally {
    mock.timers.reset();
    for (const [k, d] of Object.entries(cu)) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k];
  }
}
const CHU = { 'bg.name': 'Nam', 'bg.avatar': 'non-la', 'bg.playerId': 'CHU', 'bg.hosting.T': 'TAAAA' };
// Mở (lại) phòng TAAAA ở máy chủ bàn. enter(id): một máy vào phòng, trả kết nối của nó.
async function openRoom(maxPlayers = 4) {
  const opening = mountLobby({ replaceChildren() {} }, { gameCode: 'T', maxPlayers });
  mock.timers.tick(0);
  const session = await opening, peer = FakePeer.last;
  return { session, ids: () => session.seats.map((s) => s.id), seat: (id) => session.seats.find((s) => s.id === id),
    enter(id, { name = 'Tên ' + id, avatar = 'ao-dai', secret = `bi-mat-cua-rieng-${id}` } = {}) {
      const c = new FakeConn(); peer.emit('connection', c); c.emit('data', { t: 'hello', playerId: id, secret, name, avatar }); return c;
    } };
}

test('mở phòng: xoá bản lưu của phòng đã đóng, giữ phòng đang mở ở mọi game và dữ liệu khác', async () => {
  const giu = {
    'bg.hosting.V': 'VMOI1', 'bg.host.VMOI1': 'ván', 'bg.seats.VMOI1': '[]', 'bg.secrets.VMOI1': '{}',
    'bg.hosting.T': 'TKHAC', 'bg.host.TKHAC': 'ván', // tab khác đang mở phòng Tiến Lên
    'bg.name': 'Nam', 'bg.playerId': 'x', 'bg.secret': 'y', 'bg.domin.x': '{}', 'bg.xepkhoi': '{}', 'khong-phai-cua-minh': '1',
  };
  await browser({ ...giu, 'bg.host.VCU01': 'ván', 'bg.seats.VCU01': '[]', 'bg.secrets.VCU01': '{}', 'bg.host.VCU02': 'ván' }, (st) => {
    dropOldRooms();
    assert.deepEqual({ ...st }, giu);
  });
});

test('ghế: vào thì có ghế, rớt mạng thì giữ ghế và tắt chấm online, vào lại đúng ghế cũ', () => browser(CHU, async () => {
  const p = await openRoom();
  const a = p.enter('A'); p.enter('B');
  assert.deepEqual(p.ids(), ['CHU', 'A', 'B']);
  assert.deepEqual(a.sent.at(-1).seats.map((s) => [s.id, s.online]), [['CHU', true], ['A', true], ['B', true]], 'máy trong phòng nhận danh sách ghế mới');
  a.close();
  assert.deepEqual([p.ids(), p.seat('A').online], [['CHU', 'A', 'B'], false]);
  p.enter('A', { name: 'Tên mới' });
  assert.deepEqual([p.ids(), p.seat('A').online, p.seat('A').name], [['CHU', 'A', 'B'], true, 'Tên mới']);
}));

test('phòng đủ người: người mới bị từ chối, người cũ rớt mạng vẫn vào lại được', () => browser(CHU, async () => {
  const p = await openRoom(3);
  const a = p.enter('A'); p.enter('B'); a.close();
  const c = p.enter('C');
  assert.deepEqual(c.sent.at(-1), { t: 'full' });
  mock.timers.tick(500);
  assert.equal(c.open, false);
  p.enter('A');
  assert.deepEqual([p.ids(), p.seat('A').online], [['CHU', 'A', 'B'], true]);
}));

test('mời ra: mất ghế, máy đó được báo rồi ngắt kết nối', () => browser(CHU, async () => {
  const p = await openRoom();
  const a = p.enter('A');
  p.session.kick('A');
  assert.deepEqual(p.ids(), ['CHU']);
  assert.ok(a.sent.some((m) => m.t === 'kicked'));
  mock.timers.tick(500);
  assert.equal(a.open, false);
}));

test('thêm bot: mã ghế bắt đầu bằng "bot-" (net.js dựa vào đó để chặn máy khác), không vượt số ghế, không trùng nhân vật', () => browser(CHU, async () => {
  const p = await openRoom(4);
  for (let i = 0; i < 6; i++) p.session.addBot('Khó');
  const bots = p.session.seats.filter((s) => s.bot);
  assert.equal(bots.length, 3);
  for (const b of bots) assert.match(b.id, /^bot-/);
  assert.deepEqual([bots[0].online, bots[0].level], [true, 'Khó']);
  assert.equal(new Set(p.session.seats.map((s) => s.avatar)).size, 4);
}));

test('nhân vật: chỉ nhận mã có trong danh sách, đổi thì chỉ đổi ghế của máy gửi', () => browser(CHU, async () => {
  const p = await openRoom();
  const a = p.enter('A', { avatar: '"><img src=x>' }); p.enter('B');
  assert.equal(p.seat('A').avatar, undefined);
  a.emit('data', { t: 'avatar', avatar: 'chu-teu' });
  assert.deepEqual([p.seat('A').avatar, p.seat('B').avatar, p.seat('CHU').avatar], ['chu-teu', 'ao-dai', 'non-la']);
  a.emit('data', { t: 'avatar', avatar: 'la' });
  assert.equal(p.seat('A').avatar, 'chu-teu');
}));

test('chủ bàn tải lại trang: ghế còn đủ, người khác chờ nối lại, máy lạ không chiếm được ghế cũ', () => browser(CHU, async () => {
  const cu = await openRoom();
  cu.enter('A'); cu.session.addBot();
  const bot = cu.ids()[2];
  const p = await openRoom();
  assert.deepEqual(p.session.seats.map((s) => [s.id, s.online]), [['CHU', true], ['A', false], [bot, true]]);
  assert.deepEqual(p.enter('A', { secret: 'doan-mo-mat-khau-xem' }).sent, [{ t: 'denied' }]);
  assert.equal(p.seat('A').online, false);
  p.enter('A');
  assert.equal(p.seat('A').online, true);
}));

test('đóng phòng: báo mọi máy, lần sau mở game không tự vào lại phòng này', () => browser(CHU, async (st) => {
  const p = await openRoom();
  const a = p.enter('A');
  p.session.closeRoom();
  assert.deepEqual(a.sent.at(-1), { t: 'closed' });
  assert.deepEqual([st['bg.hosting.T'], st['bg.seats.TAAAA'], st['bg.secrets.TAAAA']], [undefined, undefined, undefined]);
}));
