// Phòng chờ dùng chung: biệt danh, tạo/vào phòng, danh sách ghế, QR. Không biết luật game.
import { qrcode } from './lib/qrcode-2.0.4.js';
import { makeCode, getPlayerId, getSecret, hostRoom, joinRoom } from './net.js';
import { AVATARS, isAvatar, avatarFor, avatarSvg } from './avatars.js';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};
export { store };

export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false));
  return e;
}

export function toast(text) {
  const t = el('div', { class: 'toast', role: 'status' }, text);
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

function keepAwake() {
  if (!navigator.wakeLock) return;
  const ask = () => navigator.wakeLock.request('screen').catch(() => {});
  ask();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && ask());
}

const roomLink = (code) => location.origin + location.pathname + '?phong=' + code;

// Ảnh đại diện nhỏ (khuôn mặt nhân vật) dùng chung cho danh sách ghế và các game.
export const avatarEl = (id, seat = 0, cls = 'ava-chibi') => { const e = el('span', { class: cls, 'aria-hidden': 'true' }); e.innerHTML = avatarSvg(avatarFor(id, seat), { head: true }); return e; };

const avatarFull = (id) => { const e = el('span', { class: 'ava-full', 'aria-hidden': 'true' }); e.innerHTML = avatarSvg(id); return e; };

// Lưới nhân vật để chọn (màn nhập tên và nút "Đổi nhân vật" ở sảnh chờ).
function avatarGrid(current, onPick) {
  let pick = current;
  const grid = el('div', { class: 'ava-grid', role: 'radiogroup', 'aria-label': 'Chọn nhân vật' });
  const draw = () => grid.replaceChildren(...AVATARS.map((a) => el('button', {
    class: 'ava-opt' + (a.id === pick ? ' on' : ''), role: 'radio', 'aria-checked': String(a.id === pick), title: a.name, type: 'button',
    onclick: () => { pick = a.id; draw(); grid.querySelector('.on')?.focus(); onPick(pick); },
  }, avatarFull(a.id), el('span', { class: 'ava-name' }, a.name))));
  draw();
  return grid;
}

// Nhập biệt danh + chọn nhân vật (ANam chốt: chọn 1 lần, dùng chung mọi game, cho phép trùng). Lưu trên máy này.
function askName(root) {
  return new Promise((resolve) => {
    const input = el('input', { class: 'input', maxlength: 20, placeholder: 'Ví dụ: Nam', autocomplete: 'nickname' });
    input.value = store.get('bg.name') || '';
    let pick = isAvatar(store.get('bg.avatar')) ? store.get('bg.avatar') : AVATARS[0].id;
    const grid = avatarGrid(pick, (id) => { pick = id; });
    const go = () => {
      const n = input.value.trim().slice(0, 20);
      if (!n) return input.focus();
      store.set('bg.name', n);
      store.set('bg.avatar', pick);
      resolve({ name: n, avatar: pick });
    };
    input.addEventListener('keydown', (e) => e.key === 'Enter' && go());
    root.replaceChildren(el('div', { class: 'card-tile stack' },
      el('h2', {}, 'Bạn tên gì?'), input,
      el('h3', { style: 'margin:4px 0 0' }, 'Chọn nhân vật'), grid,
      el('button', { class: 'btn btn-primary ava-go', onclick: go }, 'Tiếp tục')));
    input.focus();
  });
}

// extra: { href, title, text } — thẻ thêm ở màn chọn phòng (vd cờ vua, cờ tướng: trang Học thế cờ chơi một mình).
function chooseRoom(root, gameCode, name, extra) {
  return new Promise((resolve) => {
    const input = el('input', { class: 'input code-input', maxlength: 5, placeholder: 'Mã phòng', autocapitalize: 'characters' });
    const err = el('div', { class: 'muted', role: 'alert' });
    const join = () => {
      const c = input.value.trim().toUpperCase();
      if (!/^[A-Z0-9]{5}$/.test(c) || c[0] !== gameCode) { err.textContent = 'Mã không đúng.'; return; }
      resolve({ role: 'client', code: c });
    };
    input.addEventListener('keydown', (e) => e.key === 'Enter' && join());
    root.replaceChildren(el('div', { class: 'stack' },
      el('div', { class: 'card-tile stack' },
        el('h2', {}, 'Tạo phòng mới'),
        el('p', { class: 'muted' }, 'Bạn làm chủ bàn, rủ cả hội quét mã vào chơi.'),
        el('button', { class: 'btn btn-primary', onclick: () => resolve({ role: 'host', code: makeCode(gameCode) }) }, 'Tạo phòng')),
      el('div', { class: 'card-tile stack' },
        el('h2', {}, 'Vào phòng bạn bè'), input, err,
        el('button', { class: 'btn', onclick: join }, 'Vào phòng')),
      extra ? el('a', { class: 'card-tile stack', href: extra.href, style: 'text-decoration:none;color:inherit' },
        el('h2', {}, extra.title), el('p', { class: 'muted', style: 'margin:0' }, extra.text)) : null,
      el('p', { class: 'muted row', style: 'justify-content:center;gap:6px' }, avatarEl(store.get('bg.avatar')), 'Bạn là ', el('b', {}, name), ' · ',
        el('a', { href: '#', onclick: (e) => { e.preventDefault(); store.set('bg.name', null); location.reload(); } }, 'đổi tên / nhân vật'))));
  });
}

// Bản lưu của phòng (ván, ghế, secret) chỉ mở lại được khi bg.hosting.<game> còn trỏ tới mã phòng đó. Đóng hoặc bỏ phòng rồi mà để lại
// thì lâu ngày đầy localStorage, lúc đó ván đang chơi lưu hỏng mà không ai biết. Dọn mỗi lần mở phòng.
export function dropOldRooms() {
  try {
    const keys = Object.keys(localStorage), open = keys.filter((k) => k.startsWith('bg.hosting.')).map((k) => localStorage.getItem(k));
    for (const k of keys) if (/^bg\.(host|seats|secrets)\./.test(k) && !open.includes(k.split('.')[2])) localStorage.removeItem(k);
  } catch {}
}

// Trả về Session ngay khi đã mở/vào phòng. Màn chờ và nút "Bắt đầu" do game tự vẽ (dùng roomInfo).
export async function mountLobby(root, { gameCode, maxPlayers, extra }) {
  // Máy đã có tên nhưng chưa chọn nhân vật (bản cũ) cũng hỏi lại 1 lần, tên điền sẵn.
  const { name, avatar } = store.get('bg.name') && isAvatar(store.get('bg.avatar')) ? { name: store.get('bg.name'), avatar: store.get('bg.avatar') } : await askName(root);
  const me = { id: getPlayerId(), name, avatar };
  const url = new URL(location.href);
  const fromUrl = (url.searchParams.get('phong') || '').toUpperCase();
  const hosting = store.get('bg.hosting.' + gameCode);
  let pick;
  if (/^[A-Z0-9]{5}$/.test(fromUrl) && fromUrl !== hosting) pick = { role: 'client', code: fromUrl };
  else if (hosting) pick = { role: 'host', code: hosting, resumed: true };
  else pick = await chooseRoom(root, gameCode, name, extra);

  const listeners = [];
  const session = {
    role: pick.role, code: pick.code, me, seats: [], resumed: !!pick.resumed,
    onSeats(f) { listeners.push(f); return () => listeners.splice(listeners.indexOf(f) >>> 0, 1); },
  };
  const changed = () => [...listeners].forEach((f) => f(session.seats));

  if (pick.role === 'host') {
    root.replaceChildren(el('p', { class: 'muted' }, 'Đang mở phòng…'));
    let secrets = {};
    try { secrets = JSON.parse(store.get('bg.secrets.' + pick.code)) || {}; } catch {}
    const giveUp = () => { store.set('bg.hosting.' + gameCode, null); location.replace(location.pathname); };
    const onRetry = (n) => root.replaceChildren(el('div', { class: 'card-tile stack' },
      el('p', {}, `Đang mở lại phòng ${pick.code} (thử lần ${n})…`),
      el('p', { class: 'muted' }, 'Mã phòng này đang bị giữ: có thể phòng vẫn mở ở tab/máy khác, hoặc vừa tải lại trang (máy chủ cần ~1 phút để nhả mã).'),
      el('button', { class: 'btn', onclick: giveUp }, 'Bỏ phòng này, tạo phòng mới')));
    try { session.host = await hostRoom(pick.code, { hostId: me.id, secrets, onRetry }); } catch (e) {
      // Giữ bg.hosting: lỗi có thể chỉ tạm thời (broker chập chờn, tab host khác còn mở).
      root.replaceChildren(el('div', { class: 'card-tile stack' },
        el('p', {}, e.type === 'unavailable-id' ? `Chưa mở được phòng ${pick.code}: mã đang bị giữ. Nếu phòng đang mở ở tab khác, hãy đóng tab đó.`
          : `Không nối được máy chủ ghép phòng (${e.type || e.message}). Đợi một lúc rồi thử lại, hoặc đổi sang mạng khác, vd 4G.`),
        el('button', { class: 'btn btn-primary', onclick: () => location.reload() }, 'Thử lại'),
        pick.resumed ? el('button', { class: 'btn', onclick: giveUp }, 'Bỏ phòng này, tạo phòng mới') : null));
      throw e;
    }
    store.set('bg.hosting.' + gameCode, pick.code);
    dropOldRooms();
    history.replaceState(null, '', location.pathname);
    let saved = null;
    try { saved = JSON.parse(store.get('bg.seats.' + pick.code)); } catch {}
    session.seats = (saved || [{ id: me.id, name }]).map((s) => ({ ...s, ...(s.id === me.id ? { name, avatar } : {}), online: s.id === me.id || !!s.bot }));
    const h = session.host;
    const publish = () => {
      store.set('bg.seats.' + pick.code, JSON.stringify(session.seats.map(({ id, name, bot, avatar, level }) => ({ id, name, bot, avatar, level }))));
      h.broadcast({ t: 'seats', seats: session.seats });
      changed();
    };
    h.onHello((pid, n, av) => {
      store.set('bg.secrets.' + pick.code, JSON.stringify(secrets));
      const avatar = isAvatar(av) ? av : undefined; // chỉ nhận id có trong danh sách (dữ liệu từ máy khác)
      const seat = session.seats.find((s) => s.id === pid);
      if (seat) Object.assign(seat, { name: n, avatar, online: true });
      else if (session.seats.length >= maxPlayers) {
        h.send(pid, { t: 'full' });
        setTimeout(() => h.drop(pid), 500);
        return;
      } else session.seats.push({ id: pid, name: n, avatar, online: true });
      publish();
    });
    h.onLeave((pid) => {
      const seat = session.seats.find((s) => s.id === pid);
      if (seat) { seat.online = false; publish(); }
    });
    session.kick = (pid) => {
      session.seats = session.seats.filter((s) => s.id !== pid);
      h.send(pid, { t: 'kicked' });
      setTimeout(() => h.drop(pid), 500);
      publish();
    };
    // Ghế bot: máy chủ bàn tự đánh thay (game nào có bot mới dùng).
    // level: mức bot (Dễ / Vừa / Khó) với game có chọn mức (cờ vua, cờ tướng); bot đọc ở ghế của nó.
    session.addBot = (level) => {
      if (session.seats.length >= maxPlayers) return;
      const n = session.seats.filter((s) => s.bot).length + 1;
      const used = new Set(session.seats.map((s) => s.avatar)), free = AVATARS.filter((a) => !used.has(a.id));
      session.seats.push({ id: 'bot-' + makeCode('x').slice(1) + n, name: `🤖 Bot ${n}${level ? ` (${level})` : ''}`, online: true, bot: true, level, avatar: (free.length ? free : AVATARS)[Math.floor(Math.random() * (free.length || AVATARS.length))].id });
      publish();
    };
    // Đổi nhân vật ngay ở sảnh chờ: chủ bàn sửa ghế mình; người khác gửi tin 'avatar', chủ bàn kiểm tra rồi sửa ghế người đó.
    session.setAvatar = (id) => {
      if (!isAvatar(id)) return;
      store.set('bg.avatar', id); me.avatar = id;
      const seat = session.seats.find((s) => s.id === me.id);
      if (seat) { seat.avatar = id; publish(); }
    };
    h.onMessage((pid, m) => {
      if (m?.t !== 'avatar' || !isAvatar(m.avatar)) return;
      const seat = session.seats.find((s) => s.id === pid);
      if (seat) { seat.avatar = m.avatar; publish(); }
    });
    session.closeRoom = () => {
      store.set('bg.hosting.' + gameCode, null);
      store.set('bg.seats.' + pick.code, null);
      store.set('bg.secrets.' + pick.code, null);
      h.broadcast({ t: 'closed' });
      setTimeout(() => { h.close(); location.replace(location.pathname); }, 300);
    };
    publish();
  } else {
    const hello = { playerId: me.id, secret: getSecret(), name, avatar }; // giữ tham chiếu: nối lại mạng thì gửi nhân vật mới nhất
    const c = joinRoom(pick.code, hello);
    session.client = c;
    session.setAvatar = (id) => {
      if (!isAvatar(id)) return;
      store.set('bg.avatar', id); me.avatar = id; hello.avatar = id;
      c.send({ t: 'avatar', avatar: id });
      const seat = session.seats.find((s) => s.id === me.id);
      if (seat) { seat.avatar = id; changed(); } // hiện ngay trên máy mình, chủ bàn gửi lại danh sách ghế sau
    };
    const stop = (msg) => {
      c.close();
      root.replaceChildren(el('div', { class: 'card-tile stack' }, el('p', {}, msg),
        el('a', { class: 'btn btn-primary', href: location.pathname }, 'Về màn chọn phòng')));
    };
    c.onMessage((m) => {
      if (m.t === 'seats' && Array.isArray(m.seats)) { session.seats = m.seats; changed(); }
      else if (m.t === 'full') stop('Phòng đã đủ người.');
      else if (m.t === 'kicked') stop('Chủ bàn đã mời bạn ra khỏi phòng.');
      else if (m.t === 'closed') stop('Chủ bàn đã đóng phòng.');
      else if (m.t === 'denied') stop('Phòng không nhận máy này (ghế đã có người khác giữ). Nhờ chủ bàn "Mời ra" ghế cũ rồi vào lại.');
    });
  }
  keepAwake();
  return session;
}

// Khối thông tin phòng: mã, QR, link, danh sách ghế. Host có nút "Mời ra" khi canKick.
export function roomInfo(session, { canKick = false } = {}) {
  const link = roomLink(session.code);
  const qr = qrcode(0, 'M');
  qr.addData(link);
  qr.make();
  const qrBox = el('div', { class: 'qr', 'aria-label': 'Mã QR vào phòng' });
  qrBox.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); // SVG do thư viện sinh từ link của mình
  const list = el('ul', { class: 'seats stack', style: 'list-style:none;padding:0;margin:0' });
  let draw;
  const drawSeats = () => list.replaceChildren(...session.seats.map((s) => el('li', { class: 'row' },
    el('span', { class: 'dot' + (s.online ? ' on' : '') }), avatarEl(s.avatar, session.seats.indexOf(s)), el('span', {}, s.name),
    s.id === session.me.id ? el('span', { class: 'badge' }, 'bạn') : null,
    s.id === session.me.id && session.setAvatar ? el('button', { class: 'btn btn-small', 'aria-expanded': String(!!session.avaOpen), onclick: () => { session.avaOpen = !session.avaOpen; draw(); } }, session.avaOpen ? 'Xong' : 'Đổi nhân vật') : null,
    canKick && session.role === 'host' && s.id !== session.me.id
      ? el('button', { class: 'btn btn-small', onclick: () => session.kick(s.id) }, 'Mời ra') : null)));
  const pickBox = el('div');
  const drawAll = () => { drawSeats(); pickBox.replaceChildren(session.avaOpen ? avatarGrid(session.me.avatar, (id) => session.setAvatar(id)) : ''); };
  draw = drawAll;
  draw();
  const off = session.onSeats(() => (list.isConnected ? drawSeats() : off()));
  return el('div', { class: 'card-tile stack' },
    el('div', { class: 'row', style: 'justify-content:space-between;align-items:flex-start' },
      el('div', { class: 'stack', style: 'gap:6px' },
        el('span', { class: 'muted' }, 'Mã phòng'), el('span', { class: 'code-big' }, session.code),
        // Mở bảng chia sẻ của điện thoại (Zalo, Messenger…). Máy không có, hoặc mở qua http://IP-LAN, thì chỉ còn Copy link.
        navigator.share ? el('button', { class: 'btn btn-small', onclick: () => navigator.share({ title: document.title, text: `Vào chơi ${document.title} với mình, mã phòng ${session.code}:`, url: link })
          .catch((e) => e.name !== 'AbortError' && toast(link)) }, 'Chia sẻ') : null, // AbortError: bấm Chia sẻ rồi đóng lại
        el('button', { class: 'btn btn-small', onclick: () => (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => toast('Đã copy link'), () => toast(link)) }, 'Copy link')),
      qrBox),
    list, pickBox);
}
