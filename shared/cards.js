// Hàm thuần dùng chung cho engine và bot của các game bài (không DOM, chạy được trong Node để test).

// Nhật ký nước đi (12 dòng gần nhất) cho ô 📜 trên bàn; id người chơi trong câu được giao diện thay bằng tên.
export const addLog = (s, t) => ({ ...s, logs: [...(s.logs || []).slice(-11), t] });

// Mọi cách lấy k phần tử của mảng a, giữ nguyên thứ tự.
export const subsets = (a, k) => (k === 0 ? [[]] : a.flatMap((x, i) => subsets(a.slice(i + 1), k - 1).map((s) => [x, ...s])));
