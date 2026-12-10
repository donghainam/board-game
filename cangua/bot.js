// Bot đơn giản cho Cờ Cá Ngựa: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
// Gieo; rồi xuất ngựa nếu được, không thì đi con đã chạy xa nhất.
export function botAction(v) {
  if (v.roll === null) return { type: 'roll' };
  const horses = v.players.find((p) => p.id === v.me).horses;
  const key = (h) => (horses[h] === -1 ? 999 : horses[h]); // ngựa trong chuồng (-1) ưu tiên xuất trước
  const pick = [...v.movable].sort((a, b) => key(b) - key(a))[0];
  return { type: 'move', horse: pick };
}
