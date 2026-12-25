// Bot đơn giản cho Cờ Tỷ Phú (để test): chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
// Mua / xây / mua lại khi vẫn còn RESERVE tiền dự phòng; nợ thì thế chấp, bán ô, hết cách mới phá sản.
import { BOARD, buildCost, buyCost, rentOf, squareValue, targetOk } from './engine.js';

const RESERVE = 200_000;
const HOTEL = 5;

export function botAction(v) {
  const me = v.players.find((p) => p.id === v.me);
  const spare = me.cash - RESERVE;
  const mineList = Object.entries(v.own).filter(([, o]) => o.owner === me.id).map(([pos, o]) => [Number(pos), o]);
  const byPrice = (a, b) => BOARD[b[0]].price - BOARD[a[0]].price;

  if (v.phase === 'debt') {
    // Thế chấp đất trống trước (giữ được ô), rồi bán ô; hết ô mới phá sản.
    const plain = mineList.find(([, o]) => !o.mort && !o.level);
    return plain ? { type: 'mortgage', pos: plain[0] } : mineList.length ? { type: 'sell', pos: mineList[0][0] } : { type: 'bankrupt' };
  }
  if (v.phase === 'roll') return { type: 'roll' };

  if (v.phase === 'fly') {
    const free = BOARD.findIndex((b, i) => ['land', 'beach'].includes(b.t) && !v.own[i] && b.price <= spare);
    const grow = mineList.find(([pos, o]) => BOARD[pos].t === 'land' && !o.mort && o.level < HOTEL);
    return { type: 'fly', pos: free >= 0 ? free : grow ? grow[0] : null };
  }

  if (v.phase === 'festival') {
    const lands = mineList.filter(([pos, o]) => BOARD[pos].t === 'land' && !o.mort);
    lands.sort((a, b) => rentOf(v, b[0]) - rentOf(v, a[0]));
    return { type: 'festival', pos: lands[0]?.[0] ?? null };
  }

  // Xây từ xa ở ô Xuất phát: chọn ô giá cao nhất xây được mà vẫn còn tiền dự phòng, không thì bỏ qua.
  if (v.phase === 'remote') {
    const ok = mineList.filter(([pos, o]) => BOARD[pos].t === 'land' && !o.mort && o.level < (o.level === 4 ? HOTEL : me.laps ? 4 : 3) && me.cash - buildCost(pos, o.level + 1) >= RESERVE).sort(byPrice);
    return { type: 'remote', pos: ok[0]?.[0] ?? null };
  }

  if (v.phase === 'upgrade') {
    const cap = me.laps ? HOTEL : 3;
    const ok = mineList.filter(([pos, o]) => BOARD[pos].t === 'land' && !o.mort && o.level < cap).sort(byPrice);
    return { type: 'upgrade', pos: ok[0]?.[0] };
  }

  // Thẻ chọn ô: đánh ô thu tiền thuê cao nhất của đối thủ, dán bùa cho ô đắt nhất của mình, nhường ô rẻ nhất.
  if (v.phase === 'target') {
    const ok = Object.keys(v.own).map(Number).filter((pos) => targetOk(v, me, pos));
    const diem = v.target === 'gift' ? (q) => -squareValue(v, q) : v.target === 'shield' ? (q) => (v.own[q].level === HOTEL ? 0 : squareValue(v, q)) /* Khách sạn chỉ sợ cúp điện */ : (q) => rentOf(v, q);
    return { type: 'target', pos: ok.sort((a, b) => diem(b) - diem(a))[0] ?? null };
  }

  // phase 'act'
  const { buy, rebuy, build, max } = v.offer;
  if (buy !== undefined) {
    if (BOARD[buy].t !== 'land') { if (BOARD[buy].price <= spare) return { type: 'buy' }; } else {
      let n = 0; // mua kèm nhiều nhà nhất mà vẫn giữ tiền dự phòng
      while (n < max && buyCost(buy, n + 1) <= spare) n++;
      if (n) return { type: 'buy', levels: n };
    }
  }
  if (rebuy !== undefined && 2 * squareValue(v, rebuy) <= spare) return { type: 'rebuy' };
  if (build !== undefined) {
    let n = 0, cost = 0;
    for (let l = v.own[build].level + 1; l <= max && cost + buildCost(build, l) <= spare; l++) { cost += buildCost(build, l); n++; }
    if (n) return { type: 'build', levels: n };
  }
  return { type: 'end' };
}
