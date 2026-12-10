// Bot đơn giản cho Bom Xịt: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
// Bot không đánh Chặn. Tới lượt: hết Kéo thì Soi trước; biết lá trên cùng là Bom (hoặc hết Kéo mà chưa soi được) thì Né; còn lại bốc.
export function botAction(v) {
  const has = (t) => v.me.hand.find((c) => c.t === t);
  const noKeo = !has('keo');
  if (noKeo && !v.peek && has('soi')) return { type: 'play', card: has('soi').id };
  const danger = v.peek ? v.peek[0]?.t === 'bom' : noKeo;
  if (danger && has('ne')) return { type: 'play', card: has('ne').id };
  return { type: 'draw' };
}
