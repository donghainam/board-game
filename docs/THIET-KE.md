# Thiết kế Board Game Hội Bạn

Tài liệu gộp các quyết định thiết kế của dự án, theo thứ tự các đợt làm. Phần ghi *(em tự quyết)* là quyết định của người viết code, chưa được chủ dự án nêu rõ.

## Mục lục

1. Thiết kế đợt 1: Trang chủ + lớp mạng + Tiến Lên
2. Thiết kế đợt 2: Cờ tướng + Cờ cá ngựa
3. Thiết kế đợt 3 – phần 1: Sắc Bài + Bom Xịt
4. Thiết kế đợt 3 – phần 2: Ma Sói
5. Thiết kế đợt 6: Tiến Lên miền Bắc, Phỏm, Tấn, Sâm Lốc
6. Thiết kế đợt 7: Ba Cây (Bài cào)

## Thiết kế đợt 1: Trang chủ + lớp mạng + Tiến Lên
### 1. Mục đích

ANam muốn một trang board game tiếng Việt của riêng mình, theo kiểu boardgamevui.com, để **chơi với hội bạn khi ngồi chung một phòng, mỗi người dùng điện thoại riêng**. Mở link là chơi được: không cần đăng nhập, không cần cài app.

Toàn dự án gồm 8 game, chia thành 4 đợt:
1. **Đợt 1 (tài liệu này):** trang chủ, lớp mạng dùng chung, Tiến Lên miền Nam.
2. Cờ tướng, Cờ cá ngựa.
3. Sắc Bài, Bom Xịt, Ma Sói.
4. Loạn Đả Viễn Tây, Cờ Tỷ Phú.

Mục tiêu của đợt 1: hội bạn chơi trọn một buổi Tiến Lên mà không gặp lỗi. Phần mạng và phần giao diện làm ở đợt này phải dùng lại được cho các đợt sau.

### 2. Mục tiêu / Không làm / Thất bại nếu

**Mục tiêu**
- Một người tạo phòng, những người khác vào bằng mã 5 ký tự, quét QR hoặc mở link.
- Chơi Tiến Lên 2–4 người, đúng luật miền Nam phổ biến (mục 5).
- Đếm số ván thắng của từng người trong suốt buổi chơi. *(Tiến Lên miền Nam đổi sang cộng điểm, xem mục 5 "Tính điểm".)*
- Ai rớt mạng thì mở lại trang là vào đúng chỗ cũ.

**Không làm (đã chốt với ANam)**
- Bot.
- Đăng nhập, tài khoản, lưu lịch sử lên server.
- Chip ảo, tiền cược. *(Tính điểm phạt: ANam chốt lại sau, Tiến Lên miền Nam có điểm theo hạng và phạt thối/cóng.)*
- Màn hình chung (TV/laptop).
- Code lấy từ repo gốc `mangomint1805/bgvn`. Toàn bộ viết lại từ đầu.
- Các game ở đợt 2–4 (trang chủ chỉ hiện chúng ở dạng "Sắp có").

**Thất bại nếu** (dù về kỹ thuật vẫn chạy)
- Người chơi nhìn được bài của người khác, kể cả khi mở DevTools hoặc đọc network. Bài chỉ được gửi tới đúng máy người cầm bài đó.
- Vào phòng mất hơn khoảng 30 giây hoặc phải thao tác rối.
- Đang chơi mà một người rớt mạng thì cả ván hỏng.
- Trên điện thoại dọc, bài bị tràn màn hình hoặc nút quá nhỏ, khó bấm.

### 3. Ràng buộc

- **Hosting:** GitHub Pages, chỉ có file tĩnh, không có server riêng.
- **Mạng:** PeerJS (WebRTC P2P). Dùng broker miễn phí mặc định của PeerJS (`0.peerjs.com`) để các máy tìm thấy nhau.
- **Thiết bị:** điện thoại, màn hình dọc, Chrome/Safari bản mới. Máy tính chỉ cần dùng được, không cần đẹp.
- **Ngôn ngữ giao diện:** tiếng Việt.

### 4. Kiến trúc đã chốt

#### 4.1 Mô hình "chủ bàn"
- Người tạo phòng là **chủ bàn (host)**, đồng thời là một người chơi bình thường.
- Máy chủ bàn giữ toàn bộ trạng thái ván và chạy engine luật. Các máy khác chỉ gửi **ý định** (ví dụ "đánh các lá X, Y" hoặc "bỏ lượt"). Chủ bàn kiểm tra hợp lệ rồi gửi lại trạng thái.
- Mỗi máy chỉ nhận **góc nhìn của riêng mình**: bài trên tay mình, số lá còn lại của người khác, các lá đã đánh trên bàn.
- Chủ bàn bị rớt mạng hoặc đóng trang thì cả phòng dừng. Không làm cơ chế chuyển chủ bàn sang máy khác. Khi chủ bàn mở lại trang thì phòng tiếp tục (xem 4.3).

#### 4.2 Vào phòng
- Lần đầu mở trang, người chơi nhập **biệt danh** và **chọn nhân vật** (ANam chốt: dùng chung mọi game, cho phép trùng). Cả hai lưu trong `localStorage` (`bg.name`, `bg.avatar`); đổi lại bằng link "đổi tên / nhân vật" ở màn chọn phòng, hoặc nút **"Đổi nhân vật"** cạnh tên mình trong danh sách ghế ở sảnh chờ (mở lưới 12 nhân vật ngay trong sảnh; chủ bàn sửa ghế mình, người khác gửi tin `{ t: 'avatar' }`, chủ bàn kiểm tra id rồi cập nhật ghế; nối lại mạng thì `hello` gửi nhân vật mới nhất). Máy đã có tên nhưng chưa chọn nhân vật thì được hỏi 1 lần, tên điền sẵn.
  - 12 nhân vật nét Việt (`shared/avatars.js`): tóc ngắn, mũ lưỡi trai, búi hai bên, nón lá, tóc dài kẹp nơ, kính cận, áo dài khăn đóng, áo dài, mũ bảo hiểm, khăn rằn, tóc tết, Ông Địa. Hình là ảnh xuất sẵn, xem mục "Nhân vật: vẽ lại phong cách Việt Nam" ở cuối tài liệu. Cờ Tỷ Phú và Cờ cá ngựa tô áo theo màu người chơi; game khác dùng màu áo riêng của nhân vật.
  - Nhân vật gửi kèm `hello` (`avatar`); chủ bàn chỉ nhận id có trong danh sách rồi lưu vào ghế. Bot được gán ngẫu nhiên 1 nhân vật chưa ai chọn. Ghế chưa có nhân vật (máy bản cũ) lấy theo số ghế.
  - Danh sách ghế ở màn chờ hiện mặt nhân vật cạnh tên. Game lấy nhân vật qua `avatarOf(id)` của `runTable`; Cờ Tỷ Phú dùng làm quân cờ trên bàn và ảnh trên thẻ người chơi.
- Chủ bàn bấm "Tạo phòng" và nhận **mã 5 ký tự** (chữ in hoa và số, bỏ các ký tự dễ nhầm như 0/O, 1/I). Mã này cũng chính là PeerJS id của chủ bàn, có thêm tiền tố riêng của dự án.
- Màn chờ của chủ bàn hiện mã phòng, **mã QR** và nút copy link `…/tienlen/?phong=ABCDE`.
- Người khác vào phòng bằng một trong ba cách: nhập mã, quét QR hoặc mở link.
- Chủ bàn bấm "Bắt đầu" khi có 2–4 người.

#### 4.3 Rớt mạng và vào lại
- Mỗi máy có một `playerId` ngẫu nhiên lưu trong `localStorage`. Khi vào lại phòng với cùng `playerId` thì người đó ngồi lại đúng ghế cũ và nhận lại đúng bài.
- Đến lượt một người đang rớt mạng thì cả bàn **chờ**. Chủ bàn có nút "Bỏ lượt hộ" để ván không bị kẹt.
- Chủ bàn lưu trạng thái ván vào `localStorage` sau mỗi nước đi. Nếu chủ bàn tải lại trang thì phòng mở lại với cùng mã và các máy khác tự kết nối lại.

#### 4.4 Giữ màn hình sáng
- Trong lúc chơi, trang dùng Screen Wake Lock API trên mọi máy. Trình duyệt không hỗ trợ thì bỏ qua, không báo lỗi.

#### 4.5 Cấu trúc thư mục (dự kiến)
```
index.html            trang chủ
shared/net.js         lớp mạng: tạo/vào phòng, gửi/nhận, vào lại
shared/ui.css         design token, nút, thẻ, bố cục điện thoại
shared/lobby.js       màn nhập tên, tạo/vào phòng, màn chờ, QR
tienlen/index.html
tienlen/engine.js     luật thuần (không DOM, không mạng), chạy được bằng Node
tienlen/main.js       giao diện + nối engine với net
tests/tienlen.test.js test engine bằng node:test
```
`net.js` và `lobby.js` **không biết gì về Tiến Lên**. Mỗi game chỉ cung cấp engine và giao diện riêng, phần mạng dùng chung.

### 5. Luật Tiến Lên (đã chốt: "luật chung")

- 52 lá, mỗi người 13 lá. Thứ tự từ nhỏ đến lớn: 3 < 4 < … < K < A < 2. Chất: ♠ < ♣ < ♦ < ♥.
- Ván đầu, ai có 3♠ thì đánh trước, và lượt đầu bắt buộc có lá 3♠. Từ ván sau, người thắng ván trước đánh trước, đánh gì cũng được.
- **Bộ đánh được:** rác, đôi, sám (bộ ba), sảnh (từ 3 lá liên tiếp, không chứa 2), đôi thông (từ 3 đôi liên tiếp), tứ quý.
- **Chặn bộ:** phải cùng loại, cùng số lá và lớn hơn. So sánh theo lá cao nhất (số trước, chất sau).
- **Bỏ lượt:** đã bỏ thì mất quyền đánh tiếp trong vòng đó. Khi mọi người còn lại đều bỏ, người đánh cuối cùng được mở vòng mới.
- **Chặt:**
  - 3 đôi thông chặt được 1 heo.
  - Tứ quý chặt được 1 heo, đôi heo và 3 đôi thông.
  - 4 đôi thông chặt được 1 heo, đôi heo, 3 đôi thông và tứ quý.
  - Đôi thông hoặc tứ quý lớn hơn chặt lại được bộ cùng loại nhỏ hơn.
- **Tới trắng** (thắng ngay khi vừa chia bài): sảnh rồng 3 đến A, tứ quý 2, 6 đôi bất kỳ, 5 đôi thông.
- **Kết thúc ván:** người đầu tiên đánh hết bài là người thắng, ván kết thúc ngay.

**Bot** (chủ bàn bấm "🤖 Thêm bot" ở phòng chờ, `tienlen/bot.js`): được đi trước thì đánh cả nhóm lá nhỏ nhất (rác / đôi / sám / tứ quý cùng số nhỏ nhất, nên luôn có lá bắt buộc của lượt đầu). Phải chặn thì chọn bộ nhỏ nhất chặn được, ưu tiên cùng loại, không có mới chặt bằng tứ quý / đôi thông; không chặn được thì bỏ lượt. Bot không giữ heo hay bom lại để dành.

### 6. Tính điểm (đã chốt: "tính điểm thắng thôi")

- Mỗi ván, người thắng được **+1 ván thắng**. Không có điểm âm.
- Bảng điểm hiện suốt buổi, xếp theo số ván thắng. Bảng thuộc về phòng: đóng phòng thì mất.
- **Tính điểm (ANam chốt, thay luật cũ "chỉ đếm ván thắng"):** ván vẫn dừng khi người đầu tiên hết bài. Nhất +4; người còn lại xếp theo số lá còn trên tay (ít lá xếp trên) được Nhì +3, Ba +2, Bét +1 (bàn 2–3 người lấy từ 4 trở xuống). Bằng số lá thì ai ngồi gần người Nhất hơn theo chiều đánh xếp trên. Thối heo đen (♠♣) −1, heo đỏ (♦♥) −2 mỗi lá; thối 3♠ −1. Cóng: xếp bét, không có điểm hạng, −6. Tới trắng: người tới +8, người khác 0. Phạt bị trừ đi, không cộng cho ai. **Chặt (ANam chốt):** tứ quý / đôi thông đè heo thì người bị chặt trả người chặt: heo đen 2, heo đỏ 4 mỗi lá (đôi heo cộng cả 2 lá); chặt chồng (đè tiếp bộ vừa chặt) thì người bị chặt sau cùng trả giá bộ của mình, người trước thoát, không cộng dồn; 3 đôi thông = 4 (bằng heo đỏ), tứ quý 5, 4 đôi thông 6. *(em tự quyết: đánh tứ quý / đôi thông lúc đi trước rồi bị đè thì không tính chặt.)* Điểm chặt cộng vào điểm ván lúc hết ván, huỷ ván thì không tính. Bảng cả buổi hiện **Tổng điểm** (`state.points` khi hết ván, `runTable({ scoreTitle })`); các game khác vẫn đếm ván thắng.

### 7. Trang chủ

- Có đủ 8 thẻ game: tên, mô tả một dòng, số người chơi. Riêng Tiến Lên bấm vào được. 7 game còn lại hiện nhãn "Sắp có".
- Có ô "Vào phòng bằng mã". Nhập mã thì chuyển thẳng tới đúng game của phòng đó, dựa vào ký tự đầu của mã (xem mục 8).
- Không làm: sảnh chung, chat, thống kê online, thử thách hằng ngày.

### 8. Những phần em tự quyết (ANam xem lại)

- HTML/CSS/JS thuần, không framework, không bước build. PeerJS và thư viện QR nạp từ CDN, ghi rõ phiên bản.
- Không đặt giới hạn thời gian cho mỗi lượt (vì ngồi chung phòng, giục nhau trực tiếp được).
- **Mã phòng:** 5 ký tự, ký tự đầu là mã game (`T` = Tiến Lên). Nhờ vậy trang chủ biết phải chuyển tới game nào mà không cần hỏi mạng.
- **2–3 người:** vẫn chia mỗi người 13 lá, phần bài thừa bỏ ra ngoài. Nếu không ai có 3♠ thì người cầm lá nhỏ nhất đánh trước, và lượt đầu phải có lá đó.
- **Chặt:** chỉ được chặt đúng lượt của mình. Người đã bỏ lượt thì không chặt được trong vòng đó.
- **Nhiều người cùng tới trắng:** người ngồi gần chủ bàn nhất, tính theo chiều đánh, được thắng.
- **Vào phòng giữa ván:** người mới chỉ được ngồi vào từ ván sau. Phòng đủ 4 người thì từ chối người thứ 5.
- **Rời phòng hẳn:** chủ bàn có nút "Mời ra" giữa hai ván để giải phóng ghế.
- Cóng, thối heo, thối 3♠ bị trừ điểm (xem mục "Tính điểm").
- Engine Tiến Lên có bộ test bằng `node:test`, không cần cài gì thêm.

### 9. Để builder tự quyết

- Bố cục chi tiết của bàn chơi và cách chọn lá (chạm để nhấc lá, nút Đánh / Bỏ lượt).
- Màu sắc, font, hiệu ứng, âm thanh (có thể không có).
- Định dạng message giữa các máy.
- Cách lưu trạng thái của chủ bàn.

### 10. Rủi ro đã biết

- **Broker miễn phí của PeerJS** có thể chậm hoặc chập chờn, và không có cam kết chất lượng dịch vụ. Nếu hay lỗi, có thể tự host PeerServer, nhưng việc đó cần một server và nằm ngoài đợt này.
- **Mạng Wi-Fi có cách ly máy (client isolation) hoặc NAT chặt** có thể làm WebRTC không kết nối được nếu không có TURN server. Ngồi chung một Wi-Fi nhà thì thường không gặp. Chưa kiểm chứng.

---

## Thiết kế đợt 2: Cờ tướng + Cờ cá ngựa
### 1. Mục đích

Thêm 2 game vào trang cho hội bạn (ngồi chung phòng, mỗi người một điện thoại). Hạ tầng giữ nguyên như đợt 1: GitHub Pages, PeerJS, máy chủ bàn giữ luật, không bot, bảng điểm chỉ đếm số ván thắng.

### 2. Mục tiêu / Không làm / Thất bại nếu

**Mục tiêu**
- Cờ tướng: 2 người đánh, những người khác trong phòng vào xem. Có nút "Xin đi lại".
- Cờ cá ngựa: 2–4 người, 1 xúc xắc, luật như mục 5.
- **Tách phần "chủ bàn" dùng chung** từ Tiến Lên ra `shared/table.js`, để 3 game không phải chép lại cùng một đoạn code. Tiến Lên phải chạy y như cũ sau khi tách.

**Không làm (đã chốt)**
- Bot hoặc AI chơi cùng.
- Đồng hồ đếm giờ. *(Xin hoà, đầu hàng: ANam chốt thêm sau, xem mục 4.)*
- Luật chiếu dai hoặc đuổi dai.
- Bàn 3D, hiệu ứng nặng.

**Thất bại nếu**
- Có nước đi sai luật mà máy vẫn chấp nhận, kể cả khi client bị sửa code.
- Client tự gieo xúc xắc. Xúc xắc chỉ được gieo trên máy chủ bàn.
- Người xem đi được quân cờ tướng.
- Sau khi tách code dùng chung, Tiến Lên bị lỗi.

### 3. Phần dùng chung `shared/table.js` (tách từ `tienlen/main.js`)

Phần này lo mọi việc không phụ thuộc luật game:
- host gửi góc nhìn riêng cho từng người;
- lưu trạng thái vào `localStorage`;
- bảng điểm số ván thắng;
- màn giữa các ván: phòng, QR, kết quả, nút "Ván mới" và "Đóng phòng";
- màn "Chờ ván sau";
- chống bấm 2 lần;
- nút "Bỏ lượt hộ" khi người đang tới lượt bị offline, nếu game đó có hỗ trợ.

Mỗi game cung cấp một **engine** thuần (không DOM, không mạng) gồm:
- `start(ids, ctx)`: tạo ván mới. `ctx` gồm `{lastWinner, round}`.
- `apply(state, id, action)`: trả `{ok, state}` hoặc `{ok:false, error}`.
- `viewFor(state, id)`: góc nhìn của một người. Trả `null` thì người đó thấy màn "Chờ ván sau".
- `forceSkip(state)`: không bắt buộc, dùng cho nút "Bỏ lượt hộ".

Mỗi game cũng cung cấp hàm **vẽ bàn chơi** từ `view`.

Mỗi `view` có các field chung: `turn` (id người đang tới lượt), `winner`, cùng phần mô tả kết quả. Các field còn lại do từng game tự quyết.

### 4. Cờ tướng

- **Luật:** cờ tướng chuẩn.
  - Đủ 7 loại quân với nước đi đúng luật, gồm cả cản mã, cản tượng, tượng không qua sông, sĩ và tướng chỉ đi trong cung, tốt qua sông được đi ngang, pháo phải có ngòi khi ăn quân.
  - Không được để hai tướng đối mặt trên cùng cột mà không có quân nào ở giữa.
  - Không được đi nước khiến tướng mình bị chiếu.
- **Kết thúc ván:** bên đến lượt mà không còn nước đi hợp lệ thì **thua**, dù đang bị chiếu (chiếu bí) hay không (hết nước).
- **Ai được đánh (ANam chốt, thay cách "2 người online đầu tiên"):** hàng chờ Vào chơi / Xếp hàng / Rời ghế như Cờ vua (`runTable({ queue: true })`), hết ván người thua nhường ghế cho người đầu hàng chờ. Phòng tối đa 10 người.
- **Màu quân:** người mới ngồi cầm Đỏ; cặp ngồi lại thì mỗi ván đổi màu. Đỏ đi trước.
- **Xin hoà, đầu hàng (ANam chốt thêm, như Cờ vua):** xin hoà lúc nào cũng được, đối thủ đồng ý thì hoà, không ai được điểm; mỗi lúc chỉ có một lời xin và chưa trả lời thì chưa ai đi tiếp được. Đầu hàng thì đối thủ thắng ngay. Hàng nút dùng chung với Cờ vua ở `shared/asks.js`. Không có hoà tự động khi lặp thế cờ, vì cờ tướng xử lặp nước theo luật chiếu dai / đuổi dai, repo chưa có luật này.
- **Xin đi lại:** chỉ người vừa đi nước cuối mới được xin. Đối thủ chọn đồng ý (bàn cờ trở về như trước nước đó) hoặc từ chối. Xin xong mà đối thủ chưa trả lời thì chưa ai đi tiếp được. Ván đã kết thúc thì không xin được.
- **Giao diện:**
  - Quân cờ hiện **chữ Hán**: Đỏ 帥 仕 相 傌 俥 炮 兵, Đen 將 士 象 馬 車 砲 卒.
  - Bàn cờ vẽ bằng SVG, có sông và cung. Mỗi người thấy quân của mình ở phía dưới; người xem thấy quân Đỏ ở dưới.
  - Đánh dấu nước vừa đi. Chạm quân thì hiện các ô đi được.
  - Báo "Chiếu!" khi tướng đang bị chiếu.
- **Bot** (`cotuong/bot.js`): xem mục "Bot cờ vua, cờ tướng 3 mức" (ANam chốt, thay bot nhìn 1 nước cũ). Người chơi xin đi lại thì bot luôn đồng ý, xin hoà thì luôn từ chối.

### 5. Cờ cá ngựa

- 2–4 người, mỗi người 4 ngựa, dùng 1 xúc xắc. Xúc xắc **do chủ bàn gieo**.
- **Bàn cờ:** hình chữ thập 15×15 kiểu thường gặp, đường chạy 52 ô *(em tự quyết; trước đó em nói 48 ô, nay đổi sang 52 để vẽ được bàn hình chữ thập)*.
  - Mỗi màu có ô xuất phát riêng, cách nhau 13 ô.
  - **Cửa chuồng** là ô thứ 51 tính từ ô xuất phát (ô cuối ở đầu cánh của mình).
  - Mỗi màu có 6 bậc chuồng.
  - Chơi 2 người thì dùng 2 màu đối diện nhau. *(em tự quyết)*
- **Lượt chơi:** bấm "Gieo" để gieo xúc xắc, rồi chọn ngựa để đi. Nếu không có nước hợp lệ thì tự chuyển lượt.
- **Xuất chuồng:** chỉ khi gieo ra 6. Ngựa ra đứng ở ô xuất phát. Ô đó có ngựa địch thì đá về chuồng; có ngựa mình thì không ra được.
- **Ra 6:** đi xong được gieo thêm. Kể cả khi không có nước đi nào cũng vẫn được gieo thêm. *(em tự quyết)*
- **Đi trên đường:**
  - Đi đúng số ô bằng số vừa gieo.
  - Ngựa bất kỳ (của mình hay của địch) đứng ở các ô giữa đường thì **cản**, không đi được.
  - Ô đích có ngựa địch thì đá về chuồng. Ô đích có ngựa mình thì không đi được.
  - Không được đi vượt quá cửa chuồng. Phải gieo đúng số để dừng tại cửa chuồng. *(em tự quyết)*
- **Leo chuồng:**
  - Từ cửa chuồng, gieo ra *n* thì vào thẳng bậc *n*. Các bậc từ 1 đến *n* phải trống, vì trong chuồng cũng bị cản. *(em tự quyết)*
  - Từ bậc *b*, chỉ khi gieo ra *b+1* hoặc ra 1 thì lên bậc *b+1*, và bậc đó phải trống. Gieo số khác thì không đi được.
- **Thắng:** người đầu tiên đưa đủ 4 ngựa vào chuồng (đứng ở các bậc).
- **Người đi trước:** ván đầu là chủ bàn, các ván sau là người thắng ván trước. *(em tự quyết)*
- **Có "Bỏ lượt hộ":** khi người đang tới lượt bị offline.

**Hình (ANam chốt 24/12/2026, thay hình vẽ SVG):** bàn, ngựa 4 màu và 6 mặt xúc xắc dựng 3D bằng Blender, xuất sẵn ra ảnh WebP ở `cangua/hinh/` (tổng khoảng 210KB, tải trước từ phòng chờ). `cangua/board.js` chỉ ghép ảnh bàn, mặt nhân vật, đường đi và ngựa.
- **Khớp ô:** `cangua/ve/hinh.py` hỏi thẳng `board.js` để lấy tâm từng ô, và bù độ nghiêng của máy quay nên ô trên ảnh vẫn vuông. Đổi vị trí ô, cạnh ô hoặc viền trong `board.js` thì phải xuất lại bàn.
- **Xúc xắc:** script tự đếm chấm trên ảnh vừa xuất, sai số chấm thì dừng.
- **Sửa hình:** sửa `cangua/ve/hinh.py`, chạy `blender -b --factory-startup --python-exit-code 1 -P cangua/ve/hinh.py` (thêm `-- ban` để chỉ xuất bàn; `h0`..`h3` là ngựa, `x1`..`x6` là mặt xúc xắc), rồi tăng `?v=` trong `cangua/board.js`. Cần Blender 5.3 và Node. Script mượn khối dựng hình và đầu ngựa của `covua/ve/quan.py`, nên sửa phần chung thì xem lại cả quân cờ vua. File này cũng theo GPL-3.0-or-later.

**Chơi trên bàn:** gieo xong thì máy của người tới lượt hiện đường đi và ô sẽ tới của từng con đi được, ô đỏ là đá được; bấm vào ngựa hoặc vào ô sẽ tới đều đi. Ô tới lấy từ `target` của engine, không tính lại ở phần vẽ. Ngựa chibi cũ (`HORSE`) chỉ còn dùng cho tranh bìa và lá bài Loạn Đả.

**Bot** (chủ bàn bấm "🤖 Thêm bot" ở phòng chờ, `cangua/bot.js`): gieo xúc xắc; trong các con đi được, ưu tiên con **đá được ngựa đối thủ**, rồi tới xuất ngựa (ra 6), rồi con đã chạy xa nhất. Bot không tính chuyện né bị đá.

### 6. Trang chủ

Thẻ Cờ tướng và Cờ cá ngựa bấm vào được, bỏ nhãn "Sắp có". Thêm ký tự đầu của mã phòng cho mỗi game: `X` là Cờ tướng, `N` là Cờ cá ngựa.

### 7. Để builder tự quyết

- Bố cục chi tiết, màu sắc, hoạt ảnh xúc xắc (có thể không có).
- Định dạng state nội bộ của từng engine.
- Cách vẽ bàn cá ngựa, miễn là trên điện thoại dọc nhìn rõ và bấm được ngựa.

### 8. Rủi ro

- Việc tách `shared/table.js` có thể làm hỏng Tiến Lên. Biện pháp: giữ nguyên toàn bộ test engine và chơi lại một ván Tiến Lên sau khi tách.
- Luật cờ tướng có nhiều trường hợp hiếm. Biện pháp: viết test cho từng quân, cho luật lộ mặt tướng và cho chiếu bí.

---

## Thiết kế đợt 3 – phần 1: Sắc Bài + Bom Xịt
### 1. Mục đích và phạm vi

Thêm 2 game bài cho hội bạn (ngồi chung phòng, mỗi người một điện thoại). Mọi luật đều do máy chủ bàn xử lý. Không có bot. Bảng điểm chỉ đếm số ván thắng.

Hai game có **hình lá bài và giao diện riêng**, không dùng hình ảnh của game thương mại nào. *(Ban đầu tên cũng đặt riêng; sau ANam chốt đổi về tên gốc, xem mục "Đổi tên về bản gốc" cuối tài liệu.)* Luật chơi thuộc thể loại game bài phổ biến.

**Không làm:** bot, chip hoặc tiền ảo, hiệu ứng nặng.

**Thất bại nếu:**
- Có người thấy bài trên tay người khác, hoặc thấy thứ tự chồng bài. Riêng người vừa đánh lá **Soi** được thấy 3 lá trên cùng.
- Client tự trộn bài hoặc tự bốc bài. Việc trộn và bốc bài chỉ xảy ra trên máy chủ bàn.
- Có nước đi sai luật mà máy vẫn chấp nhận.

### 2. Thay đổi ở phần dùng chung `shared/table.js`

- **Hẹn giờ:** engine được thêm 2 hàm không bắt buộc:
  - `nextTimer(state) -> ms tuyệt đối | null`
  - `onTimer(state, now) -> state`

  Host tự đặt `setTimeout` theo `nextTimer`, đến giờ thì gọi `onTimer` rồi gửi lại góc nhìn cho mọi người.
  - Dùng cho: cửa sổ phản ứng 3 giây của lá **Chặn** trong Bom Xịt.
  - Phần 2 (Ma Sói) sẽ dùng cùng cơ chế này cho đồng hồ thảo luận.
  - Host tải lại trang thì đặt lại hẹn giờ từ state đã lưu.
- Tiến Lên, Cờ tướng, Cờ cá ngựa không bị ảnh hưởng, vì engine của chúng không có `nextTimer`.

### 3. 🌈 UNO (tên cũ: Sắc Bài) (2–10 người), mã phòng bắt đầu bằng `S`

**Bộ bài** (108 lá; ban đầu 96, ANam yêu cầu bổ sung lá còn thiếu):
- Mỗi màu (Đỏ, Vàng, Lục, Lam) có:
  - số 0 một lá, số 1–9 mỗi số 2 lá;
  - **Phạt +2** × 2;
  - **Chặn** × 2;
  - **Đảo chiều** × 2.
- Lá đen: **Đổi màu** × 4 và **Phạt +4** × 4. Phạt +4 kèm chọn màu.

**Chia bài:** mỗi người 6 lá. Lật 1 lá làm lá mở đầu. Nếu lá lật ra không phải lá số thì lật lại cho tới khi được lá số. *(em tự quyết)*

**Đánh:**
- Được đánh lá **cùng màu**, hoặc **cùng số / cùng loại lá đặc biệt** với lá trên cùng.
- Lá đen đánh lúc nào cũng được, trừ lúc đang bị phạt (xem phần cộng dồn bên dưới). Đánh lá đen thì chọn màu mới.
- Mỗi lượt chỉ được đánh 1 lá. Không có luật xả nhiều lá cùng lúc.

**Phạt cộng dồn:**
- Đang bị phạt từ một lá +2: được chặn bằng +2 (bất kỳ màu nào) hoặc +4.
- Đang bị phạt từ một lá +4: chỉ chặn được bằng +4.
- Không chặn được thì phải bốc **tổng số lá phạt** đang dồn lại và mất lượt.

**Đảo chiều:** vòng đánh quay ngược lại. Khi chỉ có 2 người thì như Chặn. Giữa bàn ghi chiều đang đi.

**Chặn:** người kế tiếp mất lượt. Khi chỉ có 2 người thì người đánh lá Chặn được đi tiếp.

**Bốc bài:**
- Khi không đánh, người chơi bốc 1 lá. Có lá đánh được mà vẫn muốn bốc cũng được. *(em tự quyết)*
- Lá vừa bốc đánh được thì có thể đánh luôn; không thì bấm "Qua".
- Chồng bài hết thì trộn lại phần bài đã đánh, chừa lá trên cùng.

**BÁO:**
- Đánh xong mà còn đúng 1 lá thì người đó có nút **BÁO**.
- Những người khác có nút **Bắt**, bấm được cho tới khi người đó báo hoặc người kế tiếp đi nước tiếp theo.
- Bị Bắt trước khi kịp báo thì phải bốc 2 lá. *(em tự quyết)*

**Thắng:** người đầu tiên đánh hết bài.

**Bot** (chủ bàn bấm "🤖 Thêm bot" ở phòng chờ, `sacbai/bot.js`): còn 1 lá thì BÁO (sau khoảng 0,9 giây, người khác vẫn kịp Bắt); đang bị phạt thì chặn bằng +2 / +4 nếu có, không thì bốc phạt; còn lại đánh lá màu trước, lá đen sau (chọn màu có nhiều lá nhất trên tay); không đánh được thì bốc, lá vừa bốc đánh được thì đánh luôn, không thì Qua. Bot không Bắt người khác. Để bot được gọi BÁO khi chưa tới lượt, engine báo `waitingOn` = người đang chờ BÁO.

### 4. 💣 Exploding Kittens (tên cũ: Bom Xịt) (2–5 người), mã phòng bắt đầu bằng `B`

**Bộ bài:**
- Bài chức năng 36 lá: **Soi**, **Né**, **Chặn**, **Trộm** × 6; **Dồn**, **Xáo**, **Xin** × 4. Bàn 2–3 người bớt ngẫu nhiên còn 24 lá. *(ban đầu 24 lá Soi / Né / Chặn; ANam yêu cầu bổ sung lá còn thiếu, số lượng em tự quyết)*
- Chia mỗi người 4 lá bài chức năng và **1 lá Kéo**.
- Sau khi chia, thêm vào chồng bài **1 lá Kéo** và **(số người − 1) quả Bom**, rồi trộn lại. *(số lượng từng loại: em tự quyết)*

**Lượt chơi:**
- Trong lượt của mình, người chơi đánh bao nhiêu lá chức năng cũng được.
- Kết thúc lượt bằng cách **bốc 1 lá**, trừ khi đã đánh Né.

**Lá chức năng:**
- **Soi:** xem riêng 3 lá trên cùng của chồng bài.
- **Né:** kết thúc lượt mà không phải bốc. Đang bị Dồn thì chỉ bớt 1 lượt.
- **Dồn:** hết lượt mà không bốc, người kế phải đi 2 lượt. Đang bị Dồn mà Dồn tiếp thì người sau đi 2 lượt cộng các lượt mình chưa đi. Nổ thì mất luôn các lượt còn lại.
- **Xáo:** trộn lại chồng bài, kết quả Soi trước đó bị xoá.
- **Xin:** chọn 1 người, họ tự chọn 1 lá để đưa; trong lúc chờ không ai đi tiếp. Người đó offline thì "Bỏ lượt hộ" đưa 1 lá ngẫu nhiên.
- **Trộm:** đánh cả đôi, chọn 1 người, lấy ngẫu nhiên 1 lá trên tay họ. Bị Chặn thì mất cả đôi.
- **Chặn:** hủy lá chức năng vừa được đánh.
  - Được đánh trong **cửa sổ 3 giây** sau mỗi lá chức năng. Ai cũng đánh được, không cần tới lượt.
  - Chặn một lá Chặn khác thì lá bị hủy được phục hồi tác dụng, và cửa sổ 3 giây được tính lại.
  - Chặn **không** hủy được Bom và Kéo.
  - Trong cửa sổ 3 giây, người đang tới lượt phải chờ, chưa đánh tiếp hay bốc được. Hết 3 giây thì lá được thi hành (hoặc bị hủy).

**Bốc trúng Bom:**
- Có Kéo trên tay: tự động dùng Kéo để gỡ. Quả bom được máy **xáo vào vị trí ngẫu nhiên** trong chồng bài, sau đó hết lượt.
- Không có Kéo: **nổ ngay**, người đó bị loại và bài trên tay bị bỏ đi.

**Thắng:** người cuối cùng còn sống.

**Bot** (chủ bàn bấm "🤖 Thêm bot" ở phòng chờ, `bomxit/bot.js`): có đôi Trộm hoặc lá Xin thì lấy bài của người nhiều lá nhất; hết Kéo thì Soi (nếu có); Soi thấy lá trên cùng là Bom, hoặc hết Kéo mà không soi được, thì Dồn, Né hoặc Xáo (nếu có); bị Xin thì đưa lá ít cần nhất; còn lại bốc. Bot không đánh Chặn. Trong cửa sổ Chặn 3 giây, engine báo `busyUntil` để bot chờ hết cửa sổ rồi mới đi tiếp.

**Bỏ lượt hộ** (người đang tới lượt bị offline): tính như người đó bốc 1 lá. *(em tự quyết: nếu chỉ cho bỏ qua mà không bốc thì người offline sẽ không bao giờ bị loại)*

### 5. Giao diện

Hai game dùng chung kiểu lá bài vẽ bằng CSS: thẻ bo góc, màu nền, ký hiệu ở giữa. Không dùng hình hay kiểu dáng của game thương mại nào.
- **Sắc Bài:** hiện lá trên cùng, màu đang hiệu lực, số lá phạt đang dồn, các nút BÁO / Bắt, số lá còn lại của từng người. Chọn màu bằng 4 nút màu.
- **Bom Xịt:** hiện số lá còn trong chồng bài, người đang tới lượt, người đã bị loại.
  - Khi có lá chức năng vừa được đánh: hiện thanh đếm 3 giây và nút Chặn.
  - Khi mình đánh Soi: hiện 3 lá trên cùng, chỉ máy mình thấy.
- **Giao diện kiểu Loạn Đả cho Tiến Lên, Sắc Bài, Bom Xịt** (ANam chốt; phần dùng chung `shared/fit.css` + helper trong `shared/roundtable.js`, Loạn Đả dùng chung CSS, nhìn không đổi):
  - **Khít màn hình**: không cuộn trang, bàn tròn co theo chỗ trống; màn dọc thì bàn trên, bài + nút dưới; màn ngang thì bàn trái, bài + nút phải (`fitTable`). Sảnh chờ vẫn cuộn bình thường.
  - **Bài trên tay cầm thành vòng cung** (`fanHand`, ANam chốt): các lá nằm trên một cung tròn (bán kính 260px, tổng góc xòe tối đa 50°), lá giữa cao nhất, lá bên phải đè lá bên trái; nhiều lá thì xếp sát hơn và chừa mép cho cung khỏi bị cắt. Lá đang chọn rút hẳn lên 22px theo chiều của chính lá. Số / chất của lá Tiến Lên, số của lá Sắc Bài đưa lên góc trên trái để vẫn đọc được khi xếp chồng.
  - **Chạm lá để xem, bấm Đánh mới đánh** (ANam chốt; Tiến Lên vốn đã vậy): ở Bom Xịt và Sắc Bài, chạm 1 lá thì lá rút lên, dưới bài hiện tên + tác dụng (Bom Xịt) hoặc tên + màu (Sắc Bài); nút "Đánh …" chỉ bật khi lá đánh được, không thì ghi lý do (vd "Kéo không đánh ra được", "không hợp màu / số với lá trên bàn"). Sắc Bài khoá nút bằng đúng hàm `canPlay` của engine; lá đen bấm Đánh thì mới hiện bảng chọn màu, có nút Huỷ.
  - **Nhật ký nổi** ở góc trái bàn (`logOverlay`): bấm xổ danh sách nước đi mới nhất ở trên. Engine 3 game ghi `logs` (12 dòng gần nhất) bằng id người chơi, giao diện thay bằng tên.
  - **Ghế quanh bàn hiện mặt chibi** người chơi đã chọn (`seatFace`), số lá ở góc; Sắc Bài có cờ 📣 khi còn 1 lá chưa báo, Bom Xịt có 💥 khi đã nổ.
  - Khung bấm gấp (nút BÁO và chọn màu của Sắc Bài, nút Chặn 3 giây của Bom Xịt) là **khung nổi** đè lên vùng điều khiển, bàn không co lại khi chúng hiện ra. **3 lá Soi** của Bom Xịt hiện ngay giữa bàn cạnh chồng bài (chỉ máy mình thấy), không làm khung nổi, vì khung nổi trên điện thoại che mất nút Bốc.
  - `roundtable.js` tự gắn `fit.css` nếu `index.html` bản cũ trong cache chưa có link.

### 6. Đã chốt cho phần 2 (Ma Sói), chưa làm ở phần này

- **Các vai:** Sói, Dân làng, Tiên tri, Bảo vệ, Phù thủy, Thợ săn, Cupid, **Sói nguyền**, **Sói gây mê**.
  - Sói nguyền: một lần trong cả ván, thay vì cắn chết thì biến nạn nhân thành Sói từ đêm sau.
  - Sói gây mê: mỗi đêm chọn 1 người; ngày hôm sau người đó không được bỏ phiếu.
- **Chia vai:** chủ bàn chọn số Sói và bật/tắt từng vai.
- **Già làng:** do dân bầu vào sáng ngày đầu. Khi hòa phiếu, già làng chọn người bị treo. Già làng chết thì chỉ định người kế nhiệm.
- **Đồng hồ thảo luận:** chủ bàn chọn độ dài mỗi ván. Có nút "Bỏ phiếu luôn" để vào bỏ phiếu sớm.

### 7. Để builder tự quyết

Bố cục và màu sắc cụ thể, định dạng state, hoạt ảnh (có thể không có).

### 8. Rủi ro

- **Cửa sổ Chặn 3 giây phụ thuộc mạng:** máy nào mạng chậm có thể không kịp bấm Chặn. Chấp nhận được, vì cả hội ngồi chung một Wi-Fi.
- **Thay đổi `table.js` có thể ảnh hưởng 3 game cũ.** Biện pháp: chạy lại toàn bộ test và chơi thử lại một game cũ.

---

## Thiết kế đợt 3 – phần 2: Ma Sói
### 1. Mục đích

Hội bạn ngồi chung một phòng, mỗi người dùng điện thoại riêng. **Máy làm quản trò**: chia vai, gọi từng vai dậy ban đêm, đếm giờ thảo luận, đếm phiếu. Ban đêm mọi người thao tác lặng lẽ trên máy của mình, ban ngày thì nói chuyện trực tiếp với nhau.

**Thất bại nếu:**
- Có người xem được vai, lựa chọn ban đêm, hay kết quả soi của người khác mà theo luật họ không được biết. Kiểm tra cả ở mức dữ liệu gửi qua mạng, không chỉ ở giao diện.
- Một người rớt mạng làm cả ván bị kẹt.
- Màn hình làm lộ việc ai đang có hành động ban đêm. Ví dụ chỉ điện thoại của Sói hiện nút bấm, nhìn qua là biết ai là Sói.

### 2. Vai chơi (đã chốt)

| Vai | Phe | Khả năng |
|---|---|---|
| Sói | Sói | Mỗi đêm các Sói cùng chọn 1 người để cắn. Phải **thống nhất** cùng một người. |
| Sói nguyền | Sói | Là Sói. **Một lần trong cả ván**: biến người bị cắn đêm đó thành Sói thay vì giết. Người bị nguyền được báo riêng là mình đã thành Sói. |
| Sói gây mê | Sói | Là Sói. Mỗi đêm chọn thêm 1 người; ngày hôm sau người đó **không được bỏ phiếu**. Việc này được công bố cho cả làng. |
| Dân làng | Dân | Không có khả năng đặc biệt. |
| Tiên tri | Dân | Mỗi đêm soi 1 người, biết người đó có phải phe Sói không. Người đã bị nguyền thành Sói cũng soi ra là Sói. |
| Bảo vệ | Dân | Mỗi đêm che 1 người khỏi bị Sói cắn, được che chính mình. Không che cùng một người 2 đêm liền. Không chặn được bình độc. |
| Phù thủy | Dân | Biết ai bị cắn đêm đó. Có 1 bình cứu và 1 bình độc, mỗi bình dùng 1 lần trong cả ván. **Được tự cứu và được dùng cả 2 bình trong cùng một đêm.** |
| Thợ săn | Dân | Khi chết vì bất kỳ lý do nào thì được bắn kéo theo 1 người. Có thể chọn không bắn. |
| Thám tử *(thêm sau)* | Dân | Mỗi đêm chọn 2 người khác mình: biết họ cùng phe hay khác phe (tính theo phe thật, Tay sai là phe Sói). |
| Trưởng lão *(thêm sau)* | Dân | Bị Sói cắn lần đầu thì vẫn sống, chỉ mình biết. Bình độc, treo cổ, Thợ săn thì chết ngay. |
| Kẻ ngốc *(thêm sau)* | Dân | Bị làng treo lần đầu thì lộ mặt cho cả làng, sống tiếp nhưng mất quyền bỏ phiếu. |
| Bán Sói *(thêm sau)* | Dân → Sói | Bị Sói cắn (không được che / cứu) thì hoá Sói thay vì chết. |
| Kẻ chán đời *(thêm sau)* | Riêng | Bị làng treo cổ thì một mình thắng ngay. Không thắng cùng phe nào khác. |
| Tay sai *(thêm sau)* | Sói | Biết ai là Sói, Sói không biết mình. Không tính là Sói khi soi và khi đếm số Sói; thắng cùng phe Sói. |
| Sói con *(thêm sau)* | Sói | Là Sói. Sói con chết thì đêm kế tiếp cả bầy phải thống nhất cắn 2 người; đêm đó không nguyền được, bình cứu chỉ cứu 1 người. |
| Cupid | Dân | Đêm đầu ghép đôi 2 người (có thể gồm chính mình). Hai người đó biết nhau. Một người chết thì người kia chết theo. Nếu cặp đôi **khác phe** thì họ thành **phe thứ 3**. |

**Chia vai:** chủ bàn chọn số Sói thường và bật/tắt từng vai đặc biệt (một vai bật thì có đúng 1 người). Những người còn lại là Dân làng.
- Điều kiện hợp lệ: tổng số Sói (gồm Sói thường, Sói nguyền, Sói gây mê) phải lớn hơn hoặc bằng 1 và **nhỏ hơn nửa số người**; tổng số vai không vượt quá số người. *(em tự quyết)*
- Các Sói biết nhau ngay từ đầu.

### 3. Diễn biến một ván

**Đêm:**
- Mọi người cùng thao tác một lúc, mỗi người trên máy mình. Phù thủy phải chờ Sói chọn xong mới biết ai bị cắn.
- **Màn hình ban đêm của mọi người trông giống nhau.** Người không có vai ban đêm cũng thấy danh sách người chơi và phải bấm "Tôi đã sẵn sàng". Nhờ vậy người ngồi cạnh không đoán được vai qua việc ai đang bấm.
- Đêm kết thúc khi tất cả đã chọn xong. Thứ tự xử lý:
  1. Ghép đôi của Cupid (chỉ đêm 1).
  2. Sói cắn. Người bị cắn không chết nếu được Bảo vệ che hoặc được Phù thủy cứu.
  3. Nếu Sói nguyền dùng quyền nguyền: người bị cắn thành Sói, không chết. Bị che hoặc được cứu thì việc nguyền không có tác dụng, nhưng quyền nguyền vẫn bị tính là đã dùng. *(em tự quyết)*
  4. Bình độc của Phù thủy.
  5. Người yêu chết theo.
  6. Thợ săn bắn.

**Ngày:**
1. Công bố những người chết trong đêm. **Không lật vai.** Công bố cả người bị gây mê.
2. **Sáng ngày 1:** cả làng bầu **Già làng**. Già làng vẫn giữ vai bí mật của mình. Nếu hòa phiếu thì máy chọn ngẫu nhiên trong số những người hòa. *(em tự quyết)*
3. **Thảo luận:** có đồng hồ đếm ngược, chủ bàn chọn 2, 3 hoặc 5 phút lúc bắt đầu ván. Chủ bàn có nút "Bỏ phiếu luôn".
4. **Bỏ phiếu treo cổ:**
   - Người còn sống và không bị gây mê được bỏ phiếu cho 1 người, hoặc chọn "Không treo ai".
   - Người nhiều phiếu nhất bị treo.
   - **Hòa phiếu** thì Già làng chọn 1 người trong số những người hòa.
   - Không ai có phiếu thì không ai bị treo.
5. Xử lý người chết như ban đêm: người yêu chết theo, Thợ săn bắn. **Già làng chết** thì chỉ định người kế nhiệm trong số người còn sống.
6. Kiểm tra thắng thua. Chưa ai thắng thì sang đêm tiếp theo.

**Thắng:**
- **Cặp đôi khác phe** thắng khi chỉ còn 2 người họ sống sót. Điều kiện này được xét trước.
- **Dân** thắng khi không còn Sói nào sống.
- **Sói** thắng khi số Sói còn sống lớn hơn hoặc bằng số người còn lại.
- Mọi người trong phe thắng đều được +1 ván thắng, kể cả người đã chết. *(em tự quyết)*

**Người đã chết:** thấy vai của mọi người (để xem cho vui), không còn thao tác gì. Ngoài đời thì người chết nên im lặng, không gợi ý cho người còn sống.

**Người rớt mạng:** chủ bàn có nút "Bỏ qua người đang offline". Hành động còn thiếu của họ được tính là không làm gì:
- Sói không thống nhất được thì đêm đó không ai bị cắn.
- Phiếu còn thiếu tính là không bỏ phiếu.
- Thợ săn thì không bắn.
- Già làng chưa chọn người kế nhiệm thì máy chọn ngẫu nhiên.

### 4. Thay đổi ở `shared/table.js`

- **Phe thắng nhiều người:** `state.winner` có thể là một mảng id. Mỗi người trong mảng được +1. `resultOf` được trả thêm `title`, ví dụ "🐺 Phe Sói thắng!".
- **Cài đặt trước ván:** `runTable({setup})`. Host thấy bảng cài đặt ở màn chờ. Cài đặt được lưu lại và truyền vào `start(ids, {config})`. Nếu `engine.validate(ids, config)` trả về câu lỗi thì không bắt đầu ván, và hiện câu lỗi đó.
- **Chờ nhiều người:** view có thể có `waitingOn: [ids]`. Nếu một người trong danh sách đó offline thì host thấy nút "Bỏ qua người đang offline", bấm thì gọi `engine.forceSkip`.
- **Đồng hồ:** gói tin gửi cho từng máy có thêm `now` (giờ của host), để client tính thời gian còn lại mà không bị lệch giờ giữa các điện thoại.

### 5. Không làm

Giọng đọc quản trò, chat, các vai ngoài bảng trên (vd Thổi sáo, Ăn trộm, Cô bé).

---

## Thiết kế đợt 4 – phần 1: Cờ Tỷ Phú

Mã phòng bắt đầu bằng `P` · 2–6 người · tiền ảo tính bằng **$**

### Mục đích
Game mua đất, xây nhà, thu tiền thuê trên bàn cờ 32 ô mang tên các tỉnh thành và bãi biển Việt Nam. Luật theo kiểu cờ tỷ phú phổ biến ở Việt Nam: 4 nhà + Khách sạn, Mua lại, Lễ hội, Sân bay, Độc quyền.

**Không làm (đã chốt):** đấu giá, giao dịch đất giữa người chơi, gom tiền ở ô nghỉ.

**Bot để test:** chủ bàn bấm "🤖 Thêm bot" ở phòng chờ (`typhu/bot.js`). Bot mua (đất kèm nhiều nhà nhất có thể) / xây / mua lại khi vẫn còn 200K$ dự phòng; Lễ hội chọn ô tiền thuê cao nhất; Sân bay bay tới ô trống mua được, không có thì về đất của mình hoặc Xuất phát; ở Đảo hoang cứ gieo; nợ thì bán nhà, thế chấp, hết cách mới phá sản; không chuộc ô thế chấp.

**Thất bại nếu:** client tự gieo xúc xắc, tự rút thẻ Cơ hội hoặc tự chọn ô tăng giá (chỉ chủ bàn làm việc này); có người bị trừ tiền sai; ván kẹt vì một người nợ tiền mà không có lối ra (phải luôn có lối ra: bán nhà, thế chấp hoặc phá sản).

### Bàn cờ (32 ô, mỗi cạnh 9 ô kể cả 2 góc)
- **4 góc:** 0 *Xuất phát*, 8 *Đảo hoang* (nhà tù), 16 *Lễ hội*, 24 *Sân bay*. Không có ô "Vào tù" riêng.
- **22 ô đất, chia thành 8 nhóm màu** (giá tăng dần theo nhóm):
  - Nhóm 1 (3 ô): Hà Giang, Cao Bằng, Lạng Sơn — 80K$–100K$
  - Nhóm 2 (3 ô): Điện Biên, Sơn La, Ninh Bình — 140K$–160K$
  - Nhóm 3 (3 ô): Thanh Hoá, Nghệ An, Huế — 180K$–220K$
  - Nhóm 4 (2 ô): Quảng Nam, Quảng Ngãi — 240K$–260K$
  - Nhóm 5 (2 ô): Bình Định, Khánh Hoà — 300K$–320K$
  - Nhóm 6 (3 ô): Lâm Đồng, An Giang, Cần Thơ — 340K$–380K$
  - Nhóm 7 (2 ô): Quảng Ninh, Hải Phòng — 400K$–420K$
  - Nhóm 8 (2 ô): Hà Nội, TP. Hồ Chí Minh — 460K$–540K$
- **4 bãi biển:** Trà Cổ, Mỹ Khê, Mũi Né, Phú Quốc (giá 200K$ mỗi bãi, không xây nhà được).
- **3 ô Cơ hội.**
- **1 ô Thuế:** nộp 10% tổng giá trị đất đang sở hữu (đất + nhà, tính cả ô thế chấp); chưa có đất thì không mất gì. Bấm ô Thuế xem số tiền mình đang phải nộp.
- **Các khoản phí** theo game Business Tour trên Steam (ANam chốt; chỉ tìm được phí từ hướng dẫn của người chơi, không có bảng giá ô nên giá đất giữ nguyên): Đảo hoang 200K$, Sân bay 50K$, ô tăng giá ×2, Thuế 10% giá trị đất. Bot đánh thử 300 ván 4 người: trung vị ~181 lần gieo (trước ~193), phá sản 126/300 ván (trước 82).

*(Danh sách tỉnh, cách chia nhóm và mọi mức giá nằm trong `BOARD` ở `typhu/engine.js`)*

### Tiền
- Mỗi người bắt đầu với **2.000.000$**.
- Đi qua hoặc dừng ở ô Xuất phát được nhận lương **300.000$**.
- **Xây từ xa** (ANam chốt, kiểu các game "Marble"): **dừng đúng** ô Xuất phát (gieo xúc xắc hoặc thẻ "Về ô Xuất phát") thì được chọn 1 ô đất của mình ở bất kỳ đâu để xây thêm 1 cấp, trả tiền xây như thường, hoặc bỏ qua. Giới hạn cấp như khi dừng ở ô đó (vòng đầu tối đa 3 nhà, Khách sạn chỉ khi đã đủ 4 nhà); không có ô nào xây được / không đủ tiền thì không hỏi. Xây xong là hết lượt. Bot chọn ô giá cao nhất vẫn giữ được 200K$ dự phòng; "Bỏ lượt hộ" thì bỏ qua. Tìm hiểu bản online (Business Tour, ZingPlay): các hướng dẫn công khai chỉ ghi lương khi qua Xuất phát, không ghi sự kiện riêng khi dừng đúng ô. Bot đánh thử 300 ván 4 người: trung vị ~178 lần gieo (trước ~181).
- Mỗi ván chủ bàn bốc ngẫu nhiên **3 ô tăng giá** (đất hoặc bãi biển): tiền thuê ô đó ×2. Trên bàn cờ, ô tăng giá có cờ treo.

### Lượt chơi
1. Gieo 2 xúc xắc rồi đi tới. Gieo ra **đôi** thì được gieo thêm lượt; 3 lần đôi liên tiếp thì ra Đảo hoang.
2. Dừng ở **ô đất chưa có chủ**: **mua luôn đất kèm 1, 2 hoặc 3 nhà** trong một lần bấm (từ vòng 2 được tới 4 nhà), giá = tiền đất + tiền nhà; không có kiểu mua đất trống. Không đủ tiền mua đất + 1 nhà thì báo "Không đủ tiền mua X". Dừng ở **bãi biển chưa có chủ**: mua như cũ (không có nhà). Mua xong là hết lượt. *(ANam chốt)*
3. Dừng ở **đất của người khác**: trả tiền thuê. Sau đó được **Mua lại** ô đó với giá **gấp đôi giá trị ô** (đất + nhà). Người chủ cũ nhận số tiền này. Không mua lại được bãi biển, ô đang thế chấp hoặc ô đã có Khách sạn.
4. Dừng ở **đất của mình**: được xây thêm, nhiều cấp một lúc nếu đủ tiền.
   - Thứ tự: nhà 1 → 2 → 3 → 4 → **Khách sạn**. Trên bàn cờ mỗi cấp là **một căn nhà to và cao dần** (vẽ trong `typhu/ve/nha.js`): 1 nhà = nhà ba gian mái ngói, hiên cột gỗ, sân gạch; 2 nhà = nhà 2 tầng mái ngói, ban công hoa giấy; 3 nhà = nhà phố 3 tầng có cửa hàng, mái hiên sọc, bồn nước inox; 4 nhà = biệt thự 4 tầng mái ngói, cửa vòm. Khách sạn là tháp 9 tầng có ban công kính, sảnh sáng đèn, biển dọc HOTEL, bãi đáp trực thăng. Mái, biển hiệu, mái hiên tô màu người chủ.
   - Mỗi nhà giá 50% giá đất; Khách sạn giá bằng giá đất.
   - **Vòng đầu** (chưa qua Xuất phát lần nào) chỉ xây tối đa 3 nhà; từ vòng sau được tới 4 nhà.
   - **Khách sạn** chỉ xây được khi ô đã đủ 4 nhà từ trước và mình dừng lại đúng ô đó.
   - Không cần đủ bộ màu mới được xây.
   - **Xây xong là hết lượt** (chờ 2 giây rồi qua người sau; đổ đôi thì gieo tiếp), kể cả khi còn đủ tiền xây thêm cấp: muốn lên nhiều cấp thì chọn luôn số cấp trong một lần xây.
5. Dừng ở góc **Sân bay**: trả phí **50.000$**, hết quyền gieo tiếp; lượt sau không gieo mà chọn 1 ô bất kỳ để bay tới (bay qua Xuất phát vẫn được lương).
6. **Tự qua lượt:** khi không còn gì để chọn (không mua / mua lại / xây được, kể cả vì không đủ tiền), chủ bàn chờ **2 giây** (tính từ lúc quân đi tới nơi) rồi tự chuyển sang người sau, để cả bàn kịp nhìn (bot cũng chờ như người). Người vừa đi chỉ nhận thông báo khi có chuyện đáng báo, ví dụ "Đã mua Huế." hoặc "Không đủ tiền mua Hà Nội."; đi vào ô không có gì thì không báo. Nếu vừa đổ đôi thì không chờ mà về bước gieo luôn, kèm "Đổ đôi! Gieo tiếp 🎲". Trong 2 giây chờ vẫn bấm "Kết thúc lượt" để qua nhanh được.

### Tiền thuê
- Tính theo giá đất P: 1 nhà 35% P; 2 nhà 75% P; 3 nhà 130% P; 4 nhà 200% P; Khách sạn 300% P. Tăng đều, 3 nhà khoảng một nửa giá mua (đất + 3 nhà). *(ANam chốt phương án A sau khi cho bot đánh thử; ván ~152 lần gieo so với ~98 ở bảng cũ)*
- Sở hữu **đủ cả nhóm màu** không nhân tiền thuê (luật "đất trống ×2" bỏ vì đất luôn mua kèm nhà); trọn nhóm vẫn có hiệu ứng vương miện và tính vào điều kiện thắng Độc quyền.
- **Bãi biển:** chủ có 1/2/3/4 bãi thì thu 50K$ / 100K$ / 200K$ / 400K$.
- **Ô tăng giá ×2**, **Lễ hội ×2** (nhân dồn nếu trùng).
- **Ô đang thế chấp** không thu tiền thuê.

### Lễ hội (góc 16)
- Dừng ở ô này thì chọn 1 ô đất của mình (không phải bãi biển, không đang thế chấp) để tổ chức lễ hội: tiền thuê ô đó **×2**. Có thể bỏ qua.
- Cả bàn chỉ có **1 lễ hội** tại một thời điểm. Lễ hội mới thay thế lễ hội cũ. Thế chấp ô đang có lễ hội thì lễ hội mất.
- **Tổ chức lại đúng ô đang Lễ hội** thì tiền thuê cộng dần: ×2 → ×3 → ×4 → tối đa **×5**. Tổ chức ở ô khác thì về ×2; bỏ qua thì giữ nguyên. Cờ trên ô hiện mức hiện tại (vd 🎉×3). *(ANam chốt)*

### Cơ hội
- Một chồng **17 thẻ**. Dừng ở ô Cơ hội thì máy hiện **vòng quay** rồi mới ra thẻ. Các loại thẻ:
  - nhận hoặc trả tiền ngân hàng (vé số, thưởng Tết, phạt, học phí…);
  - bão lũ phải sửa nhà: 40K$ mỗi nhà, 150K$ mỗi Khách sạn;
  - đi tới bãi biển gần nhất phía trước, về Xuất phát, bay ra Hà Nội, đi xem Lễ hội;
  - ra Đảo hoang; thẻ cứu hộ (giữ lại để rời Đảo hoang miễn phí);
  - lùi 3 ô;
  - mỗi người tặng bạn 30K$ (ai không đủ thì chỉ tặng phần đang có); bạn trả mỗi người 30K$;
  - **nâng cấp miễn phí** 1 ô đất của mình lên 1 cấp (vòng đầu tối đa 3 nhà).
- Thẻ được rút lần lượt; hết chồng thì trộn lại.

### Đảo hoang (nhà tù, góc 8)
- Ra Đảo hoang khi: dừng ở ô Đảo hoang, gieo đôi 3 lần liên tiếp, hoặc rút trúng thẻ.
- Rời Đảo hoang bằng một trong các cách:
  - gieo ra đôi (tối đa 3 lượt): ra đảo và **được gieo tiếp** như đổ đôi bình thường *(ANam chốt)*;
  - thuê thuyền **200.000$** trước khi gieo;
  - dùng thẻ cứu hộ.
- Lần gieo thứ 3 vẫn không ra đôi thì bắt buộc trả 200.000$ rồi đi. Lượt ở Đảo hoang vẫn thu tiền thuê bình thường.

### Thế chấp, nợ, phá sản
- **Thế chấp:** trong lượt của mình, hoặc khi đang nợ, được thế chấp một ô **chưa có nhà** và nhận 50% giá đất. Chuộc lại thì trả 55%.
- **Bán ô:** trong lượt của mình hoặc khi đang nợ, được bán **cả ô (đất + toàn bộ nhà)** cho ngân hàng và nhận **100% giá trị ô** (ô đang thế chấp thì nhận nốt 50% giá đất còn lại). Ô trở thành đất trống, người khác dừng vào thì mua được; ô đang Lễ hội thì mất Lễ hội. Phải bấm xác nhận mới bán. *(ANam chốt: bán là bán cả ô, không bán từng cấp nhà)*
- **Đang nợ thì chọn nhiều ô bán 1 lần** (ANam chốt): đánh dấu các ô muốn bán trong danh sách, nút xác nhận hiện tổng tiền nhận được và chỉ bật khi tiền đang có + tiền bán đủ trả nợ (chưa đủ thì nút ghi "Còn thiếu …"). Bấm xác nhận thì bán hết các ô đã chọn và tự trả nợ. Engine nhận `{ type: 'sell', pos: [..] }`; danh sách có ô trùng hoặc ô không phải của mình thì không bán ô nào.
- **Nợ:** khi phải trả nhiều hơn số tiền đang có, người chơi vào trạng thái **Nợ** và phải thế chấp hoặc bán ô cho tới khi đủ tiền. Nếu không thể đủ thì bấm **Phá sản**.
- **Phá sản:** toàn bộ tiền và đất chuyển cho chủ nợ. Nếu chủ nợ là ngân hàng (hoặc nợ chia cho cả bàn) thì đất trở về trạng thái chưa có chủ.

### Thắng
- **Độc quyền:** thắng ngay khi sở hữu **4 nhóm màu trọn vẹn**, hoặc **trọn một cạnh bàn cờ** (mọi ô đất và bãi biển trên cạnh đó), hoặc **cả 4 bãi biển**.
- **Phá sản hết người khác:** người cuối cùng còn trụ lại thì thắng.
- **Hết giờ:** chủ bàn chọn 30 / 45 (mặc định) / 60 phút hoặc Không giới hạn. Hết giờ thì ai có **tổng tài sản** lớn nhất thắng. Tổng tài sản = tiền mặt + giá đất (ô đang thế chấp tính 50%) + giá nhà và Khách sạn đã xây.

### Người chơi offline
Chủ bàn có nút "Bỏ lượt hộ": tự gieo xúc xắc và đi cho người đó, không mua, không xây, bỏ qua Lễ hội; đang ở lượt bay thì bay về Xuất phát; có thẻ nâng cấp thì nâng ô đầu tiên được. Nếu người đó đang nợ thì tự thế chấp đất trống trước, rồi bán ô; vẫn không đủ thì phá sản.

### Giao diện
- Bàn cờ lưới 9×9 (vòng 32 ô quanh viền), **xoay nghiêng 45°**: Xuất phát ở dưới cùng, Đảo hoang bên trái, Sân bay bên phải. Ô góc có hình riêng; nhà, cờ treo, cờ Lễ hội và quân cờ **dựng đứng** trên ô.
- **Hình kiểu thật, nhiều chi tiết** (ANam chốt 22/12/2026, thay kiểu chibi cũ): không viền đen, ánh sáng từ trên-trái, có bóng đổ và vân vật liệu (ngói, gạch, đá, gỗ, nước). Mọi hình là **ảnh WebP xuất sẵn** trong `typhu/hinh/`, nguồn vẽ là SVG viết bằng code trong `typhu/ve/` (cách sửa hình: mục "Vẽ lại toàn bộ hình ảnh" ở cuối tài liệu). Riêng nhân vật người chơi giữ chibi vì dùng chung mọi game.
- **Bộ nền chọn được** (ANam chọn): chủ phòng chọn ở sảnh chờ, dưới ô "Giới hạn thời gian"; mặc định **Ngẫu nhiên mỗi ván**. Cả bàn thấy cùng một nền (lưu ở `state.theme`). Mỗi nền có 3 hình nối tiếp nhau: cảnh quanh bàn, chân bàn kèm thành gỗ, mặt giữa bàn (`ve/nen.js`):
  - **Biển đảo**: trời có mặt trời, đảo đá vôi, thuyền buồm nâu, thuyền câu; bàn đặt trên đảo cát viền bọt sóng; giữa bàn là phá nước xanh ngọc có san hô, rùa biển, cá, vệt nắng dưới nước.
  - **Phố cổ đêm đèn lồng**: dãy nhà cổ sáng đèn soi bóng xuống sông, đèn lồng nhiều màu, hoa đăng trôi, thuyền có mui; bàn đặt trên bến gỗ có cọc buộc dây thừng, 3 đèn lồng đứng; giữa bàn là mặt sông đêm trong kè đá 2 bậc, có sen, cá koi, hoa đăng.
  - **Ruộng bậc thang**: núi mờ sương, bậc lúa xanh, lúa chín, mạ non và ruộng nước, nhà sàn mái gianh, trâu, cò, người đội nón lá; bàn đặt trên thửa ruộng nước có bờ cỏ; giữa bàn là ruộng vừa cấy in trời mây, có người cấy đội nón lá, đàn vịt.
  - **Tết hoa đào**: sân gạch, hiên nhà mái ngói treo đèn lồng, cành đào, cành mai, chậu đào, chậu quất, dây pháo, bánh chưng, mâm ngũ quả; bàn đặt trên chiếu cói viền đỏ / xanh / vàng có tua; giữa bàn là chiếu hoa viền hồi văn, 4 góc cành đào mai, phong lì xì, khay mứt và chén trà.
  - Ván lưu từ trước khi có bộ nền dùng Biển đảo.
- **Giữa bàn** luôn có mặt trống đồng Đông Sơn chạm nổi (`trong()` trong `ve/nen.js`): sao 14 cánh, vòng tròn đồng tâm, răng lược, người múa đội lông chim xen nhà sàn, 14 chim Lạc; tô theo chất liệu của nền (đá cát dưới nước, vàng trên sông đêm, bờ cỏ trên ruộng, chỉ đỏ trên chiếu). Tên người đang tới lượt và kết quả gieo nằm trên nhãn riêng để không lẫn vào hoa văn.
- **Ô đất**: khối dày có mép đá sáng và thân gỗ (box-shadow xếp lớp), vẽ từ xa đến gần nên ô gần che thành ô xa. Phần trên là tranh, mép gần người xem là **dải tên** tô màu nhóm, chữ trắng (nhóm xanh trời, cam, vàng dùng chữ nâu cho dễ đọc). Ô có chủ thì dải tên thêm dòng tiền thuê, viền ô màu chủ; ô tăng giá viền cam; ô thế chấp có sọc trắng.
- **Tranh ô** (`ve/o.js`): Hà Giang cột cờ Lũng Cú và ruộng bậc thang, Cao Bằng thác Bản Giốc, Lạng Sơn hoa đào, Điện Biên hầm chỉ huy có lá cờ trên nóc, Sơn La đồi chè, Ninh Bình Tràng An, Thanh Hoá Thành nhà Hồ, Nghệ An nhà tranh và đầm sen, Huế Ngọ Môn, Quảng Nam đèn lồng Hội An, Quảng Ngãi tỏi Lý Sơn, Bình Định tháp Chăm, Khánh Hoà cáp treo Nha Trang, Lâm Đồng rừng thông bên hồ, An Giang thốt nốt, Cần Thơ chợ nổi, Quảng Ninh vịnh Hạ Long, Hải Phòng Nhà hát lớn và hoa phượng, Hà Nội Chùa Một Cột, TP.HCM chợ Bến Thành; biển Trà Cổ phi lao, Mỹ Khê cầu Rồng, Mũi Né đồi cát, Phú Quốc hàng dừa. Ô Cơ hội là phong lì xì có dấu hỏi, ô Thuế là tờ khai đóng dấu đỏ. 4 ô góc là mặt đất nhìn từ trên xuống: đường đua, đảo cát, sân gạch, đường băng.
- **Nhà** rộng khoảng 72% ô và lùi vào trong để không che dải tên. **Bãi biển đã có chủ** có khu nghỉ tô màu chủ, nâng cấp theo số bãi người đó đang có (đúng mức tiền thuê bãi): 1 bãi dù và ghế nằm; 2 bãi thêm quầy nước dừa; 3 bãi thêm nhà gỗ mái lá; 4 bãi khu nghỉ có hồ bơi, 2 nhà gỗ, cây dừa.
- **Hình đứng trên ô** (`ve/dung.js`): Đảo hoang cây dừa và chai thư, Lễ hội cổng tam quan, Sân bay máy bay, bãi biển chưa có chủ dù sọc đỏ trắng, ô tăng giá cột cờ đuôi nheo, độc quyền vương miện, Xuất phát tấm biển xanh "⬅ XUẤT PHÁT" chạy dọc cạnh Xuất phát → Hà Giang. Hình có chỗ riêng **phía sau quân cờ**: quân vào ô thì hình đứng yên, không bị đẩy lên. Vương miện và nhãn Lễ hội "🎉×n" nằm trên nóc nhà.
- **Chạm vào một ô** để xem chi tiết: bảng nổi giữa màn hình có tranh lớn, giá, chủ, cấp nhà, tiền thuê, có phải ô tăng giá không; đóng bằng nút ✕, bấm ra ngoài hoặc phím Esc. Lúc đang chọn ô cho Lễ hội / Sân bay / thẻ nâng cấp thì không hiện bảng, để không che nút hành động. Trên lớp nhà không có nhãn tên nổi (ANam bỏ vì che hình).
- **Quân cờ** là nhân vật chibi người chơi đã chọn, áo tô màu của người đó.
- **Thẻ người chơi** ở 4 góc (người thứ 5, 6 xếp tầng hai): nền kem viền vàng, ảnh tròn viền màu người chơi; người đang tới lượt có viền sáng.
- **Rút Cơ hội** có vòng quay 8 múi trong vành vàng gắn đèn.
- Ô đang tổ chức **Lễ hội** có pháo hoa bắn lên liên tục. Ai sở hữu **trọn một nhóm màu** thì các ô nhóm đó viền vàng nhấp nháy, có vương miện, và cả bàn nhận thông báo lúc nhóm vừa trọn.
- **Gieo xúc xắc** (0,8 giây): xúc xắc rơi, lăn rồi nảy; mặt đổi ngẫu nhiên thưa dần, 300ms cuối hiện luôn số thật để mắt kịp đọc (không nháy tới khoảnh khắc cuối). Vẽ lại giữa lúc lăn thì mặt ban đầu cũng ngẫu nhiên, không loé số thật.
- Quân cờ **đi từng ô** (0,25 giây một ô): gieo xúc xắc và thẻ Cơ hội đưa tới ô khác thì đi tiến, thẻ "lùi 3 ô" thì đi lùi; bay từ Sân bay và bị đưa ra Đảo hoang thì nhảy thẳng. Engine ghi dòng thời gian hiệu ứng (`anim`) để mọi máy vẽ giống nhau; nút hành động, thông báo, 2 giây chờ qua lượt và bot đều đợi quân tới nơi.
- Nút **📜 Nhật ký** bấm để xổ xuống: máy tính nằm dưới thẻ góc trái trên (để không che cổng Lễ hội), điện thoại nằm giữa cạnh trên.
- Phía dưới bàn cờ: tiền của mọi người, đồng hồ đếm ngược nếu có giới hạn thời gian, các nút hành động của lượt hiện tại; lúc nợ hiện sẵn danh sách ô của mình để đánh dấu bán (kèm nút thế chấp đất trống).

---

## Thiết kế đợt 4 – phần 2: BANG! (tên cũ: Loạn Đả Viễn Tây)

Mã phòng bắt đầu bằng `W` · 4–8 người · có vai trò bí mật + chức năng (nhân vật) công khai

### Vai trò
| Số người | Cảnh sát trưởng | Phó cảnh sát | Băng cướp | Kẻ phản bội |
|---|---|---|---|---|
| 4 | 1 | 1 | 2 | 0 |
| 5 | 1 | 1 | 2 | 1 |
| 6 | 1 | 1 | 3 | 1 |
| 7 | 1 | 2 | 3 | 1 |
| 8 | 1 | 2 | 3 | 2 |

- Bảng trên là **mặc định**. Ở sảnh chờ cả bàn thấy số lượng từng vai; **chủ phòng bấm +/− để chỉnh** Phó / Băng cướp / Kẻ phản bội (Cảnh sát trưởng luôn đúng 1). Tổng số vai phải bằng số người mới bắt đầu được; có nút "Về mặc định".
- Tối đa 8 người (theo bảng vai). Có 27 chức năng: mỗi người được chia 2 để chọn, Kẻ đa tài lấy thêm 2 từ phần chưa chia.

- **Cảnh sát trưởng** lộ mặt ngay từ đầu và đi trước. Các vai khác được giữ bí mật, kể cả khi đã chết (chỉ lật hết khi ván kết thúc).
- **Máu:** theo chức năng (3 hoặc 4), Cảnh sát trưởng +1. Máu cũng là số lá tối đa được giữ trên tay khi kết thúc lượt.
- **Thắng:**
  - **Phe Luật** (Cảnh sát trưởng và Phó) thắng khi toàn bộ Băng cướp và Kẻ phản bội đã chết.
  - **Băng cướp** thắng khi Cảnh sát trưởng chết, trừ trường hợp Kẻ phản bội là người duy nhất còn sống.
  - **Kẻ phản bội** thắng khi chỉ còn một mình mình sống.
- **Không có thưởng/phạt** khi hạ gục người khác (đã chốt).

### Chức năng (cập nhật theo yêu cầu ANam)
- Đầu ván mỗi người được chia **2 lá chức năng** ngẫu nhiên (không trùng nhau), chọn bí mật giữ 1.
- Khi **cả bàn chọn xong** thì chức năng được công khai, rồi mới chia bài và bắt đầu lượt Cảnh sát trưởng.
- Người chưa chọn mà offline: chủ bàn bấm bỏ qua, máy chọn lá đầu.
- 6 kỹ năng do ANam chọn (đặt tên riêng) + 10 kỹ năng tự thiết kế:

| Chức năng | Máu | Kỹ năng |
|---|---|---|
| Gã gặp thời | 4 | Bốc đầu lượt: lật lá thứ 2 cho cả bàn xem, ra ♥/♦ thì bốc thêm 1 lá |
| Cô nàng hai súng | 4 | Dùng Bắn thay Né và Né thay Bắn |
| Kẻ móc túi | 4 | Lá bốc đầu tiên mỗi lượt được rút ngẫu nhiên từ tay một người tự chọn |
| Ông lang vườn | 4 | Bỏ 2 lá bất kỳ để hồi 1 máu, lúc nào cũng được (máy tự dùng khi sắp gục) |
| Tay súng thép | 4 | Muốn né Bắn của người này phải 2 lần Né (Thùng gỗ tính 1 lần) |
| Kẻ lang thang | 4 | Hết bài trên tay thì bốc ngay 1 lá |
| Tay súng lão luyện | 3 | Bắn không giới hạn số lần mỗi lượt (vẫn phải trong tầm bắn) |
| Kẻ liều mạng | 4 | Trong lượt mình: chịu mất 1 máu để bốc 2 lá, dùng được tới khi còn 1 máu |
| Thợ rèn súng | 4 | Tầm bắn +1 (cộng với súng) |
| Bác sĩ làng | 4 | Khi người khác hồi máu: bỏ 1 lá để hồi 1 máu theo (trong 3 giây) |
| Người có Trái tim | 4 | Sắp mất máu vì Bắn / Bắn loạt: lật 1 lá, ra ♥ thì không mất máu (không áp dụng Thuốc nổ, Đấu tay đôi, Phục kích) |
| Cao bồi nhanh tay | 4 | Bị người khác Phá/Cướp thì được bắn trả ngay 1 phát miễn phí vào người đó |
| Thám tử | 4 | Bốc đầu lượt: xem 3 lá trên cùng, giữ 2 lá, trả 1 lá về đầu chồng bài |
| Phu xe ngựa | 4 | Tiếp tế và Tiếp tế lớn bốc thêm 1 lá |
| Thầy bói | 4 | Lật bài kiểm tra Nhà tù, Thuốc nổ, Đầu độc: lật 2 lá, chọn lá có lợi (máy tự chọn; cả bàn thấy cả 2 lá) |
| Gã khổng lồ | 9 | Không dùng được lá Né (Thùng gỗ vẫn được); trên tay giữ tối đa 5 lá |
| Kẻ nhặt rác | 4 | Người khác phải bỏ bài thừa cuối lượt thì mình nhặt hết số bài đó về tay |
| Kẻ nhặt đồ cúng | 4 | Có người gục thì lấy hết bài trên tay người đó về tay mình |
| Kẻ lẩn khuất | 4 | Người khác nhìn mình xa thêm 1 (cộng dồn với Ngựa) |
| Mắt diều hâu | 4 | Mình nhìn người khác gần lại 1 (cộng dồn với Ống nhòm) |
| Tay buôn bài | 4 | Mỗi lượt 1 lần: đưa 1 lá trên tay cho một người bất kỳ, rút ngẫu nhiên 2 lá trên tay người đó |
| Gã tích trữ | 4 | Trên tay giữ tối đa 10 lá, không phụ thuộc máu |
| Kẻ lì đòn *(thêm sau)* | 4 | Mỗi lần mất máu mà còn sống: bốc 1 lá cho mỗi máu vừa mất (kể cả Thuốc nổ, Đầu độc; không tính tự chịu mất máu của Kẻ liều mạng) |
| Kẻ trả đũa *(thêm sau)* | 3 | Mất máu vì đòn của ai thì rút ngẫu nhiên 1 lá trên tay người đó (tự thách đấu rồi thua thì không tính) |
| Kẻ nấp giỏi *(thêm sau)* | 4 | Như luôn có sẵn 1 Thùng gỗ; có thêm Thùng gỗ thật thì được lật 2 lần |
| Kẻ bới bài *(thêm sau)* | 4 | Bốc đầu lượt: lá đầu tiên được lấy lá trên cùng chồng bài bỏ thay vì bốc |
| Kẻ đa tài | theo chức năng nhiều máu nhất | Chọn xong được thêm 2 chức năng ngẫu nhiên chưa chia cho ai (có 3 chức năng) |

### Lượt chơi
1. **Đầu lượt:**
   - Nếu trước mặt đang có Thuốc nổ thì lật bài kiểm tra trước.
   - Sau đó, nếu đang bị Nhà tù thì lật bài kiểm tra tiếp.
2. **Bốc 2 lá.**
3. **Đánh bài** tùy ý. Mỗi lượt **chỉ được đánh 1 lá Bắn**, trừ khi đang cầm Súng liên thanh.
4. **Kết thúc lượt:** bỏ bớt bài cho tới khi số lá trên tay không vượt quá số máu đang có.

**Lật bài kiểm tra:** máy lật lá trên cùng của chồng bài, xem chất (♥ ♦ ♣ ♠). Mỗi lá bài có sẵn một chất. *(em tự quyết)*

### Khoảng cách
- Mọi người ngồi thành vòng tròn theo thứ tự trong phòng. Khoảng cách giữa hai người là số ghế ít nhất giữa họ, chỉ tính người còn sống.
- **Tầm bắn** mặc định là 1. Trang bị súng sẽ thay tầm bắn.
- **Ngựa** (trang bị): người khác nhìn mình xa thêm 1.
- **Ống nhòm** (trang bị): mình nhìn người khác gần lại 1.

### Bộ bài (166 lá; mỗi loại 3 lá, loại trùng tác dụng với lá có sẵn 2 lá; tên gọi: em tự quyết)
Mỗi lá có chất (♥♦♣♠) và số (A–K), hiện ở góc lá.
Viền nâu = lá đánh ngay, chỉ trong lượt mình (trừ **Né**, **Lách người**, **Băng bó** dùng được ngoài lượt).
Viền xanh dương = trang bị, đặt ra trước mặt rồi mới có tác dụng.

**Lá dùng ngay (viền nâu):**
| Lá | Số lượng | Tác dụng |
|---|---|---|
| Bắn | 22 | Bắn 1 người trong tầm. Người đó phải đánh **Né**, nếu không thì mất 1 máu. |
| Né | 12 | Chỉ đánh khi bị Bắn hoặc bị Bắn loạt. |
| Băng bó | 6 | Hồi 1 máu, **dùng bất kỳ lúc nào** (cả lượt người khác). |
| Rượu mừng | 3 | Trong lượt mình, chọn: mọi người còn sống hồi 1 máu, **hoặc** riêng mình hồi 1 máu. |
| Cướp | 4 | Lấy 1 lá của người ở khoảng cách 1: hoặc 1 lá ngẫu nhiên trên tay, hoặc 1 trang bị tự chọn. |
| Phá | 4 | Bỏ 1 lá của bất kỳ ai: hoặc 1 lá ngẫu nhiên trên tay, hoặc 1 trang bị tự chọn. |
| Đấu tay đôi | 3 | Thách 1 người bất kỳ. Hai bên lần lượt đánh Bắn, người đối thủ đánh trước. Ai không đánh được thì mất 1 máu. |
| Bắn loạt | 3 | Mọi người khác phải đánh Né, nếu không thì mất 1 máu. |
| Phục kích | 3 | Mọi người khác phải đánh Bắn, nếu không thì mất 1 máu. |
| Tiếp tế | 3 | Bốc thêm 2 lá. |
| Tiếp tế lớn | 3 | Bốc thêm 3 lá. |
| Chợ phiên | 3 | Lật số lá bằng số người còn sống. Lần lượt từ người đánh, mỗi người lấy 1 lá; người cuối nhận lá còn lại. |
| Đấm | 3 | Đánh 1 người ở khoảng cách 1: Né hoặc mất 1 máu. Không tính vào giới hạn Bắn. |
| Lách người | 3 | Dùng như Né, rồi bốc thêm 1 lá. |
| Rượu mạnh | 3 | Bỏ kèm 1 lá trên tay: 1 người tự chọn (kể cả mình) hồi 1 máu. |
| Ẩu đả | 3 | Bỏ kèm 1 lá trên tay: mỗi người khác mất ngẫu nhiên 1 lá trên tay. |
| Bắn tỉa | 3 | Bỏ kèm 1 lá trên tay: bắn 1 người ở bất kỳ khoảng cách nào (Né hoặc mất 1 máu). Không tính giới hạn Bắn. |
| Tay dài | 3 | Bỏ kèm 1 lá trên tay: lấy 1 lá của bất kỳ ai (trên tay hoặc trang bị), không kể khoảng cách. |
| Rượu nồng | 3 | Bỏ kèm 1 lá trên tay: mình hồi 2 máu. |

**Trang bị (viền xanh dương; mỗi loại chỉ đặt được 1 lá; có súng mới thì súng cũ bị bỏ):**
| Lá | Số lượng | Tác dụng |
|---|---|---|
| Súng ngắn / Súng trường / Súng săn / Súng xa | 3 mỗi loại | Tầm bắn lần lượt 2 / 3 / 4 / 5 |
| Súng liên thanh | 3 | Tầm bắn 1, mỗi lượt đánh Bắn không giới hạn |
| Ngựa | 3 | Người khác nhìn mình xa thêm 1 |
| Ống nhòm | 3 | Mình nhìn người khác gần lại 1 |
| Thùng gỗ | 3 | Khi bị Bắn, lật bài: ra ♥ thì coi như đã Né |
| Treo thưởng | 3 | Đặt trước mặt 1 người khác. Ai đánh lá nhắm vào riêng người đó (Bắn, Đấm, Phá, Cướp, Đấu tay đôi…) thì được bốc 1 lá; lá đánh cả bàn không tính. Lá nằm đó tới khi bị Phá/Cướp. |
| Đầu độc | 3 | Đặt trước mặt 1 người khác. Đầu lượt người đó lật bài: ra ♠ thì mất 1 máu. Lá nằm đó tới khi bị Phá/Cướp. |
| Nhà tù | 3 | Đặt lên 1 người khác (trừ Cảnh sát trưởng). Đầu lượt người đó lật bài: ra ♥ thì thoát, ngược lại thì **mất lượt**. Lật xong thì bỏ lá Nhà tù. |
| Kính viễn vọng | 2 | Như Ống nhòm (cùng loại, không đặt cả hai). |
| Chỗ nấp | 2 | Như Ngựa (cùng loại, không đặt cả hai). |
| Thuốc nổ | 3 | Đặt trước mặt mình. Đầu lượt của người đang giữ, lật bài: ra **♠ từ 2 đến 9** thì **nổ, mất 3 máu**; ngược lại thì chuyền sang người kế tiếp. |

**Trang bị dùng 1 lần (viền xanh dương; đặt ra rồi dùng được ngay, bỏ đi để kích hoạt; người khác Cướp/Phá được):**
| Lá | Số lượng | Tác dụng |
|---|---|---|
| Súng giấu | 3 | Bắn 1 người ở khoảng cách 1 (Né hoặc mất 1 máu), rồi bốc 1 lá. Không tính giới hạn Bắn. |
| Bình nước | 3 | Hồi 1 máu (trong lượt mình). |
| Mũ rộng vành | 3 | Khi bị Bắn / Bắn loạt / Đấm: bỏ đi để né 1 phát. |
| Xe thồ | 3 | Lấy 1 lá của bất kỳ ai, không kể khoảng cách. |
| Dao găm | 3 | Đánh 1 người trong tầm súng (Né hoặc mất 1 máu). Không tính giới hạn Bắn. |
| Súng ổ quay | 2 | Như Dao găm: bắn 1 người trong tầm súng. |
| Mũ cao / Tấm thép | 2 / 2 | Như Mũ rộng vành: bị bắn thì bỏ đi để né 1 phát. |
| Bùa hộ mệnh | 3 | Bị bắn thì bỏ đi để né 1 phát, rồi bốc 1 lá. |
| Súng săn bò | 3 | Bắn 1 người ở bất kỳ khoảng cách nào. Không tính giới hạn Bắn. |
| Đại bác | 3 | Bắn loạt: mọi người khác phải Né hoặc mất 1 máu. |
| Vũ công | 3 | Phá 1 lá của bất kỳ ai (trên tay hoặc trang bị). |
| Ngựa trạm | 3 | Bốc 3 lá. |

### Phản ứng (khi bị Bắn, Bắn loạt, Phục kích, Đấu tay đôi)
- Máy chờ người bị nhắm bấm "Né", "Bắn" (khi Phục kích hoặc Đấu tay đôi) hoặc "Chịu".
- Nhiều người cùng bị nhắm thì máy hỏi lần lượt theo thứ tự ghế.
- Người bị nhắm mà offline thì chủ bàn bấm "Bỏ qua", tính là người đó chịu mất máu.

### Hết máu
- Máu về 0 mà trên tay còn **Băng bó** thì máy tự dùng để sống lại với 1 máu. Không áp dụng khi chỉ còn 2 người sống. *(em tự quyết)*
- Chết thì **không lật vai** (vai chỉ lộ khi ván kết thúc); toàn bộ bài trên tay và trang bị bị bỏ đi.

### Giao diện
- **Thẻ vai:** mặc định che, bấm mới hiện (như Ma Sói). Riêng Cảnh sát trưởng hiện công khai.
- **Danh sách người chơi** theo vòng ghế, mỗi người có: máu (❤️), số lá trên tay, trang bị đang đặt, và khoảng cách tính từ mình.
- **Bài trên tay:** chạm 1 lá → nếu lá đó cần chọn người thì chạm tiếp vào người. Ô người chơi nào đang ngoài tầm bắn thì bị làm mờ.
- **Khung phản ứng** hiện nổi lên khi mình đang bị nhắm.

---

## Thiết kế đợt 5: Cờ vua

Mã phòng bắt đầu bằng `V`, thư mục `covua/`. Khung giống Cờ tướng: 2 người đánh, những người còn lại xem, phòng tối đa 10 người, mỗi ván hai bên đổi màu, Trắng đi trước. Người xem thấy quân Trắng ở dưới.

**Hàng chờ (ANam chốt, thay cách "2 người online đầu tiên là người đánh"):** vào phòng là người xem; chủ phòng tạo phòng thì ngồi sẵn. Còn ghế và chưa vào ván thì bấm **Vào chơi**; đủ ghế thì bấm **Xếp hàng** (bấm lại để bỏ). Người đang ngồi bấm **Rời ghế** được khi không trong ván. Ghế trống thì người đầu hàng chờ tự vào. Hết ván, người thua nhường ghế cho người đầu hàng chờ, người thắng ngồi lại; hoà hoặc hàng chờ trống thì cả hai ngồi lại. Người mới ngồi cầm Trắng; cặp ngồi lại thì mỗi ván đổi màu như cũ. Bot chủ phòng thêm vào tự xếp hàng / vào ghế trống. Rớt mạng giữa ván vẫn giữ ghế. Code: tuỳ chọn `queue` của `runTable` (`shared/table.js`), máy khách gửi `{ t: 'seat', op: 'sit' | 'line' | 'leave' }`. Cờ tướng chưa bật.

**Hình quân (ANam chốt 24/12/2026, thay quân vẽ SVG):** 12 quân dựng 3D bằng Blender, xuất sẵn ra ảnh WebP 192×192 nền trong ở `covua/hinh/` (tổng khoảng 84KB, tải trước từ phòng chờ). Bàn chơi, trang Học thế cờ và nút phong cấp dùng chung `pieceSvg` trong `board.js`.
- **Để đọc được ở ô 39px trên điện thoại** *(em tự quyết)*: dáng mập hơn quân thật 20%, viền tối mảnh, quân trắng màu ngà cho khác ô gỗ sáng, vương miện Hậu xoè 5 gai cho khác Vua.
- **Sửa hình:** sửa `covua/ve/quan.py`, chạy `blender -b --factory-startup --python-exit-code 1 -P covua/ve/quan.py` (thêm `-- wQ bQ` để chỉ xuất Hậu, `-- w` là cả bên trắng), rồi tăng `?v=` trong `covua/board.js`. Cần Blender 5.3 (Windows không tự thêm vào PATH, gọi bằng `"C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"`); card NVIDIA thì nhanh, không có thì tự chạy bằng CPU.
- **Giấy phép:** riêng `quan.py` theo GPL-3.0-or-later vì gọi API của Blender. Ảnh xuất ra thì không bị ràng buộc.

**Bàn cờ (ANam chốt):** bàn vân gỗ (gradient + `feTurbulence`), khung gỗ sẫm, toạ độ a–h / 1–8 nằm trên khung; ô nước vừa đi tô vàng đậm hơn cho nổi trên nền gỗ. Không dùng bộ quân ngoài nên không vướng license. 3D để sau.

**ANam đã chốt:** không có đồng hồ; có Xin đi lại, Xin hoà, Đầu hàng; phong cấp có bảng chọn 4 quân; có bot đơn giản.

- **Luật:** cờ vua chuẩn, gồm nhập thành (vua không đang bị chiếu, không đi qua hoặc tới ô bị khống chế; mất quyền khi vua hoặc xe đó đã đi, hoặc xe bị ăn ở góc), bắt tốt qua đường (chỉ ngay nước sau), phong cấp thành Hậu, Xe, Tượng hoặc Mã.
- **Kết thúc:**
  - Chiếu hết: bên bị chiếu hết thua. Đầu hàng: đối thủ thắng.
  - Hoà tự động: hết nước đi mà không bị chiếu; thiếu quân (chỉ còn vua, vua + 1 mã hoặc 1 tượng, hoặc chỉ còn tượng đi cùng màu ô); thế cờ lặp lại 3 lần; 50 nước liền không ăn quân, không đi tốt.
  - Hoà thoả thuận: một bên xin, bên kia đồng ý.
  - Ván hoà lưu là `winner: []`: `shared/table.js` vẫn coi là hết ván, và không cộng điểm cho ai. *(em tự quyết)*
- **Xin đi lại / Xin hoà:** Xin đi lại giống Cờ tướng. Xin hoà gửi được bất cứ lúc nào. Mỗi lúc chỉ có một lời xin, và chưa trả lời thì chưa ai đi tiếp được.
- **Bot** (`covua/bot.js`): xem mục "Bot cờ vua, cờ tướng 3 mức" bên dưới; phong cấp luôn lên Hậu. Luôn cho đi lại, luôn từ chối hoà. *(em tự quyết phần trả lời lời xin, ANam chốt giữ)*

**Bot cờ vua, cờ tướng 3 mức (ANam chốt, đợt 1 của "thế cờ cho bot"):** phòng chờ có 3 nút **🤖 Thêm bot Dễ / Vừa / Khó**, tên bot ghi kèm mức. Bot đi theo **sổ khai cuộc** khi thế cờ còn trong sổ (mỗi ván chọn ngẫu nhiên một nhánh; cờ vua: Ý, Tây Ban Nha, Scotch, Sicilian, Pháp, Caro-Kann, Gambit Hậu chấp nhận / từ chối, Ấn Độ của Vua, Anh; cờ tướng: Pháo đầu đối Bình phong mã / Thuận pháo / Nghịch pháo, Phi tượng, Tiến tốt, Khởi mã). Hết sổ thì tìm nước (`shared/search.js`): negamax cắt tỉa alpha-beta, đào sâu dần tới khi hết giờ, tìm tiếp nước ăn quân ở lá; chấm điểm theo giá quân + vị trí (quân giữa bàn, tốt qua sông, vua trú ẩn…). **Dễ:** nhìn 1 nước, không theo sổ, 20% đi ngẫu nhiên, chọn ngẫu nhiên trong các nước kém nước tốt nhất ≤ 1,5 tốt. **Vừa:** nghĩ 1 giây, chọn ngẫu nhiên trong các nước gần tốt nhất. **Khó:** nghĩ 2 giây, nước tốt nhất (ANam hỏi mức tối ưu; em đề xuất 0,3 / 1 / 2 giây vì người chơi chờ quá 2–3 giây thấy sốt ruột). Bot nghĩ trong **Web Worker** (`shared/botworker.js`, `<game>/ai-worker.js`) để máy chủ bàn không đứng hình; không tạo được Worker thì nghĩ ngay trên trang. Trong lúc bot nghĩ mà ván đổi (đầu hàng, xin đi lại, huỷ ván) thì bỏ nước đó. *(em tự quyết:)* trong cây tìm nước bỏ qua nhập thành (chỉ xét ở nước gốc), luật lặp thế / 50 nước, luật cấm đuổi dai của cờ tướng. Chơi với máy dùng phòng + bot như hiện nay (ANam chốt).

**Học thế cờ (ANam chốt, đợt 2):** ở màn chọn phòng của Cờ vua / Cờ tướng có thẻ **📚 Học thế cờ** (`runTable({ lobbyExtra })` → `chooseRoom` trong `shared/lobby.js`), mở trang `hoc.html` của game: chơi một mình với máy, không cần phòng. Phần chung `shared/learn.js` (giao diện) + `shared/mate.js` (kiểm "chiếu bí trong n nước"); mỗi game có `lessons.js` (bài + giải thích, phần thuần logic để test), `hoc.js`, và `board.js` / `board.css` (vẽ bàn, tách từ `main.js` / `index.html` để bàn chơi và trang học dùng chung).
- **Giải thế cờ:** bài chia cấp (Chiếu hết / Sát cục 1 nước, 2 nước); giải được 2/3 số bài cấp trước thì mở cấp sau *(em tự quyết tỉ lệ 2/3)*; bài đã giải lưu trên máy (`bg.hoc.<game>`). Đi sai: báo "chưa đúng", cho thử lại. **Gợi ý** tô xanh ô quân cần đi; **Xem lời giải** tự đi hết lời giải (không tính là đã giải). Nước khác lời giải mà vẫn chiếu bí kịp số nước cũng tính đúng; máy đỡ theo lời giải, ra khỏi lời giải thì đỡ bằng nước hợp lệ bất kỳ. Bài tự soạn từ các đòn kinh điển (cờ vua 11 bài: hàng cuối, mã ngạt thở, Scholar, Fool's mate, Ả Rập, phong cấp…; cờ tướng 9 bài: song xe, pháo trùng, mã ngọa tào, mã hậu pháo…), test `tests/covua-lessons.test.js`, `tests/cotuong-lessons.test.js` kiểm lời giải đúng luật, đúng số nước, không có cách nhanh hơn, máy đỡ kiểu nào cũng không thoát. *(em tự quyết: chưa lấy kho bài Lichess vì phải tải file rất lớn (hàng triệu bài); bài cờ tướng mới có 9, ít hơn mức 20–30 đã đề xuất.)*
- **Học khai cuộc:** chọn khai cuộc (cùng sổ với bot) và màu quân; máy đi bên kia theo sổ, mỗi nước (của mình và của máy) kèm 1 câu giải thích tiếng Việt (cờ tướng gọi theo kiểu "Pháo 2 bình 5"). Đi lệch sổ: báo, tô ô quân cần đi, không đi. Hết sổ: đánh tiếp với bot Vừa tới hết ván.
- **Giao diện:** bàn 8×8 vẽ SVG, có toạ độ a–h, 1–8. Quân là hình SVG tự vẽ, không dùng ký tự ♔♟ vì iPhone hiện ♟ thành emoji. Đánh dấu nước vừa đi, ô vua đang bị chiếu, chấm các ô đi được. Đi tốt tới hàng cuối thì hiện hàng nút chọn quân phong cấp.

## Thiết kế đợt 6: Tiến Lên miền Bắc, Phỏm, Tấn, Sâm Lốc

Bốn game bài dân gian, mỗi game một thư mục theo khung Tiến Lên miền Nam (`engine.js` thuần logic, `main.js` dùng `runTable` + giao diện bàn tròn khít màn hình, `bot.js`, `index.html`). Bài trên tay cầm thành vòng cung, chạm lá để chọn (lá rút lên), bấm nút mới đánh; nút đánh chỉ bật khi hợp luật, kèm một dòng lý do khi chưa hợp. Engine ghi `logs` (12 dòng, viết bằng id). Trang chủ có thêm 4 thẻ.

**Kéo thả xếp bài (ANam chốt):** ở 5 game bài tây (Tiến Lên miền Nam, Tiến Lên miền Bắc, Phỏm, Tấn, Sâm Lốc) người chơi giữ một lá và kéo ngang để đổi chỗ trên tay; chạm rồi thả tại chỗ vẫn là chọn lá. Code ở `shared/handsort.js` (file mới, các game import trực tiếp). *(em tự quyết:)* thứ tự chỉ lưu trên máy người chơi, không gửi lên chủ bàn, mất khi tải lại trang; lá mới về (bốc, ăn, bốc bài trên bàn) nằm cuối; kéo quá 8px mới tính là kéo. **Hiệu ứng khi kéo** (ANam yêu cầu thêm): lá được nhấc lên thành lá bay đi theo tay (to hơn, nghiêng nhẹ, viền cam, có bóng; điện thoại rung nhẹ khi nhấc); chỗ lá sẽ rơi xuống trên tay hiện lá mờ; các lá khác trượt nhường chỗ; thả tay thì lá bay trượt về đúng chỗ rồi biến mất. Sắc Bài, Bom Xịt không có.

**Hết ván ở lại bàn, lộ bài mọi người (ANam chốt):** 7 game bài (Tiến Lên miền Nam, miền Bắc, Sâm Lốc, Phỏm, Tấn, Sắc Bài, Bom Xịt) truyền `reveal(v, nameOf)` cho `runTable`. **Các game còn lại (ANam chốt sau):** cờ, cá ngựa, Tỷ Phú, Loạn Đả, Ma Sói hết ván cũng ở lại bàn, khung Kết quả thay chỗ dòng trạng thái và nút; không cần truyền `reveal`. Tỷ Phú chờ quân đi tới nơi mới hiện khung. Game có hàng chờ thì hiện thêm khung Vào chơi / Xếp hàng ở dưới. Hết ván, bàn giữ nguyên, chỗ bài trên tay thay bằng khung Kết quả (`api.endPanel` do `shared/table.js` dựng): ai thắng + lý do, nút **Chơi tiếp** (chủ bàn, bắt đầu ván mới ngay trên bàn) / chữ "Chờ chủ bàn chơi tiếp…" (người khác) và nút **Phòng chờ** (chỉ máy đó chuyển sang phòng chờ để thêm bot, mời người; ván mới bắt đầu thì tự về bàn), bài còn lại của từng người (lá thu nhỏ, `shared/endview.js` — file mới), các dòng ghi chú cũ (thối heo, xếp hạng, đền…), bảng số ván thắng. Phỏm: mỗi người hiện từng phỏm có viền xanh rồi tới rác; người ù hiện các phỏm ù. Engine thêm `left` (bài mọi người) vào view **chỉ khi đã có người thắng**. *(em tự quyết:)* máy còn `shared/table.js` cũ trong cache thì hết ván về phòng chờ như trước, không lỗi (đã thử).

**Chồng bài giữa bàn + hiệu ứng chia / bốc bài (ANam chốt):** cả 7 game bài (Tiến Lên miền Nam, miền Bắc, Sâm Lốc, Phỏm, Tấn, Sắc Bài, Bom Xịt). Code ở `shared/deal.js` (file mới, tự gắn CSS). Phỏm, Tấn, Sắc Bài, Bom Xịt: giữa bàn vẽ chồng lá úp, càng ít lá càng mỏng (tối đa 5 lớp), số lá ghi trên mặt, hết bài thì khung nét đứt; Tấn có lá chủ nằm ngang ló ra dưới chồng. Đầu ván, lá úp bay từ chồng bài (hoặc giữa bàn với Tiến Lên / Sâm Lốc) tới từng ghế lần lượt theo vòng, cả bàn ~1,5 giây; mỗi lần ai bốc, lá úp bay từ chồng tới ghế người đó (mình thì bay vào bài trên tay), ~0,4 giây. *(em tự quyết:)* so số lá mỗi người giữa 2 lần vẽ để biết ai được thêm lá; lá không lấy từ chồng (Tấn bốc bài trên bàn) thì bay từ giữa bàn; nhận ra ván mới khi nhật ký bắt đầu lại; tab đang ẩn hoặc máy bật "giảm chuyển động" thì bỏ qua hiệu ứng; bài trên tay vẫn hiện ngay, hiệu ứng chỉ để nhìn, không làm chậm lượt chơi hay bot.

**Nút xếp bài (ANam chốt):** ở 5 game bài tây có nút nhỏ "⇅ Xếp theo …" cạnh dòng trạng thái, bấm lần lượt đổi kiểu: theo số (nhỏ → lớn, cùng số thì theo chất) → theo chất (♠ ♣ ♦ ♥, trong mỗi chất nhỏ → lớn) → theo bộ (bộ trước, lá rác sau). Theo bộ: Tiến Lên, Sâm Lốc gom đôi / sám / tứ quý trước, rồi sảnh dài nhất trong các lá còn lại (kiểm tra bằng `classify` của engine, nên miền Bắc chỉ gom sảnh đồng chất); Phỏm gom phỏm theo cách ít điểm rác nhất (`arrange` của engine, giữ lá đã ăn). **Phỏm (ANam chốt thêm):** nút Xếp bấm lần đầu là "theo phỏm" luôn (thứ tự phỏm → số → chất); lá đang nằm trong phỏm (theo cách xếp ít điểm rác nhất) có viền xanh; khi mỗi phỏm nằm liền một cụm thì hở ra một khoảng giữa các phỏm và giữa phỏm với phần rác (xếp theo số thì phỏm rải rác nên không hở). Tấn không đánh theo bộ nên chỉ có 2 kiểu, và khi xếp theo chất thì chất chủ nằm cuối. Xếp xong vẫn kéo thả từng lá được. *(em tự quyết:)* Sâm Lốc chưa gom sảnh có A-2 ở đầu (A-2-3); các game import nút kiểu namespace (`import * as handsort`) để máy còn `shared/handsort.js` bản cũ trong cache chỉ không thấy nút, không bị trắng trang.

**Dòng trạng thái khi tới lượt (ANam chốt):** Tiến Lên miền Nam, miền Bắc, Sâm Lốc ghi rõ "Lượt bạn · bạn đi trước" hoặc "Lượt bạn · chặn đôi 3♠ 3♣" (`shared/turntext.js`, file mới), vì "Tới lượt bạn!" làm người chơi tưởng mình đi trước khi trên bàn đang có bộ của người khác. **Miền Nam báo lý do + khoá nút Đánh như miền Bắc:** bộ đang chọn không đánh được thì hiện lý do dưới tay bài ("Bộ bài không hợp lệ.", "Lượt đầu phải có lá 3♠.", "Không chặn được bộ trên bàn.") và nút Đánh bị khoá; cùng hàm kiểm tra dùng cho gợi ý chọn bài.

**Gợi ý chọn bài (ANam chốt):** ở Tiến Lên miền Nam, Tiến Lên miền Bắc, Sâm Lốc, lần chạm đầu tiên (chưa chọn lá nào) máy tự rút cả bộ: đi trước thì rút bộ cùng số lớn nhất có lá đó mà đánh được (cả nhóm, hoặc đôi cùng màu ở miền Bắc), không có thì rút sảnh dài nhất có lá đó (ANam chốt thêm; muốn đánh sảnh có lá đang có đôi thì chạm một lá lẻ trong sảnh; miền Bắc chỉ sảnh đồng chất, Sâm Lốc có cả A-2-3); đang chặn thì rút bộ nhỏ nhất có lá vừa chạm mà chặn được, cùng số lá với bộ trên bàn trước, không có mới tới bộ chặt (tứ quý, đôi thông). Không có bộ hợp lệ thì chỉ chọn lá đó. Sau lần chạm đầu, chạm từng lá như cũ để tự sửa. Code ở `shared/suggest.js` (file mới), kiểm tra hợp lệ bằng đúng hàm của engine từng game. Phỏm, Tấn mỗi lần đánh 1 lá nên không có. Test: `tests/tienlenbac.test.js`, `tests/phom.test.js`, `tests/tan.test.js`, `tests/samloc.test.js` (luật chính + 200–300 ván toàn bot có seed: mọi hành động bot hợp lệ, ván luôn kết thúc).

### 1. 🎴 Tiến Lên miền Bắc (2–4 người), mã phòng `K`, thư mục `tienlenbac/`

**ANam đã chốt:**
- Rác chặn bằng lá **cùng chất** lớn hơn; heo đè được mọi rác (heo đè heo theo chất).
- **Đôi phải cùng màu** (ANam chốt, sửa lại): 2 lá đỏ hoặc 2 lá đen; 1 đỏ 1 đen không phải đôi (kể cả đôi heo). Đôi chặn bằng đôi lớn hơn cùng màu (đỏ–đỏ, đen–đen). Đôi heo đè mọi đôi. *(em tự quyết: đôi heo được miễn cùng màu với đôi trên bàn như heo lẻ)*
- **Sám chặn bằng sám lớn hơn cùng bộ chất** (ANam chốt, sửa lại): vd 5♠ 5♣ 5♦ chỉ chặn được bằng X♠ X♣ X♦ lớn hơn. *(em tự quyết: sám heo đè mọi sám, như đôi heo)*
- Sảnh phải **đồng chất**, từ 3 lá, không có heo; chặn bằng sảnh cùng chất, cùng số lá, lớn hơn.
- Không có đôi thông. Chỉ **tứ quý** chặt heo, đôi heo, và tứ quý nhỏ hơn.
- **Không được về bằng heo** (bộ đánh cuối có heo). Không có tới trắng. Ai hết bài trước về Nhất (xem "Chơi tiếp xếp hạng" bên dưới).

**Em tự quyết:**
- Ván đầu: người có lá nhỏ nhất đi trước và phải đánh lá đó (như miền Nam); ván sau người thắng đi trước.
- **Chơi tiếp xếp hạng + cháy (ANam chốt):** ai hết bài trước về Nhất (được cộng 1 ván thắng), cả bàn đánh tiếp để xếp Nhì, Ba…; người cuối còn bài xếp sau cùng. Lúc người đầu tiên về, ai chưa đánh được lá nào thì **cháy**: úp bài, về bét, thôi chơi. Thối 2 và cháy đều xếp bét. Khung Kết quả xếp theo hạng kèm bài còn lại. *(em tự quyết: người đã về mà cả bàn bỏ lượt thì người kế tiếp còn chơi mở vòng mới; bảng điểm chỉ cộng cho người Nhất)*
- **Thối 2 (ANam chốt, thay luật "nhường đi trước" cũ):** đánh xong mà trên tay chỉ còn heo (một hay nhiều lá 2) thì không bao giờ về được, máy báo ngay "thối 2", người đó về bét và thôi chơi (mọi lượt bỏ qua, ghế mờ đi). *(em tự quyết:)* ván tiếp tục với những người còn lại; người thối đánh lá cuối thường mà cả bàn bỏ thì người kế tiếp còn chơi mở vòng mới; chỉ còn 1 người chưa thối thì người đó thắng luôn.
- Kết quả ghi ai thối heo.
- **Bot:** liệt kê mọi bộ lấy được, giữ bộ hợp luật; đi trước thì xả lá nhỏ nhất kèm bộ dài nhất của nó; chặn thì bộ nhỏ nhất, tứ quý để sau cùng.

### 2. 🀄 Phỏm / Tá lả (2–4 người), mã phòng `F`, thư mục `phom/`

**ANam đã chốt:**
- Mỗi người 9 lá, người đi trước 10 lá (đánh luôn). Mỗi lượt: **ăn** lá người trước vừa đánh (nếu ghép thành phỏm) hoặc **bốc** 1 lá, rồi đánh 1 lá.
- Phỏm: 3+ lá cùng số, hoặc 3+ lá liên tiếp cùng chất; A nhỏ nhất (không có Q-K-A).
- Sau 4 vòng đánh thì hạ phỏm, gửi lá vào phỏm người khác, đếm điểm lá rác (A = 1 … K = 13): ít điểm nhất thắng. Không có phỏm là **Móm** (xếp cuối).
- **Ù:** cả 9 lá đều nằm trong phỏm thì thắng ngay. **Ù khan** (chia ra không có cạ nào) thắng ngay.
- **Đền** chỉ là dòng ghi chú trong kết quả (trang chỉ đếm số ván thắng).
- **Bài trên bàn:** lá đánh ra nằm ngay ở chỗ người kế tiếp, giữ đó tới hết ván (không còn hiện giữa bàn). Người đó ăn thì lá ăn nằm ngửa tại chỗ, 2 lá phỏm úp lên trên; chỉ là hiển thị, các lá úp vẫn trên tay và vẫn đổi phỏm được. Hạ bài thì mọi phỏm lật ngửa tại chỗ (kể cả lá được gửi). Luôn vẽ 2 lá úp dù phỏm dài hơn, để không lộ bài.

**Em tự quyết:**
- Lá đã ăn (viền vàng) không được đánh, phải nằm trong phỏm, 2 lá ăn không chung 1 phỏm; đánh lá nào làm vỡ phỏm chứa lá ăn thì bị từ chối. Ăn thì lá đó rời khỏi hàng bài đã đánh của người kia. Không làm luật chuyển bài.
- **Tự hạ:** lá đánh thứ 4 xong, máy tự hạ phỏm theo cách ít điểm rác nhất, rồi tự gửi lá rác vào phỏm của những người hạ trước (Móm thì không gửi). Người chơi không phải xếp phỏm bằng tay.
- **Tự ù:** bốc / ăn xong mà bỏ 1 lá (không phải lá ăn) thì phần còn lại thành phỏm hết → ù ngay. Người đi trước có 10 lá như thế cũng ù ngay.
- Cạ = 2 lá cùng số, hoặc cùng chất cách nhau 1–2 số.
- Đền: người ù đã ăn từ 3 lá trở lên thì người bị ăn lá thứ 3 đền.
- Bằng điểm thì ai hạ trước xếp trên. Ai cũng Móm thì vẫn xếp theo điểm.
- Ván đầu chọn ngẫu nhiên người đi trước, ván sau người thắng đi trước. 4 người: nọc còn 15 lá, vừa đủ 15 lần bốc.
- **Bot:** ăn được thì ăn, không thì bốc; đánh lá làm bài còn lại ít điểm rác nhất.

### 3. 🛡️ Tấn (2–6 người), mã phòng `D`, thư mục `tan/`

**ANam mô tả và chốt:**
- Bộ 52 lá (2 nhỏ nhất, A to nhất), mỗi người 8 lá. Lá cuối chồng bài lật ngửa làm **chất chủ**; ai cầm lá 2 chủ được đổi lấy lá đó.
- Tấn theo vòng tròn: người tấn tấn người bên cạnh. Người đỡ đỡ bằng lá **cùng chất lớn hơn** hoặc **lá chủ** (chủ chỉ đỡ được bằng chủ lớn hơn).
- Người tấn đánh thêm được lá cùng số với lá người tấn hoặc người đỡ đã đánh; **mọi người khác** (trừ người đỡ) đều tấn thêm được.
- Không đỡ nổi thì bốc hết bài vừa bị tấn và lá đỡ, mất lượt tấn: người sau người đỡ tấn. Đỡ được hết thì người đỡ thành người tấn.
- Hết lượt tấn: bốc theo vòng tròn từ người tấn cho đủ 8 lá. Đang tấn mà hết bài trên tay thì bốc ngay cho đủ rồi đánh tiếp.
- Ván đầu ngẫu nhiên người tấn; ván sau người thắng tấn.
- Chồng bài hết, ai hết bài trước thắng (cộng 1 ván thắng); chơi tiếp tới người cầm bài cuối cùng, ghi "thua" trong kết quả. Không có luật cúng.

**Em tự quyết:**
- Mỗi lần chỉ tấn 1 lá; người đỡ đỡ xong lá đó thì mọi người mới tấn thêm được. Lúc mọi lá đã được đỡ, ai được tấn thêm thì phải bấm **Tấn thêm** hoặc **Xong**; tất cả bấm Xong thì hết lượt tấn. **Không giới hạn số lá mỗi lượt** (ANam chốt, bỏ giới hạn 8 lá em đặt lúc đầu): người đỡ hết bài mà chồng bài còn thì bốc ngay đủ 8 lá và vẫn bị tấn tiếp; chỉ khi chồng bài đã hết thì người đỡ hết bài là thoát, lượt kết thúc.
- Bấm **Bốc** là **chịu bốc** (ANam chốt, sửa lại quyết định cũ "bấm Bốc là hết lượt tấn ngay"): người đỡ chưa bốc ngay; những người còn lại được ném thêm lá cùng số với bài trên bàn (không phải đỡ), không giới hạn số lá; ai cũng bấm Xong thì người đỡ bốc hết bài trên bàn.
- Đổi 2 chủ làm tự động lúc chia (luôn có lợi).
- Người offline: đang đỡ thì chịu bốc hộ, đang mở lượt tấn thì tấn hộ lá nhỏ nhất, đang được tấn thêm thì bấm Xong hộ.
- **Bot:** mở tấn bằng lá thường nhỏ nhất; đỡ bằng lá nhỏ nhất đỡ được (lá thường trước, chủ sau), không có thì bốc; tấn thêm lá thường nhỏ nhất cùng số, không tấn thêm bằng chủ.

### 4. 🔥 Sâm Lốc (2–5 người), mã phòng `L`, thư mục `samloc/`

**ANam đã chốt:**
- 10 lá mỗi người, không xét chất. Bộ: rác, đôi, sám, sảnh (từ 3 lá, có thể A-2-3), tứ quý. Chặn bằng bộ cùng loại, cùng số lá, lớn hơn (bằng số thì không chặn được).
- Tứ quý chặt heo.
- Đầu ván được **báo Sâm**: đánh hết bài mà không ai chặn được thì thắng; bị chặn thì người chặn thắng.
- Còn 1 lá thì báo. Ai hết bài trước thắng.

**Em tự quyết:**
- Sảnh có heo chỉ khi heo đứng đầu: A-2-3…, 2-3-4…; đó là sảnh nhỏ nhất cùng số lá. Không có K-A-2. Tứ quý chặt 1 heo và tứ quý nhỏ hơn, không chặt đôi heo.
- Báo Sâm: đầu ván cả bàn cùng chọn Báo / Không (khung nổi). Nhiều người báo thì người gần người đi trước nhất được báo và đi trước. Người báo Sâm hụt được ghi "đền".
- Báo 1 lá là tự động: ghế hiện ☝️ và "báo 1 lá", nhật ký ghi lại.
- Ván đầu ngẫu nhiên người đi trước, ván sau người thắng đi trước. Không có tới trắng.
- Người offline: lúc hỏi Sâm thì chọn "Không" hộ; đi trước thì đánh hộ lá nhỏ nhất; đang chặn thì bỏ lượt.
- **Bot:** không báo Sâm; đánh bộ hợp luật nhỏ nhất như bot Tiến Lên miền Bắc.

## Thiết kế đợt 7: Ba Cây (Bài cào)

### 🎰 Ba Cây (2–8 người), mã phòng `C`, thư mục `bacay/`

Theo khung các game bài khác: `engine.js` thuần logic, `main.js` dùng `runTable` + bàn tròn, `bot.js`, `index.html`; test ở `tests/bacay.test.js` (luật chính + 300 ván toàn bot có seed: ván luôn kết thúc, tổng điểm cả bàn bằng 0). Chỉ tính điểm, không tiền thật.

**ANam đã chốt (theo các gợi ý mặc định):**
- Mỗi người 3 lá. **Nút:** A = 1, 2–9 theo số, 10/J/Q/K = 0; cộng 3 lá lấy hàng đơn vị (9 to nhất, 0 là "bù").
- Bộ đặc biệt duy nhất là **ba tây** (3 lá đều J/Q/K), ăn mọi số nút. Không có sáp. Bằng nút thì **hoà**, không so chất.
- **Có nhà cái**, cái **xoay vòng** mỗi ván. Mỗi người so riêng với cái, cược cố định **1 điểm**: hơn cái +1, kém cái −1 (cái nhận phần ngược lại), bằng cái thì hoà. Ba tây không ăn gấp.
- **Lật bài:** chia xong bài úp, mỗi người chạm từng lá để lật (hoặc bấm **Lật hết**); cả bàn lật xong, hoặc hết 20 giây máy tự lật hộ, mới so và hiện kết quả.
- Có **bot**: tự lật hết bài sau ~1 giây, tới lượt thì làm cái.
- Bảng **Tổng điểm** cộng trừ theo điểm từng ván (có thể âm), như Tiến Lên miền Nam. Hết ván ở lại bàn, lộ bài mọi người kèm nút và điểm.

**Em tự quyết:**
- Cái ván đầu là ghế đầu tiên (chủ bàn); ván thứ k là ghế `k mod số người` (`round` của `runTable`).
- Trong ván, người khác chỉ thấy mỗi người đã lật mấy lá (ghế ghi "lật 1/3"); lá chỉ lộ cho cả bàn khi hết ván. Mình chưa lật lá nào thì cũng không thấy lá đó (máy chủ bàn không gửi).
- Người offline: chủ bàn bấm "Bỏ qua người đang offline" là máy lật hộ ngay; không bấm thì hết 20 giây cũng tự lật.
- Ván không có "người thắng" thật: `winner` (để `runTable` biết hết ván) là người được nhiều điểm nhất ván, bằng nhau thì là cái. Khung kết quả ghi "🎰 Lật bài!" và tên cái thay cho "X thắng".
- 2–8 người cho vừa bàn tròn trên điện thoại (bộ bài đủ cho 17 người).

## Cờ ca rô (ANam chốt), mã phòng `O`, thư mục `caro/`

- **Luật:** X đi trước, hai bên lần lượt đặt quân vào ô trống. **5 quân liền nhau** (ngang, dọc, chéo) là thắng, nhưng **bị quân đối phương chặn cả 2 đầu thì không tính**. *(em tự quyết: 6 quân trở lên vẫn thắng; không có hoà — bàn không giới hạn, muốn dừng thì chủ phòng Huỷ ván.)* Không có xin đi lại, xin hoà, đầu hàng.
- **Bàn tự mở rộng:** quân lưu theo toạ độ `"x,y"` (giới hạn ±1000 để dữ liệu lạ không làm phình bàn). Màn hình vẽ một khung nhìn: kéo để xem chỗ khác, ➕ ➖ hoặc lăn chuột để phóng to / thu nhỏ (9–31 ô), nút **⌖ Nước vừa đi**; nước mới nằm ngoài khung thì khung tự về đó. *(em tự quyết:)* chạm 1 ô thì hiện quân mờ, chạm lại đúng ô đó mới đi, tránh bấm nhầm trên điện thoại. Hết ván ở lại bàn, hàng thắng tô xanh.
- **Người chơi:** 2 người + người xem, hàng chờ "Vào chơi / Xếp hàng" như Cờ vua (`runTable({ queue: true })`); mỗi ván đổi bên đi trước.
- **Bot (chỉ mức Khó):** `caro/bot.js` chấm các ô trống gần quân theo hàng quân tạo ra (tấn công) và chặn được (phòng thủ), giữ 10 ô tốt nhất rồi tìm sâu dần bằng `shared/search.js` trong 2 giây, nghĩ trong Web Worker. Thắng ngay được thì đi, đối thủ có ô thắng thì buộc chặn. *(em tự quyết: chỉ đếm hàng quân liền nhau, chưa hiểu thế có ô trống ở giữa như X X _ X X.)*

## Dò mìn (ANam chốt), mã phòng `E`, thư mục `domin/`

- **Người chơi:** tạm thời **1 người**, vẫn đi qua phòng như các game khác. Người khác vào xem và xếp hàng (`runTable({ queue: true })`, 1 ghế). Thua thì nhường ghế cho người đầu hàng chờ, qua màn thì ngồi lại chơi màn sau.
- **Màn chơi:** 10 màn khó dần. Qua màn thì chơi màn sau, thua thì chơi lại đúng màn đó với bàn mới. *(em tự quyết: kích thước, cột × hàng / mìn: 8×8/8, 9×9/10, 9×12/15, 10×14/22, 10×16/28, 12×16/34, 12×18/40, 14×20/52, 16×22/66, 16×30/99. Bàn dọc cho vừa điện thoại, mật độ mìn tăng từ 12% lên 21%. Qua màn 10 thì vẫn chơi lại màn 10.)*
- **Luật:** mở ô, số trên ô là số mìn ở 8 ô quanh nó, ô 0 tự loang. Mở hết ô không có mìn là qua màn. **Ô mở đầu tiên và 8 ô quanh nó luôn không có mìn:** mìn chỉ được rải sau lần mở đầu tiên. **Mở nhanh:** chạm ô số đã cắm đủ cờ quanh nó thì mở hết các ô còn lại quanh nó. Cờ cắm sai thì có thể trúng mìn.
- **Cắm cờ:** có cả hai cách. Một là **chạm giữ** (0,4 giây, máy rung nhẹ); trên máy tính thì dùng chuột phải. Hai là nút chuyển chế độ **⛏️ Mở ô / 🚩 Cắm cờ**.
- **Đồng hồ và kỷ lục:** đồng hồ chạy từ lần mở đầu tiên. Kỷ lục từng màn và màn đang tới được lưu trong `localStorage` của **máy chủ bàn**, theo id người chơi (khoá `bg.domin.<id>`, vài chục byte). Bảng điểm là "Số màn đã qua"; trúng mìn không cộng điểm cho ai.
- **Bảo mật:** vị trí mìn chỉ nằm trong state ở máy chủ bàn. `viewFor` chỉ gửi ô đã mở và cờ, hết ván mới gửi vị trí mìn để cả bàn xem.
- **Không làm:** bot, chế độ nhiều người cùng chơi, chọn lại màn đã qua.

## Nâng cấp cảm giác chơi, đợt 1 (ANam chốt: "làm luôn đợt 1")

- **Âm thanh** (`shared/sound.js`): tiếng tự tổng hợp bằng Web Audio, không có file nhạc. Nút **🔊 / 🔇** ở góc phải thanh tiêu đề của mọi game và trang Học thế cờ; mặc định bật, lưu trên máy (`bg.mute`), dùng chung mọi game. Trình duyệt chỉ cho phát tiếng sau lần chạm đầu tiên; tab đang ẩn thì im.
  - `shared/table.js` so góc nhìn cũ / mới: tới lượt mình (bàn trên 2 người), mình thắng, hết ván. Tiếng riêng do game khai qua `runTable({ soundOf })`: cờ vua / cờ tướng (đi, ăn quân, chiếu), ca rô, cá ngựa (xúc xắc, ngựa chạy, đá), Tỷ Phú (xúc xắc, tiền), Dò mìn, Bom Xịt (nổ). Game bài không khai thì có tiếng lá bài mỗi khi nhật ký có dòng mới.
  - **Ma Sói:** chỉ kêu khi cả làng đổi pha (đêm / ngày), mọi máy kêu giống nhau, để tiếng không làm lộ ai có việc ban đêm.
- **Quân cờ chuyển động** (`shared/motion.js`): cờ vua, cờ tướng trượt từ ô cũ sang ô mới (~0,24 giây, nhập thành thì xe trượt theo); ca rô nảy quân mới; cá ngựa nhảy từng ô, tới nơi thì ngựa bị đá mới bay về chuồng. Vẽ lại giữa chừng thì chạy tiếp. Máy bật "giảm chuyển động" thì bỏ qua.
- **Cờ cá ngựa vẽ lại** (`cangua/board.js`, SVG): ngựa chibi tô theo màu, khu chuồng có hàng rào và mặt nhân vật của người chơi, ô xuất phát có ★, cửa chuồng tô nhạt theo màu, xúc xắc lăn 0,6 giây rồi mới hiện số. Chạm gần con ngựa đi được (trong 1,3 ô) là chọn con đó. Engine thêm `rolls` (số lần gieo) để máy khách biết có lần gieo mới khi ra trùng số; luật không đổi.

## Đồng bộ hình ảnh, đợt 2 (ANam chốt làm tiếp; hướng chibi)

- **Trang chủ:** 19 game chia 3 nhóm (Bài tây / Cờ và trí tuệ / Vui cả hội), mỗi game một tranh bìa (`shared/covers.js`, khoá là ký tự đầu mã phòng; cách sửa: mục "Tranh bìa và mặt bàn đánh bài" ở cuối tài liệu). Điện thoại hiện 2 cột: tranh, tên, số người; máy tính hiện thêm mô tả. Thêm game mới thì thêm vào `GROUPS` trong `index.html` và một tranh trong `shared/ve/bia.js`; `tests/covers.test.js` báo nếu thiếu. *(em tự quyết cách chia nhóm và thứ tự)*
- **Cờ tướng:** bàn vân gỗ có khung, quân có khối và bóng, cùng chất liệu với cờ vua; thêm viền đôi và dấu hoa ở chỗ pháo, tốt. Vẫn dùng chữ Hán. Trang Học thế cờ dùng chung nên đổi theo.
- **Nhân vật đã chọn** hiện ở ghế Loạn Đả (thay mặt 🤠 giống nhau) và trong danh sách người của Ma Sói. Loạn Đả: vai đã công khai hiện thành huy hiệu nhỏ ở góc mặt, người gục chưa lộ vai hiện 💀; vai chưa lộ thì không hiện gì, như trước.
- **Mục Luật:** `runTable({ rules: [[tên mục, nội dung], …] })` thêm nút 📖 trên thanh tiêu đề, mở được từ phòng chờ và giữa ván. Có ở Cờ tướng, Cờ vua, Ca rô, Dò mìn, Cá ngựa, Tỷ Phú, Ma Sói. Các game bài tây giữ bảng Luật sẵn có trên bàn; Sắc Bài, Bom Xịt, Loạn Đả giữ bảng Lá bài.

## Vẽ lại các bộ bài (ANam yêu cầu "vẽ lại các lá bài cho đẹp hơn")

Tất cả là SVG tự vẽ, hướng chibi. *(em tự quyết phần hình)* **Hình đã thay ngày 24/12/2026**, xem mục "Các game còn lại: vẽ lại cho đồng bộ" ở cuối tài liệu; phần cỡ số, màu theo công dụng bên dưới vẫn đúng.
- **Bài tây** (`shared/playingcard.js`, thay bộ SVG-cards): số và chất to ở góc trái để đọc được khi bài xòe chồng sát, một chất lớn ở giữa thay cho xếp nhiều chấm; J là lính nón dấu, Q hoàng hậu đội mấn, K vua; áo đỏ cho ♥♦, chàm cho ♠♣; A có vòng nguyệt quế. Đã xoá file hình cũ `shared/svg-cards.svg` (~960KB) và file bản quyền đi kèm.
- **Mặt sau** dùng chung mọi bộ: đỏ son, viền vàng, sao trống đồng (`--card-back` trong `shared/cards.css`).
- **Sắc Bài** (`sacbai/art.js`): nền một màu có sóng, số trong hình tròn trắng, 6 và 9 có gạch chân; ký hiệu riêng cho +2, +4, Chặn, Đổi màu. `tests/cardart.test.js` kiểm mọi lá trong bộ đều có hình.
- **Bom Xịt:** 5 hình mới, mỗi lá một màu nền.
- **Loạn Đả** (`loanda/art.js`): vẽ mới 24 trong 46 hình, các hình còn lại giữ nét cũ; nền theo công dụng: đỏ cam đánh, xanh dương né / che chắn, xanh lá hồi máu, vàng lấy / bốc bài, tím hại người, xám súng và ống nhòm. Viền nâu / xanh dương (đánh ngay / trang bị) giữ như cũ.

## Đổi tên về bản gốc (ANam chốt)

Lá bài, nhân vật, vai và tên 3 game hiện theo bản gốc; phần giải thích vẫn là tiếng Việt. Id trong code, thư mục, link và ký tự đầu mã phòng giữ nguyên. Các mục phía trên của tài liệu còn dùng tên cũ, tra theo bảng này. Hình lá bài vẫn là hình tự vẽ. Chân trang chủ và README ghi rõ dự án không liên kết với nhà phát hành và 3 tên này là nhãn hiệu của chủ sở hữu.

- **Game:** Sắc Bài → UNO; Bom Xịt → Exploding Kittens; Loạn Đả Viễn Tây → BANG!
- **UNO:** Phạt +2 → Draw Two; Phạt +4 → Wild Draw Four; Chặn → Skip; Đảo chiều → Reverse; Đổi màu → Wild; BÁO! → UNO!
- **Exploding Kittens:** Soi → See the Future; Né → Skip; Dồn → Attack; Xáo → Shuffle; Xin → Favor; Trộm → Cat Card; Chặn → Nope; Kéo → Defuse; Bom → Exploding Kitten.
- **BANG!, vai:** Cảnh sát trưởng → Sheriff; Phó cảnh sát → Deputy; Băng cướp → Outlaw; Kẻ phản bội → Renegade.
- **BANG!, lá bài:** Bắn → Bang!; Né → Missed!; Băng bó → Beer; Rượu mừng → Saloon; Cướp → Panic!; Phá → Cat Balou; Đấu tay đôi → Duel; Bắn loạt → Gatling; Phục kích → Indians!; Tiếp tế → Stagecoach; Tiếp tế lớn → Wells Fargo; Chợ phiên → General Store; Đấm → Punch; Lách người → Dodge; Rượu mạnh → Tequila; Bắn tỉa → Springfield; Tay dài → Rag Time; Rượu nồng → Whisky; Ẩu đả → Brawl; Súng ngắn → Schofield; Súng trường → Remington; Súng săn → Rev. Carabine; Súng xa → Winchester; Liên thanh → Volcanic; Ngựa → Mustang; Ống nhòm → Scope; Thùng gỗ → Barrel; Nhà tù → Jail; Súng giấu → Derringer; Bình nước → Canteen; Mũ rộng vành → Sombrero; Xe thồ → Conestoga; Dao găm → Knife; Kính viễn vọng → Binocular; Chỗ nấp → Hideout; Mũ cao → Ten Gallon Hat; Tấm thép → Iron Plate; Bùa hộ mệnh → Bible; Súng săn bò → Buffalo Rifle; Súng ổ quay → Pepperbox; Đại bác → Howitzer; Vũ công → Can Can; Ngựa trạm → Pony Express; Treo thưởng → Bounty; Đầu độc → Rattlesnake; Thuốc nổ → Dynamite.
- **BANG!, nhân vật:** Gã gặp thời → Black Jack; Cô nàng hai súng → Calamity Janet; Kẻ móc túi → Jesse Jones; Ông lang vườn → Sid Ketchum; Tay súng thép → Slab the Killer; Kẻ lang thang → Suzy Lafayette; Tay súng lão luyện → Willy the Kid; Kẻ liều mạng → Chuck Wengam; Bác sĩ làng → Lemonade Jim; Thám tử → Kit Carlson; Thầy bói → Lucky Duke; Gã khổng lồ → Big Spencer; Kẻ nhặt rác → Gary Looter; Kẻ nhặt đồ cúng → Vulture Sam; Kẻ lẩn khuất → Paul Regret; Mắt diều hâu → Rose Doolan; Tay buôn bài → Flint Westwood; Gã tích trữ → Sean Mallory; Kẻ lì đòn → Bart Cassidy; Kẻ trả đũa → El Gringo; Kẻ nấp giỏi → Jourdonnais; Kẻ bới bài → Pedro Ramirez; Kẻ đa tài → Greygory Deck. Máu giữ theo bản của mình, có thể khác bản gốc.
- **Đã bỏ hẳn vì không có trong bản gốc (ANam chốt):** Thợ rèn súng, Người có Trái tim, Cao bồi nhanh tay, Phu xe ngựa.
- **Ma Sói:** Trưởng lão → Già làng; người được làng bầu trước gọi là Già làng → Trưởng làng; Kẻ ngốc → Thằng ngốc.

## Số lá và tác dụng theo bản gốc (ANam chốt), thay phần tương ứng ở các mục trên

Nguồn: tờ luật UNO của Mattel, tờ luật Exploding Kittens 2023, dữ liệu lá BANG! ở repo `albertoxamin/bang` và ultraboardgames.com. Hình tự vẽ theo chủ đề của tên lá (mục dưới), không chép tranh gốc.

**UNO**
- Chia 7 lá. Draw Two / Wild Draw Four: người kế bốc ngay và mất lượt, không cộng dồn. Wild Draw Four chỉ đánh được khi trên tay không còn lá nào đúng màu trên bàn. *(em tự quyết: máy chặn luôn nước sai, nên không có bước "thách" như bản gốc; không tính điểm 500.)*
- **Tuỳ chọn ở phòng chờ:** cộng dồn kiểu Progressive Uno (luật nhà có trong tờ luật): +2 chồng +2, +4 chồng +4, không lẫn nhau. Mặc định tắt.

**Exploding Kittens** (56 lá)
- Exploding Kitten 4, Defuse 6, Attack 4, Skip 4, Favor 4, Shuffle 4, See the Future 5, Nope 5, năm loại mèo mỗi loại 4. Mỗi người 1 Defuse + 7 lá; chồng thêm (số người − 1) Exploding Kitten và 2 Defuse (5 người thì 1).
- Gỡ được bom thì tự chọn chỗ đặt lại (`{ type: 'place', pos }`, pos = số lá nằm trên nó); cả bàn biết là đã đặt, không biết ở đâu. Offline thì đặt ngẫu nhiên.
- **Combo** (`{ type: 'combo', cards, target, want }`): 2 lá cùng tên bất kỳ lấy ngẫu nhiên 1 lá; 3 lá cùng tên thì gọi tên 1 lá, người kia có thì phải đưa. Bị Nope được. Trên máy: chạm lá đầu, chạm thêm lá cùng tên để ghép.

**BANG!** (136 lá: 80 lá cơ bản + 40 lá Dodge City + 16 lá Valley of Shadows, xem mục cuối)
- Số lá từng loại, chất và số trên lá đúng bản gốc (`DECK` trong `loanda/engine.js`).
- Beer: chỉ trong lượt mình, hoặc tự dùng khi sắp gục; còn 2 người thì vô dụng. Saloon: cả bàn hồi 1 máu (bỏ kiểu "riêng mình"). Knife: khoảng cách 1. Trang bị dùng 1 lần: đặt ra lượt này, từ lượt sau mới dùng được. Bounty: ai làm người bị treo thưởng mất máu thì bốc 1 lá.
- Máu: Willy the Kid 4, Paul Regret 3, Sean Mallory 3, Gary Looter 5, El Gringo 3, Big Spencer 9 (chia 5 lá lúc đầu, giữ bài theo máu), còn lại 4.
- Lucky Duke lật 2 lá ở mọi lần kiểm tra, cả Barrel. Vulture Sam lấy cả trang bị. Lemonade Jim chỉ theo Beer. Greygory Deck rút lại 2 nhân vật cơ bản ở đầu mỗi lượt.
- **Giữ khác bản gốc:** không thưởng / phạt khi hạ gục (ANam đã chốt trước); bảng vai 4 người vẫn là Sheriff, Deputy, 2 Outlaw (bản gốc là Renegade thay Deputy, chủ phòng chỉnh được ở phòng chờ).

## Hình lá bài theo chủ đề tên gốc (ANam chốt)

Tự vẽ SVG chibi, chỉ bám chủ đề của tên lá; **không chép, không nhái bố cục hay nhân vật trong tranh gốc** (tranh gốc có bản quyền, trang đang công khai). Thêm lá mới thì giữ nguyên tắc này.
- **Exploding Kittens:** cả 13 loại lá đều là mèo (`cat(màu lông)` trong `bomxit/main.js` là đầu mèo dùng chung).
- **BANG!:** vẽ lại 11 lá cho khớp tên: Gatling, Volcanic, Cat Balou, Wells Fargo, Rag Time, Tequila, Whisky, Binocular, Pony Express, Bounty, Sombrero.
- **UNO:** giữ thiết kế riêng (sóng, vòng tròn trắng), thêm số ở góc dưới bên phải. Tranh bìa Exploding Kittens ở trang chủ có tai và ria mèo.

## BANG!: đủ nhân vật Dodge City, bỏ nhân vật tự chế (ANam chốt)

Còn **36 nhân vật**: 16 cơ bản, 15 Dodge City, và 5 của bản mở rộng khác (Big Spencer, Gary Looter, Flint Westwood, Greygory Deck, Lemonade Jim). Nguồn: ultraboardgames.com, repo `albertoxamin/bang`, tờ hỏi đáp Dodge City của hãng (dV Giochi).

| Nhân vật mới | Máu | Khả năng |
|---|---|---|
| Apache Kid | 3 | Lá ♦ của người khác vô hiệu. Không áp dụng cho Duel. Máy không cho nhắm vào, lá đánh cả bàn thì bỏ qua. |
| Belle Star | 4 | Trong lượt mình, trang bị trước mặt người khác vô hiệu (kể cả Bounty) |
| Bill Noface | 4 | Đầu lượt bốc 1 + số máu đang mất |
| Doc Holyday | 4 | Mỗi lượt 1 lần bỏ 2 lá để bắn trong tầm, không tính vào lượt Bang! |
| Elena Fuente | 3 | Lá nào cũng thay được Missed! |
| Greg Digger / Herb Hunter | 4 / 4 | Có người khác gục: hồi 2 máu / bốc 2 lá |
| José Delgado | 4 | Mỗi lượt tối đa 2 lần bỏ 1 trang bị thường trên tay để bốc 2 |
| Molly Stark | 4 | Đánh lá trên tay ngoài lượt mình thì bốc 1; Duel thì đấu xong mới bốc |
| Pat Brennan | 4 | Đầu lượt lấy 1 trang bị trên bàn (của ai cũng được) thay cho bốc 2 |
| Pixie Pete | 3 | Đầu lượt bốc 3 |
| Tequila Joe | 4 | Beer hồi 2 |
| Vera Custer | 3 | Đầu lượt (sau khi thoát Jail) chọn 1 người còn sống, có khả năng của họ tới lượt sau; mượn của Greygory Deck thì được 2 nhân vật Greygory đang cầm *(em tự quyết)* |

Sửa theo tờ hỏi đáp của hãng: Mustang + Hideout và Scope + Binocular đặt cùng lúc được, cộng dồn; Dynamite chuyền cho người kế tiếp chưa có Dynamite; Vulture Sam và Vera Custer đang mượn khả năng này thì chia bài người gục lần lượt từng lá (máy tự chia).

## BANG!: đủ 16 lá Valley of Shadows (ANam chốt)

Bộ bài thành **136 lá**. Bounty và Rattlesnake có sẵn; thêm 14 lá: Ghost (2 lá), Lemat, Shotgun, Last Call, Tomahawk, Fanning, Bandidos, Aim, Poker, Backfire, Tornado, Escape, Saved!. Nguồn: rulespal.com, repo `albertoxamin/bang`; vài chi tiết các nguồn nói khác nhau, phần dưới ghi rõ cách đã chọn.

- **Phản ứng lồng nhau:** `s.pending.back` giữ việc đang dở khi phải hỏi xen ngang (Backfire bắn trả, Saved!, Escape, Shotgun, phát thứ hai của Fanning); xong thì quay lại. Ai offline thì "Bỏ lượt hộ" chọn hộ: chịu đòn, bỏ lá ngẫu nhiên.
- **Ghost:** 0 máu, không mất / hồi máu, vẫn giữ khả năng nhân vật, tính là còn sống khi xét thắng thua và khoảng cách, cuối lượt bỏ hết bài. Mất lá Ghost thì gục lại (Vulture Sam, Greg Digger, Herb Hunter được tính thêm lần nữa). Đòn gây mất máu bỏ qua hồn ma. *(em tự quyết phần giữ khả năng)*
- **Lemat:** `{ as: 'ban' }`, tính vào lượt Bang!; trong lượt mình đấu Duel cũng dùng lá nào cũng được.
- **Shotgun, Bounty:** tính mọi đòn làm mất máu, không riêng Bang!.
- **Fanning:** phát thứ hai bắt buộc nếu có người ở khoảng cách 1 tính từ mục tiêu đầu, kể cả khi phát đầu bị né. Khả năng của Slab the Killer không áp dụng.
- **Poker:** lấy tối đa 2 lá; có bất kỳ lá A nào thì không lấy được. Lá mọi người bỏ được giấu tới khi bỏ xong.
- **Tornado:** người đánh cũng bỏ 1 bốc 2.
- **Escape:** huỷ lá nâu không phải Bang! nhắm vào mình, gồm cả lá đánh cả bàn; Duel chỉ huỷ lúc mới bị thách. **Saved!:** cứu 1 máu cho người khác, chỉ ngoài lượt mình. Ván chỉ dừng lại hỏi khi có người đang cầm lá đó, nên cả bàn có thể đoán ra.
- **Chưa làm:** Saved! chưa cứu được Dynamite và Rattlesnake; bản gốc có nhắc bốc 2 lá sau khi cứu nhưng nguồn không rõ nên bỏ qua.
- **Sửa lá có sẵn:** Brawl phá được cả trang bị, người đánh chọn cho từng người; Rattlesnake kiểm tra sau Jail (bị giam thì không kiểm tra).

## Cờ Tỷ Phú: vẽ lại toàn bộ hình ảnh (ANam chốt, xong 22/12/2026)

**Vì sao:** ANam muốn hình thật hơn, rõ ràng, chi tiết hơn. Mô tả từng hình nằm ở mục Giao diện của Cờ Tỷ Phú. Luật, engine, bot, tên ô, giá và nhân vật chibi giữ nguyên.

### Sửa hình
1. Sửa code SVG trong `typhu/ve/`: `o.js` tranh ô, `nha.js` nhà và khu nghỉ, `dung.js` hình đứng và vòng quay, `nen.js` bộ nền, `chung.js` đồ nghề dùng chung (vân vật liệu, nước, núi, cây, mái ngói).
2. Chạy `node typhu/ve/xuat.mjs` (xuất hết) hoặc thêm tên để xuất riêng, ví dụ `o/1 nha/3 nen/tet`. Cần Chrome; để chỗ khác thì đặt biến môi trường `CHROME`.
3. Tăng `PIC_V` trong `typhu/main.js` để trình duyệt tải ảnh mới.

- Màu nhà và màu áo nhân vật lấy từ `AVATAR_COLORS` trong `shared/avatars.js`, phải trùng `--p0`..`--p5` trong `main.js` (có test báo lệch). Đổi màu người chơi thì sửa cả hai chỗ rồi xuất lại.
- `tests/typhu-hinh.test.js` báo nếu thiếu ảnh.

### Cách làm *(em tự quyết)*
- **Xuất sẵn thành ảnh** vì vẽ SVG có vân vật liệu ngay trên trình duyệt có hình mất hơn 1 giây, mà bàn cờ vẽ lại ở mỗi bước quân đi. `main.js` giữ lại node ảnh giữa các lần vẽ nên hình không nháy.
- **Tranh ô có 2 cỡ:** 320×240 cho bàn, 640×480 chỉ tải khi mở bảng thông tin. Nhà chỉ tải khi có người xây.
- **Dung lượng đã đo:** cả thư mục hình khoảng 5,2MB; một ván tải khoảng 1,1–1,5MB.
- Không dùng ảnh chụp, không thêm thư viện vào trang.

### Tạm hoãn: phóng gần trên điện thoại (ANam hoãn 22/12/2026)
Trên điện thoại 375px, bàn đã chiếm khoảng 93% bề ngang mà ô chỉ rộng 24px, chữ 5px; muốn đọc thì bấm vào ô. Hướng đã bàn nếu làm lại: phóng bàn khoảng ×2,4, khung nhìn trượt theo quân đang đi, có nút **Cả bàn / Lại gần**, tự hiện cả bàn khi phải chọn ô; thẻ người chơi chuyển xuống dưới khung. Còn phải hỏi ANam: khung đi theo quân của mọi người hay chỉ theo quân của mình.

## Nhân vật: vẽ lại phong cách Việt Nam (ANam chốt, xong 22/12/2026)

**Vì sao:** hình cũ đơn giản, 12 người chung một khuôn mặt. ANam muốn nhiều chi tiết hơn và đậm chất Việt. Đã thử kiểu shonen anime nhưng ANam không ưng. Không vẽ lại nhân vật có bản quyền (Goku, Luffy, Zoro) vì trang đang công khai.

Giữ dáng chibi, id và tên của 12 người cũ nên không ai phải chọn lại:

| Tên | Hình tượng |
|---|---|
| Tóc ngắn | Cậu bé chăn trâu, sáo trúc |
| Mũ lưỡi trai | Cổ động viên, cờ đỏ sao vàng |
| Búi hai bên | Bé rước đèn ông sao, kiềng vàng |
| Nón lá | Cô gái hái sen, áo bà ba |
| Tóc dài kẹp nơ | Liền chị quan họ, áo tứ thân, nón quai thao |
| Kính cận | Ông đồ trẻ, bút lông, chữ Phúc |
| Áo dài khăn đóng | Áo ngũ thân, khăn vấn, quạt giấy |
| Áo dài | Áo dài hoa sen, đội mấn, cành đào |
| Mũ bảo hiểm | Anh xe ôm bưng bát phở |
| Khăn rằn | Anh Hai Nam Bộ, trái dừa |
| Tóc tết | Cô gái vùng cao, thổ cẩm, vòng bạc (hình tượng chung, không đại diện một dân tộc cụ thể) |
| Ông Địa | Quạt lá, thỏi vàng |

### Sửa hình
**Dựng 3D (ANam chốt 24/12/2026, thay hình vẽ SVG):** cả 12 người dựng bằng Blender, giữ nguyên id, tên và hình tượng ở bảng trên. Mỗi người có dáng đầu, màu da, nét mặt và tư thế riêng (Khăn rằn nháy mắt, Ông Địa cười híp mắt, Kính cận nghiêm nghị) để ở phòng chờ, ảnh mặt chỉ 30px, vẫn phân biệt được.
1. Sửa `shared/ve/nguoi3d.py` (bảng `CAST`: hàm dựng, màu áo riêng, khung cắt).
2. Chạy `blender -b --factory-startup --python-exit-code 1 -P shared/ve/nguoi3d.py` (cả 12) hoặc thêm `-- non-la ong-dia` (vài người). Cần Blender 5.3 và Node. Script tự xuất đủ màu người chơi ra `shared/nhanvat/`.
3. Tăng `AVA_V` trong `shared/avatars.js` để trình duyệt tải ảnh mới.
4. Đổi Áo dài khăn đóng, Áo dài hoặc Ông Địa thì xuất lại các bìa có họ (`node typhu/ve/xuat.mjs bia/C bia/F bia/L bia/P`), xem lại khung cắt `FACE` trong `shared/playingcard.js`.

`shared/ve/nguoi.js` chỉ còn đồ nghề vẽ người bằng SVG cho tranh bìa, Ma Sói, BANG! và Exploding Kittens.

- Mỗi người có ảnh cả người và ảnh mặt (`-dau`), theo màu riêng và theo từng màu người chơi (`-0`..`-6`). Mỗi máy chỉ tải ảnh đang hiện.
- `avatarSvg()` vẫn trả về thẻ `<svg>` (bọc ảnh bên trong) để đặt được vào bàn cờ SVG và để máy còn cache file cũ không lỗi.

## Tranh bìa và mặt bàn đánh bài: vẽ lại (ANam chốt, xong 22/12/2026)

**Vì sao:** bìa cũ phần lớn là nền một màu và vài lá bài, mặt bàn là hình bầu dục xanh trơn, lệch hẳn với Cờ Tỷ Phú và nhân vật đã vẽ lại.

- **19 tranh bìa** 640×400 (`shared/bia/<ký tự đầu mã phòng>.webp`, Gom thú không có phòng nên là `gomthu.webp`), mỗi game một cảnh riêng. Lá J, Q, K trên bìa dùng nhân vật Áo dài khăn đóng, Áo dài, Ông Địa. Hình UNO, BANG!, Exploding Kittens tự vẽ, không có logo hay nhân vật gốc.
- **Mặt bàn** (`shared/bia/ban.webp`) cho mọi game dùng `roundTable`: nỉ xanh có hoa văn trống đồng, vành gỗ khảm, nền gạch bông, ấm trà, đĩa hạt dưa, quạt nan. Ảnh đặt ở `.rt-felt`, đúng tỉ lệ 1:1,02 của `.rt-stage`. Tên và dòng phụ của ghế có nhãn nền tối để đọc được ở cả giao diện sáng và tối.

### Sửa hình
1. Sửa `shared/ve/bia.js`. Thêm game mới thì thêm một mục trong `BIA`. Riêng **Cờ vua (`V`) và Cờ cá ngựa (`N`)** (ANam chốt 24/12/2026) dựng 3D từ chính quân cờ, ngựa, bàn, xúc xắc trong game: sửa `shared/ve/bia3d.py`, chạy `blender -b --factory-startup --python-exit-code 1 -P shared/ve/bia3d.py` (thêm `-- V` hoặc `-- N` để xuất một bìa), rồi làm bước 3. Mỗi bìa chỉ để ở một nguồn, có test báo.
2. Chạy `node typhu/ve/xuat.mjs bia` (hoặc `bia/T` cho một bìa), `node typhu/ve/xuat.mjs ban` cho mặt bàn. Bìa Cờ Tỷ Phú ghép từ ảnh trong `typhu/hinh/` nên xuất sau khi đổi ảnh Tỷ Phú.
3. Tăng `BIA_V` trong `shared/covers.js`; mặt bàn thì tăng `?v=` của `ban.webp` trong `shared/cards.css` và `cards.css?v=` trong các `index.html`.

- **Dung lượng:** 16 bìa khoảng 470KB, mặt bàn khoảng 200KB (tải một lần, các game dùng chung).

## Ghép ảnh (ANam chốt, xong 22/12/2026; khung 3×4 và khay: 23/12/2026), mã phòng `G`, thư mục `ghepanh/`

**Mục đích:** cả hội đua ghép cùng một ảnh. Mọi người nhận ảnh giống nhau, cắt giống nhau, xáo giống nhau; mỗi người ghép trên bàn riêng ở máy mình.

**Thất bại nếu:** mảnh đang kéo bị rơi khi có người khác xong; tải lại trang là mất công ghép; hai người nhận hai kiểu cắt khác nhau; một người bỏ đi làm cả phòng không kết thúc được ván.

### ANam đã chốt
- **Người chơi:** 1–8 người, 1 người là tự luyện.
- **Ảnh:** ANam tự chép ảnh vào `ghepanh/anh/`, ảnh không vừa khung thì cắt bớt. Tải ảnh từ điện thoại lên ngay trong game để đợt sau.
- **Khung ghép dọc 3×4, đứng yên ở trên; mảnh rời xếp ngăn nắp trong khay nhỏ bên dưới.** (Thay cho bàn rộng, mảnh rải khắp bàn của bản đầu.)
- **Mức khó:** Dễ, Vừa, Khó, Siêu khó có xoay mảnh, **Siêu siêu khó trên 1024 mảnh**.
- **Trong khung thả đâu nằm đó.**
- **Có người xong thì những người còn lại ghép tiếp để xếp hạng.**
- **Không hiện tiến độ của người khác.**
- **Ảnh gốc chỉ được xem lúc đầu ván.**

### Luật chi tiết *(em tự quyết)*
- **Số mảnh:** 12 (3×4), 48 (6×8), 108 (9×12), 108 + xoay, 1200 (30×40, lưới 3×4 nhỏ nhất vượt 1024). Lưới 3×4 để mảnh vẫn vuông, xoay được; vì vậy khác số 16/36/64/64/1089 của khung vuông cũ.
- **Dính mảnh:** thả một mảnh sát đúng mảnh hàng xóm (lệch dưới 1/5 cạnh mảnh) thì hai mảnh dính lại, từ đó kéo cả cụm. Đặt cạnh mảnh sai thì không dính, cũng không báo lỗi. Không báo mảnh nằm đúng hay sai chỗ trong khung, vì báo thì chỉ cần thử từng ô là ra.
- **Khay:** 2 hàng (mức 1200 là 3 hàng), thứ tự xáo giống nhau ở mọi máy. Lấy mảnh ra thì các mảnh sau dồn lại. Mảnh lẻ thả xuống khay thì chen vào đúng chỗ thả, nên tự gom mảnh giống nhau lại được. Cụm đã dính không cất vào khay.
- **Xong** khi khay trống và mọi mảnh thành một cụm.
- **Xoay (Siêu khó):** chạm vào mảnh, trong khay hay trong khung, thì xoay 90°. Chỉ mảnh đã đúng chiều mới dính, nên cụm không bao giờ phải xoay.
- **Xem ảnh lúc đầu:** 10 giây, riêng Siêu khó 15 giây và Siêu siêu khó 60 giây. Trong lúc đó chưa kéo được mảnh; hết giờ cả phòng bắt đầu cùng lúc theo giờ máy chủ bàn. Sau đó không xem lại được, kể cả tải lại trang.
- **Xếp hạng** theo thứ tự máy chủ bàn nhận tin báo xong. Người xong trước chờ ở bàn đã ghép, cả phòng chỉ thấy ai đã xong và hạng mấy.
- **Nút Bỏ cuộc** (có hỏi lại) cho từng người. Chủ bàn có nút bỏ qua người đang offline (`engine.forceSkip` sẵn có). Ván hết khi không còn ai đang ghép.
- **Điểm:** hạng nhất +1 ván thắng như các game khác. Mọi người đều bỏ cuộc thì không ai có điểm.
- Người vào phòng giữa ván chờ ván sau.
- **Đổi mức khó ngay trên bàn** (ANam yêu cầu 23/12/2026): chủ bàn bấm vào tên mức ở góc trên, giữa ván hay lúc hết ván đều được. Mỗi mức cắt ảnh khác nhau nên có hỏi lại rồi cả phòng vào ván mới, cùng ảnh, xem ảnh lại từ đầu; ván bỏ dở không tính thắng. Người đang chờ cũng được vào luôn. Người khác không đổi được, để cả phòng luôn ghép cùng một mức. Dùng `api.newRound(config)` của `shared/table.js`.

### Điều khiển *(em tự quyết)*
- Trong khay: vuốt ngang để cuộn, kéo lên để lấy mảnh (máy tính: lăn chuột hoặc thanh cuộn). Trong khung: kéo mảnh hoặc cụm; hai ngón hoặc lăn chuột để phóng to, đang phóng to thì kéo chỗ trống để xem phần khác. Khung và khay không đổi chỗ khi phóng.
- Nút ➕ ➖ và **⌖ Trọn khung**. Dòng "ai đã xong" nằm dưới bàn để hiện ra không đẩy khung đi.
- Ở mức 1200, trên điện thoại mỗi mảnh trong khung chỉ khoảng 12px nên phải phóng to, và khay dài khoảng 48 màn hình. Máy tính bảng hoặc máy tính hợp hơn.

### Cách làm
- **`ghepanh/engine.js`** (thuần, có test):
  - Phần ván: `start`, `apply` (`done`, `quit`), `viewFor`, `forceSkip`. State ở máy chủ bàn chỉ có hạt giống, ảnh, mức, giờ bắt đầu, danh sách người chơi, ai xong, ai bỏ cuộc. `winner` chỉ đặt khi cả ván kết thúc.
  - Phần ghép: từ hạt giống sinh kiểu cắt, thứ tự mảnh trong khay và chiều xoay; hàm thả cụm và dính cụm, luôn giữ cả cụm trong khung. Mỗi cụm chỉ lưu độ lệch so với vị trí đúng; hai cụm có mảnh kề nhau mà độ lệch gần bằng nhau thì gộp lại.
- **`ghepanh/main.js`:** vẽ bằng canvas.
  - Cắt sẵn mọi mảnh vào một canvas khoảng 2458×3277 (ảnh 1536×2048, mỗi ô chừa thêm 60% cho ngàm), dưới giới hạn 4096×4096 của Safari iOS đời cũ. Tốn khoảng 32MB bộ nhớ ở mọi mức.
  - Khay là một lớp trong suốt cuộn ngang nằm trên canvas: trình duyệt lo cuộn (quán tính, thanh cuộn, `touch-action: pan-x`), mảnh vẫn vẽ trên canvas nên kéo từ khay lên khung không phải chuyển lớp.
  - Các mảnh không kéo được vẽ sẵn thành nền; khi kéo chỉ dán nền rồi vẽ khay và cụm đang kéo. Dời hoặc phóng thì dán tạm nền cũ, vẽ lại thưa hơn khi máy chậm. Đo ở mức 1200 mảnh (nửa trong khung, nửa trong khay), Chrome giả lập CPU chậm 4 lần: khoảng 6ms mỗi khung hình khi kéo và khi cuộn khay, chậm nhất 55ms.
  - Đang phóng to mà kéo mảnh ra sát mép khung thì ảnh trong khung tự trượt theo; mảnh lấy từ khay phải vào hẳn trong khung rồi mới tính.
  - Giữ lại canvas giữa các lần `runTable` vẽ lại, nghe con trỏ ở `window` để đang kéo không bị đứt.
- **Vị trí mảnh lưu trên máy từng người** (`localStorage`, một khoá, kèm hạt giống của ván), ghi mỗi lần thả. Không gửi lên mạng, vì không ai xem tiến độ của ai. Rớt mạng giữa chừng vẫn ghép tiếp được, miễn là chưa đóng trang; đã đóng thì phải chờ phòng mở lại mới vào bàn được.
- **Báo xong:** nếu bàn đã xong mà góc nhìn từ chủ bàn chưa ghi nhận thì gửi lại, nên rớt mạng đúng lúc xong cũng không mất kết quả.
- **Hàm số ngẫu nhiên theo hạt giống** `rng` chuyển từ `typhu/ve/chung.js` sang `shared/util.js`; `chung.js` dùng lại từ đó.
- **Ảnh:** chép ảnh `.jpg`/`.png` vào `ghepanh/anh/`, chạy `node typhu/ve/xuat.mjs ghepanh` để cắt về dọc 3×4 (1536×2048 WebP kèm ảnh thu nhỏ), rồi thêm tên vào `IMAGES` trong `engine.js`; test báo nếu quên bước nào. Mặc định giữ phần giữa ảnh, chỉnh ở `CAT` trong `xuat.mjs`. Ảnh nên từ 1000×1300 trở lên, nhỏ hơn thì mờ. Mỗi ván chỉ tải ảnh được chọn. Chủ bàn chọn ảnh và mức ở phòng chờ, các máy tải trước ảnh từ lúc đó.
- **Nối vào dự án:** thẻ ở nhóm "Cờ và trí tuệ" trong `index.html`, bìa `G` trong `shared/ve/bia.js`, bảng game trong `README.md`, số game trong `tests/covers.test.js` từ 16 lên 17. Không sửa `shared/table.js`.

### Rủi ro
- **Thời gian:** bộ 1000 mảnh giấy thường mất khoảng 5–20 giờ (số liệu từ các shop bán puzzle, chưa có số đo cho bản điện thoại). Một ván như vậy phải chơi nhiều buổi. Chủ bàn mở lại game thì vào lại đúng phòng cũ, người khác mở lại link phòng là ghép tiếp. Máy chủ bàn phải đang mở thì mới vào lại được bàn và mới ghi nhận ai xong; chủ bàn bấm Đóng phòng là mất ván.
- **Trình duyệt xoá dữ liệu trang** thì mất phần đã ghép của máy đó.
- **Gian lận:** máy chủ bàn chấp nhận luôn tin báo xong từ máy người chơi. Có kiểm tra thêm cũng không chặn được, vì máy người chơi phải biết ảnh và kiểu cắt.
- **Độ mượt với 1200 mảnh** mới đo bằng giả lập, chưa thử trên điện thoại thật.
- **Màn hình ngang:** khung dọc nên trên máy tính còn trống hai bên, ở mức nhiều mảnh phải phóng to để ghép.

### Không làm
Bot, chat, ghép chung một bàn, bảng kỷ lục, tải ảnh lên, gợi ý, lọc mảnh viền.

## Nối thú (ANam chốt, xong 22/12/2026), mã phòng `H`, thư mục `noithu/`

**Mục đích:** thêm một game ghép ô động vật ai cũng biết chơi (kiểu Pikachu / Onet). Cả hội đua dọn cùng một bàn: mọi người nhận bàn giống nhau, mỗi người nối trên máy mình.

**Thất bại nếu:** hai người nhận hai bàn khác nhau; bàn bí mà không đi tiếp được; hai con vật nhìn nhầm nhau ở ô nhỏ; tải lại trang là mất chỗ đang chơi; một người bỏ đi làm cả phòng không kết thúc được ván.

### ANam đã chốt
- **Kiểu chơi:** nối hai con giống nhau bằng đường gấp khúc tối đa 2 lần rẽ, không xuyên qua ô còn con vật.
- **Người chơi:** 1–8 người, 1 người là tự luyện.
- **Cỡ bàn (ngang × dọc):** Dễ 6×8, Vừa 8×10, Khó 9×16.
- **Cổ điển** (ANam muốn gần với kiểu Pikachu xưa): 5 màn 144 con liên tiếp, lần lượt đứng yên, dồn xuống, dồn lên, dồn trái, dồn phải. Cả phòng nhận cùng 5 bàn, ai qua hết trước thì thắng. **Có thanh thời gian**, hết giờ là dừng. Máy tính hiện **bàn ngang 16×9**, điện thoại là 9×16.
- **Đỡ rối mắt:** mọi ô chung một nền kem phẳng, không viền nổi, hở nhau 1,5px; chỉ con vật có màu. Trước đó mỗi con một màu nền, ANam thấy rối.
- **Giao diện:** nền tối, đường nối mảnh, có điểm và tiếng đúng, sai. Thiết kế riêng kiểu sơn mài đỏ đen viền vàng, không chép giao diện, hình hay tiếng của game khác.
- **Hình:** vẽ riêng 24 con vật, không dùng emoji, không dùng hình Pokémon.
- **Dễ, Vừa, Khó không giới hạn giờ**, chỉ bấm giờ để xếp hạng.
- **Không có nút gợi ý hay nút xáo.** Bàn bí thì máy tự xáo.
- **Không hiện tiến độ của người khác.**

### Luật chi tiết *(em tự quyết)*
- **Số con vật:** Dễ 12 loài × 4 ô, Vừa 20 × 4, Khó 24 × 6. Dễ và Vừa thì loài nào có mặt là ngẫu nhiên theo hạt giống. Mỗi loài luôn chẵn ô nên bàn nào cũng dọn hết được.
- **Đường nối** được vòng ra ngoài mép bàn.
- **Chọn ô:** chạm con thứ nhất, chạm con thứ hai. Không nối được thì con thứ hai thành con đang chọn, không bị phạt. Chạm lại con đang chọn thì bỏ chọn.
- **Khi bí:** không còn cặp nào nối được thì máy xáo con vật giữa các ô còn lại, xáo tới khi có ít nhất một cặp, rồi báo "Hết cặp nối được, đã xáo lại". Bàn chia lúc đầu cũng kiểm tra như vậy.
- **Dễ, Vừa, Khó:** ô trống giữ nguyên, các con không trôi. **Cổ điển:** nối xong một cặp thì mọi con dồn hết về hướng của màn đó, giữ nguyên thứ tự trong hàng hoặc cột, trượt trong 0,16 giây. Dồn rồi mới xét bàn có bí không.
- **Xong** khi bàn trống (Cổ điển: khi màn cuối trống). Qua màn thì sang màn sau ngay và báo hướng dồn trên bàn. Xếp hạng, Bỏ cuộc, bỏ qua người offline, điểm và người vào giữa ván: giống Ghép ảnh.
- **Siêu khó** (ANam muốn màn khó hơn nữa; để thành mức riêng cho ai muốn khó thì vào thẳng): 4 màn 144 con, thanh giờ 220, 200, 190, 180 giây. Điểm, hết giờ, bàn ngang giống Cổ điển.
  - Màn 1 **đổi hướng:** mỗi lần nối dồn một hướng, xoay vòng xuống, trái, lên, phải. Màn 2 **đổi góc:** mỗi lần nối dồn vào một góc khác. Màn 3 **dồn vào giữa:** nửa trên và nửa dưới mỗi cột ép vào giữa bàn. Màn 4 **dồn góc:** dồn xuống rồi dồn phải. Đầu trang có mũi tên báo hướng sắp tới.
  - **Bàn hiểm:** xáo 6 lần, lấy bàn ít cặp nối được nhất (`tries`), cả lúc chia lẫn lúc bí phải xáo lại.
  - Đo bằng máy nối ngẫu nhiên, 10 ván mỗi màn, phần thời gian chỉ còn tối đa 3 cặp nối được: Siêu khó 28%, 33%, 38%, 48% cho màn 1 tới 4; Cổ điển 9%, 37%, 42%, 18%, 17%. Đã thử và bỏ kiểu "so le" và "tách ra hai đầu" vì dễ hơn cả Cổ điển.
- **Thanh giờ (Cổ điển):** 300, 280, 260, 240, 220 giây cho màn 1 tới 5. Nối đúng được cộng 2 giây, không vượt mức đầy của màn. Đồng hồ chạy theo giờ máy chủ bàn, tải lại trang hay đóng trang thì vẫn chạy.
- **Điểm (Cổ điển):** mỗi cặp 10 điểm, qua màn cộng 1 điểm cho mỗi giây còn lại.
- **Hết giờ:** người đó dừng, giữ điểm. Có người qua hết 5 màn thì người qua trước thắng. Không ai qua hết thì người hết giờ nhiều điểm nhất thắng, bằng điểm thì cùng thắng. Bỏ cuộc thì không được tính điểm. Chơi một mình mà hết giờ là thua.
- **Bàn ngang** là bàn dọc đổi hàng thành cột, nên người dùng máy tính và người dùng điện thoại vẫn đua cùng một bàn; "dồn xuống" trên điện thoại là "dồn phải" trên máy tính. Xoay máy giữa ván thì bàn đổi theo.
- **Bắt đầu ngay** khi chủ bàn bấm Bắt đầu, không có giờ xem trước.

### Giao diện *(em tự quyết)*
- Trên cùng: mức chơi (Cổ điển: màn mấy, dồn hướng nào, điểm), số ô còn lại **của mình**, đồng hồ. Cổ điển thay đồng hồ và câu hướng dẫn bằng thanh giờ, còn dưới 1/5 thì đổi đỏ. Dưới bàn: nút Bỏ cuộc.
- Nối đúng thì đường nối hiện khoảng 0,3 giây rồi mất. Hai ô mất ngay lúc chạm, không phải chờ đường nối tắt mới chạm tiếp được. Khi máy xáo lại thì báo ngay trên bàn, vì đầu trang có thể đã cuộn khuất.
- **Cỡ ô** = `min(vừa bề ngang, max(vừa bề dọc, 40px))`, bàn được rộng hơn khung trang như bàn Ghép ảnh. Quanh bàn chừa 0,35 ô cho đường nối vòng ra ngoài. Mức Khó trên điện thoại rộng 360px: ô khoảng 36px, bàn cao khoảng 605px, vừa trọn màn cao 740px; máy thấp hơn thì phải cuộn.
- Mỗi ô là một nút có tên con vật cho trình đọc màn hình, bấm được bằng bàn phím.
- **24 con** (vẽ lại 23/12/2026 vì ANam thấy khó nhìn, nhiều con na ná): vịt, cá voi, ong, rùa, ốc sên, cua, hươu cao cổ, hồng hạc, chim cánh cụt, mèo, cú, gà, heo, cáo, gấu trúc, sư tử, thỏ, ếch, voi, bạch tuộc, bướm, rắn, bọ rùa, sao biển.
  - Bộ cũ có hơn nửa là khuôn mặt tròn nhìn thẳng, nên bỏ chó, trâu, bò, hổ, khỉ, chuột, cá. Bộ mới mỗi con một dáng (nằm ngang, đứng cao, cổ dài, hình sao…); hai con gần màu thì dáng phải khác hẳn, để người mù màu cũng chơi được.
  - Kiểu **cắt giấy** (ANam chọn trong 5 phong cách vẽ thử): màu phẳng, không nét viền, mỗi mảnh đổ bóng mỏng lên mảnh dưới.

### Cách làm
- **`shared/race.js`** (mới): phần ván đua (`startRace`, `apply`, `viewFor`, `forceSkip`, `NONE`, định dạng giờ, các dòng xếp hạng) chuyển từ Ghép ảnh ra đây, hai game dùng chung. `tests/ghepanh.test.js` không phải sửa.
- **`noithu/engine.js`** (thuần, có test): `LEVELS`, `THU`, `start`, và phần chơi trên máy từng người. Bàn là mảng số kể cả một vòng viền trống, 0 là ô trống.
  - `deal(level, seed, stage)`: chia bàn từ hạt giống, mỗi màn một bàn. `mix(cells, W, seed)`: xáo các con còn lại tới khi có nước đi; lần xáo thứ k dùng hạt giống + k.
  - `fall(cells, W, dir)`: dồn các con theo một kiểu. `turnDir` cho biết hướng sắp tới của màn đổi hướng, tính từ số con đã dọn. `LEVELS[].falls` là danh sách màn, thêm màn thì thêm hướng vào đó.
  - `link(cells, W, a, b)`: các điểm gấp của đường nối, `null` nếu không nối được. Tìm theo từng đoạn thẳng, tối đa 3 đoạn, nên luôn ra đường ít gấp nhất.
  - `hint(cells, W)`: một cặp đang nối được, `null` là bàn bí.
- **Hình:** nguồn SVG ở `noithu/ve.js`, xuất bằng `node typhu/ve/xuat.mjs noithu` (hoặc `noithu/meo` cho 1 con) rồi tăng `?v=` của hình trong `main.js` của cả Nối thú và Gom thú, ra `noithu/hinh/<tên>.webp`, 160×160, tổng khoảng 75KB. Tải trước từ phòng chờ. Danh sách tên ở `THU` trong `engine.js`. Bìa `H` ghép từ các ảnh này nên xuất sau khi đổi hình.
- **`noithu/main.js`:** ô là lưới nút HTML, đường nối là một SVG phủ lên. Giữ nguyên bàn giữa các lần `runTable` vẽ lại.
- **Lưu chỗ đang chơi** trên máy từng người (`localStorage`, khoá `bg.noithu`), ghi sau mỗi cặp. Dữ liệu hỏng hoặc khác ván thì bỏ, chia lại từ hạt giống.
- **Báo hết giờ:** máy người chơi gửi `out` kèm điểm và màn. Người hết giờ cũng nằm trong `quit` của `shared/race.js`, phần điểm nằm ở `out` trong `noithu/engine.js`.
- **Báo xong:** gửi lại nếu chủ bàn chưa ghi nhận, như Ghép ảnh.
- **Nối vào dự án:** thẻ ở nhóm "Cờ và trí tuệ" trong `index.html`, bìa `H` trong `shared/ve/bia.js`, bảng game trong `README.md`, số game trong `tests/covers.test.js` từ 17 lên 18. Không sửa `shared/table.js`.

### Đã thử trước
Mô phỏng 300 ván mỗi mức, nối ngẫu nhiên (chưa phải người chơi thật):

| Mức | Cặp nối được lúc đầu, trung bình (ít nhất) | Ván có ít nhất một lần bí | Dò hết cặp trên máy tính |
|---|---|---|---|
| Dễ | 9,2 (2) | 7% | 0,07ms |
| Vừa | 9,7 (3) | 26% | 0,14ms |
| Khó | 18,5 (9) | 5% | 0,47ms |

Mỗi lần bí chỉ cần xáo thử tối đa 3 lượt là có cặp. Cả 900 ván đều dọn hết bàn.

### Rủi ro
- **May rủi:** hai người nối theo thứ tự khác nhau thì có người bị bí, có người không, nên sau lần xáo hai bàn không còn giống nhau.
- **Mức Khó trên điện thoại nhỏ:** ô 36px hơi nhỏ so với ngón tay, chưa thử trên máy thật.
- **Gian lận:** máy chủ bàn tin luôn tin báo xong và điểm từ máy người chơi, như Ghép ảnh.
- **Độ dài thanh giờ** mới chọn theo ước tính, chưa đo với người chơi thật. Sửa ở `secs` và `BONUS` trong `engine.js`.

### Không làm
Bot, chat, gợi ý, nút xáo, bảng kỷ lục.

## Gom thú (ANam chốt, xong 23/12/2026), thư mục `gomthu/`, không có phòng

**Mục đích:** game một người kiểu xếp chồng, gom 3 ô giống nhau (hay gọi là Triple Tile, Tile Master). ANam gửi ảnh mẫu. Đây là game riêng, khác Nối thú.

**Thất bại nếu:** chia ra bàn không có cách dọn hết; ô bị đè mà vẫn lấy được; tải lại trang là mất ván hoặc mất tiến độ; điện thoại phải cuộn mới thấy khay.

### ANam đã chốt
- **Chơi một mình, không cần phòng.** Mở ra là chơi, tiến độ lưu trên máy người chơi. Không có người xem.
- **50 cấp** (lúc đầu 20, ANam muốn nhiều màn hơn), từ 18 ô chồng 2 lớp tới 192 ô chồng 8 lớp. Qua cấp này mới mở cấp sau. Thua thì chơi lại cấp đó với bàn mới.
- **Khay 7 ô**, đủ 3 con giống nhau thì biến mất, đầy khay là thua. Bàn nào chia ra cũng có ít nhất một cách dọn hết.
- **4 trợ giúp mỗi ván:** hoàn tác 3, đưa 3 ô ra khỏi khay 1, gợi ý 2, xáo 3. Không mua thêm, không quảng cáo.
- **Sao:** không dùng trợ giúp 3 sao, dùng 1–3 lần 2 sao, nhiều hơn 1 sao. Thanh tiến độ chạy theo số ô đã dọn.
- **Không giới hạn giờ.**
- **Dùng lại 24 con vật** của Nối thú. Bố cục theo ảnh mẫu, màu sắc và hình làm riêng.

### Luật chi tiết *(em tự quyết)*
- **Hình bàn** của mỗi cấp cố định, đối xứng, có 11 kiểu tự nghĩ (vuông, thoi, chéo, thập, vòng, nơ, đồng hồ cát, sao, bốn đảo, cửa sổ, ba cột). Nhiều cấp từ 21 ghép hai kiểu xen kẽ giữa các lớp. "Bàn mới" là chia lại con vật, hình giữ nguyên. Bàn rộng nhất 7×8 ô.
- **Lớp lẻ lệch nửa ô.** Ô bị ô lớp trên chồng lên dù chỉ một góc thì tối đi và chưa lấy được.
- **Thua** tính sau khi bộ 3 đã biến mất: đang 6 ô mà ô thứ 7 đủ bộ thì không thua. Thua rồi thì không dùng trợ giúp để cứu được.
- **Hoàn tác** lùi được qua cả lúc vừa gom xong một bộ, nhưng không lùi qua lúc lấy ra hay xáo.
- **Lấy ra** đưa 3 ô đầu khay sang một hàng riêng, chạm để lấy lại. Còn ô ở hàng này thì chưa qua cấp.
- **Gợi ý** viền cam mọi ô cần lấy để xong bộ 3 tốn ít ô nhất mà không đầy khay, kể cả ô phải gỡ trước. Không có bộ nào như vậy thì báo và không trừ lượt. Gợi ý chỉ nhìn một bộ, không bảo đảm dẫn tới thắng.
- **Xáo** đổi chỗ các con còn trên bàn, giữ nguyên khay. Xáo xong **không** bảo đảm còn dọn hết được.
- **Cấp nghỉ:** từ cấp 21, cứ 5 cấp có một cấp dễ hơn cấp trước (25, 30, 35, 40, 45). Cấp 50 khó nhất.
- **Thêm cấp sau này** chỉ thêm vào cuối `LEVELS`: chèn vào giữa hay đổi cấp cũ là hỏng ván đang dở và lệch sao. Người đã phá đảo lúc còn ít cấp thì cấp kế tiếp tự mở (`unlocked`).
- **Sao cao nhất** của từng cấp được giữ lại, chơi lại kém hơn không bị mất.

### Cách làm
- **`gomthu/engine.js`** (thuần, có test): `LEVELS`, `layout(level)` (chỗ các ô), `above` (ô nào đè ô nào), `deal(level, seed)`, và ván chơi `start`, `take`, `undo`, `takeOut`, `mix`, `hint`, `restore`. Mỗi hàm trả ván mới, không sửa ván cũ.
- **Chia bàn luôn giải được:** `deal` gỡ thử cả bàn theo một thứ tự hợp lệ, lấy tới đâu gán con vật tới đó, và không bao giờ để khay thử bị đầy. Thứ tự đó là một lời giải; test đi lại lời giải này cho 40 bàn mỗi cấp.
- **Hình các ô vẽ trên canvas**, không vẽ bằng thẻ HTML: 120 ô HTML làm trình duyệt vẽ lại cả bàn 5–7 lượt mỗi lần chạm nên bị giật. Mỗi con được vẽ sẵn thành ảnh, ô đứng yên gộp vào một ảnh, mỗi khung hình chỉ vẽ thêm vài ô đang động, không có gì động thì không vẽ. Chỉ ô bấm được mới có nút trong suốt đặt trên hình, để chạm, dùng bàn phím và trình đọc màn hình.
- **`gomthu/main.js`:** không dùng `runTable`. Lưu ở `localStorage`, khoá `bg.gomthu`: `{ open, stars, game }`, ghi sau mỗi bước. `restore` bỏ ván hỏng hoặc không khớp bàn chia từ hạt giống. Tải lại trang thì không hoàn tác ngược về trước lúc tải được.
- **Trang chủ:** thẻ ghi `bia: 'gomthu'` thay cho `code`, nên không chiếm chữ cái mã phòng nào.
- **Đổi hình con vật** ở Nối thú thì tăng `?v=` ở cả `noithu/main.js` và `gomthu/main.js`.

### Độ khó
Máy chơi thử 100 bàn mỗi cấp, cứ 5 nước thì khoảng 1 nước đi bừa khi khay còn rộng. Đây không phải người thật, chỉ dùng để so cấp này với cấp kia.

| Cấp | Số ô | Thắng khi không trợ giúp | Thắng khi dùng lấy ra, xáo |
|---|---|---|---|
| 1 | 18 | 100% | 100% |
| 10 | 66 | 85% | 100% |
| 15 | 84 | 68% | 100% |
| 20 | 120 | 27% | 86% |
| 24 | 132 | 12% | 70% |
| 25 (nghỉ) | 120 | 36% | 84% |
| 34 | 150 | 30% | 68% |
| 35 (nghỉ) | 147 | 14% | 81% |
| 41 | 156 | 13% | 52% |
| 45 (nghỉ) | 162 | 18% | 66% |
| 50 | 192 | 12% | 35% |

Hình bàn ảnh hưởng nhiều tới độ khó nên hai cấp liền nhau có thể chênh vài phần trăm. Muốn chỉnh thì sửa số ô, số lớp, số loài hoặc hình trong `LEVELS`.

### Không làm
Phòng, người xem, bảng xếp hạng, giới hạn giờ, cứu ván sau khi thua.

## Xếp khối (ANam chốt, xong 23/12/2026), thư mục `xepkhoi/`, không có phòng

**Mục đích:** game một người kiểu kéo khối vào lưới (hay gọi là Block Blast, block puzzle). Thong thả nghĩ, chơi tới khi hết chỗ, cố phá kỷ lục của mình. Khác Ghép ảnh (ghép mảnh thành ảnh) và khác Tetris (khối rơi, sẽ là game riêng làm sau).

**Thất bại nếu:** thả khối mà rơi lệch ô mình nhắm; ngón tay che mất chỗ sắp đặt; nhìn lẫn ô có khối với ô trống; còn chỗ đặt mà máy báo thua; tải lại trang là mất ván, mất kỷ lục hoặc được đổi khối khác; điện thoại phải cuộn mới thấy khay.

### ANam đã chốt
- **Chơi một mình, không cần phòng**, mở ra là chơi, lưu trên máy người chơi, như Gom thú.
- **Lưới 8×8, mỗi lượt 3 khối**, đặt hết cả 3 mới có 3 khối mới. Khối không xoay được. Không giới hạn giờ.
- **Chơi vô tận, lấy kỷ lục.** Chia cấp để đợt sau.
- **Phát khối:** 50 lượt đầu luôn có ít nhất một cách đặt hết cả 3 khối; từ lượt 51 ngẫu nhiên hoàn toàn.
- **Phong cách khối gỗ** (chọn trong 3 bản vẽ thử: khối gỗ, gạch bông, cắt giấy).

### Luật chi tiết *(em đề xuất, ANam đã duyệt)*
- **Xoá:** đầy một hàng ngang hoặc một cột dọc thì cả hàng, cột đó biến mất. Các ô khác đứng yên, không rơi xuống. Một khối làm đầy cả hàng lẫn cột thì xoá cùng lúc.
- **Khối:** 15 kiểu, tính cả các chiều là 37 hình, từ 1 tới 9 ô: thanh 1, 2, 3, 4, 5 ô; vuông 2×2, 3×3; chữ nhật 2×3; góc 3 ô, góc 5 ô; L, J, T, S, Z. Hình nào cũng có cơ hội ra như nhau.
- **"Luôn đặt được"** nghĩa là có một thứ tự và chỗ đặt nào đó cho cả 3 khối, tính cả hàng được xoá giữa chừng. Đặt sai thứ tự hay sai chỗ thì vẫn thua được trong 50 lượt đầu.
- **Điểm:** mỗi ô đặt xuống 1 điểm. Xoá `n` hàng, cột cùng lúc được `10 × n × n` điểm (1 → 10, 2 → 40, 3 → 90). Nhiều khối liền nhau, khối nào cũng xoá được, thì điểm xoá của khối thứ `k` nhân `k`. Khối nào đặt xuống mà không xoá gì thì chuỗi về 0.
- **Thua** khi không khối nào còn trong khay đặt vừa bàn. Xét sau khi đã xoá hàng và, nếu khay trống, sau khi phát 3 khối mới.
- **Kỷ lục** ghi ngay lúc điểm vượt qua, không chờ hết ván.
- **Chơi lại:** nút ở đầu trang, đang chơi dở thì hỏi lại. Không có hoàn tác.

### Giao diện *(em đề xuất, ANam đã duyệt)*
- Từ trên xuống: kỷ lục và điểm, bàn 8×8, khay 3 khối. Vừa một màn hình điện thoại, không phải cuộn. Điện thoại xoay ngang thì khay nằm bên phải bàn. Khay cùng màu tối với ô trống để khối gỗ sáng cũng nổi.
- **Kéo khối** từ khay lên bàn. Khối đang kéo to bằng cỡ thật trên bàn; trên điện thoại nằm cao hơn ngón tay để không bị che.
- **Bóng mờ** hiện ở chỗ khối sẽ rơi vào, hàng và cột sắp xoá có viền cam. Chỗ không đặt được thì không có bóng; thả ra thì khối về lại khay, không mất gì.
- **Khối trong khay hiện không đặt vừa chỗ nào thì mờ đi**, để biết mình sắp thua vì khối nào.
- **Gỗ:** ô trống là lòng bàn tối màu, khối là gỗ sáng, để không nhìn lẫn (bản vẽ thử đầu có ô trống màu sáng nên gỗ sáng bị chìm). 6 màu gỗ theo kiểu khối, chỉ để trang trí. Ô trống `#3d2614`; gỗ `#b5613a`, `#c98242`, `#d99a4e`, `#e3b673`, `#efd09a`, `#bd7a55`, đều tương phản với ô trống từ 3:1 trở lên. Vân gỗ, mép sáng ở trên, mép tối ở dưới.
- **Chuyển động:** xoá thì các ô thu nhỏ rồi mất trong khoảng 0,25 giây, hiện số điểm vừa được. Đặt khối kế tiếp không phải chờ. Máy bật giảm chuyển động thì bỏ hiệu ứng.
- **Âm thanh** dùng tiếng có sẵn trong `shared/sound.js`.
- **Không kéo được thì chạm:** chạm khối để cầm, chạm bàn để đặt, chạm lại khối để bỏ.
- **Bàn phím và trình đọc màn hình:** Tab tới khối trong khay, Enter để cầm, phím mũi tên dời bóng, Enter để đặt, Esc để bỏ. Lúc cầm bằng chạm hay bằng phím, chỗ không đặt được có viền đỏ đứt nét. Đặt xong thì đọc điểm và số hàng vừa xoá.
- **Hết ván:** bảng đè lên bàn ghi điểm, kỷ lục (báo riêng nếu vừa phá) và nút Chơi lại.

### Cách làm
- **`xepkhoi/engine.js`** (thuần, có test):
  - `SHAPES`: 37 hình, mỗi hình là các ô và màu gỗ. Thêm hình thì chỉ thêm kiểu vào cuối `KINDS`, vì ván lưu trên máy ghi số thứ tự của hình.
  - Ván: `{ cells, tray, turn, score, run, over }`. `cells` là mảng 64 số, 0 là trống, 1–6 là màu gỗ; `tray` là 3 mã khối, `null` là đã đặt; `turn` đếm từ 1, tăng mỗi lần phát 3 khối; `run` là chuỗi đang có, kéo dài qua cả lượt sau.
  - `start(rand)`, `fits(cells, id, x, y)`, `hasRoom(cells, id)`, `land(cells, id, x, y)` (bàn sau khi đặt và các ô bị xoá, màn chơi dùng để vẽ viền cam), `put(s, slot, x, y, rand)`, `solvable(cells, ids)`, `deal(cells, turn, rand)`, `restore(data)`. Hàm trả ván mới, không sửa ván cũ; đặt sai chỗ thì trả lại đúng ván cũ, như `take` của Gom thú.
  - `rand` mặc định là `Math.random`, test truyền `rng(seed)` của `shared/util.js`.
  - `deal` trong 50 lượt đầu: bốc 3 khối rồi thử mọi cách đặt, không được thì bốc lại, tối đa 60 lần. Quá 60 lần thì phát ba khối 1 ô: chắc chắn đặt được, vì hàng nào cũng còn ít nhất một ô trống nên bàn luôn còn từ 8 ô.
- **`xepkhoi/main.js`:** không dùng `runTable`. Bàn vẽ trên một canvas, chỉ vẽ lại khi bóng đổi chỗ hoặc có hiệu ứng; mỗi lần vẽ khoảng 0,2ms trên máy tính nên không cần vẽ sẵn từng màu gỗ thành ảnh. Khối đang kéo là một canvas riêng nằm trên cùng, chỉ dời chỗ chứ không vẽ lại. Kéo bằng pointer events, nghe ở `window` như Ghép ảnh. Gỗ vẽ bằng code, không thêm file ảnh.
- **Lưu** ở `localStorage`, khoá `bg.xepkhoi`: `{ best, was, game }`, ghi sau mỗi lần đặt; `was` là kỷ lục trước ván này, để tải lại trang vẫn báo đúng kỷ lục mới. Khay cũng được lưu nên tải lại trang không đổi được khối. `restore` bỏ ván hỏng.
- **Nối vào dự án:** thẻ ở nhóm "Cờ và trí tuệ" trong `index.html` với `bia: 'xepkhoi'`; bìa `xepkhoi` trong `shared/ve/bia.js`, xuất bằng `node typhu/ve/xuat.mjs bia/xepkhoi`; bảng game trong `README.md`; số game trong `tests/covers.test.js` và chú thích trong `xuat.mjs` từ 19 lên 20.
- **Không tách phần dùng chung với Tetris từ bây giờ.** Lúc làm Tetris thấy phần nào trùng thật thì mới chuyển sang `shared/`.

### Test
`tests/xepkhoi.test.js`: xoá hàng, xoá cột, xoá cả hai cùng lúc; điểm và chuỗi; đặt sai chỗ thì ván giữ nguyên; thua đúng lúc và không thua khi còn chỗ; khay chỉ phát lại khi đã trống; 50 lượt đầu khối phát ra luôn đặt hết được; từ lượt 51 không còn kiểm tra; `restore` nhận ván đúng và bỏ ván hỏng.

### Đã thử trước
Máy chơi, không phải người thật, chỉ dùng để so các cách với nhau. "Nhanh" là nhìn từng khối một, "kỹ" là tính trước cả 3 khối. Số ở giữa (trung vị):

| Cách phát khối | Nhanh | Kỹ |
|---|---|---|
| Ngẫu nhiên hoàn toàn | 14 lượt | 191 lượt, 10% số ván thua trong 39 lượt đầu |
| Luôn đặt được | 19 lượt | không bao giờ thua |
| **50 lượt đầu luôn đặt được** | 16 lượt | 202 lượt, 10% số ván thua trong 68 lượt đầu |

Điểm với luật ở trên: nhanh khoảng 570 (500 ván), kỹ khoảng 5.700–8.900 (4 đợt, mỗi đợt 40 ván). Chuỗi dài nhất trong ván thường là 3 với nhanh, 4–5 với kỹ, nên điểm nhân không vọt lên quá đà. Khoảng 1/3 điểm đến từ ô đặt xuống. Trong khoảng 26.000 lần phát có bảo đảm, chưa lần nào phải dùng tới ba khối 1 ô. Engine thật phát hơn 318.000 lần, chậm nhất 1,8ms trên máy tính.

### Rủi ro
- **Từ lượt 51 có thể thua vì xui**, dù xếp tốt. Đây là cái giá để ván có điểm dừng.
- **Độ dài ván và mức điểm** mới đo bằng máy chơi, người thật có thể khác.
- **Cỡ ô, khoảng nhích khối khỏi ngón tay** phải thử trên điện thoại thật mới chắc; mới thử bằng trình duyệt giả lập cỡ 320×568, 360×640, 375×812 và xoay ngang 740×360.

### Không làm
Chia cấp, trợ giúp, hoàn tác, xoay khối, phòng, người xem, bảng xếp hạng, giới hạn giờ.

## Xếp gạch (ANam chốt, xong 23/12/2026; bàn to hơn, nút mới, đua tới điểm đích: cùng ngày; đích 10.000: 24/12/2026), mã phòng `R`, thư mục `xepgach/`

**Mục đích:** game khối rơi kiểu Tetris để cả hội đua. Mọi người nhận cùng một chuỗi khối, mỗi người xếp trên máy mình, ai đạt 10.000 điểm trước thì thắng.

**Thất bại nếu:** hai người nhận hai chuỗi khối khác nhau; bấm nút mà khối đi lệch hoặc đi chậm; hai máy rơi hai tốc độ khác nhau; về đích mà không được ghi nhận; tải lại trang hay tắt màn hình để câu giờ được; điện thoại phải cuộn mới thấy nút.

### ANam đã chốt
- **Cả hội đua, 1–8 người**, 1 người là tự luyện.
- **Đua tới 10.000 điểm** (bản đầu 5.000, ANam thấy hơi thấp), **khối rơi đều một nhịp cả ván, không tăng tốc.** Hai bản trước tăng tốc dần và so điểm, ANam chơi thử thấy tăng quá nhanh nên đổi. Không có hàng rác gửi sang người khác.
- **Không có bóng khối** (hình mờ báo chỗ khối sẽ rơi vào). **Có ô xem khối kế tiếp.**
- **Điều khiển bằng nút bấm** trên điện thoại, không vuốt.
- **Sau khi chơi thử:** bàn nhiều hàng, nhiều cột hơn 9×18; **nút xuống là rơi thẳng xuống đáy** (bản đầu là rơi nhanh khi giữ); nút đẹp hơn, đặt thuận tay người chơi điện thoại.
- **Mọi khối cùng một màu, tông tối.** Nền trang và bàn theo chế độ sáng, tối của web.

### Luật chi tiết *(em đề xuất, ANam đã duyệt)*
- **Bàn:** 11 cột × 20 hàng. **Khối:** 7 kiểu, mỗi kiểu 4 ô. Đã cân nhắc 12×22: ô trên điện thoại nhỏ thêm khoảng 2px.
- **Chuỗi khối** tính từ hạt giống của ván: cứ 7 khối liền nhau thì đủ cả 7 kiểu, thứ tự xáo ngẫu nhiên. Không ai phải chờ quá lâu một kiểu khối.
- **Xoay** một chiều theo kim đồng hồ. Vướng tường hay vướng gạch thì thử nhích ngang 1 rồi 2 ô; vẫn vướng thì không xoay.
- **Thả:** khối rơi thẳng xuống đáy và nằm luôn, không sửa được. Khối vừa hiện ra chưa tới 0,15 giây thì nút này chưa ăn, để bấm trễ hay bấm đúp không làm mất oan khối sau.
- **Chạm đáy** còn được dịch và xoay trong 0,5 giây rồi mới nằm. Dịch hay xoay không làm giờ chờ này tính lại từ đầu.
- **Tốc độ:** 1 giây một hàng, cả ván như nhau. Tính theo đồng hồ chung của ván.
- **Điểm:** xoá 1, 2, 3, 4 hàng cùng lúc được 100, 300, 500, 800, nên xếp chờ xoá nhiều hàng thì tới đích nhanh hơn.
- **Về đích:** đủ 10.000 điểm là dừng, máy chủ bàn ghi giờ. Ai tới trước thì thắng, những người còn lại chơi tiếp để xếp hạng, như Nối thú.
- **Hết chỗ** khi khối mới không còn chỗ hiện ra, hoặc khối nằm xuống mà còn thò lên trên nóc. Người đó dừng, giữ điểm, xếp sau những người đã về đích. Không ai về đích thì ai nhiều điểm nhất thắng, bằng điểm thì cùng thắng. Không ai có điểm thì không ai thắng.
- **Chơi một mình:** về đích thì tính thắng và báo giờ; hết chỗ thì chỉ báo điểm.
- **Không có tạm dừng.** Tắt màn hình, sang app khác hay tải lại trang thì khối vẫn rơi theo đồng hồ chung; quay lại là thấy bàn đúng lúc đó.
- **Bỏ cuộc, bỏ qua người offline** (không giữ điểm), **người vào giữa ván:** giống Ghép ảnh, Nối thú.

### Giao diện *(em đề xuất, ANam đã duyệt)*
- **Bàn bên trái, cột thông tin hẹp bên phải:** khối kế tiếp, điểm, điểm đích, đồng hồ, Bỏ cuộc.
- **Nút cho hai ngón cái:** góc trái dưới là trái, phải; góc phải dưới là xoay (màu cam, bấm nhiều nhất); **nút thả cao, nằm ngay trên nút xoay**, tách riêng vì bấm nhầm là không sửa được. Bỏ cuộc ở phía trên, cách nút thả ít nhất 50px khi chơi dọc. Nút nổi như viên gạch, bấm thì lún xuống.
- **Đang chơi thì thu gọn lề trang** (lớp `dang-xep` ở `body`) để dành chỗ cho bàn.
- **Cỡ ô** to nhất có thể mà không phải cuộn: khoảng 25px ở màn 360×640, 26px ở 390×664, 21px ở 320×568. Điện thoại xoay ngang thì trái, phải nằm bên trái bàn, thả và xoay nằm bên phải; ô chỉ còn khoảng 15px nên chơi dọc hợp hơn.
- **Nút ăn ngay lúc chạm xuống**, không chờ nhấc tay. Giữ nút trái hoặc phải thì sau 0,25 giây khối đi tiếp, 0,08 giây một ô. Bấm được hai nút cùng lúc.
- **Bàn phím:** ← → dịch, ↑ xoay, ↓ thả.
- **Gạch bông:** mọi khối chung một màu xanh ngọc đậm và một hoa văn bốn cánh nhạt hơn. Viên gạch dựng 3D được làm tối lại (ANam chốt 24/12/2026, bản đầu chói mắt); màu trung bình so với nền là 4,2:1 ở giao diện tối và 3,6:1 ở giao diện sáng, làm tối thêm thì chìm vào nền tối. Các kiểu khối phân biệt bằng hình dáng. **Khối đang rơi có viền nổi**, vì trùng màu với gạch đã xếp; nằm xuống thì mất viền.
- **Sáng, tối** theo máy người chơi như `shared/ui.css`; đổi giữa ván thì bàn vẽ lại ngay. Màu khai báo bằng biến CSS trong `index.html`, canvas đọc từ đó:

| | Nền bàn | Gạch | Hoa văn | Viền khối đang rơi | Gạch so với nền |
|---|---|---|---|---|---|
| Sáng | `#eadfcb` | `#1f4f4a` | `#8fc0b5` | `#c2470a` | 7,0:1 |
| Tối | `#0f0c0a` | `#26695f` | `#7fb5a9` | `#fff6e0` | 3,0:1 |

  Chế độ tối không làm gạch đậm hơn mức này được nữa, sẽ chìm vào nền.
- **Không giống Tetris về hình thức:** tên riêng, bàn không phải 10×20, hoa văn tự vẽ, các khối không chia màu theo kiểu.
- **Xoá hàng** thì các ô loé lên rồi mất trong khoảng 0,2 giây, khối sau vẫn rơi, không phải chờ. Máy bật giảm chuyển động thì bỏ hiệu ứng.
- **Không hiện điểm người khác khi mình còn chơi**, chỉ có tiếng báo khi có người về đích hoặc dừng. Dừng rồi thì thấy ai đã về đích sau bao lâu, ai hết chỗ, còn chờ ai.
- **Âm thanh** dùng tiếng có sẵn trong `shared/sound.js`.

### Cách làm
- **`xepgach/engine.js`** (thuần, có test):
  - Phần ván: `start`, `apply`, `viewFor`, `forceSkip` trên `shared/race.js`. Thao tác `done` khi về đích, `out` kèm điểm khi hết chỗ, như Nối thú. Điểm đích là `TARGET`, nhịp rơi là `FALL`.
  - Phần chơi trên máy từng người: `pieceAt(seed, n)` cho khối thứ `n`; `open(seed)`, `move`, `turn`, `drop`, `step(game, ms)`. `step` tính một lần mọi hàng đã rơi tới giờ `ms`, nên vẽ nhanh hay chậm, tắt màn hình hay tải lại trang đều ra cùng kết quả. Hàm trả ván mới, không sửa ván cũ.
- **`shared/race.js`:** chuyển `crown` (không ai xong thì người nhiều điểm nhất thắng) từ `noithu/engine.js` sang đây, hai game dùng chung. Luật Nối thú không đổi, `tests/noithu.test.js` không phải sửa.
- **`xepgach/main.js`:** `runTable` như Nối thú. Bàn là một canvas, vẽ theo `requestAnimationFrame`, chỉ vẽ lại khi có gì đổi. Thêm một nhịp 1 giây để máy tính ẩn tab vẫn tự chạy tới hết ván.
- **Lưu chỗ đang chơi** ở `localStorage`, khoá `bg.xepgach`, ghi mỗi khi một khối nằm xuống. Dữ liệu hỏng hoặc khác ván thì bỏ.
- **Báo về đích, báo hết chỗ:** gửi lại nếu chủ bàn chưa ghi nhận, như Nối thú.
- **Nối vào dự án:** thẻ ở nhóm "Cờ và trí tuệ" trong `index.html` với `code: 'R'`; bìa `R` trong `shared/ve/bia.js`, xuất bằng `node typhu/ve/xuat.mjs bia/R`; bảng game trong `README.md`; số game trong `tests/covers.test.js` và chú thích trong `bia.js`, `xuat.mjs` từ 20 lên 21.

### Test
`tests/xepgach.test.js`: cùng hạt giống ra cùng chuỗi, 7 khối liền nhau đủ 7 kiểu; rơi đều một nhịp ở đầu và cuối ván; dịch và xoay sát tường, sát gạch; thả thẳng, bấm đúp không mất khối sau; xoá 1 tới 4 hàng và điểm; chạm đáy chờ đúng giờ, dịch không kéo dài giờ chờ; `step` một lần hay nhiều lần nhỏ ra cùng kết quả; đủ điểm đích thì dừng; hết chỗ đúng lúc; ván luôn tự hết khi không ai bấm; về đích trước thì thắng, không ai về đích thì xét điểm, bỏ cuộc, bỏ qua người offline; `out` sai dữ liệu bị từ chối.

### Đã tìm hiểu trước: luật thi đấu
| Thể thức | Cách thắng | Dùng gì cho game này |
|---|---|---|
| Sprint | Xoá đủ 40 hàng nhanh nhất, khối rơi chậm và đều, hết chỗ thì không tính | Rơi đều, đo thời gian tới đích |
| Ultra | Nhiều điểm nhất trong 2 phút | Không dùng |
| Giải vô địch CTWC 2026 | Đấu đôi, điểm cao hơn thắng, hai người cùng một chuỗi khối | Cùng một chuỗi khối |

Nguồn: thectwc.com/rules, tetris.com (Tetris Fire TV), tetrowars.com/wiki/sprint (wiki cộng đồng). Em đề xuất đích là 40 hàng như Sprint, **ANam chọn đua theo điểm**.

### Đã thử trước
Máy chơi giả lập có thời gian nghĩ, nhịp bấm và tỉ lệ đặt nhầm, chưa phải người thật. Mỗi kiểu 40 ván, số ở giữa (trung vị):

| Người chơi giả lập | Nghĩ / bấm mỗi lần / đặt nhầm | Tới 10.000 điểm sau | Tới được đích |
|---|---|---|---|
| Mới chơi | 1,1 giây / 0,3 giây / 25% | 9,4 phút | 45% |
| Vừa | 0,65 / 0,19 / 12% | 5,4 phút | 100% |
| Giỏi | 0,35 / 0,12 / 4% | 3,2 phút | 100% |

Đích 8.000 thì lần lượt là 7,6, 4,4 và 2,5 phút, người mới chơi tới được đích 57% số ván.

### Đã chạy thử
Trên Chrome giả lập điện thoại:
- Bàn và 4 nút vừa một màn, không phải cuộn, ở 320×568, 360×560, 360×672, 375×553, 390×664, 412×760, 1280×800 và xoay ngang 740×360, 844×390. Nút nhỏ nhất rộng 54px.
- Cảm ứng: giữ nút trái thì khối đi sau 0,02 giây, đi tiếp ở 0,26 rồi 0,34 giây; trượt ngón khỏi nút rồi nhấc thì không kẹt; giữ phải và bấm xoay cùng lúc được; chạm đúp nút thả chỉ thả một khối.
- Máy tự chơi tới lúc hết chỗ (1.212 khối, luật cũ) và tới lúc về đích (131 khối, đích 5.000), đối chiếu từng khối: hình vẽ, điểm khớp với luật.
- Phòng 3 người: một người về đích, một người hết chỗ, một người tải lại trang rồi bỏ cuộc; xếp hạng đúng. Chủ bàn huỷ ván thì ván dừng hẳn.

### Rủi ro
- **Thả nhầm cột** dễ xảy ra vì không có bóng khối báo chỗ rơi. ANam chọn cách này sau khi chơi thử.
- **Người về đích sớm phải chờ** người chậm nhất, có thể vài phút. Muốn ván ngắn hơn thì hạ `TARGET` trong `engine.js`.
- **Người giỏi gần như luôn thắng**, vì cả phòng nhận cùng chuỗi khối nên không còn may rủi.
- **Số đo từ máy chơi giả lập**; cỡ nút, cỡ ô và cảm giác bấm phải thử trên điện thoại thật.
- **Bản quyền:** toà Mỹ năm 2012 (Tetris v. Xio) từng coi bàn 20×10, bóng khối, ô khối kế tiếp là phần hình thức được bảo vệ. Game này đã tránh các phần khác, riêng ô khối kế tiếp ANam chọn giữ. Đây là tìm hiểu của người viết code, không phải tư vấn pháp lý.
- **Gian lận:** máy chủ bàn tin điểm từ máy người chơi, như Nối thú.

### Không làm
Hàng rác, bóng khối, rơi nhanh khi giữ nút, giữ khối để dành, xoay ngược chiều, tạm dừng, chọn mức khó, bot, bảng kỷ lục.

## Các game còn lại: vẽ lại cho đồng bộ (ANam giao làm hết, xong 24/12/2026)

**Vì sao:** bìa trang chủ, 12 nhân vật, Cờ Tỷ Phú, Cờ cá ngựa, Cờ vua đã có khối và vật liệu thật, còn bên trong vài game vẫn là nét phẳng, emoji hoặc ô trơn. Luật, engine, bot, bố cục giữ nguyên.

| Game | Hình mới | Nguồn vẽ |
|---|---|---|
| 6 game bài tây | J, Q, K là Áo dài khăn đóng, Áo dài, Ông Địa như trên bìa, áo đỏ cho ♥♦, xanh cho ♠♣; dùng thẳng ảnh `shared/nhanvat/` nên đổi nhân vật thì lá bài đổi theo | `shared/playingcard.js` |
| Ma Sói | 16 chân dung vai thay emoji: thẻ vai, bảng luật, cài đặt, kết quả | `masoi/ve.js` |
| Dò mìn | Ô cỏ, ô đất, mìn, cờ đuôi nheo, khung gỗ | `shared/ve/do3d.py` |
| Cờ ca rô | Tập giấy ô ly, X và O viết tay, gạch ngang 5 quân thắng; vẽ ngay trong trang, không có ảnh | `caro/main.js`, `caro/index.html` |
| BANG! | 59 lá có khối, 36 chân dung nhân vật (trước đây chỉ có chữ) ở bước chọn, bảng Nhân vật và khung của mình | `loanda/ve.js` |
| Cờ tướng | Bàn gỗ khắc nét, 14 quân gỗ | `shared/ve/do3d.py` |
| Xếp khối, Xếp gạch | Khối gỗ 6 màu, ô trống lõm, viên gạch bông | `shared/ve/do3d.py` |
| Exploding Kittens, UNO | 13 lá mèo có lông; 54 lá UNO có khối | `bomxit/ve.js`, `sacbai/ve.js` |

### Sửa hình
- **Vẽ bằng code SVG** (`ve.js`): chạy `node typhu/ve/xuat.mjs masoi` (hoặc `loanda`, `bomxit`, `sacbai`; thêm `/tên` để xuất một hình, ví dụ `loanda/nv-belle`), rồi tăng `VAI_V` (Ma Sói) hoặc `PIC_V` (3 game kia).
- **Dựng bằng Blender** (`shared/ve/do3d.py`): chạy `blender -b --factory-startup --python-exit-code 1 -P shared/ve/do3d.py -- domin` (hoặc `cotuong`, `xepkhoi`, `xepgach`, thêm `/tên` cho một hình), rồi tăng `?v=` của ảnh trong game đó. Script đọc cỡ bàn từ `cotuong/board.js` và màu gỗ từ `WOOD` trong `xepkhoi/main.js`.
- `tests/hinh.test.js` báo nếu thiếu ảnh.

### Cách làm *(em tự quyết)*
- `shared/ve/khoi.js` nhận hình nét phẳng khung 64×64, bỏ viền đen, chiếu sáng từng mảnh và đổ bóng, nên hình cũ của BANG!, Exploding Kittens được dùng lại. `shared/ve/chandung.js` là đồ nghề chân dung chung của Ma Sói và BANG!.
- Lật gương (`scale(-1 1)`) một hình có bộ lọc chiếu sáng thì Chrome tô đen; xoay kèm một góc rất nhỏ là hết.
- **Dung lượng đã đo:** BANG! 688KB (chỉ tải lá đang hiện), UNO 444KB (tải trước từ phòng chờ vì số nằm trong ảnh), Ma Sói 148KB, Exploding Kittens 108KB, bốn game dựng 3D cộng lại khoảng 420KB.
- **Giữ nguyên, không vẽ lại:** Cờ Tỷ Phú, Cờ cá ngựa, Cờ vua, Nối thú, Gom thú, Ghép ảnh, 12 nhân vật, tranh bìa, mặt bàn đánh bài.
