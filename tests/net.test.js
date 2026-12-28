import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';

// Peer giả: chỉ đủ API mà net.js dùng.
class FakePeer extends EventEmitter {
  constructor(id) {
    super();
    this.id = id; this.destroyed = false; this.disconnected = false;
    FakePeer.last = this;
    setTimeout(() => this.emit('open', id), 0);
  }
  destroy() { this.destroyed = true; }
  reconnect() { this.disconnected = false; }
}
class FakeConn extends EventEmitter {
  constructor() { super(); this.open = true; this.sent = []; }
  send(m) { this.sent.push(m); }
  close() { this.open = false; this.emit('close'); }
}
globalThis.window = { Peer: FakePeer };

const { hostRoom } = await import('../shared/net.js');

test('lỗi mạng sau khi đã mở phòng không huỷ peer của host', async () => {
  const h = await hostRoom('TABCD');
  try {
    const peer = FakePeer.last;
    peer.emit('error', { type: 'network' });
    assert.equal(peer.destroyed, false);
  } finally { h.close(); }
});

test('không ai giả được playerId của người khác hoặc của host', async () => {
  const secrets = {};
  const h = await hostRoom('TABCE', { hostId: 'HOST', secrets });
  try {
  const hellos = [];
  h.onHello((pid) => hellos.push(pid));
  const peer = FakePeer.last;
  const open = (hello) => { const c = new FakeConn(); peer.emit('connection', c); c.emit('data', { t: 'hello', ...hello }); return c; };

  const a = open({ playerId: 'A', secret: 's-a-0123456789abcdef', name: 'A' });
  assert.deepEqual(hellos, ['A']);
  assert.equal(secrets.A, 's-a-0123456789abcdef');

  const fake = open({ playerId: 'A', secret: 'sai-0123456789abcdef', name: 'X' });
  assert.deepEqual(hellos, ['A']);          // không nhận
  assert.deepEqual(fake.sent, [{ t: 'denied' }]);
  assert.equal(a.open, true);               // kết nối thật vẫn giữ

  const fakeHost = open({ playerId: 'HOST', secret: 'x-0123456789abcdefgh', name: 'X' });
  assert.deepEqual(hellos, ['A']);

  const noSecret = open({ playerId: 'B', name: 'B' });
  await new Promise((r) => setTimeout(r, 350));
  assert.equal(fake.open, false);
  assert.equal(fakeHost.open, false);
  assert.equal(noSecret.open, false);

  open({ playerId: 'A', secret: 's-a-0123456789abcdef', name: 'A' }); // A thật vào lại
  assert.deepEqual(hellos, ['A', 'A']);
  } finally { h.close(); }
});

test('không ai vào được ghế của bot để xem bài của nó', async () => {
  const h = await hostRoom('TABCF', { hostId: 'HOST' });
  try {
    const hellos = [];
    h.onHello((pid) => hellos.push(pid));
    const c = new FakeConn();
    FakePeer.last.emit('connection', c);
    c.emit('data', { t: 'hello', playerId: 'bot-K7PQ1', secret: 'x-0123456789abcdefgh', name: 'X' }); // mã ghế bot nằm trong danh sách ghế, cả phòng đều thấy
    h.send('bot-K7PQ1', { t: 'view' });
    assert.deepEqual(hellos, []);
    assert.deepEqual(c.sent, [{ t: 'denied' }]);
  } finally { h.close(); }
});

test('mở phòng: báo tiến độ khi mã đang bị giữ, và không treo khi broker im lặng', async () => {
  // Lần đầu báo mã bị giữ, lần sau mở được
  let calls = 0;
  class Busy extends EventEmitter {
    constructor(id) { super(); this.id = id; this.destroyed = false; FakePeer.last = this;
      const n = calls++; setTimeout(() => (n === 0 ? this.emit('error', { type: 'unavailable-id' }) : this.emit('open', id)), 0); }
    destroy() { this.destroyed = true; }
  }
  globalThis.window.Peer = Busy;
  const tries = [];
  const h = await hostRoom('TBUSY', { onRetry: (n) => tries.push(n), retryDelay: 10 });
  h.close();
  assert.deepEqual(tries, [1]);
  // Broker không trả lời gì → bị từ chối sau thời gian chờ, không treo
  class Silent extends EventEmitter { constructor() { super(); } destroy() {} }
  globalThis.window.Peer = Silent;
  await assert.rejects(hostRoom('TSILN', { openTimeout: 30 }), (e) => e.type === 'timeout');
  globalThis.window.Peer = FakePeer;
});

test('client nối lại nhiều lần: các lần thử cũ phải được đóng (không rò rỉ PeerConnection)', async () => {
  globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
  const attempts = [];
  class ClientPeer extends EventEmitter {
    constructor() { super(); this.open = false; this.destroyed = false; setTimeout(() => { this.open = true; this.emit('open'); }, 0); }
    connect() {
      const c = new FakeConn(); c.open = false; c.closed = false;
      c.close = () => { c.closed = true; c.emit('close'); };
      attempts.push(c);
      setTimeout(() => this.emit('error', { type: 'peer-unavailable' }), 0); // phòng không tồn tại
      return c;
    }
    reconnect() {} destroy() { this.destroyed = true; }
  }
  globalThis.window.Peer = ClientPeer;
  const { joinRoom } = await import('../shared/net.js');
  const cl = joinRoom('TGONE', { playerId: 'p', secret: 's', name: 'x' }, { retryBase: 5 });
  await new Promise((r) => setTimeout(r, 150));
  cl.close();
  globalThis.window.Peer = FakePeer;
  assert.ok(attempts.length >= 3, 'đã thử lại nhiều lần');
  assert.equal(attempts.slice(0, -1).every((c) => c.closed), true, 'mọi lần thử cũ đều đã đóng');
});

test('máy chủ ghép phòng từ chối liên tục: chủ bàn và khách nối lại thưa dần, nối được thì tính lại từ đầu', async () => {
  globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
  let calls = 0, refuse = true;
  class Refused extends EventEmitter { // như PeerJS khi máy chủ trả 429: vừa nối lại là rớt ngay
    constructor(id) { super(); this.id = id; this.destroyed = false; this.disconnected = false; Refused.last = this; setTimeout(() => this.up(), 0); }
    up() { this.open = true; this.emit('open', this.id); }
    drop() { this.open = false; this.disconnected = true; this.emit('error', { type: 'network' }); this.emit('disconnected'); }
    reconnect() { calls++; this.disconnected = false; setTimeout(() => !this.destroyed && (refuse ? this.drop() : this.up()), 0); }
    connect() { const c = new FakeConn(); c.open = false; return c; }
    destroy() { this.destroyed = true; }
  }
  globalThis.window.Peer = Refused;
  const { joinRoom } = await import('../shared/net.js');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const host = await hostRoom('TDENY', { retryBase: 10 });
  let guest;
  try {
  const peer = Refused.last;
  peer.drop();
  await wait(200);
  assert.ok(calls >= 2 && calls <= 5, `chủ bàn gọi lại ${calls} lần`); // 10, 20, 40, 80ms…
  refuse = false;
  for (let i = 0; i < 50 && !peer.open; i++) await wait(10);
  assert.equal(peer.open, true);
  calls = 0; peer.drop();
  await wait(60);
  assert.equal(calls, 1, 'nối được rồi thì lần rớt sau lại nối nhanh');
  host.close();

  refuse = true; calls = 0;
  guest = joinRoom('TDENY', { playerId: 'p', secret: 's', name: 'x' }, { retryBase: 10 });
  await wait(5);
  Refused.last.drop();
  await wait(200);
  assert.ok(calls >= 2 && calls <= 10, `khách gọi lại ${calls} lần`);
  } finally { host.close(); guest?.close(); globalThis.window.Peer = FakePeer; }
});
