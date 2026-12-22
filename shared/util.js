// Tiện ích thuần dùng chung cho các engine (không DOM, chạy được trong Node để test).

// Trộn Fisher–Yates tại chỗ; rng nhận vào để test được.
export function shuffle(a, rng = Math.random) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Kết quả từ chối một hành động, kèm câu báo lỗi hiện cho người chơi.
export const fail = (error) => ({ ok: false, error });

// Số ngẫu nhiên theo hạt giống (mulberry32): cùng seed thì mọi máy ra cùng dãy số.
export function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
