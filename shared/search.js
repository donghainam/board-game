// Bộ tìm nước dùng chung cho bot cờ vua, cờ tướng (ANam chốt: 3 mức Dễ / Vừa / Khó, có sổ khai cuộc, nghĩ có giới hạn giờ).
// Negamax cắt tỉa alpha-beta, đào sâu dần (1 nước, 2 nước, …) tới khi hết giờ thì lấy kết quả của độ sâu cuối cùng đã xong.
// Ở lá tìm tiếp các nước ăn quân (quiescence) để bot không "đi xong mới thấy mất quân".
// Trong cây dùng nước giả (chưa xét tự chiếu) cho nhanh: nếu bên đang đi ăn được tướng / vua đối phương thì nước trước sai luật.
//
// g = { moves(p): nước giả của bên đang đi, play(p, m): thế mới, illegal(p): bên đang đi ăn được vua đối phương,
//       noMoves(p, ply): điểm khi bên đang đi hết nước hợp lệ, evaluate(p): điểm theo bên đang đi, gain(p, m): giá quân bị ăn (0 = không ăn),
//       captures(p) (tuỳ chọn): các nước tìm tiếp ở lá, thay cho lọc moves theo gain (vd ca rô: không có, trả []) }

export const MATE = 1e6;

export function search(g, root, rootMoves, { ms = 1000, maxDepth = 64, margin = 0, rng = Math.random } = {}) {
  const deadline = Date.now() + ms;
  const STOP = {};
  let nodes = 0;
  const tick = () => { if ((++nodes & 511) === 0 && Date.now() > deadline) throw STOP; };
  const ordered = (p, list) => list.map((m) => [g.gain(p, m), m]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);

  function quiesce(p, a, b) {
    tick();
    if (g.illegal(p)) return MATE;
    const stand = g.evaluate(p);
    if (stand >= b) return stand;
    if (stand > a) a = stand;
    for (const m of ordered(p, g.captures ? g.captures(p) : g.moves(p).filter((x) => g.gain(p, x) > 0))) {
      const s = -quiesce(g.play(p, m), -b, -a);
      if (s >= b) return s;
      if (s > a) a = s;
    }
    return a;
  }

  function negamax(p, depth, a, b, ply) {
    tick();
    if (g.illegal(p)) return MATE; // chỉ nước sai luật mới trả đúng MATE; bị chiếu hết thì MATE - ply
    if (depth === 0) return quiesce(p, a, b);
    let best = -Infinity;
    for (const m of ordered(p, g.moves(p))) {
      const s = -negamax(g.play(p, m), depth - 1, -b, -Math.max(a, best), ply + 1);
      if (s === -MATE) continue;
      if (s > best) best = s;
      if (best >= b) break;
    }
    return best === -Infinity ? g.noMoves(p, ply) : best;
  }

  // Gốc: chấm từng nước hợp lệ. margin > 0 thì giữ cửa sổ rộng hơn để biết cả các nước "gần bằng" nước tốt nhất (cho bot đi đa dạng).
  let done = rootMoves.map((m) => ({ m, s: 0 }));
  for (let d = 1; d <= maxDepth; d++) {
    try {
      const cur = [];
      let best = -Infinity;
      for (const { m } of done) {
        const lo = best === -Infinity ? -Infinity : best - margin - 1;
        const s = -negamax(g.play(root, m), d - 1, -Infinity, -lo, 1);
        cur.push({ m, s });
        if (s > best) best = s;
      }
      done = cur.sort((x, y) => y.s - x.s);
      if (Math.abs(done[0].s) > MATE / 2) break; // đã thấy chiếu hết (của mình hoặc đối thủ), nghĩ sâu thêm không đổi gì
    } catch (e) {
      if (e !== STOP) throw e;
      break;
    }
  }
  const pool = done.filter((x) => x.s >= done[0].s - margin);
  return pool[Math.floor(rng() * pool.length)].m;
}

// Sổ khai cuộc: lines = [{ name, moves: [nước, …] }], mỗi nước đã đổi sang { from, to } của game.
// Trả hàm tra cứu: khoá thế cờ → các nước theo sổ (kèm tên khai cuộc), để bot chọn ngẫu nhiên cho mỗi ván một khác.
export function openingBook(lines, initial, play, keyOf) {
  const map = new Map();
  for (const { name, moves } of lines) {
    let p = initial;
    for (const m of moves) {
      const k = keyOf(p);
      if (!map.has(k)) map.set(k, []);
      if (!map.get(k).some((x) => x.m.from === m.from && x.m.to === m.to)) map.get(k).push({ m, name });
      p = play(p, m);
    }
  }
  return (p) => map.get(keyOf(p)) || [];
}

// Mức bot: Dễ nhìn 1 nước, hay đi lệch; Vừa nghĩ 1 giây, chọn ngẫu nhiên trong các nước gần tốt nhất; Khó nghĩ 2 giây, nước tốt nhất.
export const LEVELS = {
  'Dễ': { ms: 300, maxDepth: 1, margin: 150, random: 0.2 },
  'Vừa': { ms: 1000, margin: 25, random: 0 },
  'Khó': { ms: 2000, margin: 0, random: 0 },
};
export const levelOf = (name) => LEVELS[name] || LEVELS['Vừa'];
