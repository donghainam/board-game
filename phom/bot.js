// Bot đơn giản cho Phỏm: ăn được thì ăn, không thì bốc; đánh lá làm bài còn lại ít điểm rác nhất (bằng nhau thì đánh lá to).
import { arrange } from './engine.js';

export function botAction(v) {
  if (v.phase === 'draw') return { type: v.canEat ? 'eat' : 'draw' };
  const { hand, eaten } = v.me;
  let best = null;
  for (const c of hand) {
    if (eaten.includes(c)) continue;
    const a = arrange(hand.filter((x) => x !== c), eaten);
    if (a && (!best || a.points < best.p || (a.points === best.p && c > best.c))) best = { c, p: a.points };
  }
  return { type: 'discard', card: best.c };
}
