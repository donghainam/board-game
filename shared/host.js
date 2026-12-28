// Phần chủ bàn của table.js: giữ ván, chạy engine, cộng điểm, xếp hàng chờ, cho bot đi, hẹn giờ, gửi góc nhìn riêng cho từng máy.
// Không đụng giao diện, không đụng mạng nên test được bằng Node (tests/host.test.js). Ý nghĩa các tuỳ chọn của game: xem runTable trong table.js.
// seats(): ghế trong phòng [{ id, online, bot, level }]. post(id, tin): gửi cho một máy, kể cả máy chủ bàn (me).
// save(bản lưu): gọi sau mỗi thay đổi; saved: bản lưu lần trước, để chủ bàn tải lại trang thì chơi tiếp.
export function createHost({
  engine, me, seats, post, save, saved = null, minPlayers, maxPlayers, config: initial, publicConfig = false, queue = false,
  bot = null, botDue = (v, id) => v.turn === id || v.waitingOn?.includes(id),
}) {
  // seated = người đang ngồi bàn, line = hàng chờ, pairRound = số ván cặp đang ngồi đã chơi (đổi người thì về 0): chỉ dùng khi queue.
  let { state = null, scores = {}, lastWinner = null, round = 0, config = initial, seated = [], line = [], pairRound = 0 } = saved || {};
  if (queue && !seated.length && !line.length) seated = [me]; // phòng mới: chủ phòng ngồi sẵn

  const inGame = () => !!state && !state.winner;
  const online = (id) => !!seats().find((s) => s.id === id)?.online;
  const players = () => (queue ? seated.filter(online) : seats().filter((s) => s.online).map((s) => s.id));
  const canStart = () => { const n = players().length; return n >= minPlayers && n <= maxPlayers; };

  function payload(id) {
    const base = { scores, now: Date.now(), round, ...(publicConfig ? { config } : {}), ...(queue ? { queue: { seated, line } } : {}) }; // publicConfig: cả bàn xem được cài đặt ở sảnh chờ
    if (!state) return { t: 'lobby', ...base };
    const v = engine.viewFor(state, id);
    if (v) return { t: 'view', view: v, ...base };
    return { t: state.winner ? 'lobby' : 'wait', ...base };
  }

  function sync() {
    save({ state, scores, lastWinner, round, config, seated, line, pairRound });
    seats().forEach((s) => s.id !== me && post(s.id, payload(s.id)));
    post(me, payload(me));
  }

  function setState(next) {
    const ws = next.winner && !state?.winner ? [].concat(next.winner) : null; // vừa hết ván: một người, hoặc cả một phe thắng
    if (ws) {
      if (next.points) Object.entries(next.points).forEach(([id, n]) => { scores[id] = (scores[id] || 0) + n; });
      else ws.forEach((w) => { scores[w] = (scores[w] || 0) + 1; });
      lastWinner = ws[0];
    }
    state = next;
    if (queue && ws?.length === 1 && line.length) { seated = seated.filter((id) => id === ws[0]); fill(); } // người thua nhường ghế
    schedule();
    driveBots(); // hẹn giờ bot trước khi gửi: máy chủ bàn vẽ lỗi thì ván vẫn chạy tiếp, không đứng hình
    sync();
  }

  // Bot: chủ bàn tự đánh thay các ghế bot, mỗi bước cách nhau một chút cho người thật kịp nhìn.
  let botTimer = null;
  function driveBots() {
    clearTimeout(botTimer);
    if (!bot || !inGame()) return;
    // passAt: engine đang hẹn giờ tự qua lượt (Cờ Tỷ Phú chờ 2 giây) → bot đứng chờ như người, không tự bấm kết thúc.
    const due = seats().find((s) => { const v = s.bot && engine.viewFor(state, s.id); return v && !v.passAt && botDue(v, s.id); })?.id;
    if (!due) return;
    // busyUntil: engine báo hiệu ứng (vd quân đang đi từng ô) chạy tới mốc này → bot chờ xong rồi mới đi tiếp.
    const wait = 900 + Math.max(0, (engine.viewFor(state, due).busyUntil || 0) - Date.now());
    botTimer = setTimeout(async () => {
      if (!inGame()) return;
      const snap = state;
      let action;
      try { action = await bot(engine.viewFor(state, due), seats().find((s) => s.id === due)?.level); } catch {}
      if (state !== snap) return; // trong lúc bot nghĩ ván đã đổi (đầu hàng, xin đi lại, huỷ ván…): bỏ nước này
      let r;
      try { r = engine.apply(state, due, action); } catch { r = { ok: false }; }
      if (r.ok) setState(r.state);
      else if (engine.forceSkip) setState(engine.forceSkip(state, [due])); // hành động lỗi thì cho bỏ qua lượt bot
    }, wait);
  }

  // Hẹn giờ do engine yêu cầu (vd cửa sổ Nope 3 giây).
  let timer = null;
  function schedule() {
    clearTimeout(timer);
    const at = state && engine.nextTimer?.(state);
    if (at == null) return;
    timer = setTimeout(() => { if (state) setState(engine.onTimer(state, Date.now())); }, Math.max(0, at - Date.now()));
  }

  function act(id, action) {
    if (!state) return;
    let r;
    try { r = engine.apply(state, id, action); } catch { r = { ok: false, error: 'Thao tác không hợp lệ.' }; }
    if (r.ok) setState(r.state); else post(id, { t: 'err', error: r.error });
  }

  // ---------------- Hàng chờ ----------------
  function fill() { // ghế trống thì người đầu hàng chờ vào ngồi
    if (inGame()) return;
    const before = seated.join();
    while (seated.length < maxPlayers && line.length) seated.unshift(line.shift());
    if (seated.join() !== before) pairRound = 0;
  }
  function tidy() { // người rời phòng thì bỏ khỏi ghế / hàng; bot mới thêm thì tự xếp hàng rồi vào ghế trống
    if (!queue) return;
    const ids = seats().map((s) => s.id);
    seated = seated.filter((id) => ids.includes(id));
    line = line.filter((id) => ids.includes(id));
    seats().forEach((s) => { if (s.bot && !seated.includes(s.id) && !line.includes(s.id)) line.push(s.id); });
    fill();
  }
  function seatOp(id, op) {
    if (!queue || !seats().some((s) => s.id === id)) return;
    if (op === 'sit' && !seated.includes(id) && seated.length < maxPlayers && !inGame()) { line = line.filter((x) => x !== id); seated.unshift(id); pairRound = 0; }
    else if (op === 'line' && !seated.includes(id)) line = line.includes(id) ? line.filter((x) => x !== id) : [...line, id];
    else if (op === 'leave' && seated.includes(id) && !inGame()) { seated = seated.filter((x) => x !== id); pairRound = 0; fill(); }
    else return;
    sync();
  }

  return {
    get config() { return config; },
    players, canStart, inGame,
    // Tin từ một máy, kể cả máy chủ bàn. Dữ liệu từ máy khác: engine kiểm tra action, seatOp kiểm tra op.
    onMessage(id, m) { if (m.t === 'act') act(id, m.action); else if (m.t === 'seat') seatOp(id, m.op); },
    // Vào ván mới, ván đang chơi (nếu có) bỏ luôn. Trả câu báo lỗi nếu chưa bắt đầu được.
    start(next = config) {
      config = next;
      if (!canStart()) return `Cần ${minPlayers}–${maxPlayers} người đang online.`;
      const err = engine.validate?.(players(), config);
      if (err) return err;
      state = null;
      const s = engine.start(players(), { lastWinner, round: queue ? pairRound++ : round, config });
      round++;
      return setState(s);
    },
    cancel() { if (inGame()) { state = null; sync(); } }, // huỷ ván: không ai được tính thắng
    skip(ids) { if (state) setState(engine.forceSkip(state, ids)); }, // bỏ lượt hộ những người đang offline
    setConfig(c) { config = c; sync(); },
    seatsChanged() { tidy(); sync(); },
    resume() { tidy(); sync(); schedule(); driveBots(); }, // gọi một lần khi phòng đã mở
  };
}
