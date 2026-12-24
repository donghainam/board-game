// Hình lá UNO: ảnh xuất sẵn trong hinh/, nguồn vẽ ở ve.js.
const PIC_V = 1; // tăng khi xuất lại hình
// c: r / y / g / b / k (đen); v: '0'…'9', '+2', '+4', 'chan', 'dao', 'doi'. Tên file không dùng dấu +.
export const fileOf = (c, v) => c + String(v).replace('+', 'p');
const url = (name) => new URL(`./hinh/${name}.webp?v=${PIC_V}`, import.meta.url).href;
export const cardSvg = (c, v) => (/^([rygb](\d|p2|chan|dao)|k(doi|p4))$/.test(fileOf(c, v)) // chỉ ghép mã lá hợp lệ (dữ liệu từ máy khác)
  ? `<img src="${url(fileOf(c, v))}" alt="${v}" decoding="sync" draggable="false" style="display:block;width:100%;height:100%;pointer-events:none">` : '');
// Tải trước từ phòng chờ: số nằm trong ảnh nên phải có ngay khi chia bài.
if (typeof Image !== 'undefined') for (const c of 'rygbk') for (const v of c === 'k' ? ['doi', '+4'] : [...'0123456789', '+2', 'chan', 'dao']) new Image().src = url(fileOf(c, v));
