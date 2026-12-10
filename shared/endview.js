// Khung lộ bài cuối ván cho các game bài (ANam chốt): mỗi người 1 dòng — tên + ghi chú, rồi các lá còn lại thu nhỏ;
// groups (Phỏm): từng phỏm có viền riêng, đứng trước lá rác. Dùng trong reveal(v, nameOf) truyền cho runTable.
// File mới (không thêm export vào shared/*.js cũ) để máy còn file cũ trong cache không bị trắng trang.

const CSS = `
.end-hands { display:flex; flex-direction:column; gap:6px; }
.end-row { display:flex; flex-direction:column; gap:2px; }
.end-row > b { font-size:13px; }
.end-row .cards { display:flex; flex-wrap:wrap; align-items:flex-start; gap:3px; zoom:.62; }
.end-row .grp { display:flex; gap:2px; padding:2px; margin-right:8px; border:3px solid #2f9e44; border-radius:10px; }
.end-row .cards .pc, .end-row .cards .gc, .end-row .cards .ac { transform:none !important; margin:0 !important; }
.end-panel .card-tile { padding:6px 8px; }
`;
if (typeof document !== 'undefined' && !document.getElementById('end-css')) {
  const st = document.createElement('style');
  st.id = 'end-css';
  st.textContent = CSS;
  document.head.append(st);
}

const div = (cls, ...kids) => { const d = document.createElement('div'); d.className = cls; d.append(...kids.flat().filter((x) => x != null)); return d; };

// rows: [{ name, note, cards: Node[], groups: Node[][] }]
export function handRows(rows) {
  return div('end-hands', rows.map((r) => {
    const b = document.createElement('b');
    b.textContent = r.note ? `${r.name} · ${r.note}` : r.name;
    const cards = div('cards', (r.groups || []).map((g) => div('grp', g)), r.cards || []);
    return div('end-row', b, cards.childNodes.length ? cards : null);
  }));
}
