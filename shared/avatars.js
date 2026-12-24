// 20 nhân vật nét Việt dùng làm ảnh đại diện ở mọi game (ANam chốt), chọn ở màn nhập tên, cho phép trùng.
// Hình là ảnh xuất sẵn trong shared/nhanvat/, nguồn dựng 3D ở shared/ve/nguoi3d.py.
// 6 kiểu đầu giữ đúng thứ tự quân cờ cũ của Cờ Tỷ Phú: ghế chưa chọn nhân vật thì lấy theo số ghế.
const LIST = [
  ['toc-ngan', 'Tóc ngắn'],
  ['mu-luoi-trai', 'Mũ lưỡi trai'],
  ['bui-toc', 'Búi hai bên'],
  ['non-la', 'Nón lá'],
  ['toc-dai', 'Tóc dài kẹp nơ'],
  ['kinh-can', 'Kính cận'],
  ['khan-dong', 'Áo dài khăn đóng'],
  ['ao-dai', 'Áo dài'],
  ['mu-bao-hiem', 'Mũ bảo hiểm'],
  ['khan-ran', 'Khăn rằn'],
  ['toc-tet', 'Tóc tết'],
  ['ong-dia', 'Ông Địa'],
  ['ba-cu', 'Bà cụ'],
  ['chi-hang', 'Chị Hằng'],
  ['tra-sua', 'Trà sữa'],
  ['dau-bep', 'Đầu bếp'],
  ['thanh-giong', 'Thánh Gióng'],
  ['chu-teu', 'Chú Tễu'],
  ['ong-tao', 'Ông Táo'],
  ['mua-lan', 'Múa lân'],
];
const AVA_V = 5; // tăng khi xuất lại hình
// Màu áo có ảnh riêng: 0–5 trùng --p0..--p5 của Cờ Tỷ Phú, 6 là vàng của Cờ cá ngựa (chỉ có ảnh mặt).
export const AVATAR_COLORS = ['#e03131', '#1c7ed6', '#2f9e44', '#f08c00', '#ae3ec9', '#15aabf', '#f2b200'];

export const AVATARS = LIST.map(([id, name]) => ({ id, name }));
const IDS = new Set(LIST.map(([id]) => id));
export const isAvatar = (id) => IDS.has(id);
// Ghế chưa có nhân vật (máy bản cũ, bot): lấy theo số ghế.
export const avatarFor = (id, seat = 0) => (isAvatar(id) ? id : LIST[((seat % LIST.length) + LIST.length) % LIST.length][0]);
// Cả người (quân cờ, màn chọn) hoặc chỉ khuôn mặt (ảnh đại diện). c: số thứ tự trong AVATAR_COLORS; bỏ trống thì áo màu riêng của nhân vật.
// Bọc ảnh trong <svg> để đặt được cả vào trang lẫn vào bàn cờ SVG (Cờ cá ngựa).
export const avatarSvg = (id, { head = false, c } = {}) => {
  const [w, h] = head ? [144, 144] : [240, 340], file = avatarFor(id) + (head ? '-dau' : '') + (c === undefined ? '' : `-${c}`);
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><image href="${new URL(`./nhanvat/${file}.webp?v=${AVA_V}`, import.meta.url).href}" width="${w}" height="${h}"/></svg>`;
};
