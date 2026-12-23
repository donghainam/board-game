import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, TRAY, HELPS, layout, above, deal, start, take, undo, takeOut, mix, hint, plan, isFree, stars, unlocked, usedHelps, restore } from '../gomthu/engine.js';
import { rng } from '../shared/util.js';

const count = (a) => a.reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), {});
const run = (s, ids) => ids.reduce(take, s);
const frees = (s) => s.kinds.flatMap((_, i) => (isFree(s, i) ? [i] : []));

test('50 cấp: đúng số ô đã khai, chia hết cho 3, không có hai ô cùng chỗ, khó dần', () => {
  assert.equal(LEVELS.length, 50);
  LEVELS.forEach(({ n, layers, kinds, w, h }, lv) => {
    const t = layout(lv);
    assert.equal(n % 3, 0);
    assert.equal(t.length, n, `cấp ${lv + 1}`);
    assert.equal(new Set(t.map((p) => [p.x, p.y, p.z].join())).size, n);
    assert.ok(t.every((p) => p.x >= 0 && p.x <= 2 * (w - 1) && p.y >= 0 && p.y <= 2 * (h - 1)));
    assert.equal(new Set(t.map((p) => p.z)).size, layers);
    assert.ok(kinds * 3 <= n);
    assert.deepEqual(layout(lv), t);
    if (lv && lv < 20) assert.ok(n > LEVELS[lv - 1].n);
    if (lv >= 20) assert.ok(n >= LEVELS[19].n && layers >= LEVELS[19].layers);
  });
});

test('mở khoá: qua cấp nào mở cấp sau; ai phá đảo lúc game mới có 20 cấp thì cấp 21 mở sẵn', () => {
  const best = (...won) => LEVELS.map((_, i) => (won.includes(i) ? 2 : 0));
  assert.equal(unlocked(0, best()), 0);
  assert.equal(unlocked(0, best(0)), 1);
  assert.equal(unlocked(19, best(...Array(19).keys())), 19); // mới qua cấp 19
  assert.equal(unlocked(19, best(...Array(20).keys())), 20);
  assert.equal(unlocked(99, best(49)), 49);
});

test('ô bị đè dù chỉ một góc thì chưa lấy được', () => {
  assert.deepEqual(above([{ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, { x: 2, y: 0, z: 0 }, { x: 4, y: 0, z: 1 }]), [[1], [], [1], []]);
  const s = start(5, 1), cover = above(layout(5)), under = cover.findIndex((c) => c.length);
  assert.equal(take(s, under), s);
  assert.ok(isFree(cover[under].reduce((t, i) => ({ ...t, on: t.on.with(i, false) }), s), under));
});

test('bàn nào cũng dọn hết được: đi theo thứ tự đã thử thì thắng, không cần trợ giúp', () => {
  LEVELS.forEach((l, lv) => {
    for (let seed = 1; seed <= 40; seed++) {
      const { kinds, order } = deal(lv, seed), c = count(kinds);
      assert.equal(Object.keys(c).length, l.kinds);
      assert.ok(Object.values(c).every((x) => x % 3 === 0));
      const end = run(start(lv, seed), order);
      assert.equal(end.over, 'win', `cấp ${lv + 1} hạt giống ${seed}`);
      assert.equal(stars(end), 3);
    }
  });
  assert.deepEqual(deal(3, 9), deal(3, 9));
  assert.notDeepEqual(deal(3, 9).kinds, deal(3, 10).kinds);
});

test('đủ 3 con thì biến mất kể cả khi khay đang 6 ô; ô thứ 7 không thành bộ thì thua', () => {
  const base = start(19, 1), free = frees(base).slice(0, 7);
  const put = (ks) => ({ ...base, kinds: base.kinds.map((k, i) => (free.includes(i) ? ks[free.indexOf(i)] : k)) });
  let s = run(put([0, 0, 1, 1, 2, 3, 0]), free);
  assert.deepEqual([s.over, s.tray.map((i) => s.kinds[i])], [null, [1, 1, 2, 3]]);
  s = run(put([0, 1, 0, 1, 2, 3, 4]), free);
  assert.deepEqual([s.over, s.tray.map((i) => s.kinds[i])], ['lose', [0, 0, 1, 1, 2, 3, 4]]);
  assert.equal(take(s, frees(s)[0]), s);
  for (const f of [undo, takeOut, mix]) assert.equal(f(s), s);
});

test('hoàn tác trả đúng ván trước, kể cả vừa xong một bộ; hết 3 lượt thì thôi', () => {
  const s0 = start(4, 2), { order } = deal(4, 2);
  const states = [s0];
  for (const i of order.slice(0, 6)) states.push(take(states.at(-1), i));
  let s = states.at(-1);
  for (let k = 1; k <= HELPS.undo; k++) {
    s = undo(s);
    for (const f of ['on', 'tray', 'aside']) assert.deepEqual(s[f], states[6 - k][f]);
  }
  assert.equal(undo(s), s);
  assert.equal(usedHelps(s), 3);
  assert.equal(undo(s0), s0);
});

test('đưa ra khỏi khay: tối đa 3 ô, lấy lại được, không hoàn tác ngược qua', () => {
  const s0 = start(6, 3), s = [0, 1, 2, 3].reduce((t) => take(t, frees(t).find((i) => !t.tray.some((j) => t.kinds[j] === t.kinds[i]))), s0);
  const o = takeOut(s);
  assert.deepEqual([o.aside, o.tray], [s.tray.slice(0, 3), s.tray.slice(3)]);
  assert.equal(undo(o), o);
  assert.equal(takeOut(o), o);
  const back = take(o, o.aside[1]);
  assert.deepEqual([back.aside.length, back.tray.length], [2, 2]);
  assert.equal(takeOut(s0), s0);
});

test('xáo: chỉ đổi con trên bàn, giữ nguyên khay và số con mỗi loài', () => {
  const s = run(start(8, 4), deal(8, 4).order.slice(0, 5)), m = mix(s, rng(1));
  assert.notDeepEqual(m.kinds, s.kinds);
  assert.deepEqual(count(m.kinds), count(s.kinds));
  assert.ok(s.on.every((on, i) => on || m.kinds[i] === s.kinds[i]));
  assert.deepEqual([m.on, m.tray, m.left.mix], [s.on, s.tray, HELPS.mix - 1]);
});

test('gợi ý: lấy hết các ô được chỉ thì xong ít nhất một bộ và không thua; không có gì thì không mất lượt', () => {
  let shown = 0;
  LEVELS.forEach((_, lv) => {
    for (let seed = 1; seed <= 10; seed++) {
      let s = start(lv, seed);
      const rand = rng(seed);
      while (!s.over) {
        const tiles = plan(s);
        if (tiles) {
          shown++;
          let t = s, left = [...tiles];
          while (left.length) { const i = left.find((j) => isFree(t, j)); assert.ok(i != null); t = take(t, i); left = left.filter((j) => j !== i); }
          assert.notEqual(t.over, 'lose');
          assert.ok(t.tray.length < s.tray.length + tiles.length);
        } else assert.equal(hint(s).state, s);
        const f = frees(s);
        s = take(s, f[Math.floor(rand() * f.length)]);
      }
    }
  });
  assert.ok(shown > 500);
  const h = hint(start(0, 1));
  assert.ok(h.tiles.length && h.state.left.hint === HELPS.hint - 1);
});

test('sao theo số lần dùng trợ giúp', () => {
  const s = start(0, 1), used = (undo, mix) => stars({ ...s, left: { ...HELPS, undo: HELPS.undo - undo, mix: HELPS.mix - mix } });
  assert.deepEqual([used(0, 0), used(1, 0), used(3, 0), used(3, 1)], [3, 2, 2, 1]);
});

test('ván lưu: đọc lại chơi tiếp được; dữ liệu hỏng hoặc sửa bậy thì bỏ', () => {
  const { order } = deal(7, 5), s = mix(takeOut(run(start(7, 5), order.slice(0, 11))), rng(2)), saved = () => JSON.parse(JSON.stringify(s));
  assert.deepEqual(restore(saved()), { ...s, past: [] });
  const bad = [null, {}, { ...saved(), level: 99 }, { ...saved(), on: [] }, { ...saved(), tray: [0, 0] }, { ...saved(), tray: Array(TRAY).fill(1) }, { ...saved(), kinds: s.kinds.map(() => 0) },
    { ...saved(), left: { ...s.left, undo: 99 } }, { ...saved(), on: s.on.with(s.on.indexOf(true), false) }, { ...saved(), over: 'win' }];
  for (const b of bad) assert.equal(restore(b), null);
});
