// Nhân vật chibi dùng làm ảnh đại diện ở mọi game (ANam chốt): 12 kiểu nét Việt, chọn ở màn nhập tên, cho phép trùng.
// Áo tô theo màu người chơi (biến CSS --c, không có thì xanh). Chuỗi SVG cố định, không chứa dữ liệu người chơi.
// 6 kiểu đầu giữ đúng thứ tự quân cờ cũ của Cờ Tỷ Phú: ghế chưa chọn nhân vật thì lấy theo số ghế, nhìn như trước.

const INK = 'stroke="#3f2f1f" stroke-width="1.3" stroke-linejoin="round"';
const C = 'var(--c, #4dabf7)';
const SKIN = '#ffd8b5';
const shadow = '<ellipse cx="0" cy="96" rx="22" ry="5" fill="#000" fill-opacity=".18"/>';
const legs = '<rect x="-9" y="74" width="7" height="20" rx="3" fill="#3b3b4f"/><rect x="2" y="74" width="7" height="20" rx="3" fill="#3b3b4f"/>'
  + '<ellipse cx="-5.5" cy="94" rx="5" ry="2.4" fill="#2b2118"/><ellipse cx="5.5" cy="94" rx="5" ry="2.4" fill="#2b2118"/>';
const shirt = (fill = C) => `<path d="M-18 78Q-18 52 0 52Q18 52 18 78Z" fill="${fill}" ${INK}/><path d="M-12 60Q-8 55 -2 55" stroke="#fff" stroke-opacity=".45" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const hands = `<circle cx="-19" cy="68" r="5" fill="${SKIN}" ${INK}/><circle cx="19" cy="68" r="5" fill="${SKIN}" ${INK}/>`;
const head = `<circle cx="0" cy="28" r="27" fill="${SKIN}" ${INK}/>`;
const face = (smile = '<path d="M-4 42Q0 46 4 42" fill="none" stroke="#3f2f1f" stroke-width="1.5" stroke-linecap="round"/>') =>
  '<ellipse cx="-9" cy="32" rx="3" ry="4" fill="#2b2118"/><ellipse cx="9" cy="32" rx="3" ry="4" fill="#2b2118"/>'
  + '<circle cx="-8" cy="30.5" r="1.1" fill="#fff"/><circle cx="10" cy="30.5" r="1.1" fill="#fff"/>'
  + '<ellipse cx="-15" cy="40" rx="4" ry="2.4" fill="#ff8fa3" fill-opacity=".7"/><ellipse cx="15" cy="40" rx="4" ry="2.4" fill="#ff8fa3" fill-opacity=".7"/>' + smile;
const std = (front, { back = '', body = legs + shirt() + hands, faceSvg = face() } = {}) => shadow + body + back + head + faceSvg + front;

const LIST = [
  ['toc-ngan', 'Tóc ngắn', std(`<path d="M-27 26Q-26-2 0-2Q26-2 27 26Q18 12 6 14Q-4 6-14 16Q-22 14-27 26Z" fill="#4a2c1a" ${INK}/><path d="M-14 4Q-4 0 6 2" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none"/>`)],
  ['mu-luoi-trai', 'Mũ lưỡi trai', std(`<path d="M-28 22Q-26-4 0-4Q26-4 28 22Z" fill="${C}" ${INK}/><path d="M-6 18H34Q34 24-6 24Z" fill="${C}" ${INK}/><circle cx="0" cy="-3" r="2.4" fill="#fff" ${INK}/><path d="M-16 6Q-8 0 2 0" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" fill="none"/>`)],
  ['bui-toc', 'Búi hai bên', std(`<path d="M-27 30Q-30-4 0-3Q30-4 27 30Q24 14 20 12Q0 18-20 12Q-24 14-27 30Z" fill="#e8b84a" ${INK}/><circle cx="-26" cy="8" r="7" fill="#e8b84a" ${INK}/><circle cx="26" cy="8" r="7" fill="#e8b84a" ${INK}/><circle cx="-26" cy="14" r="2" fill="#ff6b9d"/><circle cx="26" cy="14" r="2" fill="#ff6b9d"/>`)],
  ['non-la', 'Nón lá', std(`<path d="M-27 24Q-24-2 0-2Q24-2 27 24Q14 8 0 10Q-14 8-27 24Z" fill="#222" ${INK}/><path d="M-36 8Q0-2 36 8L0-14Z" fill="#f4e2b0" ${INK}/><path d="M-24 4L0-12M-10 6L0-12M10 6L0-12M24 4L0-12" stroke="#c9a55a" stroke-width=".8"/><path d="M-30 9Q-30 30 -16 46M30 9Q30 30 16 46" stroke="#c0392b" stroke-width="1.2" fill="none"/>`)],
  ['toc-dai', 'Tóc dài kẹp nơ', std(`<path d="M-28 46Q-34-4 0-3Q34-4 28 46Q26 20 18 12Q0 4-18 12Q-26 20-28 46Z" fill="#b5462e" ${INK}/><path d="M8 -4L14 -8L14 2Z M20 -4L14 -8L14 2Z" fill="#ffd43b" stroke="#3f2f1f"/><circle cx="14" cy="-3" r="2" fill="#ff922b"/>`)],
  ['kinh-can', 'Kính cận', std(`<path d="M-27 26Q-26-2 0-2Q26-2 27 26Q16 6-2 8Q-20 6-27 26Z" fill="#6b6b6b" ${INK}/><rect x="-18" y="26" width="14" height="10" rx="4" fill="#d0ebff" fill-opacity=".5" stroke="#3f2f1f" stroke-width="1.6"/><rect x="4" y="26" width="14" height="10" rx="4" fill="#d0ebff" fill-opacity=".5" stroke="#3f2f1f" stroke-width="1.6"/><path d="M-4 30H4" stroke="#3f2f1f" stroke-width="1.6"/>`)],
  // Áo dài khăn đóng (nam): khăn xếp nhiều lớp trên đầu, áo dài cổ đứng dài quá gối, khuy chéo vàng
  ['khan-dong', 'Áo dài khăn đóng', std(`<path d="M-26 20Q-27 -2 0 -3Q27 -2 26 20Q22 12 0 12Q-22 12 -26 20Z" fill="#1d3a8a" ${INK}/>${[2, 7, 12].map((y) => `<path d="M-25 ${y + 6}Q0 ${y - 4} 25 ${y + 6}" stroke="#4263eb" stroke-width="1.4" fill="none"/>`).join('')}<path d="M-12 0Q0 -3 10 -1" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/>`,
    { body: legs + `<path d="M-19 86Q-19 52 0 52Q19 52 19 86Z" fill="${C}" ${INK}/><path d="M-4 52V58M-4 58Q4 60 6 66" stroke="#ffd43b" stroke-width="1.6" fill="none"/><path d="M-12 60Q-8 55 -2 55" stroke="#fff" stroke-opacity=".45" stroke-width="2" fill="none" stroke-linecap="round"/>` + hands })],
  // Áo dài (nữ): tóc dài đen thẳng, áo dài 2 tà bay, quần trắng
  ['ao-dai', 'Áo dài', std(`<path d="M-26 30Q-28 -3 0 -3Q28 -3 26 30Q22 10 0 8Q-22 10 -26 30Z" fill="#1b1b1b" ${INK}/><path d="M-10 2Q0 -2 12 2" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none"/>`,
    { back: `<path d="M-26 28Q-30 60 -20 74L20 74Q30 60 26 28Z" fill="#1b1b1b" ${INK}/>`,
      body: '<rect x="-9" y="74" width="7" height="20" rx="3" fill="#f8f9fa" stroke="#adb5bd"/><rect x="2" y="74" width="7" height="20" rx="3" fill="#f8f9fa" stroke="#adb5bd"/>'
        + `<path d="M-17 72Q-17 52 0 52Q17 52 17 72L13 92L4 76H-4L-13 92Z" fill="${C}" ${INK}/><path d="M-3 52Q2 58 10 60" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" fill="none"/>` + hands })],
  // Mũ bảo hiểm nửa đầu có kính chắn, quai cài cằm
  ['mu-bao-hiem', 'Mũ bảo hiểm', std(`<path d="M-29 26Q-29 -6 0 -6Q29 -6 29 26Z" fill="${C}" ${INK}/><path d="M-29 26H29" stroke="#3f2f1f" stroke-width="2.4"/><path d="M-22 18Q0 12 22 18L20 24Q0 19 -20 24Z" fill="#a5d8ff" fill-opacity=".75" stroke="#3f2f1f" stroke-width="1"/><path d="M-16 2Q-6 -3 6 -2" stroke="#fff" stroke-opacity=".5" stroke-width="2.6" fill="none"/><path d="M-27 26Q-24 44 -10 50M27 26Q24 44 10 50" stroke="#3f2f1f" stroke-width="1.2" fill="none"/>`)],
  // Khăn rằn Nam Bộ quàng cổ, tóc ngắn
  ['khan-ran', 'Khăn rằn', std(`<path d="M-27 26Q-26-2 0-2Q26-2 27 26Q16 10 2 12Q-14 8-27 26Z" fill="#2b2118" ${INK}/>`,
    { body: legs + shirt() + `<path d="M-15 52Q0 60 15 52L13 58Q0 64 -13 58Z" fill="#fff" ${INK}/><g fill="#2b2118">${[-11, -6, -1, 4, 9].map((x) => `<rect x="${x}" y="54.5" width="2.4" height="2.4"/>`).join('')}</g><path d="M6 58L10 72L14 70L11 57Z" fill="#fff" ${INK}/><path d="M8 62h4M9 66h4" stroke="#2b2118" stroke-width="1.6"/>` + hands })],
  // Tóc tết 2 bím có dây buộc đỏ
  ['toc-tet', 'Tóc tết', std(`<path d="M-27 28Q-28 -3 0 -3Q28 -3 27 28Q20 10 0 8Q-20 10 -27 28Z" fill="#5c3317" ${INK}/><path d="M0 -3V8" stroke="#3f2f1f" stroke-width="1"/>`
    + [-1, 1].map((d) => `<g transform="translate(${d * 25} 30)">${[0, 7, 14, 21].map((y) => `<ellipse cx="0" cy="${y}" rx="4" ry="4.2" fill="#5c3317" ${INK}/>`).join('')}<rect x="-3" y="23" width="6" height="2.6" rx="1" fill="#e03131"/></g>`).join(''))],
  // Ông Địa: đầu trọc bóng, cười tít mắt, bụng tròn, cầm quạt
  ['ong-dia', 'Ông Địa', std(`<ellipse cx="-8" cy="10" rx="8" ry="4" fill="#fff" fill-opacity=".55"/><path d="M-27 34Q-30 26 -26 22M27 34Q30 26 26 22" stroke="#3f2f1f" stroke-width="1" fill="none"/>`,
    { faceSvg: '<path d="M-13 32Q-9 27 -5 32M5 32Q9 27 13 32" stroke="#2b2118" stroke-width="2" fill="none" stroke-linecap="round"/>'
        + '<ellipse cx="-16" cy="40" rx="5" ry="3" fill="#ff8fa3" fill-opacity=".8"/><ellipse cx="16" cy="40" rx="5" ry="3" fill="#ff8fa3" fill-opacity=".8"/>'
        + `<path d="M-9 40Q0 52 9 40Z" fill="#c92a2a" ${INK}/><path d="M-5 44Q0 47 5 44" fill="#ff8787"/>`,
      body: legs + `<path d="M-22 80Q-24 50 0 50Q24 50 22 80Z" fill="${C}" ${INK}/><ellipse cx="0" cy="70" rx="12" ry="10" fill="${SKIN}" ${INK}/><circle cx="0" cy="71" r="1.4" fill="#3f2f1f"/>`
        + `<circle cx="-22" cy="66" r="5" fill="${SKIN}" ${INK}/><circle cx="22" cy="66" r="5" fill="${SKIN}" ${INK}/><path d="M22 64L34 50L38 58Z" fill="#ffd43b" ${INK}/><path d="M22 64L36 54" stroke="#e8590c" stroke-width=".8"/>` })],
];

export const AVATARS = LIST.map(([id, name]) => ({ id, name }));
const BY_ID = Object.fromEntries(LIST.map(([id, , svg]) => [id, svg]));
export const isAvatar = (id) => typeof id === 'string' && Object.hasOwn(BY_ID, id);
// Ghế chưa có nhân vật (máy bản cũ, bot): lấy theo số ghế.
export const avatarFor = (id, seat = 0) => (isAvatar(id) ? id : LIST[((seat % LIST.length) + LIST.length) % LIST.length][0]);
// Cả người (quân cờ) hoặc chỉ phần đầu (ảnh đại diện trong thẻ / danh sách ghế).
export const avatarSvg = (id, { head: onlyHead = false } = {}) =>
  `<svg viewBox="${onlyHead ? '-38 -16 76 74' : '-38 -16 76 118'}" aria-hidden="true">${BY_ID[avatarFor(id)]}</svg>`;
