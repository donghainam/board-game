// Bot đơn giản cho BANG!: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
import { GUN_RANGE, DODGE_EQ } from './engine.js';

const BLUE = [...Object.keys(GUN_RANGE), 'ngua', 'ongnhom', 'thung', 'tu', 'no', 'kinhvien', 'chonap', 'treo', 'daudoc', 'ghost']; // José Delgado bỏ được
const hits = (c, p) => !(c.s === 1 && p.chars?.includes('apache')); // Apache Kid không bị lá ♦ ảnh hưởng
const isGhost = (p) => p.eq.some((c) => c.t === 'ghost'); // hồn ma không mất máu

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
  if (v.phase === 'copy') return { type: 'copy', target: v.players.find((p) => p.alive && p.id !== me.id).id };
  if (v.phase === 'pat') return { type: 'pat', target: null };
  if (v.phase === 'steal') return { type: 'steal', target: null };
  if (v.phase === 'dig') return { type: 'dig', take: ['ban', 'ne', 'bangbo', 'tiepte', 'tieptelon'].includes(v.dig?.t) };
  if (v.phase === 'scout') return { type: 'scout', back: v.scout?.[0]?.id };
  if (v.phase === 'store') return { type: 'store', card: v.store.cards[0].id };
  if (v.phase === 'react') {
    const pd = v.pending;
    const has = (t) => me.hand.find((x) => x.t === t), role = (id) => v.players.find((p) => p.id === id).role;
    if (pd.escape && has('escape')) return { type: 'respond', card: has('escape').id };
    if (pd.kind === 'save') return { type: 'respond', ...(role(pd.from) === 'cst' && me.role === 'pho' ? { card: has('saved').id } : {}) };
    if (pd.kind === 'grab') return { type: 'respond' };
    if (pd.kind === 'brawl') return { type: 'respond', which: v.players.find((p) => p.id === pd.victim).eq[0].id };
    if (pd.kind === 'bandidos') return { type: 'respond', ...(me.hand.length ? { cards: me.hand.slice(0, 2).map((c) => c.id) } : {}) };
    if (pd.kind === 'pokerpick') return { type: 'respond', cards: pd.pot.slice(0, 2).map((c) => c.id) };
    if (!pd.need && pd.kind !== 'duel') return { type: 'respond', cards: [me.hand[0].id] }; // Poker, Tornado, Shotgun: bỏ 1 lá
    const need = pd.kind === 'duel' ? 'ban' : pd.need;
    const swap = mine('haisung') && !mine('khonglo') ? { ne: 'ban', ban: 'ne' }[need] : null;
    const c = need === 'ne' && mine('khonglo') ? null
      : me.hand.find((x) => x.t === need) || (need === 'ne' && (has('lach') || has('backfire'))) || me.hand.find((x) => x.t === swap) || (((need === 'ne' && mine('elena')) || (need === 'ban' && v.lemat)) && me.hand[0]);
    const hat = need === 'ne' && !v.eqOff && v.players.find((p) => p.id === me.id).eq.find((x) => DODGE_EQ.includes(x.t) && !v.fresh.includes(x.id));
    const use = c || hat;
    return use ? { type: 'respond', card: use.id } : { type: 'respond' };
  }
  const self = v.players.find((p) => p.id === me.id);
  if (v.phase === 'discard') return { type: 'discard', cards: me.hand.slice(0, me.hand.length - me.handLimit).map((c) => c.id) };

  const H = (t) => me.hand.find((c) => c.t === t);
  const play = (c, target) => ({ type: 'play', card: c.id, ...(target ? { target } : {}) });
  const equipped = (pred) => self.eq.some(pred);
  if (self.hp < self.max && !isGhost(self) && H('bangbo') && v.players.filter((p) => p.alive).length > 2) return play(H('bangbo'));
  if (self.hp < self.max && !isGhost(self) && H('lastcall')) return play(H('lastcall'));
  for (const t of ['tiepte', 'tieptelon', 'chophien']) if (H(t)) return play(H(t));
  const gun = me.hand.find((c) => GUN_RANGE[c.t]);
  if (gun && !equipped((c) => GUN_RANGE[c.t])) return play(gun);
  for (const t of ['ngua', 'ongnhom', 'kinhvien', 'chonap', 'thung', 'sunggiau', 'binhnuoc', 'xetho', 'dao', 'sungbo', 'oquay', 'daibac', 'vucong', 'ngutram', ...DODGE_EQ]) {
    if (H(t) && !equipped((c) => c.t === t)) return play(H(t));
  }
  const E = (t) => self.eq.find((c) => c.t === t && !v.fresh.includes(c.id)); // vừa đặt lượt này thì chưa dùng được
  const use = (c, target) => ({ type: 'use', card: c.id, ...(target ? { target } : {}) });
  if (self.hp < self.max && !isGhost(self) && E('binhnuoc')) return use(E('binhnuoc'));
  if (E('ngutram')) return use(E('ngutram'));
  if (E('daibac') && enemies(v).length) return use(E('daibac'));
  const foe = (c, ok = () => true) => enemies(v).find((p) => p.dist && !isGhost(p) && hits(c, p) && ok(p));
  // Phá / lấy lá Ghost để hồn ma phe địch ra khỏi ván
  const spook = enemies(v).find((p) => p.dist && isGhost(p)), out = spook && [H('pha'), spook.dist === 1 && H('cuop')].find((c) => c && hits(c, spook));
  if (out) return { ...play(out, spook.id), which: spook.eq.find((c) => c.t === 'ghost').id };
  for (const t of ['bandidos', 'poker']) if (H(t) && enemies(v).length) return play(H(t));
  if (H('tornado') && me.hand.length <= 3) return play(H('tornado'));
  const near = (p) => p.dist === 1, inRange = (p) => p.dist <= me.range;
  for (const [c, act, ok] of [[E('sungbo'), use], [H('dam'), play, near], [H('tomahawk'), play, (p) => p.dist <= 2], [E('dao'), use, near], [E('sunggiau'), use, near], [E('oquay'), use, inRange]]) {
    const t = c && foe(c, ok);
    if (t) return act(c, t.id);
  }
  // Bounty / Rattlesnake: đặt lên địch chưa có lá đó
  for (const t of ['treo', 'daudoc']) {
    const t2 = H(t) && foe(H(t), (p) => !p.eq.some((c) => c.t === t));
    if (t2) return play(H(t), t2.id);
  }
  if (v.bangUsed < me.bangLimit) {
    for (const shot of me.hand.filter((c) => c.t === 'ban' || (c.t === 'ne' && mine('haisung') && !mine('khonglo')))) {
      const t = foe(shot, inRange);
      if (t) return { ...play(shot, t.id), ...(H('aim') ? { aim: H('aim').id } : {}) };
    }
    const fan = H('fanning') && foe(H('fanning'), inRange);
    if (fan) return { ...play(H('fanning'), fan.id), target2: v.fan[fan.id].find((x) => enemies(v).some((p) => p.id === x)) || v.fan[fan.id][0] };
    const any = v.lemat && me.hand[0], at = any && foe(any, inRange); // LeMat: lá nào cũng bắn được
    if (at) return { ...play(any, at.id), as: 'ban' };
  }
  const spare = me.hand.find((c) => BLUE.includes(c.t));
  if (mine('jose') && v.joseUsed < 2 && spare) return { type: 'jose', card: spare.id };
  if (mine('holyday') && !v.holyUsed && me.hand.length >= me.handLimit + 2) { // đằng nào cuối lượt cũng phải bỏ
    const cards = me.hand.slice(0, 2), t = enemies(v).find((p) => p.dist && inRange(p) && cards.some((c) => hits(c, p)));
    if (t) return { type: 'holyday', cards: cards.map((c) => c.id), target: t.id };
  }
  return { type: 'end' };
}
