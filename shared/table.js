// Vòng lặp chủ bàn dùng chung cho mọi game: host giữ state + chạy engine, gửi góc nhìn riêng cho từng máy.
// Mỗi game chỉ cung cấp engine thuần và hàm vẽ bàn chơi.
import { mountLobby, roomInfo, el, toast, store } from './lobby.js';
import { play, soundButton } from './sound.js';
import { confirmBox, closeConfirm } from './confirm.js';
import { rulesButton } from './rules.js';
import { gentleDraw } from './redraw.js?v=2'; // ?v: table.js mới không ghép với redraw.js cũ trong cache

export async function runTable({
  gameCode, minPlayers, maxPlayers, maxSeats = maxPlayers,
  engine, pickPlayers = (ids) => ids, renderTable, resultOf, setup = null, bot = null,
  // Hết ván mọi game đều ở lại bàn, có khung Kết quả (ANam chốt). reveal(v, nameOf): phần thêm vào khung, vd game bài lộ bài mọi người.
  reveal = () => null,
  // scoreTitle: game tự tính điểm (state.points khi hết ván, vd Tiến Lên miền Nam) thì bảng cộng điểm đó thay vì +1 ván thắng.
  scoreTitle = 'Số ván thắng',
  // queue (ANam chốt, cờ vua): vào phòng là người xem; còn ghế thì bấm "Vào chơi", đủ ghế thì "Xếp hàng". Hết ván người thua
  // nhường ghế cho người đầu hàng chờ, người thắng ngồi lại. Người mới ngồi đứng đầu danh sách (cờ vua: cầm Trắng).
  queue = false,
  // botLevels: game có chọn mức bot (vd ['Dễ', 'Vừa', 'Khó']) thì phòng chờ có 1 nút thêm bot cho mỗi mức; bot(v, level) nhận mức ở ghế,
  // được trả Promise (bot nghĩ trong Web Worker).
  botLevels = null,
  // botDue(v, id): lúc này bot có việc không. Ma Sói giấu waitingOn ban đêm với người chơi nên bot tự xét theo góc nhìn của nó.
  botDue = (v, id) => v.turn === id || v.waitingOn?.includes(id),
  // lobbyExtra: { href, title, text } — thẻ thêm ở màn chọn phòng (xem chooseRoom trong lobby.js).
  lobbyExtra = null,
  // soundOf(p, v): tên tiếng (shared/sound.js) khi góc nhìn đổi từ p sang v, null = im. Mặc định cho game bài: nhật ký có dòng mới.
  // Cả phòng ngồi cạnh nhau nên chỉ được dựa vào điều cả bàn cùng biết (vd Ma Sói: không kêu theo việc riêng của vai).
  // rules: [[tên mục, nội dung], …] — có thì thanh tiêu đề thêm nút 📖 mở bảng Luật (game bài tròn đã có bảng Luật riêng trên bàn).
  rules = null,
  soundOf = (p, v) => (JSON.stringify(p.logs ?? p.log) === JSON.stringify(v.logs ?? v.log) ? null : 'card'),
}) {
  const root = document.getElementById('app');
  const net = document.getElementById('net');
  const session = await mountLobby(root, { gameCode, minPlayers, maxPlayers: maxSeats, extra: lobbyExtra });
  const me = session.me.id;
  const isHost = session.role === 'host';
  const nameOf = (id) => session.seats.find((s) => s.id === id)?.name || 'Người chơi';
  const avatarOf = (id) => session.seats.find((s) => s.id === id)?.avatar; // id nhân vật chibi (shared/avatars.js), có thể chưa có
  const online = (id) => !!session.seats.find((s) => s.id === id)?.online;

  // Menu ⚙️ của chủ phòng ở góc phải thanh tiêu đề (tạo 1 lần, chỉ ẩn/hiện, để vẽ lại không làm đóng menu)
  const hostMenu = isHost && net ? el('details', { class: 'host-menu', hidden: true },
    el('summary', { title: 'Tuỳ chọn chủ phòng', 'aria-label': 'Tuỳ chọn chủ phòng' }, '⚙️'),
    el('div', { class: 'host-menu-body' },
      // Lối thoát khi người chơi bỏ đi hẳn (vd Cờ tướng không có bỏ lượt hộ): huỷ ván, không tính điểm.
      el('button', { class: 'btn btn-small', onclick: async () => {
        hostMenu.open = false;
        if (inGame() && await confirmBox('Huỷ ván này? Không ai được tính thắng.') && inGame()) { state = null; sync(); }
      } }, 'Huỷ ván'))) : null;
  // Mã phòng thu gọn ở góc phải thanh tiêu đề: chạm 🔑 mới hiện, để mời thêm người giữa ván mà không chiếm chỗ.
  const roomCode = el('details', { class: 'room-code' }, el('summary', { title: 'Mã phòng', 'aria-label': 'Xem mã phòng' }, '🔑'), el('b', {}, session.code));
  if (net) { const right = el('span', { class: 'row', style: 'gap:2px;flex-wrap:nowrap' }); net.replaceWith(right); right.append(...[net, rules && rulesButton(rules), soundButton(), roomCode, hostMenu].filter(Boolean)); }

  let screen = { t: 'lobby', scores: {} };
  let pending = false; // đã gửi nước đi, chờ host trả lời → chặn bấm 2 lần
  let offset = 0; // giờ host − giờ máy này, để đồng hồ đếm ngược không lệch giữa các điện thoại
  let showLobby = false; // hết ván: máy này bấm "Phòng chờ" thì xem phòng chờ thay vì bàn
  let fresh = false, drawn; // drawn: số ván ở lần vẽ trước

  // ---------------- Host ----------------
  let state = null, scores = {}, lastWinner = null, round = 0, config = setup?.initial ?? null;
  // queue: seated = người đang ngồi bàn, line = hàng chờ, pairRound = số ván cặp đang ngồi đã chơi (đổi người thì về 0).
  let seated = [], line = [], pairRound = 0;
  const KEY = 'bg.host.' + session.code;

  function payload(id) {
    const now = Date.now();
    const base = { scores, now, round, ...(setup?.public ? { config } : {}), ...(queue ? { queue: { seated, line } } : {}) }; // setup.public: cả bàn xem được cài đặt ở sảnh chờ
    if (!state) return { t: 'lobby', ...base };
    const v = engine.viewFor(state, id);
    if (v) return { t: 'view', view: v, ...base };
    return { t: state.winner ? 'lobby' : 'wait', ...base };
  }

  function setState(next) {
    if (next.winner && !state?.winner) {
      const ws = [].concat(next.winner); // một người, hoặc cả một phe
      if (next.points) Object.entries(next.points).forEach(([id, n]) => { scores[id] = (scores[id] || 0) + n; });
      else ws.forEach((w) => { scores[w] = (scores[w] || 0) + 1; });
      lastWinner = ws[0];
    }
    const rotate = queue && next.winner && !state?.winner && [].concat(next.winner).length === 1 && line.length;
    state = next;
    if (rotate) { seated = seated.filter((id) => id === next.winner); fill(); } // người thua nhường ghế
    schedule();
    driveBots(); // hẹn giờ bot trước khi vẽ: nếu vẽ lỗi thì ván vẫn chạy tiếp, không đứng hình
    sync();
  }

  // Bot: host tự đánh thay các ghế bot, mỗi bước cách nhau một chút cho người thật kịp nhìn.
  let botTimer = null;
  function driveBots() {
    clearTimeout(botTimer);
    if (!bot || !state || state.winner) return;
    const bots = session.seats.filter((s) => s.bot).map((s) => s.id);
    // passAt: engine đang hẹn giờ tự qua lượt (Cờ Tỷ Phú chờ 2 giây) → bot đứng chờ như người, không tự bấm kết thúc.
    const due = bots.find((b) => { const v = engine.viewFor(state, b); return v && !v.passAt && botDue(v, b); });
    if (!due) return;
    // busyUntil: engine báo hiệu ứng (vd quân đang đi từng ô) chạy tới mốc này → bot chờ xong rồi mới đi tiếp.
    const wait = 900 + Math.max(0, (engine.viewFor(state, due).busyUntil || 0) - Date.now());
    botTimer = setTimeout(async () => {
      if (!state || state.winner) return;
      const snap = state;
      let action;
      try { action = await bot(engine.viewFor(state, due), session.seats.find((s) => s.id === due)?.level); } catch {}
      if (state !== snap) return; // trong lúc bot nghĩ ván đã đổi (đầu hàng, xin đi lại, huỷ ván…): bỏ nước này
      let r;
      try { r = engine.apply(state, due, action); } catch { r = { ok: false }; }
      if (r.ok) setState(r.state);
      else if (engine.forceSkip) setState(engine.forceSkip(state, [due])); // hành động lỗi thì cho bỏ qua lượt bot
    }, wait);
  }

  // Hẹn giờ do engine yêu cầu (vd cửa sổ Chặn 3 giây); chỉ host chạy.
  let timer = null;
  function schedule() {
    clearTimeout(timer);
    const at = state && engine.nextTimer?.(state);
    if (at == null) return;
    timer = setTimeout(() => { if (state) setState(engine.onTimer(state, Date.now())); }, Math.max(0, at - Date.now()));
  }

  function sync() {
    store.set(KEY, JSON.stringify({ state, scores, lastWinner, round, config, seated, line, pairRound }));
    session.seats.forEach((s) => s.id !== me && session.host.send(s.id, payload(s.id)));
    receive(payload(me));
  }

  function handle(id, action) {
    if (!state) return;
    let r;
    try { r = engine.apply(state, id, action); } catch { r = { ok: false, error: 'Thao tác không hợp lệ.' }; }
    if (!r.ok) {
      if (id === me) { pending = false; toast(r.error); render(); } else session.host.send(id, { t: 'err', error: r.error });
      return;
    }
    setState(r.state);
  }

  const players = () => (queue ? seated.filter(online) : pickPlayers(session.seats.filter((s) => s.online).map((s) => s.id)));

  // ---- Hàng chờ (queue) ----
  const inGame = () => !!state && !state.winner;
  function fill() { // ghế trống thì người đầu hàng chờ vào ngồi
    if (inGame()) return;
    const before = seated.join();
    while (seated.length < maxPlayers && line.length) seated.unshift(line.shift());
    if (seated.join() !== before) pairRound = 0;
  }
  function tidy() { // người rời phòng thì bỏ khỏi ghế / hàng; bot mới thêm thì tự xếp hàng rồi vào ghế trống
    const ids = session.seats.map((s) => s.id);
    seated = seated.filter((id) => ids.includes(id));
    line = line.filter((id) => ids.includes(id));
    session.seats.forEach((s) => { if (s.bot && !seated.includes(s.id) && !line.includes(s.id)) line.push(s.id); });
    fill();
  }
  function seatOp(id, op) {
    if (!queue || !session.seats.some((s) => s.id === id)) return;
    if (op === 'sit' && !seated.includes(id) && seated.length < maxPlayers && !inGame()) { line = line.filter((x) => x !== id); seated.unshift(id); pairRound = 0; }
    else if (op === 'line' && !seated.includes(id)) line = line.includes(id) ? line.filter((x) => x !== id) : [...line, id];
    else if (op === 'leave' && seated.includes(id) && !inGame()) { seated = seated.filter((x) => x !== id); pairRound = 0; fill(); }
    else return;
    sync();
  }
  const seatSend = (op) => (isHost ? seatOp(me, op) : session.client.send({ t: 'seat', op }));
  const canStart = () => { const n = players().length; return n >= minPlayers && n <= maxPlayers; };

  function startRound() {
    if (!canStart()) return toast(`Cần ${minPlayers}–${maxPlayers} người đang online.`);
    const err = engine.validate?.(players(), config);
    if (err) return toast(err);
    state = null;
    const s = engine.start(players(), { lastWinner, round: queue ? pairRound++ : round, config });
    round++;
    setState(s);
  }

  function send(action) {
    if (pending) return;
    pending = true;
    if (isHost) handle(me, action); else session.client.send({ t: 'act', action });
    render();
  }

  // Còn bao nhiêu ms nữa hiệu ứng mới xong (busyUntil, vd quân của người trước đang đi): báo tới lượt, thắng thì đợi tới lúc đó.
  const busyFor = (v) => Math.max(0, (v.busyUntil || 0) - Date.now() - offset);

  // Tiếng theo thay đổi giữa 2 góc nhìn. Bàn 2 người đi quân đã có tiếng gõ nên không báo thêm "tới lượt".
  function sounds(p, v) {
    const s = p && soundOf(p, v), late = busyFor(v) / 1000;
    if (s) play(s);
    if (p && v.winner && !p.winner) play([].concat(v.winner).includes(me) ? 'win' : 'end', Math.max(0.45, late));
    else if (maxPlayers > 2 && !v.winner && v.turn === me && p?.turn !== me) play('turn', Math.max(s ? 0.3 : 0, late));
  }

  const playing = (m) => m.t === 'view' && !m.view.winner;
  let last = ''; // tin trong ván nhận lần trước, trừ giờ
  function receive(m) {
    if (m.now) offset = m.now - Date.now();
    // Người khác làm việc riêng (vd Ma Sói ban đêm) thì góc nhìn của mình y nguyên: không vẽ lại, kẻo ô đang chọn dở bị đóng.
    const key = playing(m) ? JSON.stringify({ ...m, now: 0 }) : '';
    if (key && key === last && !pending) return;
    last = key;
    if (playing(screen) && !playing(m)) closeConfirm(); // ván đã xong hoặc bị huỷ: câu hỏi của ván đó hết nghĩa
    const prevTurn = screen.view?.turn;
    if (m.t === 'view') try { sounds(screen.view, m.view); } catch (e) { console.error(e); } // lỗi tiếng không được chặn ván
    screen = m;
    pending = false;
    if (m.t === 'view' && !m.view.winner) showLobby = false; // ván mới: về lại bàn
    if (m.t === 'view' && m.view.turn === me && prevTurn !== me && navigator.userActivation?.hasBeenActive && navigator.vibrate) setTimeout(() => navigator.vibrate(60), busyFor(m.view));
    gate.draw();
  }

  // ---------------- Vẽ ----------------
  function scoreBoard(sc) {
    const rows = session.seats.map((s) => [s, sc[s.id] || 0]).sort((a, b) => b[1] - a[1]);
    if (!rows.some(([, n]) => n)) return null; // chưa ai có điểm: nhường chỗ cho cài đặt và nút Thêm bot
    return el('div', { class: 'card-tile' }, el('h3', {}, scoreTitle),
      el('ul', { class: 'scores', style: 'list-style:none;padding:0;margin:0' },
        rows.map(([s, n]) => el('li', {}, el('span', {}, s.name), el('b', {}, String(n))))));
  }

  function lobbyScreen(result) {
    const parts = [];
    if (result) {
      const { title, reason = '', lines = [] } = resultOf(result, nameOf) || {};
      parts.push(el('div', { class: 'card-tile stack result' },
        el('h2', {}, title || `🏆 ${result.winner === me ? 'Bạn' : nameOf(result.winner)} thắng!`),
        el('p', { class: 'muted' }, reason),
        lines.length ? el('ul', {}, lines.map((t) => el('li', {}, t))) : null));
    }
    parts.push(seatPanel(), roomInfo(session, { canKick: true }), scoreBoard(screen.scores || {}));
    if (isHost) {
      const n = players().length;
      if (setup) parts.push(setup.render(config, (c) => { config = c; sync(); }, { players: n, seats: session.seats }));
      if (bot) parts.push(...(botLevels || [undefined]).map((lv) => el('button', { class: 'btn', disabled: session.seats.length >= maxSeats, onclick: () => session.addBot(lv) }, lv ? `🤖 Thêm bot ${lv}` : '🤖 Thêm bot')));
      parts.push(el('div', { class: 'stack start-bar' }, el('button', { class: 'btn btn-primary', disabled: !canStart(), onclick: startRound }, result ? 'Ván mới' : 'Bắt đầu'),
        el('p', { class: 'muted' }, minPlayers === maxPlayers
          ? `Cần ${minPlayers} người ${queue ? 'vào chơi' : 'online'} (đang có ${n}).`
          : `Cần ${minPlayers}–${maxPlayers} người online (đang có ${n}).`)),
        el('button', { class: 'btn', onclick: async () => await confirmBox('Đóng phòng? Bảng điểm sẽ mất.') && session.closeRoom() }, 'Đóng phòng'));
    } else {
      // Người chơi khác chỉ xem cài đặt (set = null), không chỉnh được
      if (setup?.public && screen.config !== undefined) parts.push(setup.render(screen.config, null, { players: players().length }));
      parts.push(el('p', { class: 'muted', style: 'text-align:center' }, 'Chờ chủ bàn bắt đầu ván…'));
    }
    return parts;
  }

  // Ai đang ngồi bàn, hàng chờ, và nút của máy này: Vào chơi (còn ghế, chưa vào ván) / Xếp hàng / Rời ghế.
  function seatPanel() {
    const q = screen.queue;
    if (!q) return null;
    const busy = screen.t === 'view' && !screen.view.winner;
    const [op, label] = q.seated.includes(me) ? (busy ? [] : ['leave', 'Rời ghế'])
      : !busy && q.seated.length < maxPlayers ? ['sit', 'Vào chơi']
        : ['line', q.line.includes(me) ? 'Bỏ xếp hàng' : 'Xếp hàng'];
    return el('div', { class: 'card-tile stack' },
      el('div', {}, el('b', {}, 'Đang ngồi bàn: '), q.seated.map((id) => (id === me ? 'Bạn' : nameOf(id))).join(', ') || '—'),
      el('div', {}, el('b', {}, 'Hàng chờ: '), q.line.map((id, i) => `${i + 1}. ${id === me ? 'Bạn' : nameOf(id)}`).join(' · ') || '—'),
      op ? el('button', { class: 'btn' + (op === 'sit' ? ' btn-primary' : ''), onclick: () => seatSend(op) }, label) : null);
  }

  // Khung Kết quả cuối ván ngay trên bàn: ai thắng, bài còn lại của mọi người, số ván thắng, nút Chơi tiếp / Phòng chờ.
  function endPanel(v) {
    const { title, reason = '', lines = [] } = resultOf(v, nameOf) || {};
    return el('div', { class: 'card-tile stack end-panel' },
      el('h3', { style: 'margin:0' }, title || `🏆 ${v.winner === me ? 'Bạn' : nameOf(v.winner)} thắng!`),
      reason ? el('small', { class: 'muted' }, reason) : null,
      el('div', { class: 'actions' }, // nút đặt trên cùng: điện thoại không phải cuộn mới thấy
        isHost ? el('button', { class: 'btn btn-primary', disabled: !canStart(), onclick: startRound }, 'Chơi tiếp')
          : el('span', { class: 'muted', style: 'align-self:center' }, 'Chờ chủ bàn chơi tiếp…'),
        el('button', { class: 'btn', onclick: () => { showLobby = true; render(); } }, 'Phòng chờ')),
      reveal(v, nameOf),
      lines.length ? el('ul', { style: 'margin:0;padding-left:18px' }, lines.map((t) => el('li', {}, t))) : null,
      scoreBoard(screen.scores || {}));
  }

  const api = {
    me, isHost, nameOf, avatarOf, online, send,
    get pending() { return pending; },
    get fresh() { return fresh; }, // lần vẽ đầu tiên của ván mới: bỏ lá chọn dở, thẻ vai đang mở… của ván trước
    hostNow: () => Date.now() + offset,
    rerender: () => render(),
    // Chủ bàn đổi cài đặt ngay trên bàn: bỏ ván đang chơi (không ai được tính thắng), vào ván mới. Máy khác thì null.
    newRound: isHost ? (c) => { config = c; startRound(); } : null,
  };

  // Tin từ mạng thì vẽ qua gate; việc do chính máy này làm thì gọi thẳng render(), vẽ ngay.
  const gate = gentleDraw(() => render());
  const field = (e) => e.target.matches?.('select, input[type=number]');
  addEventListener('pointerdown', (e) => { gate.press(); if (field(e)) gate.pick(); else gate.picked(); }, true);
  addEventListener('focusin', (e) => field(e) && gate.pick());
  for (const t of ['change', 'focusout']) addEventListener(t, gate.picked, true);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, gate.release, true);
  addEventListener('click', gate.click, true);

  // Lỗi khi vẽ không được chặn vòng chơi (host còn phải gửi trạng thái, chạy bot): báo lỗi rồi bỏ qua lần vẽ này.
  function render() {
    gate.done();
    try { draw(); } catch (e) { console.error(e); toast('Lỗi hiển thị: ' + e.message); }
  }

  function draw() {
    let parts;
    fresh = screen.round !== drawn; drawn = screen.round;
    if (screen.t === 'wait') {
      parts = [el('div', { class: 'card-tile' }, el('p', {}, 'Ván đang diễn ra. Bạn sẽ được vào chơi từ ván sau 🙌')),
        roomInfo(session), scoreBoard(screen.scores || {})];
    } else if (screen.t === 'view' && !screen.view.winner) {
      const v = screen.view;
      const stuck = (v.turn ? [v.turn] : v.waitingOn || []).filter((id) => id !== me && !online(id));
      const skip = engine.forceSkip && isHost && stuck.length
        ? el('button', { class: 'btn', onclick: () => { state && setState(engine.forceSkip(state, stuck)); } },
          v.turn ? `Bỏ lượt hộ ${nameOf(v.turn)} (đang offline)` : `Bỏ qua người đang offline (${stuck.map(nameOf).join(', ')})`)
        : null;
      parts = [...renderTable(v, api), skip, seatPanel()];
    } else if (screen.t === 'view' && !showLobby) {
      const panel = endPanel(screen.view); // hết ván: ở lại bàn, game tự đặt khung Kết quả vào chỗ hợp lý
      parts = renderTable(screen.view, { ...api, endPanel: panel });
      if (!parts.some((p) => p?.contains(panel))) parts.push(panel); // main.js cũ trong cache chưa biết endPanel: vẫn phải có nút đi tiếp
      parts.push(seatPanel()); // cờ: người xem vào ghế / xếp hàng ngay tại đây
    } else parts = lobbyScreen(screen.t === 'view' ? screen.view : null);
    if (hostMenu) { hostMenu.hidden = !(screen.t === 'view' && !screen.view.winner); if (hostMenu.hidden) hostMenu.open = false; }
    root.replaceChildren(...parts.filter(Boolean));
  }

  // Lỡ chạm "← Trang chủ" giữa ván: chủ bàn mà rời trang thì cả phòng đứng.
  document.querySelector('.top a')?.addEventListener('click', async (e) => {
    const { href } = e.currentTarget;
    if (!playing(screen) || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (await confirmBox(isHost ? 'Về trang chủ? Bạn là chủ bàn, cả phòng sẽ dừng tới khi bạn mở lại game này.' : 'Rời ván đang chơi? Mở lại link phòng là vào đúng ghế cũ.')) location.href = href;
  });

  if (isHost) {
    try { ({ state = null, scores = {}, lastWinner = null, round = 0, config = config, seated = [], line = [], pairRound = 0 } = JSON.parse(store.get(KEY)) || {}); } catch {}
    if (queue && !seated.length && !line.length) seated = [me]; // phòng mới: chủ phòng ngồi sẵn
    session.host.onMessage((id, m) => {
      if (m.t === 'act') handle(id, m.action);
      else if (m.t === 'sync') session.host.send(id, payload(id));
      else if (m.t === 'seat') seatOp(id, m.op);
    });
    session.onSeats(() => { if (queue) tidy(); last = ''; sync(); }); // tên, chấm online không nằm trong góc nhìn: luôn vẽ lại
    if (queue) tidy();
    sync();
    schedule();
    driveBots();
  } else {
    session.client.onStatus((s) => {
      net.textContent = { connecting: 'đang kết nối…', connected: '● đã kết nối', reconnecting: 'mất kết nối, đang nối lại…', closed: '' }[s];
    });
    session.client.onMessage((m) => {
      if (m.t === 'err') { pending = false; toast(m.error); render(); }
      else if (m.t === 'view' || m.t === 'wait' || m.t === 'lobby') receive(m);
    });
    session.onSeats(() => gate.draw());
  }
  render();
}
