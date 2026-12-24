import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { gentleDraw } from '../shared/redraw.js';

test('có tin mới đúng lúc đang bấm: chờ nhấc tay và cú bấm xong mới vẽ, giữ lâu thì vẫn vẽ', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  try {
    let n = 0;
    const g = gentleDraw(() => { n++; });
    g.draw(); assert.equal(n, 1, 'không bấm: vẽ ngay');

    g.press(); g.draw(); g.draw(); mock.timers.tick(80); assert.equal(n, 1, 'đang bấm: hoãn');
    g.release(); mock.timers.tick(20); assert.equal(n, 1, 'vừa nhấc tay: chờ cú bấm tới');
    mock.timers.tick(40); assert.equal(n, 2, 'hai tin trong lúc hoãn chỉ vẽ một lần');

    g.press(); g.draw(); mock.timers.tick(290); assert.equal(n, 2); mock.timers.tick(20); assert.equal(n, 3, 'giữ quá 0,3 giây thì vẽ');
    g.draw(); assert.equal(n, 4, 'vẫn đang giữ: vẽ ngay');
    g.release(); mock.timers.tick(100);

    g.press(); g.draw(); g.done(); g.release(); mock.timers.tick(500); assert.equal(n, 4, 'đã vẽ vì việc khác thì không vẽ thêm');
    g.press(); g.release(); g.draw(); assert.equal(n, 4, 'tin tới ngay sau khi nhấc tay cũng chờ'); mock.timers.tick(60); assert.equal(n, 5);
    g.press(); g.release(); g.click(); g.draw(); assert.equal(n, 6, 'cú bấm đã xử lý: vẽ ngay');
  } finally { mock.timers.reset(); }
});

test('không file nào dùng confirm / alert / prompt của trình duyệt: chúng dừng cả trang, cả phòng mất kết nối', () => {
  const root = new URL('../', import.meta.url);
  const files = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory() && !/^\.|^(tests|docs|node_modules)$/.test(d.name))
    .flatMap((d) => readdirSync(new URL(d.name + '/', root)).filter((f) => f.endsWith('.js')).map((f) => `${d.name}/${f}`));
  assert.ok(files.length > 60);
  for (const f of files) {
    const code = readFileSync(new URL(f, root), 'utf8').split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
    assert.doesNotMatch(code, /(?<![\w.])(confirm|alert|prompt)\(/, `${f}: dùng confirmBox trong shared/confirm.js`);
  }
});
