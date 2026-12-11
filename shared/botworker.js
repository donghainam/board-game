// Cho bot nghĩ lâu (cờ vua, cờ tướng: tới 2 giây) trong Web Worker để máy chủ bàn vẫn bấm, cuộn, nhận tin mạng mượt.
// workerBot(url, fallback) trả hàm (view, level) → Promise nước đi. Không tạo được Worker hoặc Worker lỗi thì chạy fallback ngay trên trang.
export function workerBot(url, fallback) {
  let w = null;
  try { w = new Worker(url, { type: 'module' }); } catch { return fallback; }
  let seq = 0;
  const wait = new Map(); // id → [resolve, view, level]
  w.onmessage = (e) => { const job = wait.get(e.data.id); wait.delete(e.data.id); job?.[0](e.data.action); };
  w.onerror = () => { w = null; for (const [res, v, lv] of wait.values()) res(fallback(v, lv)); wait.clear(); };
  return (v, level) => (w ? new Promise((res) => { const id = ++seq; wait.set(id, [res, v, level]); w.postMessage({ id, v, level }); }) : fallback(v, level));
}
