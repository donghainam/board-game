// Bot đơn giản cho BANG!: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
import { GUN_RANGE, DODGE_EQ } from './engine.js';

const KIND = { kinhvien: 'ongnhom', chonap: 'ngua' }; // cùng loại trang bị
const kindOf = (t) => KIND[t] || t;

// Ai là "địch" theo vai của bot (bot chỉ biết vai công khai: Sheriff và người đã chết).
function enemies(v) {
  const role = v.me.role;
  const others = v.players.filter((p) => p.alive && p.id !== v.me.id);
  const cst = others.find((p) => p.role === 'cst');
  if (role === 'cuop') return cst ? [cst, ...others.filter((p) => p !== cst)] : others;
  if (role === 'phanboi') return others.length > 1 ? others.filter((p) => p !== cst) : others;
  return others.filter((p) => p !== cst); // Sheriff / Deputy: không bắn Sheriff
}

export function botAction(v) {
  const me = v.me;
  const mine = (ch) => (me.chars || [me.char]).includes(ch); // tính cả chức năng thêm của Greygory Deck
  if (v.phase === 'pick') return { type: 'pick', char: me.offer[0] };
  if (v.phase === 'steal') return { type: 'steal', target: null };
  if (v.phase === 'dig') return { type: 'dig', take: ['ban', 'ne', 'bangbo', 'tiepte', 'tieptelon'].includes(v.dig?.t) };
  if (v.phase === 'scout') return { type: 'scout', back: v.scout?.[0]?.id };
  if (v.phase === 'store') return { type: 'store', card: v.store.cards[0].id };
  if (v.phase === 'react') {
    const pd = v.pending;
    const need = pd.kind === 'duel' ? 'ban' : pd.need;
    const swap = mine('haisung') && !mine('khonglo') ? { ne: 'ban', ban: 'ne' }[need] : null;
    const c = need === 'ne' && mine('khonglo') ? null
      : me.hand.find((x) => x.t === need) || (need === 'ne' && me.hand.find((x) => x.t === 'lach')) || me.hand.find((x) => x.t === swap);
    const hat = need === 'ne' && v.players.find((p) => p.id === me.id).eq.find((x) => DODGE_EQ.includes(x.t) && !v.fresh.includes(x.id));
    const use = c || hat;
    return use ? { type: 'respond', card: use.id } : { type: 'respond' };
  }
  const self = v.players.find((p) => p.id === me.id);
  if (v.phase === 'discard') return { type: 'discard', cards: me.hand.slice(0, me.hand.length - me.handLimit).map((c) => c.id) };

  const H = (t) => me.hand.find((c) => c.t === t);
  const play = (c, target) => ({ type: 'play', card: c.id, ...(target ? { target } : {}) });
  const equipped = (pred) => self.eq.some(pred);
  if (self.hp < self.max && H('bangbo') && v.players.filter((p) => p.alive).length > 2) return play(H('bangbo'));
  for (const t of ['tiepte', 'tieptelon', 'chophien']) if (H(t)) return play(H(t));
  const gun = me.hand.find((c) => GUN_RANGE[c.t]);
  if (gun && !equipped((c) => GUN_RANGE[c.t])) return play(gun);
  for (const t of ['ngua', 'ongnhom', 'kinhvien', 'chonap', 'thung', 'sunggiau', 'binhnuoc', 'xetho', 'dao', 'sungbo', 'oquay', 'daibac', 'vucong', 'ngutram', ...DODGE_EQ]) {
    if (H(t) && !equipped((c) => kindOf(c.t) === kindOf(t))) return play(H(t));
  }
  const E = (t) => self.eq.find((c) => c.t === t && !v.fresh.includes(c.id)); // vừa đặt lượt này thì chưa dùng được
  const use = (c, target) => ({ type: 'use', card: c.id, ...(target ? { target } : {}) });
  if (self.hp < self.max && E('binhnuoc')) return use(E('binhnuoc'));
  if (E('ngutram')) return use(E('ngutram'));
  if (E('daibac') && enemies(v).length) return use(E('daibac'));
  if (E('sungbo') && enemies(v)[0]) return use(E('sungbo'), enemies(v)[0].id);
  const near = enemies(v).find((p) => p.dist === 1);
  if (near && H('dam')) return play(H('dam'), near.id);
  if (near && E('dao')) return use(E('dao'), near.id);
  if (near && E('sunggiau')) return use(E('sunggiau'), near.id);
  const inRange = enemies(v).find((p) => p.dist && p.dist <= me.range);
  if (inRange && E('oquay')) return use(E('oquay'), inRange.id);
  // Bounty / Rattlesnake: đặt lên địch chưa có lá đó
  for (const t of ['treo', 'daudoc']) {
    const foe = enemies(v).find((p) => !p.eq.some((c) => c.t === t));
    if (H(t) && foe) return play(H(t), foe.id);
  }
  {
    const shot = me.hand.find((c) => c.t === 'ban' || (c.t === 'ne' && mine('haisung') && !mine('khonglo')));
    const target = enemies(v).find((p) => p.dist && p.dist <= me.range && v.bangUsed < me.bangLimit);
    if (shot && target) return play(shot, target.id);
  }
  return { type: 'end' };
}
