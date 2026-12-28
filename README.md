# 🎲 Board Game Hội Bạn

Board game tiếng Việt để cả hội **ngồi chung một phòng, mỗi người chơi trên điện thoại riêng**. Mở link là chơi được, không cần cài app, không cần đăng ký.

## Danh sách game

| Game | Số người | Mã phòng bắt đầu bằng |
|---|---|---|
| 🃏 Tiến Lên miền Nam | 2–4 | `T` |
| 🎴 Tiến Lên miền Bắc | 2–4 | `K` |
| 🔥 Sâm Lốc | 2–5 | `L` |
| 🀄 Phỏm (Tá lả) | 2–4 | `F` |
| 🛡️ Tấn | 2–6 | `D` |
| 🎰 Ba Cây (Bài cào) | 2–8 | `C` |
| ♟️ Cờ tướng (có người xem, có bot) | 2 + người xem | `X` |
| ♞ Cờ vua (có người xem, có bot) | 2 + người xem | `V` |
| ⭕ Cờ ca rô (bàn tự mở rộng, có bot) | 2 + người xem | `O` |
| 💣 Dò mìn (10 màn, có đồng hồ) | 1 + người xem | `E` |
| 🧩 Ghép ảnh (đua ghép, 12–1200 mảnh) | 1–8 | `G` |
| 🐼 Nối thú (đua dọn bàn 48–144 con, Cổ điển 10 màn, Siêu khó 4 màn) | 1–8 | `H` |
| 🧱 Xếp gạch (khối rơi, đua tới điểm đích với cùng một chuỗi khối) | 1–8 | `R` |
| 🦊 Gom thú (chồng ô, gom 3 con, 50 cấp) | 1, không cần phòng | không có |
| 🪵 Xếp khối (kéo khối vào bàn 8×8, chơi lấy kỷ lục) | 1, không cần phòng | không có |
| 🐴 Cờ cá ngựa | 2–4 | `N` |
| 🌈 UNO | 2–10 | `S` |
| 💣 Exploding Kittens | 2–5 | `B` |
| 🐺 Ma Sói (máy hoặc một người làm quản trò, có bot chơi thử) | 5–16 | `M` |
| 🏙️ Cờ Tỷ Phú | 2–6 | `P` |
| 🤠 BANG! | 4–8 | `W` |

Luật chi tiết và các quyết định thiết kế nằm trong [docs/THIET-KE.md](docs/THIET-KE.md).

## Cách chơi

1. Một người mở game, bấm **Tạo phòng** và trở thành **chủ bàn**.
2. Những người khác quét **mã QR**, mở link, hoặc nhập **mã phòng 5 ký tự** ở trang chủ.
3. Chủ bàn bấm **Bắt đầu**. Bảng điểm đếm số ván thắng của từng người trong suốt buổi chơi.

Một số lưu ý:
- Máy chủ bàn chạy luật chơi cho cả bàn, nên cần **để màn hình sáng và mở trang game ở phía trước**.
- Ai rớt mạng thì mở lại trang là vào lại đúng ghế cũ.
- Muốn có biểu tượng như app: mở trang chủ, chọn **Thêm vào màn hình chính**. Gom thú và Xếp khối chơi được cả khi mất mạng.
- Chủ bàn có nút **Bỏ lượt hộ** cho người đang offline, và nút **Huỷ ván** khi cần dừng ván.

## Kiến trúc

- Web tĩnh gồm HTML, CSS và JavaScript thuần. Không dùng framework, không có bước build, không có server riêng.
- Các máy kết nối P2P qua [PeerJS](https://peerjs.com/) (WebRTC), dùng broker miễn phí `0.peerjs.com` để tìm thấy nhau.
- **Máy chủ bàn là nguồn sự thật:** giữ trạng thái ván, chạy engine luật, gửi cho mỗi máy đúng phần thông tin máy đó được biết. Bài trên tay, vai Ma Sói và thứ tự chồng bài không bao giờ được gửi cho người khác.

```
index.html          trang chủ
manifest.webmanifest, sw.js   cài ra màn hình chính; trang chủ, Gom thú, Xếp khối mở được khi mất mạng
shared/             phần dùng chung
  net.js            phòng P2P: tạo/vào phòng, heartbeat, tự nối lại
  lobby.js          biệt danh, phòng chờ, mã QR
  host.js           phần chủ bàn, không đụng giao diện: gửi góc nhìn, bảng điểm, hàng chờ, bot, hẹn giờ, bỏ lượt hộ
  table.js          phòng chờ, vẽ bàn, khung Kết quả; nối giao diện với host.js
  sound.js          âm thanh tổng hợp + nút tắt tiếng
  redraw.js         có tin mới lúc đang bấm thì chờ bấm xong mới vẽ lại
  confirm.js        hộp hỏi Đồng ý / Huỷ (không dùng confirm() của trình duyệt)
  rules.js          nút 📖 và bảng Luật
  motion.js         quân cờ trượt / nhảy
  race.js           ván đua (Ghép ảnh, Nối thú, Xếp gạch): ai xong, bỏ cuộc, xếp hạng
  covers.js         tranh bìa các game ở trang chủ; ảnh ở bia/, nguồn vẽ ở ve/bia.js và ve/bia3d.py
  avatars.js        20 nhân vật; ảnh ở nhanvat/, nguồn dựng 3D ở ve/nguoi3d.py
  ui.css, cards.css giao diện chung
  lib/              thư viện chép sẵn: PeerJS (kết nối), QR (mã vào phòng), đều giấy phép MIT
  ve/               nguồn vẽ dùng chung (SVG và Blender), chỉ chạy khi sửa hình
<game>/engine.js    luật thuần (không DOM, không mạng), có test
<game>/main.js      vẽ bàn chơi
<game>/hinh/        ảnh xuất sẵn của game; nguồn ở <game>/ve.js, <game>/ve/ hoặc shared/ve/
tests/              test engine bằng node:test
```

## Chạy trên máy

Cần Python (để chạy web server tĩnh) và Node 18 trở lên (để chạy test).

```bash
python -m http.server 8080
```

Mở `http://localhost:8080`. Điện thoại dùng chung Wi-Fi thì mở `http://<IP-máy-tính>:8080`.

Chạy test:

```bash
npm test
```

## Đưa lên GitHub Pages

Vào **Settings → Pages**, chọn **Deploy from a branch**, branch `main`, thư mục `/ (root)`. Trang sẽ chạy ở địa chỉ `https://<tên-tài-khoản>.github.io/board-game/`.

Gói GitHub Free miễn phí khi repo để public.

## Giới hạn đã biết

- Máy chủ bàn giữ toàn bộ dữ liệu ván, nên người cầm máy đó về kỹ thuật vẫn xem được tất cả.
- Broker miễn phí của PeerJS không cam kết lúc nào cũng chạy ổn định. Một số mạng Wi-Fi chặn kết nối giữa các máy với nhau.
- Chưa thử nghiệm đầy đủ trên điện thoại thật.

---

Dự án cá nhân làm cho hội bạn chơi vui, phi thương mại, không cá cược tiền thật. Không liên kết với bất kỳ trang board game hay nhà phát hành game nào khác. UNO, Exploding Kittens, BANG! là nhãn hiệu của chủ sở hữu tương ứng.
