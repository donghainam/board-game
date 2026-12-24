// Tranh bìa của từng game ở trang chủ: ảnh xuất sẵn trong shared/bia/, nguồn vẽ ở shared/ve/bia.js, riêng Cờ vua và Cờ cá ngựa dựng 3D ở shared/ve/bia3d.py. Khoá là ký tự đầu mã phòng, game không có phòng thì là tên thư mục.
const BIA_V = 7; // tăng khi xuất lại hình
// Giữ tên coverSvg dù trả về <img>: trang chủ bản cũ còn trong cache vẫn gọi tên này (cỡ ảnh ghi ngay trong thẻ cũng vì vậy).
export const coverSvg = (code) => `<img src="${new URL(`./bia/${code}.webp?v=${BIA_V}`, import.meta.url).href}" alt="" loading="lazy" style="display:block;width:100%;height:100%;object-fit:cover">`;
