// Bot đơn giản cho Exploding Kittens: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
// Bot không đánh Nope. Tới lượt: có 2 lá mèo giống nhau hoặc Favor thì lấy bài của người nhiều lá nhất; hết Defuse thì See the Future trước;
// biết lá trên cùng là Exploding Kitten (hoặc hết Defuse mà chưa xem được) thì Attack, Skip, Shuffle; còn lại bốc.
// Gỡ được bom thì đặt lại chỗ ngẫu nhiên. Bị Favor thì đưa lá ít cần nhất.
const CATS = ['meo1', 'meo2', 'meo3', 'meo4', 'meo5'];
const CHEAP = [...CATS, 'xin', 'xao', 'soi', 'don', 'ne', 'chan', 'keo'];
export function botAction(v) {
  const has = (t) => v.me.hand.find((c) => c.t === t);
  if (v.place) return { type: 'place', pos: Math.floor(Math.random() * (v.deckCount + 1)) };
  if (v.ask) return { type: 'give', card: CHEAP.map(has).find(Boolean).id };
  const rich = (v.players || []).filter((p) => p.alive && p.id !== v.me.id && p.count).sort((a, b) => b.count - a.count)[0];
  const pair = CATS.map((t) => v.me.hand.filter((c) => c.t === t)).find((x) => x.length >= 2);
  if (rich && pair) return { type: 'combo', cards: pair.slice(0, 2).map((c) => c.id), target: rich.id };
  if (rich && has('xin')) return { type: 'play', card: has('xin').id, target: rich.id };
  const noKeo = !has('keo');
  if (noKeo && !v.peek && has('soi')) return { type: 'play', card: has('soi').id };
  const danger = v.peek ? v.peek[0]?.t === 'bom' : noKeo;
  const out = danger && (has('don') || has('ne') || has('xao'));
  if (out) return { type: 'play', card: out.id };
  return { type: 'draw' };
}
