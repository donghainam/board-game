# Thiết kế Board Game Hội Bạn

Tài liệu ghi luật và quyết định thiết kế **đang dùng** của dự án. Quyết định nào bị thay thì sửa thẳng vào mục của nó, không giữ bản cũ; cần xem lại thì tra lịch sử git. Phần ghi *(em tự quyết)* là quyết định của người viết code, chưa được chủ dự án nêu rõ.

## Mục lục

- [Nền tảng chung](#nền-tảng-chung)
- [Trang chủ, âm thanh, chuyển động](#trang-chủ-âm-thanh-chuyển-động)
- [Các game bài: phần dùng chung](#các-game-bài-phần-dùng-chung)
- [Tiến Lên miền Nam](#tiến-lên-miền-nam)
- [Cờ tướng](#cờ-tướng)
- [Cờ cá ngựa](#cờ-cá-ngựa)
- [UNO](#uno)
- [Exploding Kittens](#exploding-kittens)
- [Ma Sói](#ma-sói)
- [Cờ Tỷ Phú](#cờ-tỷ-phú)
- [BANG!](#bang)
- [Cờ vua](#cờ-vua)
- [Bot cờ vua, cờ tướng 3 mức](#bot-cờ-vua-cờ-tướng-3-mức)
- [Học thế cờ (cờ vua, cờ tướng)](#học-thế-cờ-cờ-vua-cờ-tướng)
- [Tiến Lên miền Bắc](#tiến-lên-miền-bắc)
- [Phỏm (Tá lả)](#phỏm-tá-lả)
- [Tấn](#tấn)
- [Sâm Lốc](#sâm-lốc)
- [Ba Cây (Bài cào)](#ba-cây-bài-cào)
- [Cờ ca rô](#cờ-ca-rô)
- [Dò mìn](#dò-mìn)
- [Ghép ảnh](#ghép-ảnh)
- [Nối thú](#nối-thú)
- [Gom thú](#gom-thú)
- [Xếp khối](#xếp-khối)
- [Xếp gạch](#xếp-gạch)
- [Hình ảnh](#hình-ảnh)

## Nền tảng chung

### Mục đích

ANam muốn một trang board game tiếng Việt của riêng mình, để **chơi với hội bạn khi ngồi chung một phòng, mỗi người dùng điện thoại riêng**. Mở link là chơi được: không cần đăng nhập, không cần cài app.

Trang có 21 game; danh sách, số người và mã phòng nằm ở [README](../README.md).

### Thất bại nếu

(dù về kỹ thuật vẫn chạy)
- Người chơi nhìn được bài của người khác, kể cả khi mở DevTools hoặc đọc network. Bài chỉ được gửi tới đúng máy người cầm bài đó.
- Vào phòng mất hơn khoảng 30 giây hoặc phải thao tác rối.
- Đang chơi mà một người rớt mạng thì cả ván hỏng.
- Trên điện thoại dọc, bài bị tràn màn hình hoặc nút quá nhỏ, khó bấm.
- Có nước đi sai luật mà máy vẫn chấp nhận, kể cả khi máy người chơi bị sửa code.
- Máy người chơi tự gieo xúc xắc, tự trộn hoặc tự bốc bài. Các việc này chỉ xảy ra trên máy chủ bàn.
- Người xem đi được quân của người đang chơi.

### Không làm (đã chốt với ANam)

- Đăng nhập, tài khoản, lưu lịch sử lên server.
- Chip ảo, tiền cược. Điểm chỉ để xếp hạng trong buổi chơi.
- Màn hình chung (TV/laptop).
- Code lấy từ repo gốc `mangomint1805/bgvn`. Toàn bộ viết lại từ đầu.
- Sảnh chung, chat, thống kê online, thử thách hằng ngày.

### Ràng buộc

- **Hosting:** GitHub Pages, chỉ có file tĩnh, không có server riêng.
- **Mạng:** PeerJS (WebRTC P2P). Dùng broker miễn phí mặc định của PeerJS (`0.peerjs.com`) để các máy tìm thấy nhau.
- **Thiết bị:** điện thoại, màn hình dọc, Chrome/Safari bản mới. Máy tính chỉ cần dùng được, không cần đẹp.
- **Ngôn ngữ giao diện:** tiếng Việt.
- **Code:** HTML, CSS, JavaScript thuần, không framework, không bước build. PeerJS và thư viện QR chép sẵn trong `shared/lib/`, tên file ghi rõ phiên bản (ANam chốt 25/12/2026): trước đây nạp từ jsDelivr, bên đó chậm là trang trắng. Nâng phiên bản thì lấy file từ npm, đổi tên file ở `shared/lib/`, trong các `index.html`, `shared/lobby.js` và `tests/lib.test.js`.

### Mô hình "chủ bàn"

- Người tạo phòng là **chủ bàn (host)**, đồng thời là một người chơi bình thường.
- Máy chủ bàn giữ toàn bộ trạng thái ván và chạy engine luật. Các máy khác chỉ gửi **ý định** (ví dụ "đánh các lá X, Y" hoặc "bỏ lượt"). Chủ bàn kiểm tra hợp lệ rồi gửi lại trạng thái.
- Mỗi máy chỉ nhận **góc nhìn của riêng mình**: bài trên tay mình, số lá còn lại của người khác, các lá đã đánh trên bàn.
- Giữa ván chạm "← Trang chủ" thì hỏi lại trước khi rời (nút quay lại của trình duyệt thì không hỏi được).
- Chủ bàn bị rớt mạng hoặc đóng trang thì cả phòng dừng. Không làm cơ chế chuyển chủ bàn sang máy khác. Khi chủ bàn mở lại trang thì phòng tiếp tục (xem "Rớt mạng và vào lại").

### Vào phòng

- Lần đầu mở trang, người chơi nhập **biệt danh** và **chọn nhân vật** (ANam chốt: dùng chung mọi game, cho phép trùng). Cả hai lưu trong `localStorage` (`bg.name`, `bg.avatar`); đổi lại bằng link "đổi tên / nhân vật" ở màn chọn phòng, hoặc nút **"Đổi nhân vật"** cạnh tên mình trong danh sách ghế ở sảnh chờ (mở lưới 20 nhân vật ngay trong sảnh; chủ bàn sửa ghế mình, người khác gửi tin `{ t: 'avatar' }`, chủ bàn kiểm tra id rồi cập nhật ghế; nối lại mạng thì `hello` gửi nhân vật mới nhất). Máy đã có tên nhưng chưa chọn nhân vật thì được hỏi 1 lần, tên điền sẵn.
  - 20 nhân vật nét Việt (`shared/avatars.js`): tóc ngắn, mũ lưỡi trai, búi hai bên, nón lá, tóc dài kẹp nơ, kính cận, áo dài khăn đóng, áo dài, mũ bảo hiểm, khăn rằn, tóc tết, Ông Địa, bà cụ, Chị Hằng, trà sữa, đầu bếp, Thánh Gióng, chú Tễu, Ông Táo, múa lân. Lưới dài hơn một màn hình điện thoại nên nút **Tiếp tục** ghim ở đáy. Hình là ảnh xuất sẵn, xem mục [Hình ảnh](#hình-ảnh). Cờ Tỷ Phú và Cờ cá ngựa tô áo theo màu người chơi; game khác dùng màu áo riêng của nhân vật.
  - Nhân vật gửi kèm `hello` (`avatar`); chủ bàn chỉ nhận id có trong danh sách rồi lưu vào ghế. Bot được gán ngẫu nhiên 1 nhân vật chưa ai chọn. Ghế chưa có nhân vật (máy bản cũ) lấy theo số ghế.
  - Danh sách ghế ở màn chờ hiện mặt nhân vật cạnh tên. Game lấy nhân vật qua `avatarOf(id)` của `runTable`; Cờ Tỷ Phú dùng làm quân cờ trên bàn và ảnh trên thẻ người chơi.
- Chủ bàn bấm "Tạo phòng" và nhận **mã 5 ký tự** (chữ in hoa và số, bỏ các ký tự dễ nhầm như 0/O, 1/I). Mã này cũng chính là PeerJS id của chủ bàn, có thêm tiền tố riêng của dự án.
- Màn chờ của chủ bàn hiện mã phòng, **mã QR** và nút copy link `…/tienlen/?phong=ABCDE`.
- Nút **Chia sẻ** mở bảng chia sẻ của điện thoại (Zalo, Messenger…) kèm tên game, mã phòng và link; máy không hỗ trợ thì chỉ còn Copy link. Link gửi đi hiện tên game, mô tả và ảnh bìa nhờ các thẻ `og:` trong từng `index.html`. **Không đặt `og:url`**: Facebook sẽ gom mọi link mời về một trang và rơi mất mã phòng.
- Người khác vào phòng bằng một trong ba cách: nhập mã, quét QR hoặc mở link.
- Chủ bàn bấm "Bắt đầu" khi đủ số người của game.
- **Mã phòng:** ký tự đầu là mã game (`T` = Tiến Lên miền Nam). Nhờ vậy trang chủ biết phải chuyển tới game nào mà không cần hỏi mạng. *(em tự quyết)*
- **Vào phòng giữa ván:** người mới chỉ được ngồi vào từ ván sau. Phòng đủ người thì từ chối người mới. *(em tự quyết)*
- **Rời phòng hẳn:** chủ bàn có nút "Mời ra" giữa hai ván để giải phóng ghế.

### Rớt mạng và vào lại

- Mỗi máy có một `playerId` ngẫu nhiên lưu trong `localStorage`. Khi vào lại phòng với cùng `playerId` thì người đó ngồi lại đúng ghế cũ và nhận lại đúng bài. Mã ghế cả phòng đều thấy nên mỗi máy còn một bí mật riêng, sai là không vào được ghế đó; mã ghế bot (`bot-…`) thì không máy nào vào được.
- Đến lượt một người đang rớt mạng thì cả bàn **chờ**. Chủ bàn có nút "Bỏ lượt hộ" để ván không bị kẹt. Cờ tướng, Cờ vua, Cờ ca rô, Dò mìn không có nút này, chủ bàn dùng **Huỷ ván** trong menu ⚙️.
- Chủ bàn lưu trạng thái ván vào `localStorage` sau mỗi nước đi. Nếu chủ bàn tải lại trang thì phòng mở lại với cùng mã và các máy khác tự kết nối lại. Bản lưu của phòng đã đóng hoặc đã bỏ được dọn ở lần mở phòng kế tiếp (`dropOldRooms` trong `shared/lobby.js`), kẻo đầy bộ nhớ thì ván đang chơi lưu hỏng mà không báo.
- Không đặt giới hạn thời gian cho mỗi lượt, vì ngồi chung phòng, giục nhau trực tiếp được. *(em tự quyết)*

### Cài ra màn hình chính, chơi khi mất mạng

ANam duyệt 25/12/2026.

- **Cài:** Android mở trang chủ bằng Chrome, chọn "Thêm vào màn hình chính"; iPhone mở bằng Safari, bấm Chia sẻ rồi "Thêm vào MH chính". Không bắt buộc, mở link vẫn chơi như cũ. Khai báo ở `manifest.webmanifest`.
- **Mất mạng** (`sw.js`): trang chủ, Gom thú, Xếp khối mở được; game cần phòng thì hiện "Mất mạng rồi" kèm lối về trang chủ. Có mạng thì luôn lấy bản mới, bản lưu chỉ dùng khi mất mạng, nên không lo kẹt bản cũ.
- Bản lưu khoảng 1 MB, tải khi mở Gom thú, Xếp khối, hoặc mở trang chủ từ app đã cài; người khác không phải tải thêm.
- Thêm file mà 3 trang này cần thì ghi vào `FILES` trong `sw.js`; `tests/offline.test.js` báo nếu thiếu.
- Trên iPhone, app cài ra và Safari lưu dữ liệu riêng: tên, nhân vật, cấp đã mở ở Safari không sang app. Link mời mở bằng Safari, muốn vào phòng từ app thì gõ mã phòng. *(chưa thử trên iPhone thật)*
- **Biểu tượng:** xúc xắc đội nón lá, nguồn `shared/app/icon.svg`. Sửa xong thì mở bằng Chrome cỡ 512×512, chụp lại thành `icon-512.png`, rồi thu nhỏ ra `icon-192.png` và `icon-180.png` (iPhone).

### Giữ màn hình sáng

- Trong lúc chơi, trang dùng Screen Wake Lock API trên mọi máy. Trình duyệt không hỗ trợ thì bỏ qua, không báo lỗi.

### Phần dùng chung `shared/table.js`

Phần này (`runTable`) lo mọi việc không phụ thuộc luật game. Việc của chủ bàn (giữ ván, chạy engine, góc nhìn, điểm, hàng chờ, bot, hẹn giờ) nằm riêng ở `shared/host.js`, không đụng giao diện và mạng để test được bằng Node (`tests/host.test.js`); `table.js` lo phần nhìn thấy. Máy chủ bàn cũng gửi thao tác và nhận góc nhìn như máy khác, chỉ khác là không qua mạng.
- host gửi góc nhìn riêng cho từng người;
- lưu trạng thái vào `localStorage`;
- bảng điểm cả buổi (số ván thắng, hoặc điểm game tự tính qua `state.points`), chưa ai có điểm thì ẩn để phòng chờ ngắn lại; đóng phòng thì mất;
- phòng chờ: mã phòng, QR, cài đặt trước ván, thêm bot, nút "Bắt đầu" (ghim ở đáy màn hình, kèm số người đang có) và "Đóng phòng";
- khung Kết quả hiện ngay trên bàn khi hết ván;
- màn "Chờ ván sau";
- chống bấm 2 lần;
- nút "Bỏ lượt hộ" khi người đang tới lượt bị offline, nếu game đó có hỗ trợ.

**Phòng đông không giật (ANam duyệt 24/12/2026).** Mỗi lần có người thao tác, mọi máy nhận góc nhìn mới và dựng lại cả bàn, nên phòng càng đông càng dễ khựng. Đo thấy gói tin nhỏ (tối đa 4,5KB), nặng là phần dựng lại. Vì vậy:
- Đang trong ván mà góc nhìn y hệt lần trước (vd Ma Sói ban đêm, người khác làm việc riêng) thì không vẽ lại, để ô đang chọn dở không bị đóng. Phòng chờ thì luôn vẽ, vì cài đặt của chủ bàn không nằm hết trong gói tin.
- Có tin mới đúng lúc đang bấm thì chờ bấm xong mới vẽ, tối đa 0,3 giây (`shared/redraw.js`). Việc do chính máy mình làm thì vẽ ngay. Đang mở ô chọn (`select`) hoặc gõ số cũng chờ, tối đa 30 giây: vẽ lại là ô chọn của điện thoại đóng mất.
- Chơi bằng bàn phím: vẽ lại xong thì đưa về nút cùng tên với nút đang đứng (`swap` trong `shared/table.js`), khỏi phải Tab lại từ đầu trang.
- Hiệu ứng chạy lâu chỉ đổi `transform` / `opacity` (vd thanh đếm giờ `.bar`), không đổi `width`: đổi `width` thì máy tính lại bố cục ở mọi khung hình. Thanh đếm giờ phải trừ phần đã trôi (`animation-delay` âm), kẻo vẽ lại giữa chừng là đầy lại từ đầu; có test báo. Hiệu ứng nhiều phần tử thì đo hết vị trí rồi mới gắn (`shared/deal.js`).
- Bảng bên dài thì truyền `body` là hàm cho `sideLayout`: chỉ dựng khi bảng đang hiện (BANG! đang dùng).
- Hỏi lại trước khi làm thì dùng `confirmBox` (`shared/confirm.js`), **không dùng `confirm()` của trình duyệt**: nó dừng cả trang, chủ bàn để yên khoảng 10 giây là cả phòng mất kết nối. Test báo nếu có file dùng lại.

`net.js`, `lobby.js`, `host.js`, `table.js` **không biết luật của game nào**. Mỗi game cung cấp hàm **vẽ bàn chơi** từ `view` và một **engine** thuần (không DOM, không mạng, có test bằng `node:test`) gồm:
- `start(ids, ctx)`: tạo ván mới. `ctx` gồm `{lastWinner, round, config}`.
- `apply(state, id, action)`: trả `{ok, state}` hoặc `{ok:false, error}`.
- `viewFor(state, id)`: góc nhìn của một người. Trả `null` thì người đó thấy màn "Chờ ván sau".
- `forceSkip(state)`: không bắt buộc, dùng cho nút "Bỏ lượt hộ".
- `validate(ids, config)`: không bắt buộc. Trả về câu lỗi thì không bắt đầu ván và hiện câu lỗi đó.
- `nextTimer(state)` và `onTimer(state, now)`: không bắt buộc. Host tự đặt `setTimeout` theo `nextTimer`, đến giờ thì gọi `onTimer` rồi gửi lại góc nhìn cho mọi người; tải lại trang thì đặt lại hẹn giờ từ state đã lưu.

Các field chung của `view`, còn lại do từng game tự quyết:
- `turn`: id người đang tới lượt. `waitingOn: [ids]`: chờ nhiều người cùng lúc; ai trong đó offline thì host thấy nút "Bỏ qua người đang offline".
- `winner`: một id, một mảng id (cả phe thắng, mỗi người +1), hoặc `[]` là ván hoà. `resultOf` trả thêm `title` để đổi dòng "X thắng", ví dụ "🐺 Phe Sói thắng!".
- `busyUntil`: bot chờ hiệu ứng hoặc cửa sổ phản ứng chạy xong mới đi tiếp.

Gói tin gửi cho từng máy có thêm `now` (giờ của host), để tính thời gian còn lại mà không bị lệch giờ giữa các điện thoại, và `round` (số ván của phòng). `api.fresh` là true ở lần vẽ đầu của ván mới: game bỏ những gì còn sót của ván trước (lá đang chọn, thứ tự bài đã xếp, thẻ vai đang mở), kể cả khi ván trước bị huỷ giữa chừng. **Cài đặt trước ván** (`runTable({ setup })`): host thấy bảng cài đặt ở phòng chờ, cài đặt được lưu lại và truyền vào `start`.

### Tên gốc và nhãn hiệu

UNO, Exploding Kittens, BANG! hiện tên game, lá bài, nhân vật, vai theo bản gốc (ANam chốt); phần giải thích vẫn là tiếng Việt. Id trong code, thư mục (`sacbai`, `bomxit`, `loanda`), link và ký tự đầu mã phòng giữ theo tên ban đầu (Sắc Bài, Bom Xịt, Loạn Đả Viễn Tây). Hình lá bài là hình tự vẽ, không chép tranh gốc. Chân trang chủ và README ghi rõ dự án không liên kết với nhà phát hành và 3 tên này là nhãn hiệu của chủ sở hữu.

### Rủi ro đã biết

- **Broker miễn phí của PeerJS** có thể chậm hoặc chập chờn, và không có cam kết chất lượng dịch vụ. Nếu hay lỗi, có thể tự host PeerServer, nhưng việc đó cần một server. Gọi quá nhiều trong thời gian ngắn thì máy chủ trả 429 và chặn cả mạng nhà khoảng nửa tiếng (gặp ngày 25/12/2026, lúc thử tự động mở hàng chục phòng). Vì vậy rớt broker thì nối lại thưa dần, 1 tới 30 giây (`keepBroker` trong `shared/net.js`), và thử giao diện hàng loạt thì dùng broker giả trên máy.
- **Mạng Wi-Fi có cách ly máy (client isolation) hoặc NAT chặt** có thể làm WebRTC không kết nối được nếu không có TURN server. Ngồi chung một Wi-Fi nhà thì thường không gặp. Chưa kiểm chứng.

## Trang chủ, âm thanh, chuyển động

- **Trang chủ:** game chia 3 nhóm (Bài tây / Cờ và trí tuệ / Vui cả hội), mỗi game một tranh bìa. Điện thoại hiện 2 cột: tranh, tên, số người; máy tính hiện thêm mô tả. *(em tự quyết cách chia nhóm và thứ tự)*
- **Ô "Vào phòng bằng mã":** nhập mã thì chuyển thẳng tới đúng game của phòng đó, dựa vào ký tự đầu của mã.
- **Thêm game mới:** thẻ trong `GROUPS` của `index.html` (`code` là ký tự đầu mã phòng, game không có phòng thì dùng `bia`), tranh bìa (xem [Tranh bìa và mặt bàn đánh bài](#tranh-bìa-và-mặt-bàn-đánh-bài)), dòng trong bảng game của `README.md`, số game trong `tests/covers.test.js`. Trong `index.html` của game thì chép các thẻ `og:`, tên và mô tả giống hệt trong `GROUPS`, ảnh xem trước xuất bằng `node typhu/ve/xuat.mjs xem`. Test báo nếu thiếu thẻ, thiếu bìa hoặc lệch mô tả.
- **Âm thanh** (`shared/sound.js`): tiếng tự tổng hợp bằng Web Audio, không có file nhạc. Nút **🔊 / 🔇** ở góc phải thanh tiêu đề của mọi game và trang Học thế cờ; mặc định bật, lưu trên máy (`bg.mute`), dùng chung mọi game. Trình duyệt chỉ cho phát tiếng sau lần chạm đầu tiên; tab đang ẩn thì im.
  - `shared/table.js` so góc nhìn cũ / mới: tới lượt mình (bàn trên 2 người), mình thắng, hết ván. Tiếng riêng do game khai qua `runTable({ soundOf })`: cờ vua / cờ tướng (đi, ăn quân, chiếu), ca rô, cá ngựa (xúc xắc, ngựa chạy, đá), Tỷ Phú (xúc xắc, tiền), Dò mìn, Exploding Kittens (nổ). Game bài không khai thì có tiếng lá bài mỗi khi nhật ký có dòng mới.
  - **Ma Sói:** chỉ kêu khi cả làng đổi pha (đêm / ngày), mọi máy kêu giống nhau, để tiếng không làm lộ ai có việc ban đêm.
- **Quân cờ chuyển động** (`shared/motion.js`): cờ vua, cờ tướng trượt từ ô cũ sang ô mới (~0,24 giây, nhập thành thì xe trượt theo); ca rô nảy quân mới; cá ngựa nhảy từng ô, tới nơi thì ngựa bị đá mới bay về chuồng. Vẽ lại giữa chừng thì chạy tiếp. Máy bật "giảm chuyển động" thì bỏ qua.
- **Bàn cờ vừa màn hình:** Cờ tướng, Cờ vua, Ca rô, Dò mìn, Cá ngựa, Tỷ Phú co theo cả bề ngang lẫn chiều cao (`--chua` là phần chừa cho tiêu đề, chữ và nút), để nút bấm không bị đẩy xuống dưới mép màn. Dò mìn giữ ô từ 24px, màn lớn thì vẫn cuộn. Điện thoại xoay ngang: bàn bên trái, chữ và nút bên phải (cuối `shared/ui.css`).
- **Màu nút chính:** chữ trên nền cam phải tương phản từ 4,5:1. Nền sáng: cam `#c84607` chữ trắng; nền tối: cam `#ff7a2e` chữ nâu `#2a1200`. Chữ đặt trên nền `--accent` thì dùng `--accent-text`, không ghi cứng màu trắng. Chữ phụ (`--muted`) và chữ trên 4 nút trợ giúp của Gom thú cũng theo mức này; `tests/contrast.test.js` tính lại từ các màu đang khai và báo nếu thiếu.
- **Thanh tiêu đề** ở màn từ 400px trở xuống: "← Trang chủ" chỉ còn mũi tên, nhường chỗ cho tên game. Từ 340px trở xuống tên game nhỏ lại 20% để tên dài không bị cắt.
- **Mục Luật** (`shared/rules.js`, Gom thú và Xếp khối cũng dùng): `runTable({ rules: [[tên mục, nội dung], …] })` thêm nút 📖 trên thanh tiêu đề, mở được từ phòng chờ và giữa ván. Có ở Cờ tướng, Cờ vua, Ca rô, Dò mìn, Cá ngựa, Tỷ Phú, Ma Sói, Ghép ảnh, Nối thú, Xếp gạch. Các game bài tây có bảng Luật ngay trên bàn; UNO, Exploding Kittens, BANG! có bảng Lá bài.

## Các game bài: phần dùng chung

Tiến Lên miền Nam, Tiến Lên miền Bắc, Sâm Lốc, Phỏm, Tấn, Ba Cây, UNO, Exploding Kittens cùng một khung: `engine.js` thuần logic, `main.js` dùng `runTable` và bàn tròn, `bot.js`, `index.html`. Phần giao diện chung ở `shared/fit.css`, `shared/roundtable.js`; BANG! cũng dùng bàn tròn này.

**Ba game đánh theo bộ** (Tiến Lên miền Nam, miền Bắc, Sâm Lốc) dùng chung cả bàn chơi: `comboTable` trong `shared/combotable.js`. `main.js` của mỗi game chỉ khai luật và phần riêng: lý do không đánh được, ghi chú ở ghế, dòng trạng thái, lúc hỏi báo Sâm. Lá bài tây và bảng Luật dựng ở `shared/cardui.js`; nhật ký (`addLog`) và chọn tổ hợp lá (`subsets`) cho engine, bot ở `shared/cards.js`. **Luật trong `engine.js` để riêng từng game** dù có đoạn giống nhau, để sửa luật game này không đổi game kia.

- **Khít màn hình**: không cuộn trang, bàn tròn co theo chỗ trống; màn dọc thì bàn trên, bài + nút dưới; màn ngang thì bàn trái, bài + nút phải (`fitTable`). Sảnh chờ vẫn cuộn bình thường. Điện thoại còn thanh địa chỉ thì thấp hơn khung thiết kế, nên hàng nút và dòng giải thích lá đang chọn **ghim ở đáy** (`.lz-foot`), đè lên phần dưới của lá bài; số và chất ở góc trên vẫn thấy.
- **Bài trên tay cầm thành vòng cung** (`fanHand`, ANam chốt): các lá nằm trên một cung tròn (bán kính 260px, tổng góc xòe tối đa 50°), lá giữa cao nhất, lá bên phải đè lá bên trái; nhiều lá thì xếp sát hơn và chừa mép cho cung khỏi bị cắt. Lá đang chọn rút hẳn lên 22px theo chiều của chính lá. Số và chất nằm ở góc trên trái để vẫn đọc được khi xếp chồng.
- **Chạm lá để xem, bấm Đánh mới đánh** (ANam chốt): chạm 1 lá thì lá rút lên, nút đánh chỉ bật khi hợp luật (kiểm bằng đúng hàm của engine), không thì ghi lý do. UNO, Exploding Kittens hiện thêm tên và tác dụng của lá đang chọn.
- **Nhật ký nổi** ở góc trái bàn (`logOverlay`): bấm xổ danh sách nước đi mới nhất ở trên. Engine ghi `logs` (12 dòng gần nhất) bằng id người chơi, giao diện thay bằng tên.
- **Ghế quanh bàn hiện mặt nhân vật** người chơi đã chọn (`seatFace`), số lá chỉ ghi một chỗ ở góc. Chữ ở ghế từ 11px, nút trên khung nổi cao từ 40px (BANG! nhiều chữ ở ghế hơn nên giữ cỡ nhỏ). UNO có cờ 📣 khi còn 1 lá chưa hô, Exploding Kittens có 💥 khi đã nổ.
- **Khung bấm gấp** (nút UNO! và chọn màu của UNO, nút Nope! 3 giây của Exploding Kittens) là **khung nổi** đè lên vùng điều khiển, bàn không co lại khi chúng hiện ra.

**Kéo thả xếp bài (ANam chốt):** ở 5 game bài tây (Tiến Lên miền Nam, Tiến Lên miền Bắc, Phỏm, Tấn, Sâm Lốc) người chơi giữ một lá và kéo ngang để đổi chỗ trên tay; chạm rồi thả tại chỗ vẫn là chọn lá. Code ở `shared/handsort.js` (các game import trực tiếp). *(em tự quyết:)* thứ tự chỉ lưu trên máy người chơi, không gửi lên chủ bàn, mất khi tải lại trang hoặc sang ván mới; lá mới về (bốc, ăn, bốc bài trên bàn) nằm cuối; kéo quá 8px mới tính là kéo. **Hiệu ứng khi kéo**: lá được nhấc lên thành lá bay đi theo tay (to hơn, nghiêng nhẹ, viền cam, có bóng; điện thoại rung nhẹ khi nhấc); chỗ lá sẽ rơi xuống trên tay hiện lá mờ; các lá khác trượt nhường chỗ; thả tay thì lá bay trượt về đúng chỗ rồi biến mất. Ba Cây, UNO, Exploding Kittens không có.

**Hết ván ở lại bàn, lộ bài mọi người (ANam chốt):** 8 game bài ở trên truyền `reveal(v, nameOf)` cho `runTable`. Các game còn lại hết ván cũng ở lại bàn, khung Kết quả thay chỗ dòng trạng thái và nút; không cần truyền `reveal`. Tỷ Phú chờ quân đi tới nơi mới hiện khung. Game có hàng chờ thì hiện thêm khung Vào chơi / Xếp hàng ở dưới. Hết ván, bàn giữ nguyên, chỗ bài trên tay thay bằng khung Kết quả (`api.endPanel` do `shared/table.js` dựng): ai thắng + lý do, nút **Chơi tiếp** (chủ bàn, bắt đầu ván mới ngay trên bàn) / chữ "Chờ chủ bàn chơi tiếp…" (người khác) và nút **Phòng chờ** (chỉ máy đó chuyển sang phòng chờ để thêm bot, mời người; ván mới bắt đầu thì tự về bàn), bài còn lại của từng người (lá thu nhỏ, `shared/endview.js`), các dòng ghi chú (thối heo, xếp hạng, đền…), bảng số ván thắng. Phỏm: mỗi người hiện từng phỏm có viền xanh rồi tới rác; người ù hiện các phỏm ù. Engine thêm `left` (bài mọi người) vào view **chỉ khi đã có người thắng**.

**Chồng bài giữa bàn + hiệu ứng chia / bốc bài (ANam chốt):** cả 8 game bài ở trên. Code ở `shared/deal.js` (tự gắn CSS). Phỏm, Tấn, UNO, Exploding Kittens: giữa bàn vẽ chồng lá úp, càng ít lá càng mỏng (tối đa 5 lớp), số lá ghi trên mặt, hết bài thì khung nét đứt; Tấn có lá chủ nằm ngang ló ra dưới chồng. Đầu ván, lá úp bay từ chồng bài (hoặc giữa bàn với Tiến Lên, Sâm Lốc, Ba Cây) tới từng ghế lần lượt theo vòng, cả bàn ~1,5 giây; mỗi lần ai bốc, lá úp bay từ chồng tới ghế người đó (mình thì bay vào bài trên tay), ~0,4 giây. *(em tự quyết:)* so số lá mỗi người giữa 2 lần vẽ để biết ai được thêm lá; lá không lấy từ chồng (Tấn bốc bài trên bàn) thì bay từ giữa bàn; nhận ra ván mới khi nhật ký bắt đầu lại; tab đang ẩn hoặc máy bật "giảm chuyển động" thì bỏ qua hiệu ứng; bài trên tay vẫn hiện ngay, hiệu ứng chỉ để nhìn, không làm chậm lượt chơi hay bot.

**Nút xếp bài (ANam chốt):** ở 5 game bài tây có nút nhỏ "⇅ Xếp theo …" cạnh dòng trạng thái, bấm lần lượt đổi kiểu: theo số (nhỏ → lớn, cùng số thì theo chất) → theo chất (♠ ♣ ♦ ♥, trong mỗi chất nhỏ → lớn) → theo bộ (bộ trước, lá rác sau). Theo bộ: Tiến Lên, Sâm Lốc gom đôi / sám / tứ quý trước, rồi sảnh dài nhất trong các lá còn lại (kiểm tra bằng `classify` của engine, nên miền Bắc chỉ gom sảnh đồng chất); Phỏm gom phỏm theo cách ít điểm rác nhất (`arrange` của engine, giữ lá đã ăn). **Phỏm (ANam chốt):** nút Xếp bấm lần đầu là "theo phỏm" luôn (thứ tự phỏm → số → chất); lá đang nằm trong phỏm (theo cách xếp ít điểm rác nhất) có viền xanh; khi mỗi phỏm nằm liền một cụm thì hở ra một khoảng giữa các phỏm và giữa phỏm với phần rác (xếp theo số thì phỏm rải rác nên không hở). Tấn không đánh theo bộ nên chỉ có 2 kiểu, và khi xếp theo chất thì chất chủ nằm cuối. Xếp xong vẫn kéo thả từng lá được. *(em tự quyết:)* Sâm Lốc chưa gom sảnh có A-2 ở đầu (A-2-3).

**Dòng trạng thái khi tới lượt (ANam chốt):** Tiến Lên miền Nam, miền Bắc, Sâm Lốc ghi rõ "Lượt bạn · bạn đi trước" hoặc "Lượt bạn · chặn đôi 3♠ 3♣" (`shared/turntext.js`), vì "Tới lượt bạn!" làm người chơi tưởng mình đi trước khi trên bàn đang có bộ của người khác. Bộ đang chọn không đánh được thì hiện lý do dưới tay bài ("Bộ bài không hợp lệ.", "Lượt đầu phải có lá 3♠.", "Không chặn được bộ trên bàn.") và nút Đánh bị khoá; cùng hàm kiểm tra dùng cho gợi ý chọn bài.

**Gợi ý chọn bài (ANam chốt):** ở Tiến Lên miền Nam, Tiến Lên miền Bắc, Sâm Lốc, lần chạm đầu tiên (chưa chọn lá nào) máy tự rút cả bộ: đi trước thì rút bộ cùng số lớn nhất có lá đó mà đánh được (cả nhóm, hoặc đôi cùng màu ở miền Bắc), không có thì rút sảnh dài nhất có lá đó (muốn đánh sảnh có lá đang có đôi thì chạm một lá lẻ trong sảnh; miền Bắc chỉ sảnh đồng chất, Sâm Lốc có cả A-2-3); đang chặn thì rút bộ nhỏ nhất có lá vừa chạm mà chặn được, cùng số lá với bộ trên bàn trước, không có mới tới bộ chặt (tứ quý, đôi thông). Không có bộ hợp lệ thì chỉ chọn lá đó. Sau lần chạm đầu, chạm từng lá như cũ để tự sửa. Code ở `shared/suggest.js`, kiểm tra hợp lệ bằng đúng hàm của engine từng game. Phỏm, Tấn mỗi lần đánh 1 lá nên không có. Test: `tests/tienlenbac.test.js`, `tests/phom.test.js`, `tests/tan.test.js`, `tests/samloc.test.js` (luật chính + 200–300 ván toàn bot có seed: mọi hành động bot hợp lệ, ván luôn kết thúc).

**Hình lá bài tây** (`shared/playingcard.js`, vẽ ngay trong trang): số và chất to ở góc trái để đọc được khi bài xoè chồng sát, một chất lớn ở giữa thay cho xếp nhiều chấm, A có vòng nguyệt quế; J, Q, K là ảnh nhân vật (xem [Hình trong từng game](#hình-trong-từng-game)). **Mặt sau** dùng chung mọi bộ: đỏ son, viền vàng, sao trống đồng (`--card-back` trong `shared/cards.css`). `tests/cardart.test.js` kiểm mọi lá trong bộ đều có hình.

## Tiến Lên miền Nam

Mã phòng `T` · 2–4 người · thư mục `tienlen/`

### Luật (đã chốt: "luật chung")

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
- **Kết thúc ván:** ván dừng khi người đầu tiên đánh hết bài.

*(em tự quyết:)*
- **2–3 người:** vẫn chia mỗi người 13 lá, phần bài thừa bỏ ra ngoài. Nếu không ai có 3♠ thì người cầm lá nhỏ nhất đánh trước, và lượt đầu phải có lá đó.
- **Chặt:** chỉ được chặt đúng lượt của mình. Người đã bỏ lượt thì không chặt được trong vòng đó.
- **Nhiều người cùng tới trắng:** người ngồi gần chủ bàn nhất, tính theo chiều đánh, được thắng.

### Tính điểm (ANam chốt)

- **Theo hạng:** Nhất +4; người còn lại xếp theo số lá còn trên tay (ít lá xếp trên) được Nhì +3, Ba +2, Bét +1 (bàn 2–3 người lấy từ 4 trở xuống). Bằng số lá thì ai ngồi gần người Nhất hơn theo chiều đánh xếp trên. Thối heo đen (♠♣) −1, heo đỏ (♦♥) −2 mỗi lá; thối 3♠ −1. Cóng: xếp bét, không có điểm hạng, −6. Tới trắng: người tới +8, người khác 0. Phạt bị trừ đi, không cộng cho ai.
- **Chặt:** tứ quý / đôi thông đè heo thì người bị chặt trả người chặt: heo đen 2, heo đỏ 4 mỗi lá (đôi heo cộng cả 2 lá); chặt chồng (đè tiếp bộ vừa chặt) thì người bị chặt sau cùng trả giá bộ của mình, người trước thoát, không cộng dồn; 3 đôi thông = 4 (bằng heo đỏ), tứ quý 5, 4 đôi thông 6. *(em tự quyết: đánh tứ quý / đôi thông lúc đi trước rồi bị đè thì không tính chặt.)* Điểm chặt cộng vào điểm ván lúc hết ván, huỷ ván thì không tính.
- Bảng cả buổi hiện **Tổng điểm** (`state.points` khi hết ván, `runTable({ scoreTitle })`); Ba Cây cũng cộng điểm như vậy, các game khác đếm ván thắng.

**Bot** (chủ bàn bấm "🤖 Thêm bot" ở phòng chờ, `tienlen/bot.js`): được đi trước thì đánh cả nhóm lá nhỏ nhất (rác / đôi / sám / tứ quý cùng số nhỏ nhất, nên luôn có lá bắt buộc của lượt đầu). Phải chặn thì chọn bộ nhỏ nhất chặn được, ưu tiên cùng loại, không có mới chặt bằng tứ quý / đôi thông; không chặn được thì bỏ lượt. Bot không giữ heo hay bom lại để dành.

## Cờ tướng

Mã phòng `X` · 2 người + người xem · thư mục `cotuong/`

- **Luật:** cờ tướng chuẩn.
  - Đủ 7 loại quân với nước đi đúng luật, gồm cả cản mã, cản tượng, tượng không qua sông, sĩ và tướng chỉ đi trong cung, tốt qua sông được đi ngang, pháo phải có ngòi khi ăn quân.
  - Không được để hai tướng đối mặt trên cùng cột mà không có quân nào ở giữa.
  - Không được đi nước khiến tướng mình bị chiếu.
- **Kết thúc ván:** bên đến lượt mà không còn nước đi hợp lệ thì **thua**, dù đang bị chiếu (chiếu bí) hay không (hết nước).
- **Ai được đánh (ANam chốt):** hàng chờ Vào chơi / Xếp hàng / Rời ghế như Cờ vua (`runTable({ queue: true })`), hết ván người thua nhường ghế cho người đầu hàng chờ. Phòng tối đa 10 người.
- **Màu quân:** người mới ngồi cầm Đỏ; cặp ngồi lại thì mỗi ván đổi màu. Đỏ đi trước.
- **Xin hoà, đầu hàng (ANam chốt, như Cờ vua):** xin hoà lúc nào cũng được, đối thủ đồng ý thì hoà, không ai được điểm; mỗi lúc chỉ có một lời xin và chưa trả lời thì chưa ai đi tiếp được. Đầu hàng thì đối thủ thắng ngay. Hàng nút dùng chung với Cờ vua ở `shared/asks.js`. **Tự hoà** khi cả hai bên hết xe, mã, pháo, tốt, vì không ai chiếu bí được nữa mà bot thì luôn từ chối hoà (ANam duyệt 24/12/2026). Cũng tự hoà khi 60 nước liền mỗi bên không ai ăn quân, để ván nào cũng có lúc dứt (ANam duyệt 25/12/2026); xin đi lại thì bộ đếm lùi theo. Không có hoà tự động khi lặp thế cờ, vì cờ tướng xử lặp nước theo luật chiếu dai / đuổi dai, repo chưa có luật này.
- **Xin đi lại:** chỉ người vừa đi nước cuối mới được xin. Đối thủ chọn đồng ý (bàn cờ trở về như trước nước đó) hoặc từ chối. Xin xong mà đối thủ chưa trả lời thì chưa ai đi tiếp được. Ván đã kết thúc thì không xin được.
- **Giao diện:**
  - Quân cờ hiện **chữ Hán**: Đỏ 帥 仕 相 傌 俥 炮 兵, Đen 將 士 象 馬 車 砲 卒.
  - Bàn gỗ khắc nét và 14 quân gỗ là ảnh dựng 3D xuất sẵn (`cotuong/hinh/`), trang Học thế cờ dùng chung. Vân gỗ mặt bàn để nhạt cho khỏi lẫn vào quân cờ (ANam chọn 29/12/2026). Mỗi người thấy quân của mình ở phía dưới; người xem thấy quân Đỏ ở dưới.
  - Đánh dấu nước vừa đi. Chạm quân thì hiện các ô đi được.
  - Báo "Chiếu!" khi tướng đang bị chiếu.
- **Bot** (`cotuong/bot.js`): xem mục "Bot cờ vua, cờ tướng 3 mức" (ANam chốt). Người chơi xin đi lại thì bot luôn đồng ý, xin hoà thì luôn từ chối.
- **Không làm:** đồng hồ đếm giờ, luật chiếu dai hoặc đuổi dai.

## Cờ cá ngựa

Mã phòng `N` · 2–4 người · thư mục `cangua/`

- 2–4 người, mỗi người 4 ngựa, dùng 1 xúc xắc. Xúc xắc **do chủ bàn gieo**.
- **Bàn cờ:** hình chữ thập 15×15 kiểu thường gặp, đường chạy 52 ô *(em tự quyết, để vẽ được bàn hình chữ thập)*.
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

**Hình (ANam chốt 24/12/2026):** bàn, ngựa 4 màu và 6 mặt xúc xắc dựng 3D bằng Blender, xuất sẵn ra ảnh WebP ở `cangua/hinh/` (tổng khoảng 210KB, tải trước từ phòng chờ). `cangua/board.js` chỉ ghép ảnh bàn, mặt nhân vật, đường đi và ngựa.
- **Khớp ô:** `cangua/ve/hinh.py` hỏi thẳng `board.js` để lấy tâm từng ô, và bù độ nghiêng của máy quay nên ô trên ảnh vẫn vuông. Đổi vị trí ô, cạnh ô hoặc viền trong `board.js` thì phải xuất lại bàn.
- **Xúc xắc:** script tự đếm chấm trên ảnh vừa xuất, sai số chấm thì dừng.
- **Sửa hình:** sửa `cangua/ve/hinh.py`, chạy `blender -b --factory-startup --python-exit-code 1 -P cangua/ve/hinh.py` (thêm `-- ban` để chỉ xuất bàn; `h0`..`h3` là ngựa, `x1`..`x6` là mặt xúc xắc), rồi tăng `?v=` trong `cangua/board.js`. Cần Blender 5.3 và Node. Script mượn khối dựng hình và đầu ngựa của `covua/ve/quan.py`, nên sửa phần chung thì xem lại cả quân cờ vua. File này cũng theo GPL-3.0-or-later.

**Chơi trên bàn:** gieo xong thì máy của người tới lượt hiện đường đi và ô sẽ tới của từng con đi được, ô đỏ là đá được; bấm vào ngựa hoặc vào ô sẽ tới đều đi. Ô tới lấy từ `target` của engine, không tính lại ở phần vẽ. Chạm gần con ngựa đi được (trong 1,3 ô) là chọn con đó. Xúc xắc lăn 0,6 giây rồi mới hiện số; engine có `rolls` (số lần gieo) để máy khách biết có lần gieo mới khi ra trùng số.

**Bot** (chủ bàn bấm "🤖 Thêm bot" ở phòng chờ, `cangua/bot.js`): gieo xúc xắc; trong các con đi được, ưu tiên con **đá được ngựa đối thủ**, rồi tới xuất ngựa (ra 6), rồi con đã chạy xa nhất. Bot không tính chuyện né bị đá.

## UNO

Mã phòng `S` · 2–10 người · thư mục `sacbai/` · số lá và tác dụng theo tờ luật của Mattel (ANam chốt)

**Bộ bài** (108 lá):
- Mỗi màu (Đỏ, Vàng, Lục, Lam) có số 0 một lá, số 1–9 mỗi số 2 lá, và **Draw Two (+2)**, **Skip**, **Reverse** mỗi loại 2 lá.
- Lá đen: **Wild** × 4 và **Wild Draw Four (+4)** × 4. Đánh lá đen thì chọn màu mới.

**Chia bài:** mỗi người 7 lá. Lật 1 lá làm lá mở đầu. Nếu lá lật ra không phải lá số thì lật lại cho tới khi được lá số. *(em tự quyết)*

**Đánh:**
- Được đánh lá **cùng màu**, hoặc **cùng số / cùng loại lá đặc biệt** với lá trên cùng.
- Wild đánh lúc nào cũng được. Wild Draw Four chỉ đánh được khi trên tay không còn lá nào đúng màu trên bàn. *(em tự quyết: máy chặn luôn nước sai, nên không có bước "thách" như bản gốc; không tính điểm 500.)*
- Mỗi lượt chỉ được đánh 1 lá. Không có luật xả nhiều lá cùng lúc.

**Draw Two / Wild Draw Four:** người kế bốc ngay 2 / 4 lá và mất lượt, không cộng dồn.
- **Tuỳ chọn ở phòng chờ** (mặc định tắt): cộng dồn kiểu Progressive Uno (luật nhà có trong tờ luật). +2 chồng +2, +4 chồng +4, không lẫn nhau. Không chồng được thì bốc **tổng số lá phạt** đang dồn lại và mất lượt.

**Reverse:** vòng đánh quay ngược lại. Khi chỉ có 2 người thì như Skip. Giữa bàn ghi chiều đang đi.

**Skip:** người kế tiếp mất lượt. Khi chỉ có 2 người thì người đánh lá Skip được đi tiếp.

**Bốc bài:**
- Khi không đánh, người chơi bốc 1 lá. Có lá đánh được mà vẫn muốn bốc cũng được. *(em tự quyết)*
- Lá vừa bốc đánh được thì có thể đánh luôn; không thì bấm "Qua".
- Chồng bài hết thì trộn lại phần bài đã đánh, chừa lá trên cùng.

**Hô UNO:**
- Đánh xong mà còn đúng 1 lá thì người đó có nút **UNO!**.
- Ghế người đó hiện "Chạm để BẮT!" trên máy những người khác, bấm được cho tới khi người đó hô hoặc người kế tiếp đi nước tiếp theo.
- Bị Bắt trước khi kịp hô thì phải bốc 2 lá.

**Thắng:** người đầu tiên đánh hết bài.

**Giao diện:** giữa bàn hiện lá trên cùng, màu đang hiệu lực, chiều đang đi, số lá phạt đang dồn. Lá đen bấm Đánh thì mới hiện bảng chọn màu, có nút Huỷ. Hình lá (`sacbai/ve.js`): nền một màu có sóng, số trong hình tròn trắng, 6 và 9 có gạch chân.

**Bot** (`sacbai/bot.js`): còn 1 lá thì hô UNO (sau khoảng 0,9 giây, người khác vẫn kịp Bắt); đang bị phạt (chơi cộng dồn) thì chồng lá cùng loại nếu có, không thì bốc phạt; còn lại đánh lá màu trước, lá đen sau (chọn màu có nhiều lá nhất trên tay); không đánh được thì bốc, lá vừa bốc đánh được thì đánh luôn, không thì Qua. Bot không Bắt người khác. Để bot được hô UNO khi chưa tới lượt, engine báo `waitingOn` = người đang chờ hô.

## Exploding Kittens

Mã phòng `B` · 2–5 người · thư mục `bomxit/` · số lá và tác dụng theo tờ luật 2023 (ANam chốt)

**Bộ bài** (56 lá): Exploding Kitten 4, Defuse 6, Attack 4, Skip 4, Favor 4, Shuffle 4, See the Future 5, Nope 5, năm loại mèo mỗi loại 4.

**Chia bài:** mỗi người 1 Defuse + 7 lá; chồng bài thêm (số người − 1) Exploding Kitten và 2 Defuse (5 người thì 1), rồi trộn lại.

**Lượt chơi:**
- Trong lượt của mình, người chơi đánh bao nhiêu lá chức năng cũng được.
- Kết thúc lượt bằng cách **bốc 1 lá**, trừ khi đã đánh Skip hoặc Attack.

**Lá chức năng:**
- **See the Future:** xem riêng 3 lá trên cùng của chồng bài. 3 lá hiện ngay giữa bàn cạnh chồng bài, chỉ máy mình thấy.
- **Skip:** kết thúc lượt mà không phải bốc. Đang bị Attack thì chỉ bớt 1 lượt.
- **Attack:** hết lượt mà không bốc, người kế phải đi 2 lượt. Đang bị Attack mà Attack tiếp thì người sau đi 2 lượt cộng các lượt mình chưa đi. Nổ thì mất luôn các lượt còn lại.
- **Shuffle:** trộn lại chồng bài, kết quả See the Future trước đó bị xoá.
- **Favor:** chọn 1 người, họ tự chọn 1 lá để đưa; trong lúc chờ không ai đi tiếp. Người đó offline thì "Bỏ lượt hộ" đưa 1 lá ngẫu nhiên.
- **Combo** (hành động `{ type: 'combo', cards, target, want }`): 2 lá cùng tên bất kỳ lấy ngẫu nhiên 1 lá; 3 lá cùng tên thì gọi tên 1 lá, người kia có thì phải đưa. Bị Nope được. Trên máy: chạm lá đầu, chạm thêm lá cùng tên để ghép.
- **Nope:** huỷ lá chức năng hoặc combo vừa được đánh.
  - Được đánh trong **cửa sổ 3 giây** sau mỗi lá. Ai cũng đánh được, không cần tới lượt.
  - Nope một lá Nope khác thì lá bị huỷ được phục hồi tác dụng, và cửa sổ 3 giây được tính lại.
  - Nope **không** huỷ được Exploding Kitten và Defuse.
  - Trong cửa sổ 3 giây, người đang tới lượt phải chờ, chưa đánh tiếp hay bốc được. Hết 3 giây thì lá được thi hành (hoặc bị huỷ).

**Bốc trúng Exploding Kitten:**
- Có Defuse trên tay: tự động dùng để gỡ, rồi người chơi **tự chọn chỗ đặt lại** vào chồng (`{ type: 'place', pos }`, `pos` = số lá nằm trên nó); cả bàn biết là đã đặt, không biết ở đâu. Offline thì đặt ngẫu nhiên. Đặt xong thì hết lượt.
- Không có Defuse: **nổ ngay**, người đó bị loại và bài trên tay bị bỏ đi.

**Thắng:** người cuối cùng còn sống.

**Bỏ lượt hộ** (người đang tới lượt bị offline): tính như người đó bốc 1 lá. *(em tự quyết: nếu chỉ cho bỏ qua mà không bốc thì người offline sẽ không bao giờ bị loại)*

**Bot** (`bomxit/bot.js`): có 2 lá mèo giống nhau hoặc Favor thì lấy bài của người nhiều lá nhất; hết Defuse thì See the Future (nếu có); thấy lá trên cùng là Exploding Kitten, hoặc hết Defuse mà không xem được, thì Attack, Skip hoặc Shuffle (nếu có); gỡ được bom thì đặt lại chỗ ngẫu nhiên; bị Favor thì đưa lá ít cần nhất; còn lại bốc. Bot không đánh Nope. Trong cửa sổ Nope 3 giây, engine báo `busyUntil` để bot chờ hết cửa sổ rồi mới đi tiếp.

**Rủi ro:** cửa sổ Nope 3 giây phụ thuộc mạng, máy nào mạng chậm có thể không kịp bấm. Chấp nhận được, vì cả hội ngồi chung một Wi-Fi.

## Ma Sói

Mã phòng `M` · 5–16 người · thư mục `masoi/`

### Mục đích

Hội bạn ngồi chung một phòng, mỗi người dùng điện thoại riêng. **Máy làm quản trò** (hoặc chủ bàn chọn 1 người, xem [Quản trò là người thật](#quản-trò-là-người-thật)): chia vai, gọi từng vai dậy ban đêm, đếm giờ thảo luận, đếm phiếu. Ban đêm mọi người thao tác lặng lẽ trên máy của mình, ban ngày thì nói chuyện trực tiếp với nhau.

**Thất bại nếu:**
- Có người xem được vai, lựa chọn ban đêm, hay kết quả soi của người khác mà theo luật họ không được biết. Kiểm tra cả ở mức dữ liệu gửi qua mạng, không chỉ ở giao diện.
- Một người rớt mạng làm cả ván bị kẹt.
- Màn hình làm lộ việc ai đang có hành động ban đêm. Ví dụ chỉ điện thoại của Sói hiện nút bấm, nhìn qua là biết ai là Sói.

### Vai chơi (đã chốt)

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
| Thám tử | Dân | Mỗi đêm chọn 2 người khác mình: biết họ cùng phe hay khác phe (tính theo phe thật, Tay sai là phe Sói). |
| Già làng | Dân | Bị Sói cắn lần đầu thì vẫn sống, chỉ mình biết. Bình độc, treo cổ, Thợ săn thì chết ngay. |
| Thằng ngốc | Dân | Bị làng treo lần đầu thì lộ mặt cho cả làng, sống tiếp nhưng mất quyền bỏ phiếu. |
| Bán Sói | Dân → Sói | Bị Sói cắn (không được che / cứu) thì hoá Sói thay vì chết. |
| Kẻ chán đời | Riêng | Bị làng treo cổ thì một mình thắng ngay. Không thắng cùng phe nào khác. |
| Tay sai | Sói | Biết ai là Sói, Sói không biết mình. Không tính là Sói khi soi và khi đếm số Sói; thắng cùng phe Sói. |
| Sói con | Sói | Là Sói. Sói con chết thì đêm kế tiếp cả bầy phải thống nhất cắn 2 người; đêm đó không nguyền được, bình cứu chỉ cứu 1 người. |
| Cupid | Dân | Đêm đầu ghép đôi 2 người (có thể gồm chính mình). Hai người đó biết nhau. Một người chết thì người kia chết theo. Nếu cặp đôi **khác phe** thì họ thành **phe thứ 3**. |

**Chia vai:** chủ bàn chọn số Sói thường và bật/tắt từng vai đặc biệt (một vai bật thì có đúng 1 người). Những người còn lại là Dân làng.
- Điều kiện hợp lệ: tổng số Sói (gồm Sói thường, Sói nguyền, Sói gây mê, Sói con) phải lớn hơn hoặc bằng 1 và **nhỏ hơn nửa số người**; tổng số vai không vượt quá số người. *(em tự quyết)*
- Các Sói biết nhau ngay từ đầu.

### Quản trò là người thật

Dành cho lúc cả hội ngồi chung và muốn có người dẫn chuyện (ANam chốt).

- Ở phòng chờ, chủ bàn chọn **1 người bất kỳ** trong phòng làm quản trò (kể cả chính mình), hoặc để "Máy". Những người còn lại chơi, cần ít nhất 5 người, không tính quản trò. Quản trò phải đang online lúc bắt đầu.
- Quản trò không nhận vai, không bỏ phiếu, không tính thắng thua.
- Người chơi vẫn tự thao tác trên máy mình, cùng một lúc, như khi máy làm quản trò.
- **Quản trò thấy hết:** vai của mọi người, đêm nay ai đã làm gì và còn chờ ai. Có sổ từng đêm: việc của từng vai, vì sao từng người chết hoặc thoát chết, kể cả bị Thợ săn bắn và bị treo ban ngày.
- **Trời sáng phải chờ công bố:** đủ việc ban đêm thì ván dừng ở pha `dawn`. Máy người chơi chỉ hiện "Chờ quản trò công bố". Quản trò đọc kết quả cho cả làng rồi bấm **Công bố**, lúc đó mới hiện người chết, người bị gây mê, và mới tới Thợ săn bắn, Trưởng làng kế nhiệm, thắng thua.
- Ở pha `dawn` kết quả đêm **chưa được tính vào ván** (quản trò đọc bản tính thử), nên dữ liệu gửi cho người chơi không thể lộ trước.
- Các chuyện còn lại của đêm (che, cứu, soi, nguyền…) không hiện lên máy người chơi. Quản trò tự quyết có nói ra hay không.
- Có quản trò thì nút "Bỏ phiếu luôn" thuộc về quản trò thay cho chủ bàn.
- Quản trò rớt mạng lúc chờ công bố: chủ bàn bấm "Bỏ qua người đang offline" thì máy công bố thay.

### Diễn biến một ván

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
2. **Sáng ngày 1:** cả làng bầu **Trưởng làng**. Trưởng làng vẫn giữ vai bí mật của mình. Nếu hòa phiếu thì máy chọn ngẫu nhiên trong số những người hòa. *(em tự quyết)*
3. **Thảo luận:** có đồng hồ đếm ngược, chủ bàn chọn 2, 3 hoặc 5 phút lúc bắt đầu ván. Chủ bàn có nút "Bỏ phiếu luôn".
4. **Bỏ phiếu treo cổ:**
   - Người còn sống và không bị gây mê được bỏ phiếu cho 1 người, hoặc chọn "Không treo ai".
   - Người nhiều phiếu nhất bị treo.
   - **Hòa phiếu** thì Trưởng làng chọn 1 người trong số những người hòa.
   - Không ai có phiếu thì không ai bị treo.
5. Xử lý người chết như ban đêm: người yêu chết theo, Thợ săn bắn. **Trưởng làng chết** thì chỉ định người kế nhiệm trong số người còn sống.
6. Kiểm tra thắng thua. Chưa ai thắng thì sang đêm tiếp theo.

**Thắng:**
- **Cặp đôi khác phe** thắng khi chỉ còn 2 người họ sống sót. Điều kiện này được xét trước.
- **Dân** thắng khi không còn Sói nào sống.
- **Sói** thắng khi số Sói còn sống lớn hơn hoặc bằng số người còn lại.
- Mọi người trong phe thắng đều được +1 ván thắng, kể cả người đã chết. *(em tự quyết)*

**Người đã chết:** thấy vai của mọi người (để xem cho vui), không còn thao tác gì. Thợ săn chưa bắn, Trưởng làng chưa chọn người kế nhiệm thì chọn xong mới thấy, kẻo biết ai là Sói mà bắn. Ngoài đời thì người chết nên im lặng, không gợi ý cho người còn sống.

**Người rớt mạng:** chủ bàn có nút "Bỏ qua người đang offline". Hành động còn thiếu của họ được tính là không làm gì:
- Sói không thống nhất được thì đêm đó không ai bị cắn.
- Phiếu còn thiếu tính là không bỏ phiếu.
- Thợ săn thì không bắn.
- Trưởng làng chưa chọn người kế nhiệm thì máy chọn ngẫu nhiên.

### Giao diện

- 16 chân dung vai (`masoi/hinh/`) hiện ở thẻ vai, bảng luật, cài đặt và kết quả. Danh sách người chơi hiện mặt nhân vật đã chọn cạnh tên.

### Bot chơi thử

Chủ bàn bấm "🤖 Thêm bot" ở phòng chờ (`masoi/bot.js`) để xem trước ván chơi một mình, hoặc cho đủ 5 người. Bot chọn gần như ngẫu nhiên, không để đấu trí *(em tự quyết)*:
- Chỉ dùng góc nhìn của ghế nó như người chơi, không biết thêm gì.
- Sói bot không cắn, không treo đồng bọn; bầy có người thật thì chờ và cắn theo người đó.
- Tiên tri bot soi ra Sói thì bỏ phiếu treo người đó; bot khác nửa số lần hùa theo người đang nhiều phiếu, để làng bớt hoà phiếu.
- Bot không nói chuyện: tới lúc thảo luận chủ bàn bấm **Bỏ phiếu luôn**. Bot không làm quản trò.
- Đêm không gửi danh sách đang chờ cho người chơi (kẻo lộ), nên bot tự xét mình có việc không: `botDue` trong `runTable`.

### Không làm

Giọng đọc quản trò, chat, các vai ngoài bảng trên (vd Thổi sáo, Ăn trộm, Cô bé).

## Cờ Tỷ Phú

Mã phòng `P` · 2–6 người · thư mục `typhu/` · tiền ảo tính bằng **$**

### Mục đích
Game mua đất, xây nhà, thu tiền thuê trên bàn cờ 32 ô mang tên các tỉnh thành và bãi biển Việt Nam. Luật theo kiểu cờ tỷ phú phổ biến ở Việt Nam: 4 nhà + Khách sạn, Mua lại, Lễ hội, Sân bay, Độc quyền.

**Không làm (đã chốt):** đấu giá, giao dịch đất giữa người chơi, gom tiền ở ô nghỉ.

**Bot để test:** chủ bàn bấm "🤖 Thêm bot" ở phòng chờ (`typhu/bot.js`). Bot mua (đất kèm nhiều nhà nhất có thể) / xây / mua lại khi vẫn còn 200K$ dự phòng; Lễ hội chọn ô tiền thuê cao nhất; thẻ tấn công đánh ô thu tiền thuê cao nhất của đối thủ, bùa dán cho ô đắt nhất của mình, nhường ô rẻ nhất; Sân bay bay tới ô trống mua được, không có thì về đất của mình xây được, không nữa thì gieo như thường; ở Đảo hoang cứ gieo; nợ thì bán nhà, thế chấp, hết cách mới phá sản; không chuộc ô thế chấp.

**Thất bại nếu:** client tự gieo xúc xắc, tự rút thẻ Cơ hội hoặc tự chọn ô tăng giá (chỉ chủ bàn làm việc này); có người bị trừ tiền sai; ván kẹt vì một người nợ tiền mà không có lối ra (phải luôn có lối ra: bán nhà, thế chấp hoặc phá sản).

### Bàn cờ (32 ô, mỗi cạnh 9 ô kể cả 2 góc)
- **4 góc:** 0 *Xuất phát*, 8 *Đảo hoang* (nhà tù), 16 *Lễ hội*, 24 *Sân bay*. Không có ô "Vào tù" riêng.
- **22 ô đất, chia thành 8 nhóm màu** (giá tăng dần theo nhóm):
  - Nhóm 1 (3 ô): Hà Giang, Cao Bằng, Lạng Sơn — 80K$–90K$
  - Nhóm 2 (3 ô): Điện Biên, Sơn La, Ninh Bình — 120K$–140K$
  - Nhóm 3 (3 ô): Thanh Hoá, Nghệ An, Huế — 150K$–180K$
  - Nhóm 4 (2 ô): Quảng Nam, Quảng Ngãi — 200K$–210K$
  - Nhóm 5 (2 ô): Bình Định, Khánh Hoà — 240K$–250K$
  - Nhóm 6 (3 ô): Lâm Đồng, An Giang, Cần Thơ — 260K$–290K$
  - Nhóm 7 (2 ô): Quảng Ninh, Hải Phòng — 310K$–320K$
  - Nhóm 8 (2 ô): Hà Nội, TP. Hồ Chí Minh — 350K$–400K$
- **4 bãi biển:** Trà Cổ, Mỹ Khê, Mũi Né, Phú Quốc (giá 200K$ mỗi bãi, không xây nhà được).
- **3 ô Cơ hội.**
- **1 ô Thuế:** nộp 10% tổng giá trị đất đang sở hữu (đất + nhà, tính cả ô thế chấp); chưa có đất thì không mất gì. Bấm ô Thuế xem số tiền mình đang phải nộp.
- **Các khoản phí** theo game Business Tour trên Steam (ANam chốt): Đảo hoang 200K$, Sân bay 50K$, Lễ hội 50K$, ô tăng giá ×2, Thuế 10% giá trị đất.

*(Danh sách tỉnh, cách chia nhóm và mọi mức giá nằm trong `BOARD` ở `typhu/engine.js`)*

### Tiền
- Mỗi người bắt đầu với **2.000.000$**.
- Đi qua hoặc dừng ở ô Xuất phát được nhận lương **300.000$**.
- **Xây từ xa** (ANam chốt, kiểu các game "Marble"): **dừng đúng** ô Xuất phát (gieo xúc xắc hoặc thẻ "Về ô Xuất phát") thì được chọn 1 ô đất của mình ở bất kỳ đâu để xây thêm 1 cấp, trả tiền xây như thường, hoặc bỏ qua. Giới hạn cấp như khi dừng ở ô đó (vòng đầu tối đa 3 nhà, Khách sạn chỉ khi đã đủ 4 nhà); không có ô nào xây được / không đủ tiền thì không hỏi. Xây xong là hết lượt. Bot chọn ô giá cao nhất vẫn giữ được 200K$ dự phòng; "Bỏ lượt hộ" thì bỏ qua. Tìm hiểu bản online (Business Tour, ZingPlay): các hướng dẫn công khai chỉ ghi lương khi qua Xuất phát, không ghi sự kiện riêng khi dừng đúng ô. Bot đánh thử 300 ván 4 người: trung vị ~178 lần gieo.
- Mỗi ván chủ bàn bốc ngẫu nhiên **3 ô tăng giá** (đất hoặc bãi biển): tiền thuê ô đó ×2. Trên bàn cờ, ô tăng giá có cổng tre gắn mũi tên ×2 sau lưng nhà.

### Lượt chơi
**Người đi trước:** ván đầu bốc ngẫu nhiên *(theo Business Tour)*, ván sau là người thắng ván trước.

1. Gieo 2 xúc xắc rồi đi tới. Gieo ra **đôi** thì được gieo thêm lượt; 3 lần đôi liên tiếp thì ra Đảo hoang.
2. Dừng ở **ô đất chưa có chủ**: **mua luôn đất kèm 1, 2 hoặc 3 nhà** trong một lần bấm (từ vòng 2 được tới 4 nhà), giá = tiền đất + tiền nhà; không có kiểu mua đất trống. Không đủ tiền mua đất + 1 nhà thì báo "Không đủ tiền mua X". Dừng ở **bãi biển chưa có chủ**: mua như cũ (không có nhà). Mua xong là hết lượt. *(ANam chốt)*
3. Dừng ở **đất của người khác**: trả tiền thuê. Sau đó được **Mua lại** ô đó với giá **gấp đôi giá trị ô** (đất + nhà). Người chủ cũ nhận số tiền này. Không mua lại được bãi biển, ô đang thế chấp hoặc ô đã có Khách sạn.
4. Dừng ở **đất của mình**: được xây thêm, nhiều cấp một lúc nếu đủ tiền.
   - Thứ tự: nhà 1 → 2 → 3 → 4 → **Khách sạn**. Trên bàn cờ mỗi cấp là **một căn nhà to và cao dần**, kiểu nhà theo nhân vật của chủ ô.
   - **Mỗi nhân vật một kiểu nhà** (ANam chốt 25/12/2026), giữ nguyên kiểu và to dần qua 5 cấp, Khách sạn cũng theo kiểu đó và có biển HOTEL. Ô bị mua lại thì đổi sang kiểu của chủ mới, giữ nguyên cấp. Hai người trùng nhân vật thì cùng kiểu, khác màu. Khu nghỉ bãi biển vẫn dùng chung.
     - **Màu chủ:** mái ngói tô màu chủ; mái rạ, mái lá, mái nón giữ màu tự nhiên, màu chủ nằm ở viền mái, rèm, cờ, mái hiên, biển HOTEL.
     - **Nhìn ra cấp:** cấp nào cũng cao như nhau ở mọi kiểu nhà (`CAO_CAP` trong `ve/nha3d.py`, khớp `ROOF` trong `main.js`).
     - **Nhìn ra người:** lên cấp cao vẫn phải khác dáng nhau khi thu còn 30px, không để nhiều nhà cùng thành tháp mái cong. Được làm nhà tưởng tượng.

     | Nhân vật | Kiểu nhà | Lên cấp thì thêm |
     |---|---|---|
     | Tóc ngắn | Nhà tranh vách đất | Con trâu, tầng tranh chồng lên, cánh diều bay cao dần |
     | Mũ lưỡi trai | Nhà ống treo cờ đỏ sao vàng | Tầng, ban công; Khách sạn là tháp tròn có sân vận động trên đỉnh |
     | Búi hai bên | Nhà phố Hàng Mã | Đèn ông sao mỗi tầng, ngôi sao lớn trên nóc |
     | Nón lá | Nhà thuỷ tạ mái nón giữa đầm sen | Tầng nón, xuồng, cò |
     | Tóc dài kẹp nơ | Đình làng Kinh Bắc | Tầng mái đao vươn xa, nón quai thao dựng trước sân |
     | Kính cận | Nhà học kiểu Khuê Văn Các | Gác cửa tròn sao Khuê, bia tiến sĩ, bút lông |
     | Áo dài khăn đóng | Nhà rường, cung điện Huế | Tầng son thếp vàng, hồ sen, lọng, bình phong |
     | Áo dài | Biệt thự Đông Dương | Tháp tròn, ban công, mái vòm |
     | Mũ bảo hiểm | Khu tập thể, dưới là quán phở | Tầng chuồng cọp; bát phở khổng lồ trên nóc |
     | Khăn rằn | Nhà lá ven kênh Nam Bộ | Tầng, cầu khỉ, hàng cau; viền khăn rằn |
     | Tóc tết | Nhà sàn gỗ vùng cao (hình tượng chung) | Tầng, dải thổ cẩm, cây sa mộc |
     | Ông Địa | Miếu Thần Tài, thỏi vàng trên nóc | Tháp chồng xu vàng |
     | Bà cụ | Nhà ba gian Bắc Bộ | Hiên, giàn trầu, hàng cau, tầng |
     | Chị Hằng | Cung trăng trên mây | Vầng trăng lớn dần, tầng, thỏ ngọc |
     | Trà sữa | Quán hình ly trà sữa trân châu | Ban công và biển neon, tầng quán bên dưới |
     | Đầu bếp | Lò bánh mì | Tầng; cấp 4 trở lên có mũ đầu bếp trên nóc |
     | Thánh Gióng | Thành đá có vọng lâu | Bậc thành, ngựa sắt, luỹ tre |
     | Chú Tễu | Thuỷ đình múa rối nước | Tầng mái, rối Tễu, rồng nước, cờ hội |
     | Ông Táo | Lò gạch tròn rực lửa | Tầng cửa vòm; cấp 3 trở lên có cá chép cưỡi mây |
     | Múa lân | Hội quán | Tầng tường hồng dưới một mái lớn, đầu lân trên cột mai hoa thung |
   - Mỗi nhà giá 50% giá đất; Khách sạn giá bằng giá đất.
   - **Vòng đầu** (chưa qua Xuất phát lần nào) chỉ xây tối đa 3 nhà; từ vòng sau được tới 4 nhà.
   - **Khách sạn** chỉ xây được khi ô đã đủ 4 nhà từ trước và mình dừng lại đúng ô đó.
   - Không cần đủ bộ màu mới được xây.
   - **Xây xong là hết lượt** (chờ 2 giây rồi qua người sau; đổ đôi thì gieo tiếp), kể cả khi còn đủ tiền xây thêm cấp: muốn lên nhiều cấp thì chọn luôn số cấp trong một lần xây.
5. Dừng ở góc **Sân bay**: hết quyền gieo tiếp; lượt sau trả **50.000$** để bay tới **đất trống hoặc đất của mình** (kể cả bãi biển; bay qua Xuất phát vẫn được lương), không bay tới đất người khác hay ô đặc biệt. Không muốn bay, không đủ phí hoặc hết ô để bay thì gieo như thường, không mất phí *(theo Business Tour, ANam chốt 25/12/2026)*. Xong việc ở ô vừa tới (mua, xây hoặc bỏ qua) thì được **gieo đi tiếp ngay trong lượt đó**, một lần *(ANam chốt 25/12/2026)*.
6. **Tự qua lượt:** khi không còn gì để chọn (không mua / mua lại / xây được, kể cả vì không đủ tiền), chủ bàn chờ **2 giây** (tính từ lúc quân đi tới nơi) rồi tự chuyển sang người sau, để cả bàn kịp nhìn (bot cũng chờ như người). Người vừa đi chỉ nhận thông báo khi có chuyện đáng báo, ví dụ "Đã mua Huế." hoặc "Không đủ tiền mua Hà Nội."; vào đất người khác thì **luôn** báo số tiền thuê phải trả, hoặc lý do không mất tiền (thế chấp, cúp điện, Vé mời), và ghi vào nhật ký cho cả bàn xem; đi vào ô không có gì thì không báo. Nếu vừa đổ đôi thì không chờ mà về bước gieo luôn, kèm "Đổ đôi! Gieo tiếp 🎲". Trong 2 giây chờ vẫn bấm "Kết thúc lượt" để qua nhanh được.

### Tiền thuê
- **Theo kiểu Business Tour** *(ANam chốt 25/12/2026, thay phương án A)*: đất càng đắt càng sinh lời. Đất kèm 3 nhà ở ô rẻ nhất thu 35% tiền bỏ ra, ở ô đắt nhất thu 60%. Công thức ở `rentAt` trong `typhu/engine.js`, làm tròn 5K$.

  | Ô | Đất | Đất + 3 nhà | Thuê 1 nhà | 2 nhà | 3 nhà | 4 nhà | Khách sạn |
  |---|---|---|---|---|---|---|---|
  | Hà Giang | 80K$ | 200K$ | 20K$ | 40K$ | 70K$ | 100K$ | 130K$ |
  | Huế | 180K$ | 450K$ | 55K$ | 110K$ | 195K$ | 270K$ | 355K$ |
  | An Giang | 260K$ | 650K$ | 85K$ | 185K$ | 320K$ | 450K$ | 585K$ |
  | TP. Hồ Chí Minh | 400K$ | 1.000K$ | 160K$ | 345K$ | 600K$ | 840K$ | 1.100K$ |

  - **Số nào có nguồn:** không tìm được bảng giá đầy đủ của Business Tour. Chỉ có số người chơi kể lại: Granada 3 nhà giá 210K$ thu 75K$; Tokyo 3 nhà giá 1.000K$ thu 600K$, Khách sạn thu 1.100K$. Các ô và các cấp ở giữa là nội suy; có bảng thật thì sửa `BOARD` và `rentAt`.
  - **Bot đánh thử 300 ván mỗi cỡ bàn** (trung vị số lần gieo; ngoặc là mức 10% ván dài nhất): 2 người 103 (173), 3 người 142 (224), 4 người 164 (255), 5 người 202 (295), 6 người 243 (369). Ván nào cũng kết thúc. Trước khi có trọn nhóm ×2 và Lễ hội tăng chung: 4 người 196 (343), 6 người 315 (647).
- Sở hữu **đủ cả nhóm màu**: tiền thuê mọi ô trong nhóm **×2** *(theo Business Tour, ANam chốt 25/12/2026)*; các ô có vương miện và tính vào điều kiện thắng Độc quyền.
- **Bãi biển:** chủ có 1/2/3/4 bãi thì thu 25K$ / 50K$ / 100K$ / 200K$ *(theo Business Tour, ANam chốt 25/12/2026)*.
- **Ô tăng giá ×2**, **Lễ hội ×2 tới ×10**. Nhiều hệ số trên một ô thì **cộng phần tăng thêm**, không nhân nhau: trọn nhóm ×2 + Lễ hội ×2 = ×3 *(theo Business Tour, ANam chốt 25/12/2026)*.
- **Nguồn của các hệ số:** bài viết của người chơi trên Steam, không thấy luật chính thức công khai. Trọn nhóm ×2 và cách cộng: [hướng dẫn chọn đất](https://steamcommunity.com/sharedfiles/filedetails/?id=3071915108) (cách cộng chỉ suy từ 1 ví dụ "trọn nhóm + Lễ hội ở Tokyo là ×3"). Lễ hội tăng chung cả bàn: [chủ đề về thành tích ×10](https://steamcommunity.com/app/397900/discussions/0/2953753908227624685/); người viết không chắc có vượt ×10 không. Bãi biển: bài chọn đất và [5 lời khuyên](https://steamcommunity.com/sharedfiles/filedetails/?id=1327611312). Sân bay: [hướng dẫn cho người mới](https://steamcommunity.com/sharedfiles/filedetails/?id=1091085897).
- **Ô đang thế chấp** không thu tiền thuê.

### Lễ hội (góc 16)
- Dừng ở ô này thì chọn 1 ô đất của mình (không phải bãi biển, không đang thế chấp) để tổ chức lễ hội, phí **50.000$**. Có thể bỏ qua; không đủ phí thì không được chọn.
- Cả bàn chỉ có **1 lễ hội** tại một thời điểm. Lễ hội mới thay thế lễ hội cũ. Thế chấp ô đang có lễ hội thì lễ hội mất.
- **Mức nhân tăng chung cho cả bàn:** lần đầu có người tổ chức là ×2, lần sau ×3, rồi ×4… tối đa **×10**, ai tổ chức và ở ô nào cũng tính. Ô mất Lễ hội thì tiền thuê về như thường, mức nhân của bàn vẫn giữ cho lần sau; bỏ qua thì không tăng. Cờ trên ô hiện mức hiện tại (vd 🎉×3). *(theo Business Tour, ANam chốt 25/12/2026)*

### Cơ hội
- Một chồng **22 thẻ**, phỏng theo Business Tour *(ANam chốt 25/12/2026)*: ngoài thẻ may rủi còn có thẻ cho người rút chọn nhắm vào ô nào. Dừng ở ô Cơ hội thì máy hiện **vòng quay** rồi mới ra thẻ, dùng ngay (trừ Thẻ cứu hộ giữ lại được).
  - **Chọn ô của đối thủ:**
    - *Động đất:* phá 1 nhà (ô phải đang có nhà). Mỗi cấp là một căn to dần nên nhà chỉ nhỏ đi 1 cấp, còn 1 nhà mới biến mất; nút bấm và thông báo ghi rõ "3 nhà còn 2 nhà".
    - *Cúp điện:* 3 lượt của chủ ô không thu được tiền thuê, nhà tối đi và có dấu 🕯️ kèm số lượt còn lại. Đánh được cả Khách sạn.
    - *Giải toả mặt bằng:* ép bán ô cho ngân hàng, chủ ô nhận 100% giá trị như khi tự bán.
    - Bãi biển không bị tấn công; Khách sạn chỉ bị cúp điện. Được bỏ qua, không bắt buộc đánh ai.
  - **Chọn ô của mình:**
    - *Bùa hộ mệnh 🧿:* chặn 1 lần tấn công hoặc 1 lần mua lại rồi mất. Dán được cả Khách sạn, để chặn cúp điện. Mua lại: có người dừng ở ô và đủ tiền mua lại thì tính là đã chặn; người không đủ tiền thì bùa chưa tốn.
    - *Nhường đất:* bắt buộc tặng 1 ô (kể cả bãi biển, Khách sạn) cho người ít tài sản nhất, để không ai dồn đất cho bạn thân. Người nhận đủ điều kiện độc quyền thì thắng luôn.
    - *Đăng cai Lễ hội:* tổ chức Lễ hội ngay, như dừng ở góc Lễ hội.
    - *Nâng cấp miễn phí:* lên 1 cấp (vòng đầu tối đa 3 nhà).
  - **Tiền thuê lần tới:** gấp đôi (💸×2), giảm nửa (🎟️½) hoặc miễn hẳn (🎫0$), áp vào lần trả thuê kế tiếp, dấu hiện cạnh tên người chơi.
  - **Đi chỗ khác:** ô đang có Lễ hội (chưa có thì tới góc Lễ hội), ô Thuế, Xuất phát, bãi biển gần nhất phía trước, Đảo hoang; *Vé máy bay* trả 50K$ rồi bay ngay (cùng luật chọn ô như Sân bay), bay xong được gieo đi tiếp; bỏ vé thì không mất phí.
  - **Tiền:** vé số 250K$, thưởng Tết 150K$, mỗi người tặng 30K$ (ai không đủ thì chỉ tặng phần đang có), học phí 150K$, bão lũ sửa nhà 40K$ mỗi nhà và 150K$ mỗi Khách sạn.
  - Không có ô nào hợp lệ hoặc không đủ tiền thì thẻ mất tác dụng, có ghi rõ trên bàn.
- Thêm thẻ chọn ô mới: thêm loại vào `targetOk`, `useCard` trong `typhu/engine.js` và `TARGET` trong `typhu/main.js`; thẻ chọn ô của mình thì thêm vào danh sách ở `attack` trong `typhu/main.js`, không thì bàn coi là thẻ đánh đối thủ.
- **Nguồn:** danh sách 12 thẻ do một blog Thổ Nhĩ Kỳ chép lại năm 2018, thẻ miễn tiền thuê từ [một bài hướng dẫn khác](https://steamcommunity.com/sharedfiles/filedetails/?id=1441517317); cách dùng chi tiết (khiên mấy lần, cúp điện tính lượt nào, tặng ai) các nguồn không nói, là phần ANam duyệt theo đề xuất.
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
- **Bán ô:** **chỉ khi đang nợ** mới được bán, lúc thường không tự bán hay phá nhà mình được *(ANam chốt 25/12/2026)*; mất nhà ngoài ý muốn chỉ do thẻ Cơ hội (nhường đất, giải toả, động đất) hoặc bị mua lại. Bán là bán **cả ô (đất + toàn bộ nhà)** cho ngân hàng và nhận **100% giá trị ô** (ô đang thế chấp thì nhận nốt 50% giá đất còn lại). Ô trở thành đất trống, người khác dừng vào thì mua được; ô đang Lễ hội thì mất Lễ hội. Phải bấm xác nhận mới bán. *(ANam chốt: bán là bán cả ô, không bán từng cấp nhà)*
- **Đang nợ thì chọn nhiều ô bán 1 lần** (ANam chốt): đánh dấu các ô muốn bán trong danh sách, nút xác nhận hiện tổng tiền nhận được và chỉ bật khi tiền đang có + tiền bán đủ trả nợ (chưa đủ thì nút ghi "Còn thiếu …"). Bấm xác nhận thì bán hết các ô đã chọn và tự trả nợ. Engine nhận `{ type: 'sell', pos: [..] }`; danh sách có ô trùng hoặc ô không phải của mình thì không bán ô nào.
- **Nợ:** khi phải trả nhiều hơn số tiền đang có, người chơi vào trạng thái **Nợ** và phải thế chấp hoặc bán ô cho tới khi đủ tiền. Nếu không thể đủ thì bấm **Phá sản**.
- **Phá sản:** toàn bộ tiền và đất chuyển cho chủ nợ. Nếu chủ nợ là ngân hàng (hoặc nợ chia cho cả bàn) thì đất trở về trạng thái chưa có chủ.

### Thắng
- **Độc quyền:** thắng ngay khi sở hữu **3 nhóm màu trọn vẹn** *(theo Business Tour, ANam chốt 25/12/2026)*, hoặc **trọn một cạnh bàn cờ** (mọi ô đất và bãi biển trên cạnh đó), hoặc **cả 4 bãi biển**.
- **Phá sản hết người khác:** người cuối cùng còn trụ lại thì thắng.
- **Hết giờ:** chủ bàn chọn 20 / 30 / 45 (mặc định) / 60 phút hoặc Không giới hạn. Hết giờ thì ai có **tổng tài sản** lớn nhất thắng. Tổng tài sản = tiền mặt + giá đất (ô đang thế chấp tính 50%) + giá nhà và Khách sạn đã xây.

### Người chơi offline
Chủ bàn có nút "Bỏ lượt hộ": tự gieo xúc xắc và đi cho người đó, không mua, không xây, bỏ qua Lễ hội; đang ở lượt bay thì không bay, gieo như thường; có thẻ nâng cấp thì nâng ô đầu tiên được. Nếu người đó đang nợ thì tự thế chấp đất trống trước, rồi bán ô; vẫn không đủ thì phá sản.

### Giao diện
- Bàn cờ lưới 9×9 (vòng 32 ô quanh viền), **xoay nghiêng 45°**: Xuất phát ở dưới cùng, Đảo hoang bên trái, Sân bay bên phải. Ô góc có hình riêng; nhà, cổng tăng giá, cờ Lễ hội và quân cờ **dựng đứng** trên ô.
- **Hình kiểu thật, nhiều chi tiết** (ANam chốt 22/12/2026): không viền đen, ánh sáng từ trên-trái, có bóng đổ và vân vật liệu (ngói, gạch, đá, gỗ, nước). Mọi hình là **ảnh WebP xuất sẵn** trong `typhu/hinh/`: bộ nền, nhà, khu nghỉ, tranh ô, hình đứng và hiệu ứng dựng 3D bằng Blender, chỉ mặt đất 4 ô góc vẽ bằng code SVG, nguồn đều ở `typhu/ve/` (xem "Sửa hình" bên dưới); tranh lớn khi chạm vào ô là ảnh chụp thật.
- **Bộ nền chọn được** (ANam chọn): chủ phòng chọn ở sảnh chờ, dưới ô "Giới hạn thời gian"; mặc định **Ngẫu nhiên mỗi ván**. Cả bàn thấy cùng một nền (lưu ở `state.theme`). Cả 4 nền dựng 3D bằng Blender (`ve/nen3d.py`, ANam chốt 25/12/2026). Mỗi nền là một ảnh gồm cả cảnh quanh bàn, sập gụ khảm xà cừ dưới bàn và mặt giữa bàn, chụp thẳng góc từ trên cao đúng độ nghiêng của bàn nên không có chân trời:
  - **Biển đảo**: biển xanh ngọc có bọt sóng sát bờ, năm đảo đá vôi phủ cây, thuyền buồm nâu, thuyền câu, một con cá heo, hai hải âu; sập gỗ sáng màu đặt trên cồn cát có dừa; giữa bàn là phá nước cạn viền cát và dây thừng, có vài cụm san hô, rùa biển; trống đồng gỉ xanh.
  - **Phố cổ đêm đèn lồng**: dãy nhà vàng mái ngói trên bờ kè đá, một dây đèn lồng đỏ cam giăng ngang phố, sông đêm có vài hoa đăng, hai chiếc ghe; sập đặt trên bến gỗ có cọc buộc dây thừng và đèn lồng đứng; giữa bàn là hồ trong kè đá có sen, cá koi; trống đồng vàng.
  - **Ruộng bậc thang**: các bậc lúa xanh, lúa chín, mạ non và ruộng nước chạy quanh bàn, nhà sàn mái gianh, cây rơm, trâu, cò, người đội nón lá; sập đặt trên bờ cỏ có hoa dại; giữa bàn là thửa ruộng vừa cấy trong bờ cỏ, có đàn vịt, nón lá; trống đồng xanh rêu.
  - **Tết hoa đào**: sân gạch Bát Tràng trước hiên nhà gỗ lợp ngói, cửa bức bàn sáng đèn, cột son treo câu đối, đèn lồng, tràng pháo; chậu đào, chậu quất treo lì xì; mẹt bánh chưng, mâm ngũ quả; bàn là sập gụ khảm xà cừ đặt trên chiếu cói có tua; giữa bàn là chiếu hoa viền hồi văn, mặt trống đồng đúc nổi, 4 góc có lì xì, cành đào, cành mai, khay mứt và chén trà.
  - **Cảnh quanh bàn dịu lại** ở Biển đảo, Phố cổ và Tết hoa đào (ANam chọn 28/12/2026, vì cảnh cũ nổi ngang nhà và ô đất): bớt đồ, mảng lớn gần như một màu, rồi `diu()` trong `nen3d.py` làm phần ngoài mép sập tối đi, nhạt màu, mờ nhẹ; mức từng nền khai ở `DIU`. Đồ đặt quanh bàn không được chạm mép sập, không thì nửa sáng nửa tối. Ruộng bậc thang ANam giữ nguyên bản nhiều chi tiết.
  - Ván lưu từ trước khi có bộ nền dùng Biển đảo.
- **Giữa bàn** luôn có mặt trống đồng Đông Sơn đúc nổi 3D (hoa văn lấy từ `trong()` trong `ve/nen.js`): sao 14 cánh, vòng tròn đồng tâm, răng lược, người múa đội lông chim xen nhà sàn, 14 chim Lạc; màu đồng đổi theo nền. Tên người đang tới lượt và kết quả gieo nằm trên nhãn riêng để không lẫn vào hoa văn.
- **Ô đất**: khối dày có mép đá sáng và thân gỗ (box-shadow xếp lớp), vẽ từ xa đến gần nên ô gần che thành ô xa. Phần trên là tranh, mép gần người xem là **dải tên** tô màu nhóm, chữ trắng (nhóm xanh trời, cam, vàng dùng chữ nâu cho dễ đọc). Ô có chủ thì dải tên thêm dòng tiền thuê, viền ô màu chủ; ô tăng giá viền cam; ô thế chấp có sọc trắng.
- **Tranh ô** (ANam chốt 25/12/2026): **tranh nhỏ trên ô** dựng 3D (`ve/o3d.py`), mỗi ô một biểu tượng to, chụp gần, vì trên bàn chỉ rộng 25–68px; **tranh lớn khi chạm vào** là ảnh chụp thật lấy từ Wikimedia Commons.
  - Biểu tượng: Hà Giang cột cờ Lũng Cú, Cao Bằng thác Bản Giốc, Lạng Sơn hoa đào và núi đá, Điện Biên hầm De Castries có lá cờ trên nóc, Sơn La đồi chè, Ninh Bình thuyền Tam Cốc, Thanh Hoá cổng thành nhà Hồ, Nghệ An nhà tranh và ao sen, Huế Ngọ Môn, Quảng Nam đèn lồng Hội An, Quảng Ngãi rổ tỏi Lý Sơn, Bình Định tháp Chăm, Khánh Hoà cáp treo Nha Trang, Lâm Đồng rừng thông bên hồ và cẩm tú cầu, An Giang hàng thốt nốt và trâu, Cần Thơ chợ nổi, Quảng Ninh vịnh Hạ Long, Hải Phòng Nhà hát lớn và hoa phượng, Hà Nội Chùa Một Cột, TP.HCM chợ Bến Thành; biển Trà Cổ phi lao và thuyền cá, Mỹ Khê dù biển và cầu Rồng, Mũi Né đồi cát, Phú Quốc dừa và võng. Ô Cơ hội là phong lì xì có dấu hỏi, ô Thuế là tờ khai đóng dấu đỏ.
  - Ảnh chụp chỉ lấy loại có giấy phép cho dùng lại (CC0, CC BY, CC BY-SA, phạm vi công cộng), khai ở `typhu/anh.js`; dưới ảnh luôn hiện dòng tác giả, giấy phép, bấm vào ra trang gốc. Trà Cổ, Nghệ An, Hải Phòng chưa tìm được ảnh hợp nên tranh lớn cũng dựng 3D, như Cơ hội và Thuế.
  - 4 ô góc (`ve/o.js`) là mặt đất nhìn từ trên xuống: đường đua, đảo cát, sân gạch, đường băng.
- **Nhà** rộng khoảng 72% ô và lùi vào trong để không che dải tên. Cổng nhà và khu nghỉ luôn quay ra dải tên, về phía người nhìn (ANam chốt 25/12/2026): cạnh Hà Giang → Ninh Bình và Bình Định → Cần Thơ quay sang trái, cạnh Thanh Hoá → Quảng Ngãi và Phú Quốc → TP.HCM quay sang phải (ảnh đuôi `-p`). **Bãi biển đã có chủ** có khu nghỉ tô màu chủ, nâng cấp theo số bãi người đó đang có (đúng mức tiền thuê bãi): 1 bãi dù và ghế nằm; 2 bãi thêm quầy nước dừa; 3 bãi thêm nhà gỗ mái lá, cây dừa; 4 bãi khu nghỉ có hồ bơi, 2 nhà gỗ, 2 cây dừa (`ve/nghi3d.py`).
- **Hình đứng trên ô** (`ve/dung3d.py`): Đảo hoang cây dừa, chai thư, thùng gỗ, Lễ hội cổng tre hội làng treo cờ ngũ sắc và đèn lồng (hai chân đứng ở hai góc bên của ô, lòng vòm ngang đầu quân cờ, để ô và quân luôn lộ ra; ANam bảo hạ thấp 25/12/2026), Sân bay máy bay đậu dọc đường băng, bãi biển chưa có chủ dù sọc đỏ trắng và ghế nằm, ô tăng giá cổng tre như cổng Lễ hội nhưng hai chân cùng đứng trên cạnh sau lưng nhà, trụ ngoài treo mũi tên lên màu đỏ ghi ×2 để nhà cao không che số (ANam chốt 25/12/2026; hai cổng cao bằng nhau, chỉnh ở `CAO_CONG`; ảnh `hot`, cạnh 2 và 4 dùng `hot-p`), độc quyền vương miện, Xuất phát tấm biển xanh "⬅ XUẤT PHÁT" chạy dọc cạnh Xuất phát → Hà Giang. Hình có chỗ riêng **phía sau quân cờ**: quân vào ô thì hình đứng yên, không bị đẩy lên. Vương miện và nhãn Lễ hội "🎉×n" nằm trên nóc nhà; ô có cổng tăng giá thì hai thứ này né sang bên kia để không che số.
- **Chạm vào một ô** để xem chi tiết: bảng nổi giữa màn hình có tranh lớn, giá, chủ, cấp nhà, tiền thuê, có phải ô tăng giá không; đóng bằng nút ✕, bấm ra ngoài hoặc phím Esc. Lúc đang chọn ô cho Lễ hội / Sân bay / xây từ xa / thẻ Cơ hội thì không hiện bảng, để không che nút hành động. Trên lớp nhà không có nhãn tên nổi (ANam bỏ vì che hình).
- **Đang chọn 1 ô:** ô chọn được sáng trắng. Khi phải chọn **ô của mình** (Lễ hội, xây từ xa, nâng cấp, bùa hộ mệnh, nhường đất), mọi ô không phải của mình tối đi, nhà và dấu hiệu trên đó ẩn để không che nhà mình. Thẻ **đánh đối thủ** (động đất, cúp điện, giải toả) thì ngược lại: chỉ để lại các ô đánh được, nhà mình và ô không đánh được đều ẩn (ANam chốt 25/12/2026). Lúc **chọn chỗ bay**, ô không bay tới được chỉ tối đi, nhà vẫn hiện, vì bay xong gieo tiếp ngay nên cần thấy nhà đối thủ mà tránh. Chỉ máy của người đang chọn thấy như vậy; chọn xong bàn trở lại bình thường.
- **Quân cờ** là nhân vật người chơi đã chọn, áo tô màu của người đó.
- **Thẻ người chơi** ở 4 góc (người thứ 5, 6 xếp tầng hai): nền kem viền vàng, ảnh tròn viền màu người chơi; người đang tới lượt có viền sáng.
- **Rút Cơ hội** có vòng quay 3D 8 múi trong vành vàng gắn đèn.
- Ô đang tổ chức **Lễ hội** có pháo hoa 3D bắn lên liên tục: 3 quả vàng, hồng, xanh lệch nhịp, tia rủ xuống rồi lấp lánh tắt dần. Hình là một ảnh gồm 48 khung (`hinh/dung/phaohoa.webp`, khoảng 290KB), CSS lật từng khung, một vòng 2,4 giây; máy bật giảm chuyển động thì ẩn. Ai sở hữu **trọn một nhóm màu** thì các ô nhóm đó viền vàng nhấp nháy, có vương miện, và cả bàn nhận thông báo lúc nhóm vừa trọn.
- **Gieo xúc xắc** (0,8 giây): xúc xắc đỏ là ảnh 3D 6 mặt, dùng chung khối dựng với Cờ cá ngựa; xúc xắc rơi, lăn rồi nảy; mặt đổi ngẫu nhiên thưa dần, 300ms cuối hiện luôn số thật để mắt kịp đọc (không nháy tới khoảnh khắc cuối). Vẽ lại giữa lúc lăn thì mặt ban đầu cũng ngẫu nhiên, không loé số thật.
- Quân cờ **đi từng ô** (0,25 giây một ô): gieo xúc xắc và thẻ Cơ hội đưa tới ô khác thì đi tiến; bay từ Sân bay và bị đưa ra Đảo hoang thì nhảy thẳng. Engine ghi dòng thời gian hiệu ứng (`anim`) để mọi máy vẽ giống nhau; **quân tới nơi rồi bàn mới đổi** (ANam chốt 25/12/2026): trong lúc xúc xắc lăn và quân đi, tiền, đất, nhật ký, lượt chơi, nút hành động, thông báo đều giữ như trước khi gieo (`midway` trong `typhu/engine.js`); chữ trên thẻ Cơ hội hiện khi vòng quay dừng. 2 giây chờ qua lượt, bot, tiếng và rung báo tới lượt cũng đợi quân tới nơi (`busyUntil`).
- Nút **📜 Nhật ký** bấm để xổ xuống: máy tính nằm dưới thẻ góc trái trên (để không che cổng Lễ hội), điện thoại nằm giữa cạnh trên.
- Phía dưới bàn cờ: tiền của mọi người, đồng hồ đếm ngược nếu có giới hạn thời gian, các nút hành động của lượt hiện tại; lúc nợ hiện sẵn danh sách ô của mình để đánh dấu bán (kèm nút thế chấp đất trống).

### Sửa hình
1. Phần SVG sửa trong `typhu/ve/`: `o.js` mặt đất 4 ô góc, `nen.js` hoa văn trống đồng và ảnh biển của bìa trang chủ (`nen/bien-canh`, game không tải), `chung.js` đồ nghề dùng chung (vân vật liệu, núi, cây, mái ngói).
2. Chạy `node typhu/ve/xuat.mjs` (xuất hết) hoặc thêm tên để xuất riêng, ví dụ `o/0`. Cần Chrome; để chỗ khác thì đặt biến môi trường `CHROME`.
3. Tăng `PIC_V` trong `typhu/main.js` để trình duyệt tải ảnh mới.
- **Phần dựng 3D** (cần Blender 5.3, Node, Chrome): bộ nền sửa `typhu/ve/nen3d.py`; tranh ô sửa `typhu/ve/o3d.py` (thêm `-- ha_noi`; cả bộ khoảng 2 phút), khu nghỉ `typhu/ve/nghi3d.py` (thêm `-- 4`); pháo hoa, cổng Lễ hội, Đảo hoang, máy bay, dù biển, biển Xuất phát, vương miện, cổng ô tăng giá, vòng quay, xúc xắc sửa `typhu/ve/dung3d.py`. Chạy `blender -b --factory-startup --python-exit-code 1 -P typhu/ve/nen3d.py` (thêm `-- bien`, `pho`, `ruong` hoặc `tet` để xuất một nền; xuất từng nền một, chạy cả bộ một lượt thì hoa, cỏ rải khác chỗ; `dung3d.py` thì thêm `-- festival`, `xucxac`…). Mỗi nền khoảng 1–1,5 phút trên card RTX; đặt biến môi trường `RONG=700` để xem nháp. Nhà sửa `typhu/ve/nha3d.py`, thêm `-- ba-cu` (cả bộ) hoặc `-- ba-cu/3` (một cấp); đặt `NHAP=1 MAU=0` để xem nháp nhanh một màu, `HUONG=-p` để chỉ xuất hướng cổng sang phải (nhớ xuất lại bản thật); cả 20 nhân vật mất khoảng 20 phút. Thêm nhân vật mới thì thêm một hàm cùng tên vào đó, test báo nếu thiếu. Các file `.py` này theo GPL-3.0-or-later. `o3d.py` và `nghi3d.py` mượn đồ nghề của `nha3d.py`, `dung3d.py`, `nen3d.py` nên sửa phần chung thì xem lại cả hai. Xuất xong cũng tăng `PIC_V`. Đổi số khung hoặc cỡ khung pháo hoa thì sửa cả `.fw` trong `main.js` (có test báo lệch). Sửa khối xúc xắc hoặc `ban3d.py`, `la.py` mà nó mượn đồ nghề thì xem lại cả hình bên này.
- **Đổi ảnh chụp của một ô:** cắt ảnh về 960×720, lưu đè `typhu/hinh/o/<số ô>-to.webp`, sửa dòng của ô đó trong `typhu/anh.js` (test báo nếu giấy phép không cho dùng lại), rồi tăng `PIC_V` và `?v=` của `anh.js` trong `main.js`. Xoá dòng trong `anh.js` rồi chạy `o3d.py` thì ô đó dùng tranh lớn dựng 3D.
- Mỗi hình chỉ có một nguồn vẽ, SVG hoặc Blender, có test báo.

- Màu nhà và màu áo nhân vật lấy từ `AVATAR_COLORS` trong `shared/avatars.js`, phải trùng `--p0`..`--p5` trong `main.js` (có test báo lệch). Đổi màu người chơi thì sửa cả hai chỗ rồi xuất lại.
- `tests/typhu-hinh.test.js` báo nếu thiếu ảnh.

### Cách làm hình *(em tự quyết)*
- **Xuất sẵn thành ảnh** vì vẽ SVG có vân vật liệu ngay trên trình duyệt có hình mất hơn 1 giây, mà bàn cờ phải vẽ lại nhiều lần trong ván. `main.js` giữ lại node ảnh giữa các lần vẽ nên hình không nháy.
- **Quân đang đi** đứng riêng một chỗ (`mover` trong `main.js`): mỗi bước chỉ dời quân đó, hết đoạn đi mới vẽ lại bàn.
- **Tranh ô có 2 cỡ:** 320×240 cho bàn, 640×480 chỉ tải khi mở bảng thông tin. Nhà chỉ tải khi có người xây.
- **Dung lượng đã đo:** cả thư mục hình khoảng 14MB, trong đó 600 ảnh nhà gần 10MB. Vào ván 6 người tải tất cả khoảng 1,2–1,4MB (trong đó một ảnh nền rộng 1.400 điểm ảnh, 140–330KB: đủ nét cho điện thoại 3x, to hơn thì 4G yếu chờ tới 4 giây mới hiện nền), thêm 290KB pháo hoa khi có Lễ hội; nhà chỉ tải khi có người xây, mỗi ảnh khoảng 16KB.
- Không dùng ảnh chụp, không thêm thư viện vào trang.

### Tạm hoãn: phóng gần trên điện thoại (ANam hoãn 22/12/2026)
Trên điện thoại 375px, bàn đã chiếm khoảng 93% bề ngang mà ô chỉ rộng 24px, chữ 5px; muốn đọc thì bấm vào ô. Hướng đã bàn nếu làm lại: phóng bàn khoảng ×2,4, khung nhìn trượt theo quân đang đi, có nút **Cả bàn / Lại gần**, tự hiện cả bàn khi phải chọn ô; thẻ người chơi chuyển xuống dưới khung. Còn phải hỏi ANam: khung đi theo quân của mọi người hay chỉ theo quân của mình.

## BANG!

Mã phòng `W` · 4–8 người · thư mục `loanda/` · có vai trò bí mật + nhân vật công khai

Số lá, chất và số trên lá, tác dụng theo bản gốc (ANam chốt): **136 lá** = 80 lá cơ bản + 40 lá Dodge City + 16 lá Valley of Shadows. Nguồn: ultraboardgames.com, rulespal.com, repo `albertoxamin/bang`, tờ hỏi đáp Dodge City của hãng (dV Giochi); vài chi tiết các nguồn nói khác nhau, phần dưới ghi rõ cách đã chọn. Bảng lá và bảng nhân vật bên dưới lấy từ `DECK`, `CHARS` trong `loanda/engine.js` và `CARD` trong `loanda/art.js`.

**Giữ khác bản gốc:** không thưởng / phạt khi hạ gục; bảng vai 4 người là Sheriff, Deputy, 2 Outlaw (bản gốc là Renegade thay Deputy, chủ phòng chỉnh được ở phòng chờ).

### Vai trò

| Số người | Sheriff | Deputy | Outlaw | Renegade |
|---|---|---|---|---|
| 4 | 1 | 1 | 2 | 0 |
| 5 | 1 | 1 | 2 | 1 |
| 6 | 1 | 1 | 3 | 1 |
| 7 | 1 | 2 | 3 | 1 |
| 8 | 1 | 2 | 3 | 2 |

- Bảng trên là **mặc định**. Ở sảnh chờ cả bàn thấy số lượng từng vai; **chủ phòng bấm +/− để chỉnh** Deputy / Outlaw / Renegade (Sheriff luôn đúng 1). Tổng số vai phải bằng số người mới bắt đầu được; có nút "Về mặc định".
- **Sheriff** được chọn ngẫu nhiên, lộ mặt ngay từ đầu và đi trước. Các vai khác được giữ bí mật, kể cả khi đã chết (chỉ lật hết khi ván kết thúc).
- **Máu:** theo nhân vật, Sheriff +1. Máu cũng là số lá tối đa được giữ trên tay khi kết thúc lượt.
- **Thắng:**
  - **Phe Luật** (Sheriff và Deputy) thắng khi toàn bộ Outlaw và Renegade đã chết.
  - **Outlaw** thắng khi Sheriff chết, trừ trường hợp Renegade là người duy nhất còn sống.
  - **Renegade** thắng khi chỉ còn một mình mình sống.

### Nhân vật

- Đầu ván mỗi người được chia **2 nhân vật** ngẫu nhiên (không trùng nhau), chọn bí mật giữ 1.
- Khi **cả bàn chọn xong** thì nhân vật được công khai, rồi mới chia bài (mỗi người số lá bằng số máu) và bắt đầu lượt Sheriff.
- Người chưa chọn mà offline: chủ bàn bấm bỏ qua, máy chọn nhân vật đầu.

| Nhân vật | Bộ | Máu | Kỹ năng |
|---|---|---|---|
| Black Jack | Cơ bản | 4 | Bốc đầu lượt: lật lá thứ 2 cho cả bàn xem, ra ♥/♦ thì bốc thêm 1 lá. |
| Calamity Janet | Cơ bản | 4 | Dùng Bang! thay Missed! và Missed! thay Bang! |
| Jesse Jones | Cơ bản | 4 | Lá bốc đầu tiên mỗi lượt được rút ngẫu nhiên từ tay một người tự chọn. |
| Sid Ketchum | Cơ bản | 4 | Bỏ 2 lá bất kỳ để hồi 1 máu, lúc nào cũng được. |
| Slab the Killer | Cơ bản | 4 | Muốn né Bang! của người này phải đánh 2 lá Missed! |
| Suzy Lafayette | Cơ bản | 4 | Hết bài trên tay thì bốc ngay 1 lá. |
| Willy the Kid | Cơ bản | 4 | Bắn không giới hạn số lần mỗi lượt (vẫn phải trong tầm bắn). |
| Kit Carlson | Cơ bản | 4 | Bốc đầu lượt: xem 3 lá trên cùng, giữ 2 lá, trả 1 lá về đầu chồng bài. |
| Lucky Duke | Cơ bản | 4 | Mỗi lần phải lật bài kiểm tra (Jail, Dynamite, Rattlesnake, Barrel…): lật 2 lá, chọn lá có lợi. |
| Vulture Sam | Cơ bản | 4 | Có người gục thì lấy hết bài của người đó về tay mình, cả trên tay lẫn trang bị. |
| Paul Regret | Cơ bản | 3 | Người khác nhìn mình xa thêm 1 (cộng dồn với Mustang). |
| Rose Doolan | Cơ bản | 4 | Mình nhìn người khác gần lại 1 (cộng dồn với Scope). |
| Bart Cassidy | Cơ bản | 4 | Mỗi lần mất máu mà còn sống: bốc 1 lá cho mỗi máu vừa mất. |
| El Gringo | Cơ bản | 3 | Mất máu vì đòn của ai thì rút ngẫu nhiên 1 lá trên tay người đó. |
| Jourdonnais | Cơ bản | 4 | Như luôn có sẵn 1 Barrel: bị bắn thì lật bài, ra ♥ là né được. Có thêm Barrel thật thì được lật 2 lần. |
| Pedro Ramirez | Cơ bản | 4 | Bốc đầu lượt: lá đầu tiên được lấy lá trên cùng của chồng bài bỏ thay vì bốc. |
| Chuck Wengam | Dodge City | 4 | Trong lượt mình: chịu mất 1 máu để bốc 2 lá (dùng được tới khi còn 1 máu). |
| Sean Mallory | Dodge City | 3 | Trên tay giữ tối đa 10 lá, không phụ thuộc máu. |
| Apache Kid | Dodge City | 3 | Lá chất ♦ của người khác không có tác dụng với bạn (trừ Duel). |
| Belle Star | Dodge City | 4 | Trong lượt mình, mọi trang bị trước mặt người khác đều vô hiệu (Barrel, Mustang, Sombrero…). |
| Bill Noface | Dodge City | 4 | Bốc đầu lượt: 1 lá, cộng thêm 1 lá cho mỗi máu đang mất. |
| Doc Holyday | Dodge City | 4 | Mỗi lượt 1 lần: bỏ 2 lá trên tay để bắn 1 người trong tầm súng. Không tính vào lượt Bang! |
| Elena Fuente | Dodge City | 3 | Dùng lá nào trên tay cũng được thay Missed! |
| Greg Digger | Dodge City | 4 | Mỗi khi có người khác gục thì hồi 2 máu. |
| Herb Hunter | Dodge City | 4 | Mỗi khi có người khác gục thì bốc 2 lá. |
| José Delgado | Dodge City | 4 | Mỗi lượt tối đa 2 lần: bỏ 1 lá trang bị trên tay (không tính loại dùng 1 lần) để bốc 2 lá. |
| Molly Stark | Dodge City | 4 | Mỗi lần đánh 1 lá trên tay ngoài lượt mình (Missed!, Bang!, Beer) thì bốc 1 lá. Trong Duel thì đợi đấu xong mới bốc. |
| Pat Brennan | Dodge City | 4 | Đầu lượt, thay vì bốc 2 lá, được lấy 1 trang bị đang đặt trước mặt bất kỳ ai về tay. |
| Pixie Pete | Dodge City | 3 | Bốc đầu lượt: 3 lá thay vì 2. |
| Tequila Joe | Dodge City | 4 | Uống Beer hồi 2 máu thay vì 1. |
| Vera Custer | Dodge City | 3 | Đầu mỗi lượt của mình chọn 1 người còn sống, có khả năng của người đó tới lượt sau. |
| Big Spencer | Khác | 9 | 9 máu nhưng chỉ được chia 5 lá lúc đầu và không dùng được lá Missed! (Barrel vẫn được). |
| Gary Looter | Khác | 5 | Người khác phải bỏ bài thừa cuối lượt thì mình nhặt hết số bài đó về tay. |
| Flint Westwood | Khác | 4 | Mỗi lượt 1 lần: đưa 1 lá trên tay cho một người bất kỳ, rút ngẫu nhiên 2 lá trên tay người đó. |
| Greygory Deck | Khác | 4 | Đầu mỗi lượt của mình rút ngẫu nhiên 2 nhân vật bản cơ bản, có khả năng của cả 2 tới đầu lượt sau. |
| Lemonade Jim | Khác | 4 | Khi người khác đánh Beer: bỏ 1 lá để hồi 1 máu theo (trong 3 giây). |

Chi tiết thêm:
- **Apache Kid:** máy không cho nhắm lá ♦ vào, lá ♦ đánh cả bàn thì bỏ qua người này.
- **Belle Star:** tính cả Bounty.
- **Vera Custer:** chọn sau khi thoát Jail; mượn của Greygory Deck thì được 2 nhân vật Greygory đang cầm. *(em tự quyết)*
- **Vulture Sam** và Vera Custer đang mượn khả năng này thì chia bài người gục lần lượt từng lá (máy tự chia).
- **Sid Ketchum** sắp gục mà còn từ 2 lá thì máy tự bỏ bài để hồi máu.

### Lượt chơi

1. **Đầu lượt**, lật bài kiểm tra theo thứ tự: Dynamite, Jail, Rattlesnake (bị giam thì không kiểm tra Rattlesnake).
2. **Bốc 2 lá.**
3. **Đánh bài** tùy ý. Mỗi lượt **chỉ được đánh 1 lá Bang!**, trừ khi cầm Volcanic hoặc là Willy the Kid.
4. **Kết thúc lượt:** bỏ bớt bài cho tới khi số lá trên tay không vượt quá số máu đang có.

**Lật bài kiểm tra:** máy lật lá trên cùng của chồng bài, xem chất (♥ ♦ ♣ ♠) và số.

### Khoảng cách

- Mọi người ngồi thành vòng tròn theo thứ tự trong phòng. Khoảng cách giữa hai người là số ghế ít nhất giữa họ, chỉ tính người còn sống.
- **Tầm bắn** mặc định là 1. Trang bị súng sẽ thay tầm bắn.
- **Mustang**, **Hideout**: người khác nhìn mình xa thêm 1. **Scope**, **Binocular**: mình nhìn người khác gần lại 1. Đặt cùng lúc được, cộng dồn.

### Bộ bài

Viền nâu = lá đánh ngay, chỉ trong lượt mình (trừ **Missed!**, **Dodge**, **Backfire**, **Escape**, **Saved!**). Viền xanh dương = trang bị, đặt ra trước mặt rồi mới có tác dụng; mỗi loại chỉ đặt được 1 lá, có súng mới thì súng cũ bị bỏ.

**Lá dùng ngay (viền nâu, 92 lá):**

| Lá | Số lá | Tác dụng |
|---|---|---|
| Bang! | 29 | Bắn 1 người trong tầm. Họ phải đánh Missed! hoặc mất 1 máu. Mỗi lượt 1 lần. |
| Missed! | 13 | Chỉ đánh khi bị bắn / bắn loạt: tránh được 1 phát. |
| Beer | 8 | Trong lượt mình: hồi 1 máu. Sắp gục mà còn lá này thì tự dùng để sống, kể cả lượt người khác. Chỉ còn 2 người thì không có tác dụng. |
| Saloon | 1 | Mọi người còn sống, cả bạn, hồi 1 máu. |
| Panic! | 5 | Lấy 1 lá của người ở khoảng cách 1 (trên tay hoặc trang bị). |
| Cat Balou | 5 | Bỏ 1 lá của bất kỳ ai (trên tay hoặc trang bị). |
| Duel | 3 | Thách 1 người: hai bên lần lượt đánh Bang!, ai hết thì mất 1 máu. |
| Gatling | 1 | Mọi người khác phải đánh Missed! hoặc mất 1 máu. |
| Indians! | 3 | Mọi người khác phải đánh Bang! hoặc mất 1 máu. |
| Stagecoach | 2 | Bốc thêm 2 lá. |
| Wells Fargo | 1 | Bốc thêm 3 lá. |
| General Store | 3 | Lật số lá bằng số người còn sống; lần lượt từ bạn, mỗi người lấy 1 lá. |
| Punch | 1 | Đánh 1 người ở khoảng cách 1: họ phải đánh Missed! hoặc mất 1 máu. Không tính vào lượt Bang! |
| Dodge | 2 | Dùng như Missed!, rồi bốc thêm 1 lá. |
| Tequila | 1 | Bỏ kèm 1 lá trên tay: 1 người tự chọn (cả bạn) hồi 1 máu. |
| Springfield | 1 | Bỏ kèm 1 lá trên tay: bắn 1 người ở bất kỳ khoảng cách nào (phải đánh Missed! hoặc mất 1 máu). Không tính vào lượt Bang! |
| Rag Time | 1 | Bỏ kèm 1 lá trên tay: lấy 1 lá của bất kỳ ai (trên tay hoặc trang bị), không kể khoảng cách. |
| Whisky | 1 | Bỏ kèm 1 lá trên tay: bạn hồi 2 máu. |
| Brawl | 1 | Bỏ kèm 1 lá trên tay: phá 1 lá của mỗi người khác, trên tay hoặc trang bị, người đánh chọn cho từng người. |
| Last Call | 1 | Trong lượt mình: hồi 1 máu, kể cả khi chỉ còn 2 người. |
| Tomahawk | 1 | Đánh 1 người trong khoảng cách 2: họ phải đánh Missed! hoặc mất 1 máu. Không tính vào lượt Bang! |
| Fanning | 1 | Tính là lá Bang! của lượt: bắn 1 người trong tầm, rồi bắn thêm 1 người ở khoảng cách 1 tính từ người đó. |
| Bandidos | 1 | Mỗi người khác chọn: bỏ 2 lá trên tay (còn 1 lá thì bỏ 1) hoặc mất 1 máu. |
| Aim | 1 | Đánh kèm 1 lá Bang!: trúng thì mất 2 máu, vẫn chỉ cần 1 Missed! để né. |
| Poker | 1 | Mỗi người khác bỏ 1 lá tự chọn. Không ai bỏ lá A thì bạn lấy tối đa 2 lá trong số đó. |
| Backfire | 1 | Chỉ đánh khi bị bắn: né như Missed!, rồi bắn trả người vừa bắn bạn. |
| Tornado | 1 | Mọi người, cả bạn, bỏ 1 lá trên tay rồi bốc 2 lá. |
| Escape | 1 | Đánh khi bị nhắm bằng lá viền nâu không phải Bang! (Panic!, Cat Balou, Duel, Gatling, Indians!…): lá đó không có tác dụng với bạn. |
| Saved! | 1 | Ngoài lượt mình, khi người khác sắp mất máu vì bị đánh: cứu họ 1 máu. |

**Trang bị (viền xanh dương, 30 lá):**

| Lá | Số lá | Tác dụng |
|---|---|---|
| Schofield | 3 | Tầm bắn 2. |
| Remington | 2 | Tầm bắn 3. |
| Rev. Carabine | 2 | Tầm bắn 4. |
| Winchester | 1 | Tầm bắn 5. |
| Volcanic | 2 | Tầm 1, bắn không giới hạn mỗi lượt. |
| Mustang | 3 | Người khác nhìn bạn xa thêm 1. |
| Scope | 1 | Bạn nhìn người khác gần lại 1. |
| Barrel | 3 | Bị bắn thì lật bài, ra ♥ là né được. |
| Jail | 3 | Đặt lên người khác (trừ Sheriff): đầu lượt lật ra ♥ mới thoát, không thì mất lượt. |
| Binocular | 1 | Như Scope, bạn nhìn người khác gần lại 1 (cộng dồn với Scope). |
| Hideout | 1 | Như Mustang, người khác nhìn bạn xa thêm 1 (cộng dồn với Mustang). |
| Bounty | 1 | Đặt trước mặt 1 người khác: ai làm người đó mất máu thì được bốc 1 lá. |
| Rattlesnake | 1 | Đặt trước mặt 1 người khác: đầu lượt người đó lật bài, ra ♠ thì mất 1 máu (lá vẫn nằm đó). |
| Ghost | 2 | Đặt lên 1 người đã gục: họ quay lại chơi với 0 máu, không mất cũng không hồi máu, cuối lượt phải bỏ hết bài. Lá này bị phá hoặc bị lấy thì họ lại ra khỏi ván. |
| Lemat | 1 | Tầm bắn 1. Trong lượt mình, lá nào trên tay cũng dùng được như Bang! (vẫn tính vào lượt Bang!). |
| Shotgun | 1 | Tầm bắn 1. Ai mất máu vì bạn thì phải bỏ thêm 1 lá trên tay, họ tự chọn. |
| Dynamite | 2 | Đặt trước mặt: đầu lượt lật ra ♠ từ 2 đến 9 thì nổ mất 3 máu, không thì chuyền sang người kế. |

**Trang bị dùng 1 lần (viền xanh dương, 14 lá):** đặt ra lượt này, từ lượt sau mới dùng được, bỏ đi để kích hoạt; người khác Panic! / Cat Balou được.

| Lá | Số lá | Tác dụng |
|---|---|---|
| Derringer | 1 | Bỏ đi để bắn 1 người ở khoảng cách 1 và bốc 1 lá. |
| Canteen | 1 | Bỏ đi để hồi 1 máu (trong lượt mình). |
| Sombrero | 1 | Bị bắn thì bỏ đi để né 1 phát. |
| Conestoga | 1 | Bỏ đi để lấy 1 lá của bất kỳ ai, không kể khoảng cách. |
| Knife | 1 | Bỏ đi để đánh 1 người ở khoảng cách 1 (phải đánh Missed! hoặc mất 1 máu). Không tính vào lượt Bang! |
| Ten Gallon Hat | 1 | Bị bắn thì bỏ đi để né 1 phát. |
| Iron Plate | 2 | Bị bắn thì bỏ đi để né 1 phát. |
| Bible | 1 | Bị bắn thì bỏ đi để né 1 phát, rồi bốc 1 lá. |
| Buffalo Rifle | 1 | Bỏ đi để bắn 1 người ở bất kỳ khoảng cách nào. Không tính vào lượt Bang! |
| Pepperbox | 1 | Bỏ đi để bắn 1 người trong tầm súng. Không tính vào lượt Bang! |
| Howitzer | 1 | Bỏ đi để bắn loạt, mọi người khác phải đánh Missed! hoặc mất 1 máu. |
| Can Can | 1 | Bỏ đi để phá 1 lá của bất kỳ ai (trên tay hoặc trang bị). |
| Pony Express | 1 | Bỏ đi để bốc 3 lá. |

Chi tiết thêm:
- **Dynamite** chuyền cho người kế tiếp chưa có Dynamite.
- **Ghost:** 0 máu, không mất / hồi máu, vẫn giữ khả năng nhân vật, tính là còn sống khi xét thắng thua và khoảng cách, cuối lượt bỏ hết bài. Mất lá Ghost thì gục lại (Vulture Sam, Greg Digger, Herb Hunter được tính thêm lần nữa). Đòn gây mất máu bỏ qua hồn ma. *(em tự quyết phần giữ khả năng nhân vật)*
- **Lemat:** `{ as: 'ban' }`, tính vào lượt Bang!; trong lượt mình mà đấu Duel cũng dùng lá nào cũng được.
- **Shotgun, Bounty:** tính mọi đòn làm mất máu, không riêng Bang!.
- **Fanning:** phát thứ hai bắt buộc nếu có người ở khoảng cách 1 tính từ mục tiêu đầu, kể cả khi phát đầu bị né. Khả năng của Slab the Killer không áp dụng.
- **Poker:** lấy tối đa 2 lá; có bất kỳ lá A nào thì không lấy được. Lá mọi người bỏ được giấu tới khi bỏ xong.
- **Tornado:** người đánh cũng bỏ 1 bốc 2.
- **Escape:** huỷ lá nâu không phải Bang! nhắm vào mình, gồm cả lá đánh cả bàn; Duel chỉ huỷ lúc mới bị thách. **Saved!:** cứu 1 máu cho người khác, chỉ ngoài lượt mình. Ván chỉ dừng lại hỏi khi có người đang cầm lá đó, nên cả bàn có thể đoán ra.
- **Chưa làm:** Saved! chưa cứu được Dynamite và Rattlesnake; bản gốc có nhắc bốc 2 lá sau khi cứu nhưng nguồn không rõ nên bỏ qua.

### Phản ứng (khi bị nhắm)

- Máy chờ người bị nhắm đánh lá đáp trả (Missed!, hoặc Bang! khi gặp Indians! và Duel) hoặc chịu.
- Nhiều người cùng bị nhắm thì máy hỏi lần lượt theo thứ tự ghế.
- Người bị nhắm mà offline thì chủ bàn bấm "Bỏ qua", tính là người đó chịu mất máu.
- **Phản ứng lồng nhau:** `s.pending.back` giữ việc đang dở khi phải hỏi xen ngang (Backfire bắn trả, Saved!, Escape, Shotgun, phát thứ hai của Fanning); xong thì quay lại. Ai offline thì "Bỏ lượt hộ" chọn hộ: chịu đòn, bỏ lá ngẫu nhiên.

### Hết máu

- Máu về 0 mà trên tay còn **Beer** thì máy tự dùng để sống lại, kể cả ngoài lượt mình. Không áp dụng khi chỉ còn 2 người sống.
- Chết thì **không lật vai** (vai chỉ lộ khi ván kết thúc); toàn bộ bài trên tay và trang bị bị bỏ đi.

### Giao diện

- **Thẻ vai:** mặc định che, bấm mới hiện (như Ma Sói). Riêng Sheriff hiện công khai. Trên điện thoại ô này thu sẵn thành nút **🎭 Vai**, vì mở ra là che mất 1–2 ghế.
- **Danh sách người chơi** theo vòng ghế, mỗi người có: máu (❤️), số lá trên tay, trang bị đang đặt, và khoảng cách tính từ mình.
- **Bài trên tay:** chạm 1 lá → nếu lá đó cần chọn người thì chạm tiếp vào người. Ô người chơi nào đang ngoài tầm bắn thì bị làm mờ.
- **Khung phản ứng** hiện nổi lên khi mình đang bị nhắm.
- **Ghế** hiện mặt người chơi đã chọn ở phòng chờ (một trong 20 nhân vật chung); vai đã công khai hiện thành huy hiệu nhỏ ở góc mặt, người gục chưa lộ vai hiện 💀, vai chưa lộ thì không hiện gì.
- **Nền lá bài theo công dụng:** đỏ cam đánh, xanh dương né / che chắn, xanh lá hồi máu, vàng lấy / bốc bài, tím hại người, xám súng và ống nhòm.

## Cờ vua

Mã phòng `V` · 2 người + người xem · thư mục `covua/`

Khung giống Cờ tướng: 2 người đánh, những người còn lại xem, phòng tối đa 10 người, mỗi ván hai bên đổi màu, Trắng đi trước. Người xem thấy quân Trắng ở dưới.

**Hàng chờ (ANam chốt):** vào phòng là người xem; chủ phòng tạo phòng thì ngồi sẵn. Còn ghế và chưa vào ván thì bấm **Vào chơi**; đủ ghế thì bấm **Xếp hàng** (bấm lại để bỏ). Người đang ngồi bấm **Rời ghế** được khi không trong ván. Ghế trống thì người đầu hàng chờ tự vào. Hết ván, người thua nhường ghế cho người đầu hàng chờ, người thắng ngồi lại; hoà hoặc hàng chờ trống thì cả hai ngồi lại. Người mới ngồi cầm Trắng; cặp ngồi lại thì mỗi ván đổi màu như cũ. Bot chủ phòng thêm vào tự xếp hàng / vào ghế trống. Rớt mạng giữa ván vẫn giữ ghế. Code: tuỳ chọn `queue` của `runTable` (`shared/table.js`), máy khách gửi `{ t: 'seat', op: 'sit' | 'line' | 'leave' }`. Cờ tướng, Cờ ca rô, Dò mìn cũng dùng.

**Hình quân (ANam chốt 24/12/2026):** 12 quân dựng 3D bằng Blender, xuất sẵn ra ảnh WebP 192×192 nền trong ở `covua/hinh/` (tổng khoảng 84KB, tải trước từ phòng chờ). Bàn chơi, trang Học thế cờ và nút phong cấp dùng chung `pieceSvg` trong `board.js`.
- **Để đọc được ở ô 39px trên điện thoại** *(em tự quyết)*: dáng mập hơn quân thật 20%, viền tối mảnh, quân trắng màu ngà cho khác ô gỗ sáng, vương miện Hậu xoè 5 gai cho khác Vua.
- **Sửa hình:** sửa `covua/ve/quan.py`, chạy `blender -b --factory-startup --python-exit-code 1 -P covua/ve/quan.py` (thêm `-- wQ bQ` để chỉ xuất Hậu, `-- w` là cả bên trắng), rồi tăng `?v=` trong `covua/board.js`. Cần Blender 5.3 (Windows không tự thêm vào PATH, gọi bằng `"C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"`); card NVIDIA thì nhanh, không có thì tự chạy bằng CPU.
- **Giấy phép:** riêng `quan.py` theo GPL-3.0-or-later vì gọi API của Blender. Ảnh xuất ra thì không bị ràng buộc.

**Bàn cờ (ANam chốt 24/12/2026, thay bàn SVG):** bàn gỗ hai màu, khung gỗ sẫm viền đồng, dựng 3D (`covua/hinh/ban.webp`, nguồn `shared/ve/ban3d.py`), ô 50 và khung 18 khớp `S`, `M` trong `board.js`; lật bàn vẫn dùng chung một ảnh vì xoay 180 độ thì màu ô không đổi; toạ độ a–h / 1–8 nằm trên khung; ô nước vừa đi tô vàng đậm hơn cho nổi trên nền gỗ.

**ANam đã chốt:** không có đồng hồ; có Xin đi lại, Xin hoà, Đầu hàng; phong cấp có bảng chọn 4 quân; có bot.

- **Luật:** cờ vua chuẩn, gồm nhập thành (vua không đang bị chiếu, không đi qua hoặc tới ô bị khống chế; mất quyền khi vua hoặc xe đó đã đi, hoặc xe bị ăn ở góc), bắt tốt qua đường (chỉ ngay nước sau), phong cấp thành Hậu, Xe, Tượng hoặc Mã.
- **Kết thúc:**
  - Chiếu hết: bên bị chiếu hết thua. Đầu hàng: đối thủ thắng.
  - Hoà tự động: hết nước đi mà không bị chiếu; thiếu quân (chỉ còn vua, vua + 1 mã hoặc 1 tượng, hoặc chỉ còn tượng đi cùng màu ô); thế cờ lặp lại 3 lần; 50 nước liền không ăn quân, không đi tốt.
  - Hoà thoả thuận: một bên xin, bên kia đồng ý.
  - Ván hoà lưu là `winner: []`: `shared/host.js` vẫn coi là hết ván, và không cộng điểm cho ai. *(em tự quyết)*
- **Xin đi lại / Xin hoà:** Xin đi lại giống Cờ tướng. Xin hoà gửi được bất cứ lúc nào. Mỗi lúc chỉ có một lời xin, và chưa trả lời thì chưa ai đi tiếp được.
- **Bot** (`covua/bot.js`): xem mục "Bot cờ vua, cờ tướng 3 mức"; phong cấp luôn lên Hậu. Luôn cho đi lại, luôn từ chối hoà. *(em tự quyết phần trả lời lời xin, ANam chốt giữ)*
- **Giao diện:** đánh dấu nước vừa đi, ô vua đang bị chiếu, chấm các ô đi được. Đi tốt tới hàng cuối thì hiện hàng nút chọn quân phong cấp.

## Bot cờ vua, cờ tướng 3 mức

(ANam chốt) Phòng chờ có 3 nút **🤖 Thêm bot Dễ / Vừa / Khó**, tên bot ghi kèm mức. Bot đi theo **sổ khai cuộc** khi thế cờ còn trong sổ (mỗi ván chọn ngẫu nhiên một nhánh; cờ vua: Ý, Tây Ban Nha, Scotch, Sicilian, Pháp, Caro-Kann, Gambit Hậu chấp nhận / từ chối, Ấn Độ của Vua, Anh; cờ tướng: Pháo đầu đối Bình phong mã / Thuận pháo / Nghịch pháo, Phi tượng, Tiến tốt, Khởi mã). Hết sổ thì tìm nước (`shared/search.js`): negamax cắt tỉa alpha-beta, đào sâu dần tới khi hết giờ, tìm tiếp nước ăn quân ở lá; chấm điểm theo giá quân + vị trí (quân giữa bàn, tốt qua sông, vua trú ẩn…). **Dễ:** nhìn 1 nước, không theo sổ, 20% đi ngẫu nhiên, chọn ngẫu nhiên trong các nước kém nước tốt nhất ≤ 1,5 tốt. **Vừa:** nghĩ 1 giây, chọn ngẫu nhiên trong các nước gần tốt nhất. **Khó:** nghĩ 2 giây, nước tốt nhất (ANam hỏi mức tối ưu; em đề xuất 0,3 / 1 / 2 giây vì người chơi chờ quá 2–3 giây thấy sốt ruột). Bot nghĩ trong **Web Worker** (`shared/botworker.js`, `<game>/ai-worker.js`) để máy chủ bàn không đứng hình; không tạo được Worker thì nghĩ ngay trên trang. Trong lúc bot nghĩ mà ván đổi (đầu hàng, xin đi lại, huỷ ván) thì bỏ nước đó. *(em tự quyết:)* trong cây tìm nước bỏ qua nhập thành (chỉ xét ở nước gốc), luật lặp thế / 50 nước, luật cấm đuổi dai của cờ tướng. Chơi với máy dùng phòng + bot như hiện nay (ANam chốt).

## Học thế cờ (cờ vua, cờ tướng)

(ANam chốt) Ở màn chọn phòng của Cờ vua / Cờ tướng có thẻ **📚 Học thế cờ** (`runTable({ lobbyExtra })` → `chooseRoom` trong `shared/lobby.js`), mở trang `hoc.html` của game: chơi một mình với máy, không cần phòng. Phần chung `shared/learn.js` (giao diện) + `shared/mate.js` (kiểm "chiếu bí trong n nước"); mỗi game có `lessons.js` (bài + giải thích, phần thuần logic để test), `hoc.js`, và `board.js` / `board.css` (vẽ bàn, bàn chơi và trang học dùng chung).
- **Giải thế cờ:** bài chia cấp (Chiếu hết / Sát cục 1, 2, 3 nước); giải được 2/3 số bài cấp trước thì mở cấp sau *(em tự quyết tỉ lệ 2/3)*; bài đã giải lưu trên máy (`bg.hoc.<game>`). Đi sai: báo "chưa đúng", cho thử lại. **Gợi ý** tô xanh ô quân cần đi; **Xem lời giải** tự đi hết lời giải (không tính là đã giải). Nước khác lời giải mà vẫn chiếu bí kịp số nước cũng tính đúng; máy đỡ theo lời giải, ra khỏi lời giải thì đỡ bằng nước hợp lệ bất kỳ. Bài soạn từ các đòn kinh điển và vài ván thật (cờ vua 28 bài: hàng cuối, mã ngạt thở, Boden, Anastasia, Damiano, bẫy Légal, ván nhà hát của Morphy, Réti – Tartakower 1910…; cờ tướng 29 bài: song xe, pháo trùng, mã ngọa tào, thí xe phá sĩ, thí mã mở đường…). Thêm bài: ghi vào `lessons.js`, test (`tests/covua-lessons.test.js`, `tests/cotuong-lessons.test.js`) kiểm chiếu bí đúng số nước, không nhanh hơn, máy đỡ kiểu nào cũng không thoát; nên chọn thế chỉ có một nước mở đầu đúng. Bài 3 nước để ít quân: đi sai thì máy phải tính hết mới báo, thế đông quân làm điện thoại đứng vài giây. Đã giải bài nào ở một cấp thì cấp đó luôn mở, nên thêm bài vào cấp trước không khoá lại người chơi cũ. *(em tự quyết: chưa lấy kho bài Lichess vì phải tải file rất lớn, hàng triệu bài.)*
- **Học khai cuộc:** chọn khai cuộc (cùng sổ với bot) và màu quân; máy đi bên kia theo sổ, mỗi nước (của mình và của máy) kèm 1 câu giải thích tiếng Việt (cờ tướng gọi theo kiểu "Pháo 2 bình 5"). Đi lệch sổ: báo, tô ô quân cần đi, không đi. Hết sổ: đánh tiếp với bot Vừa tới hết ván.

## Tiến Lên miền Bắc

Mã phòng `K` · 2–4 người · thư mục `tienlenbac/`

**ANam đã chốt:**
- Rác chặn bằng lá **cùng chất** lớn hơn; heo đè được mọi rác (heo đè heo theo chất).
- **Đôi phải cùng màu**: 2 lá đỏ hoặc 2 lá đen; 1 đỏ 1 đen không phải đôi (kể cả đôi heo). Đôi chặn bằng đôi lớn hơn cùng màu (đỏ–đỏ, đen–đen). Đôi heo đè mọi đôi. *(em tự quyết: đôi heo được miễn cùng màu với đôi trên bàn như heo lẻ)*
- **Sám chặn bằng sám lớn hơn cùng bộ chất**: vd 5♠ 5♣ 5♦ chỉ chặn được bằng X♠ X♣ X♦ lớn hơn. *(em tự quyết: sám heo đè mọi sám, như đôi heo)*
- Sảnh phải **đồng chất**, từ 3 lá, không có heo; chặn bằng sảnh cùng chất, cùng số lá, lớn hơn.
- Không có đôi thông. Chỉ **tứ quý** chặt heo, đôi heo, và tứ quý nhỏ hơn.
- **Không được về bằng heo** (bộ đánh cuối có heo). Không có tới trắng. Ai hết bài trước về Nhất (xem "Chơi tiếp xếp hạng" bên dưới).

**Em tự quyết:**
- Ván đầu: người có lá nhỏ nhất đi trước và phải đánh lá đó (như miền Nam); ván sau người thắng đi trước.
- **Chơi tiếp xếp hạng + cháy (ANam chốt):** ai hết bài trước về Nhất (được cộng 1 ván thắng), cả bàn đánh tiếp để xếp Nhì, Ba…; người cuối còn bài xếp sau cùng. Lúc người đầu tiên về, ai chưa đánh được lá nào thì **cháy**: úp bài, về bét, thôi chơi. Thối 2 và cháy đều xếp bét. Khung Kết quả xếp theo hạng kèm bài còn lại. *(em tự quyết: người đã về mà cả bàn bỏ lượt thì người kế tiếp còn chơi mở vòng mới; bảng điểm chỉ cộng cho người Nhất)*
- **Thối 2 (ANam chốt):** đánh xong mà trên tay chỉ còn heo (một hay nhiều lá 2) thì không bao giờ về được, máy báo ngay "thối 2", người đó về bét và thôi chơi (mọi lượt bỏ qua, ghế mờ đi). *(em tự quyết:)* ván tiếp tục với những người còn lại; người thối đánh lá cuối thường mà cả bàn bỏ thì người kế tiếp còn chơi mở vòng mới; chỉ còn 1 người chưa thối thì người đó thắng luôn.
- Kết quả ghi ai thối heo.
- **Bot:** liệt kê mọi bộ lấy được, giữ bộ hợp luật; đi trước thì xả lá nhỏ nhất kèm bộ dài nhất của nó; chặn thì bộ nhỏ nhất, tứ quý để sau cùng.

## Phỏm (Tá lả)

Mã phòng `F` · 2–4 người · thư mục `phom/`

**ANam đã chốt:**
- Mỗi người 9 lá, người đi trước 10 lá (đánh luôn). Mỗi lượt: **ăn** lá người trước vừa đánh (nếu ghép thành phỏm) hoặc **bốc** 1 lá, rồi đánh 1 lá.
- Phỏm: 3+ lá cùng số, hoặc 3+ lá liên tiếp cùng chất; A nhỏ nhất (không có Q-K-A).
- Ai đánh đủ 4 lá thì hạ phỏm, gửi lá vào phỏm người khác. Ván dừng khi hàng lá đã đánh của mọi người đều đủ 4 lá (không tính lá đã bị ăn), bàn 2, 3 hay 4 người cũng vậy; bàn 4 người thì vừa hết nọc, bàn 2–3 người bỏ phần nọc thừa. Đếm điểm lá rác (A = 1 … K = 13): ít điểm nhất thắng. Không có phỏm là **Móm** (xếp cuối).
- **Chuyển lá:** có người ăn thì lấy lá đã đánh trước mặt **người nhiều lá nhất đầu vòng** (chính là lá người đi đầu vòng vừa đánh gần nhất, vì lá đánh ra nằm ở chỗ người kế tiếp) đưa tới trước mặt **người vừa ăn**. Người kế tiếp thành người đi đầu vòng, nên cũng là người hạ trước. Lá bị ăn là của chính người đi đầu vòng thì trước mặt mọi người đã bằng nhau, không phải chuyển. Nhờ vậy giữa ván số lá trước mặt chênh nhau nhiều nhất 1. Lá chuyển luôn là lá đã đánh, không bao giờ bốc từ nọc.
- **Đánh thêm (tái):** đã hạ mà hàng lá tụt về 3 lá (lá thứ 4 bị ăn hoặc bị chuyển đi) thì cầm lại lá rác, được thêm 1 lượt: ăn hoặc bốc, đánh 1 lá, hạ phỏm mới cạnh phỏm cũ và gửi thêm.
- **Ù:** cả 9 lá đều nằm trong phỏm thì thắng ngay. **Ù khan** (chia ra không có cạ nào) thắng ngay. **Ù tròn:** ở lượt đánh thêm, còn 2 lá rác mà bốc / ăn thêm 1 lá thành phỏm, không còn lá để đánh, cũng là ù.
- **Đền** chỉ là dòng ghi chú trong kết quả (trang chỉ đếm số ván thắng). Ù ở lượt đánh thêm thì người ăn lá làm người đó được đánh thêm phải đền.
- **Bài trên bàn:** lá đánh ra nằm ngay ở chỗ người kế tiếp, giữ đó tới hết ván (trừ lá bị ăn, lá chuyển đi bù). Người đó ăn thì lá ăn nằm ngửa tại chỗ, 2 lá phỏm úp lên trên; chỉ là hiển thị, các lá úp vẫn trên tay và vẫn đổi phỏm được. Hạ bài thì mọi phỏm lật ngửa tại chỗ (kể cả lá được gửi). Luôn vẽ 2 lá úp dù phỏm dài hơn, để không lộ bài.

**Em tự quyết:**
- Lá đã ăn (viền vàng) không được đánh, phải nằm trong phỏm, 2 lá ăn không chung 1 phỏm; đánh lá nào làm vỡ phỏm chứa lá ăn thì bị từ chối. Ăn thì lá đó rời khỏi hàng bài đã đánh của người kia.
- **Nhìn thấy lá được chuyển:** lá đứng ở chỗ cũ một nhịp rồi trượt sang chỗ mới (0,7 giây, `phom/slide.js`), có viền đứt tới khi có người bốc hoặc ăn tiếp; giữa bàn ghi "10♣ từ chỗ …", nhật ký ghi cả câu. Câu chữ gọi theo chỗ lá đang nằm trên bàn, không gọi theo người đã đánh lá đó. Người được đánh thêm có nhãn "đánh thêm" thay cho số điểm.
- Người đi đầu vòng không lưu trong ván mà suy ra từ số lá trước mặt mọi người, nên ván lưu từ bản cũ (hàng lá còn lệch) mở ra vẫn chơi tiếp và dừng đúng ở 4 lá.
- **Tự hạ:** đủ 4 lá trước mặt là máy tự hạ phỏm theo cách ít điểm rác nhất, rồi tự gửi lá rác vào phỏm của những người hạ trước (Móm thì không gửi). Người chơi không phải xếp phỏm bằng tay. Lượt đánh thêm cũng vậy, gửi được cả vào phỏm của mình; gửi hết rác vẫn là 0 điểm, không tính ù.
- **Tự ù:** bốc / ăn xong mà bỏ 1 lá (không phải lá ăn) thì phần còn lại thành phỏm hết → ù ngay. Người đi trước có 10 lá như thế cũng ù ngay.
- Cạ = 2 lá cùng số, hoặc cùng chất cách nhau 1–2 số.
- Đền: người ù đã ăn từ 3 lá trở lên thì người bị ăn lá thứ 3 đền.
- Bằng điểm thì ai hạ trước xếp trên (đánh thêm vẫn tính lần hạ đầu). Ai cũng Móm thì vẫn xếp theo điểm.
- Ván đầu chọn ngẫu nhiên người đi trước, ván sau người thắng đi trước. 4 người: nọc còn 15 lá, vừa đủ 15 lần bốc.
- **Bot:** ăn được thì ăn, không thì bốc; đánh lá làm bài còn lại ít điểm rác nhất. Lượt đánh thêm cũng chơi như vậy trên các lá rác.

## Tấn

Mã phòng `D` · 2–6 người · thư mục `tan/`

**ANam mô tả và chốt:**
- Bộ 52 lá (2 nhỏ nhất, A to nhất), mỗi người 8 lá. Lá cuối chồng bài lật ngửa làm **chất chủ**; ai cầm lá 2 chủ được đổi lấy lá đó.
- Tấn theo vòng tròn: người tấn tấn người bên cạnh. Người đỡ đỡ bằng lá **cùng chất lớn hơn** hoặc **lá chủ** (chủ chỉ đỡ được bằng chủ lớn hơn).
- Người tấn đánh thêm được lá cùng số với lá người tấn hoặc người đỡ đã đánh; **mọi người khác** (trừ người đỡ) đều tấn thêm được.
- Không đỡ nổi thì bốc hết bài vừa bị tấn và lá đỡ, mất lượt tấn: người sau người đỡ tấn. Đỡ được hết thì người đỡ thành người tấn.
- Hết lượt tấn: bốc theo vòng tròn từ người tấn cho đủ 8 lá. Đang tấn mà hết bài trên tay thì bốc ngay cho đủ rồi đánh tiếp.
- Ván đầu ngẫu nhiên người tấn; ván sau người thắng tấn.
- Chồng bài hết, ai hết bài trước thắng (cộng 1 ván thắng); chơi tiếp tới người cầm bài cuối cùng, ghi "thua" trong kết quả. Không có luật cúng.

**Em tự quyết:**
- Mỗi lần chỉ tấn 1 lá; người đỡ đỡ xong lá đó thì mọi người mới tấn thêm được. Lúc mọi lá đã được đỡ, ai được tấn thêm thì phải bấm **Tấn thêm** hoặc **Xong**; tất cả bấm Xong thì hết lượt tấn. **Không giới hạn số lá mỗi lượt** (ANam chốt): người đỡ hết bài mà chồng bài còn thì bốc ngay đủ 8 lá và vẫn bị tấn tiếp; chỉ khi chồng bài đã hết thì người đỡ hết bài là thoát, lượt kết thúc.
- Bấm **Bốc** là **chịu bốc** (ANam chốt): người đỡ chưa bốc ngay; những người còn lại được ném thêm lá cùng số với bài trên bàn (không phải đỡ), không giới hạn số lá; ai cũng bấm Xong thì người đỡ bốc hết bài trên bàn.
- Đổi 2 chủ làm tự động lúc chia (luôn có lợi).
- Người offline: đang đỡ thì chịu bốc hộ, đang mở lượt tấn thì tấn hộ lá nhỏ nhất, đang được tấn thêm thì bấm Xong hộ.
- **Bot:** mở tấn bằng lá thường nhỏ nhất (hết chồng bài thì 1/10 lần mở bằng lá bất kỳ, để 3 người không chuyền nhau mãi mấy lá làm ván không dứt); đỡ bằng lá nhỏ nhất đỡ được (lá thường trước, chủ sau), không có thì bốc; tấn thêm lá thường nhỏ nhất cùng số, không tấn thêm bằng chủ.

## Sâm Lốc

Mã phòng `L` · 2–5 người · thư mục `samloc/`

**ANam đã chốt:**
- 10 lá mỗi người, không xét chất. Bộ: rác, đôi, sám, sảnh (từ 3 lá, có thể A-2-3), tứ quý. Chặn bằng bộ cùng loại, cùng số lá, lớn hơn (bằng số thì không chặn được).
- Tứ quý chặt heo.
- Đầu ván được **báo Sâm**: đánh hết bài mà không ai chặn được thì thắng; bị chặn thì người chặn thắng.
- Còn 1 lá thì báo. Ai hết bài trước thắng.

**Em tự quyết:**
- Sảnh có heo chỉ khi heo đứng đầu: A-2-3…, 2-3-4…; đó là sảnh nhỏ nhất cùng số lá. Không có K-A-2. Tứ quý chặt 1 heo và tứ quý nhỏ hơn, không chặt đôi heo.
- Báo Sâm: đầu ván cả bàn cùng chọn Báo / Không, hai nút nằm ở hàng Bỏ lượt / Đánh (không làm khung nổi: màn ngang nó che mất bài trên tay). Nhiều người báo thì người gần người đi trước nhất được báo và đi trước. Người báo Sâm hụt được ghi "đền".
- Báo 1 lá là tự động: ghế hiện ☝️ và "báo 1 lá", nhật ký ghi lại.
- Ván đầu ngẫu nhiên người đi trước, ván sau người thắng đi trước. Không có tới trắng.
- Người offline: lúc hỏi Sâm thì chọn "Không" hộ; đi trước thì đánh hộ lá nhỏ nhất; đang chặn thì bỏ lượt.
- **Bot:** không báo Sâm; đánh bộ hợp luật nhỏ nhất như bot Tiến Lên miền Bắc.

## Ba Cây (Bài cào)

Mã phòng `C` · 2–8 người · thư mục `bacay/`

Test ở `tests/bacay.test.js` (luật chính + 300 ván toàn bot có seed: ván luôn kết thúc, tổng điểm cả bàn bằng 0). Chỉ tính điểm, không tiền thật.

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

## Cờ ca rô

Mã phòng `O` · 2 người + người xem · thư mục `caro/`

- **Luật:** X đi trước, hai bên lần lượt đặt quân vào ô trống. **5 quân liền nhau** (ngang, dọc, chéo) là thắng, nhưng **bị quân đối phương chặn cả 2 đầu thì không tính**. *(em tự quyết: 6 quân trở lên vẫn thắng; không có hoà — bàn không giới hạn, muốn dừng thì chủ phòng Huỷ ván.)* Không có xin đi lại, xin hoà, đầu hàng.
- **Bàn tự mở rộng:** quân lưu theo toạ độ `"x,y"` (giới hạn ±1000 để dữ liệu lạ không làm phình bàn). Màn hình vẽ một khung nhìn: kéo để xem chỗ khác, ➕ ➖ hoặc lăn chuột để phóng to / thu nhỏ (9–31 ô), nút **⌖ Nước vừa đi**; nước mới nằm ngoài khung thì khung tự về đó. *(em tự quyết:)* chạm 1 ô thì hiện quân mờ, chạm lại đúng ô đó mới đi, tránh bấm nhầm trên điện thoại. Hết ván ở lại bàn, hàng thắng tô xanh.
- **Người chơi:** 2 người + người xem, hàng chờ "Vào chơi / Xếp hàng" như Cờ vua (`runTable({ queue: true })`); mỗi ván đổi bên đi trước.
- **Bot (chỉ mức Khó):** `caro/bot.js` chấm các ô trống gần quân theo hàng quân tạo ra (tấn công) và chặn được (phòng thủ), giữ 10 ô tốt nhất rồi tìm sâu dần bằng `shared/search.js` trong 2 giây, nghĩ trong Web Worker. Thắng ngay được thì đi, đối thủ có ô thắng thì buộc chặn. *(em tự quyết: chỉ đếm hàng quân liền nhau, chưa hiểu thế có ô trống ở giữa như X X _ X X.)*

## Dò mìn

Mã phòng `E` · 1 người + người xem · thư mục `domin/`

- **Người chơi:** tạm thời **1 người**, vẫn đi qua phòng như các game khác. Người khác vào xem và xếp hàng (`runTable({ queue: true })`, 1 ghế). Thua thì nhường ghế cho người đầu hàng chờ, qua màn thì ngồi lại chơi màn sau.
- **Màn chơi:** 10 màn khó dần. Qua màn thì chơi màn sau, thua thì chơi lại đúng màn đó với bàn mới. *(em tự quyết: kích thước, cột × hàng / mìn: 8×8/8, 9×9/10, 9×12/15, 10×14/22, 10×16/28, 12×16/34, 12×18/40, 14×20/52, 16×22/66, 16×30/99. Bàn dọc cho vừa điện thoại, mật độ mìn tăng từ 12% lên 21%. Qua màn 10 thì vẫn chơi lại màn 10.)*
- **Luật:** mở ô, số trên ô là số mìn ở 8 ô quanh nó, ô 0 tự loang. Mở hết ô không có mìn là qua màn. **Ô mở đầu tiên và 8 ô quanh nó luôn không có mìn:** mìn chỉ được rải sau lần mở đầu tiên. **Mở nhanh:** chạm ô số đã cắm đủ cờ quanh nó thì mở hết các ô còn lại quanh nó. Cờ cắm sai thì có thể trúng mìn.
- **Cắm cờ:** có cả hai cách. Một là **chạm giữ** (0,4 giây, máy rung nhẹ); trên máy tính thì dùng chuột phải. Hai là nút chuyển chế độ **⛏️ Mở ô / 🚩 Cắm cờ**.
- **Đồng hồ và kỷ lục:** đồng hồ chạy từ lần mở đầu tiên. Chỉ tính lúc người chơi ở trong trang: ẩn tab, khoá máy, đóng link thì đồng hồ dừng, quay lại thì chạy tiếp (`pausedAt` trong `engine.js`, `watch` trong `main.js`). Người chơi ở máy khác rớt mạng, hoặc chủ bàn đóng trang, thì máy chủ bàn báo dừng hộ. Kỷ lục từng màn và màn đang tới được lưu trong `localStorage` của **máy chủ bàn**, theo id người chơi (khoá `bg.domin.<id>`, vài chục byte). Bảng điểm là "Số màn đã qua"; trúng mìn không cộng điểm cho ai.
- **Bảo mật:** vị trí mìn chỉ nằm trong state ở máy chủ bàn. `viewFor` chỉ gửi ô đã mở và cờ, hết ván mới gửi vị trí mìn để cả bàn xem.
- **Hình:** ô chưa mở là cỏ mịn gần một màu, không vẽ từng lá, không có hoa (ANam chọn 29/12/2026): loại ô này chiếm gần hết bàn nên phải chìm hơn ô số và cờ.
- **Không làm:** bot, chế độ nhiều người cùng chơi, chọn lại màn đã qua.

## Ghép ảnh

Mã phòng `G` · 1–8 người · thư mục `ghepanh/` · xong 22/12/2026, khung 3×4 và khay 23/12/2026

**Mục đích:** cả hội đua ghép cùng một ảnh. Mọi người nhận ảnh giống nhau, cắt giống nhau, xáo giống nhau; mỗi người ghép trên bàn riêng ở máy mình.

**Thất bại nếu:** mảnh đang kéo bị rơi khi có người khác xong; tải lại trang là mất công ghép; hai người nhận hai kiểu cắt khác nhau; một người bỏ đi làm cả phòng không kết thúc được ván.

### ANam đã chốt
- **Người chơi:** 1–8 người, 1 người là tự luyện.
- **Ảnh:** ANam tự chép ảnh vào `ghepanh/anh/`, ảnh không vừa khung thì cắt bớt. Tải ảnh từ điện thoại lên ngay trong game để đợt sau.
- **Khung ghép dọc 3×4, đứng yên ở trên; mảnh rời xếp ngăn nắp trong khay nhỏ bên dưới.**
- **Mức khó:** Dễ, Vừa, Khó, Siêu khó có xoay mảnh, **Siêu siêu khó trên 1024 mảnh**.
- **Trong khung thả đâu nằm đó.**
- **Có người xong thì những người còn lại ghép tiếp để xếp hạng.**
- **Không hiện tiến độ của người khác.**
- **Ảnh gốc chỉ được xem lúc đầu ván.**

### Luật chi tiết *(em tự quyết)*
- **Số mảnh:** 12 (3×4), 48 (6×8), 108 (9×12), 108 + xoay, 1200 (30×40, lưới 3×4 nhỏ nhất vượt 1024). Lưới 3×4 để mảnh vẫn vuông, xoay được.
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
- **Hàm số ngẫu nhiên theo hạt giống** `rng` nằm ở `shared/util.js`, `typhu/ve/chung.js` dùng lại từ đó.
- **Ảnh:** chép ảnh `.jpg`/`.png` vào `ghepanh/anh/`, chạy `node typhu/ve/xuat.mjs ghepanh` để cắt về dọc 3×4 (1536×2048 WebP kèm ảnh thu nhỏ), rồi thêm tên vào `IMAGES` trong `engine.js`; test báo nếu quên bước nào. Mặc định giữ phần giữa ảnh, chỉnh ở `CAT` trong `xuat.mjs`. Ảnh nên từ 1000×1300 trở lên, nhỏ hơn thì mờ. Mỗi ván chỉ tải ảnh được chọn. Chủ bàn chọn ảnh và mức ở phòng chờ, các máy tải trước ảnh từ lúc đó.

### Rủi ro
- **Thời gian:** bộ 1000 mảnh giấy thường mất khoảng 5–20 giờ (số liệu từ các shop bán puzzle, chưa có số đo cho bản điện thoại). Một ván như vậy phải chơi nhiều buổi. Chủ bàn mở lại game thì vào lại đúng phòng cũ, người khác mở lại link phòng là ghép tiếp. Máy chủ bàn phải đang mở thì mới vào lại được bàn và mới ghi nhận ai xong; chủ bàn bấm Đóng phòng là mất ván.
- **Trình duyệt xoá dữ liệu trang** thì mất phần đã ghép của máy đó.
- **Gian lận:** máy chủ bàn chấp nhận luôn tin báo xong từ máy người chơi. Có kiểm tra thêm cũng không chặn được, vì máy người chơi phải biết ảnh và kiểu cắt.
- **Độ mượt với 1200 mảnh** mới đo bằng giả lập, chưa thử trên điện thoại thật.
- **Màn hình ngang:** khung dọc nên trên máy tính còn trống hai bên, ở mức nhiều mảnh phải phóng to để ghép.

### Không làm
Bot, chat, ghép chung một bàn, bảng kỷ lục, tải ảnh lên, gợi ý, lọc mảnh viền.

## Nối thú

Mã phòng `H` · 1–8 người · thư mục `noithu/` · xong 22/12/2026

**Mục đích:** thêm một game ghép ô động vật ai cũng biết chơi (kiểu Pikachu / Onet). Cả hội đua dọn cùng một bàn: mọi người nhận bàn giống nhau, mỗi người nối trên máy mình.

**Thất bại nếu:** hai người nhận hai bàn khác nhau; bàn bí mà không đi tiếp được; hai con vật nhìn nhầm nhau ở ô nhỏ; tải lại trang là mất chỗ đang chơi; một người bỏ đi làm cả phòng không kết thúc được ván.

### ANam đã chốt
- **Kiểu chơi:** nối hai con giống nhau bằng đường gấp khúc tối đa 2 lần rẽ, không xuyên qua ô còn con vật.
- **Người chơi:** 1–8 người, 1 người là tự luyện.
- **Cỡ bàn (ngang × dọc):** Dễ 6×8, Vừa 8×10, Khó 9×16.
- **Cổ điển** (ANam muốn gần với kiểu Pikachu xưa): 10 màn 144 con liên tiếp theo thứ tự các màn của Pikachu cổ điển: đứng yên, dồn xuống, dồn lên, dồn trái, dồn phải, trái phải ép vào giữa, trái phải tách ra hai đầu, trên dưới ép vào giữa, trên dưới tách ra hai đầu, đổi hướng sau mỗi lần nối. Cả phòng nhận cùng 10 bàn, ai qua hết trước thì thắng. **Có thanh thời gian**, hết giờ là dừng. Máy tính hiện **bàn ngang 16×9**, điện thoại là 9×16.
- **Đỡ rối mắt:** mọi ô chung một nền kem phẳng, không viền nổi, hở nhau 1,5px; chỉ con vật có màu.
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
- **Dễ, Vừa, Khó:** ô trống giữ nguyên, các con không trôi. **Cổ điển:** nối xong một cặp thì mọi con dồn hết theo kiểu của màn đó, giữ nguyên thứ tự trong hàng hoặc cột, trượt trong 0,16 giây. Ép vào giữa và tách ra thì hai nửa bàn dồn riêng, không con nào sang nửa kia; hàng 9 ô thì nửa trái 4 ô, nửa phải 5 ô. Dồn rồi mới xét bàn có bí không.
- **Xong** khi bàn trống (Cổ điển: khi màn cuối trống). Qua màn thì sang màn sau ngay và báo hướng dồn trên bàn. Xếp hạng, Bỏ cuộc, bỏ qua người offline, điểm và người vào giữa ván: giống Ghép ảnh.
- **Siêu khó** (ANam muốn màn khó hơn nữa; để thành mức riêng cho ai muốn khó thì vào thẳng): 4 màn 144 con, thanh giờ 220, 200, 190, 180 giây. Điểm, hết giờ, bàn ngang giống Cổ điển.
  - Màn 1 **đổi hướng:** mỗi lần nối dồn một hướng, xoay vòng xuống, trái, lên, phải. Màn 2 **đổi góc:** mỗi lần nối dồn vào một góc khác. Màn 3 **dồn vào giữa:** nửa trên và nửa dưới mỗi cột ép vào giữa bàn. Màn 4 **dồn góc:** dồn xuống rồi dồn phải. Đầu trang có mũi tên báo hướng sắp tới.
  - **Bàn hiểm:** xáo 6 lần, lấy bàn ít cặp nối được nhất (`tries`), cả lúc chia lẫn lúc bí phải xáo lại.
  - Đo bằng máy nối ngẫu nhiên, 10 ván mỗi màn, phần thời gian chỉ còn tối đa 3 cặp nối được: Siêu khó 23%, 30%, 38%, 51% cho màn 1 tới 4; Cổ điển 6%, 36%, 38%, 20%, 17%, 13%, 5%, 35%, 19%, 25% cho màn 1 tới 10. Đã thử và bỏ kiểu "so le" và "tách ra hai đầu" ở Siêu khó vì quá dễ; Cổ điển vẫn có "tách ra hai đầu" cho đúng Pikachu xưa, độ khó các màn cuối nằm ở thanh giờ ngắn.
- **Thanh giờ (Cổ điển):** màn 1 có 300 giây, mỗi màn sau bớt 20 giây, màn 10 còn 120 giây. Nối đúng được cộng 2 giây, không vượt mức đầy của màn. Đồng hồ chạy theo giờ máy chủ bàn, tải lại trang hay đóng trang thì vẫn chạy.
- **Điểm (Cổ điển):** mỗi cặp 10 điểm, qua màn cộng 1 điểm cho mỗi giây còn lại.
- **Hết giờ:** người đó dừng, giữ điểm. Có người qua hết các màn thì người qua trước thắng. Không ai qua hết thì người hết giờ nhiều điểm nhất thắng, bằng điểm thì cùng thắng. Bỏ cuộc thì không được tính điểm. Chơi một mình mà hết giờ là thua.
- **Bàn ngang** là bàn dọc đổi hàng thành cột, nên người dùng máy tính và người dùng điện thoại vẫn đua cùng một bàn; "dồn xuống" trên điện thoại là "dồn phải" trên máy tính. Xoay máy giữa ván thì bàn đổi theo.
- **Bắt đầu ngay** khi chủ bàn bấm Bắt đầu, không có giờ xem trước.

### Giao diện *(em tự quyết)*
- Trên cùng: mức chơi (Cổ điển: màn mấy, dồn hướng nào, điểm), số ô còn lại **của mình**, đồng hồ. Cổ điển thay đồng hồ và câu hướng dẫn bằng thanh giờ, còn dưới 1/5 thì đổi đỏ. Dưới bàn: nút Bỏ cuộc.
- Nối đúng thì đường nối hiện khoảng 0,3 giây rồi mất. Hai ô mất ngay lúc chạm, không phải chờ đường nối tắt mới chạm tiếp được. Khi máy xáo lại thì báo ngay trên bàn, vì đầu trang có thể đã cuộn khuất.
- **Cỡ ô** = `min(vừa bề ngang, max(vừa bề dọc, 40px))`, bàn được rộng hơn khung trang như bàn Ghép ảnh. Quanh bàn chừa 0,35 ô cho đường nối vòng ra ngoài. Mức Khó trên điện thoại rộng 360px: ô khoảng 36px, bàn cao khoảng 605px, vừa trọn màn cao 740px; máy thấp hơn thì phải cuộn.
- Mỗi ô là một nút có tên con vật cho trình đọc màn hình, bấm được bằng bàn phím.
- **24 con:** vịt, cá voi, ong, rùa, ốc sên, cua, hươu cao cổ, hồng hạc, chim cánh cụt, mèo, cú, gà, heo, cáo, gấu trúc, sư tử, thỏ, ếch, voi, bạch tuộc, bướm, rắn, bọ rùa, sao biển.
  - Mỗi con một dáng (nằm ngang, đứng cao, cổ dài, hình sao…), nhóm ngồi nhìn thẳng khác nhau ở tai, bờm, đuôi và màu; hai con gần màu thì dáng phải khác hẳn, để người mù màu cũng chơi được.
  - Phong cách **game nối thú cổ điển** (ANam chọn 25/12/2026, thay kiểu cắt giấy; không làm 3D): viền đậm cùng tông, tô bóng từng mảng rõ, màu tươi, mắt to long lanh, vẽ cả thân với dáng và đồ riêng (chim cánh cụt quàng khăn, mèo đeo chuông, gấu trúc cầm trúc, thỏ ôm cà rốt).

### Cách làm
- **`shared/race.js`**: phần ván đua (`startRace`, `apply`, `viewFor`, `forceSkip`, `NONE`, định dạng giờ, các dòng xếp hạng), Ghép ảnh, Nối thú, Xếp gạch dùng chung.
- **`noithu/engine.js`** (thuần, có test): `LEVELS`, `THU`, `start`, và phần chơi trên máy từng người. Bàn là mảng số kể cả một vòng viền trống, 0 là ô trống.
  - `deal(level, seed, stage)`: chia bàn từ hạt giống, mỗi màn một bàn. `mix(cells, W, seed)`: xáo các con còn lại tới khi có nước đi; lần xáo thứ k dùng hạt giống + k.
  - `fall(cells, W, dir)`: dồn các con theo một kiểu. `turnDir` cho biết hướng sắp tới của màn đổi hướng, tính từ số con đã dọn. `LEVELS[].falls` là danh sách màn, thêm màn thì thêm hướng vào đó.
  - `link(cells, W, a, b)`: các điểm gấp của đường nối, `null` nếu không nối được. Tìm theo từng đoạn thẳng, tối đa 3 đoạn, nên luôn ra đường ít gấp nhất.
  - `hint(cells, W)`: một cặp đang nối được, `null` là bàn bí.
- **Hình:** nguồn SVG ở `noithu/ve.js`, xuất bằng `node typhu/ve/xuat.mjs noithu` (hoặc `noithu/meo` cho 1 con) rồi tăng `?v=` của hình trong `main.js` của cả Nối thú và Gom thú, ra `noithu/hinh/<tên>.webp`, 192×192, tổng khoảng 120KB. Tải trước từ phòng chờ. Danh sách tên ở `THU` trong `engine.js`. Bìa `H` ghép từ các ảnh này nên xuất sau khi đổi hình.
- **`noithu/main.js`:** ô là lưới nút HTML, đường nối là một SVG phủ lên. Giữ nguyên bàn giữa các lần `runTable` vẽ lại.
- **Lưu chỗ đang chơi** trên máy từng người (`localStorage`, khoá `bg.noithu`), ghi sau mỗi cặp. Dữ liệu hỏng hoặc khác ván thì bỏ, chia lại từ hạt giống.
- **Báo hết giờ:** máy người chơi gửi `out` kèm điểm và màn. Người hết giờ cũng nằm trong `quit` của `shared/race.js`, phần điểm nằm ở `out` trong `noithu/engine.js`.
- **Báo xong:** gửi lại nếu chủ bàn chưa ghi nhận, như Ghép ảnh.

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

## Gom thú

Không có phòng · 1 người · thư mục `gomthu/` · xong 23/12/2026

**Mục đích:** game một người kiểu xếp chồng, gom 3 ô giống nhau (hay gọi là Triple Tile, Tile Master). ANam gửi ảnh mẫu. Đây là game riêng, khác Nối thú.

**Thất bại nếu:** chia ra bàn không có cách dọn hết; ô bị đè mà vẫn lấy được; tải lại trang là mất ván hoặc mất tiến độ; điện thoại phải cuộn mới thấy khay.

### ANam đã chốt
- **Chơi một mình, không cần phòng.** Mở ra là chơi, tiến độ lưu trên máy người chơi. Không có người xem.
- **50 cấp**, từ 18 ô chồng 2 lớp tới 192 ô chồng 8 lớp. Qua cấp này mới mở cấp sau. Thua thì chơi lại cấp đó với bàn mới.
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

## Xếp khối

Không có phòng · 1 người · thư mục `xepkhoi/` · xong 23/12/2026

**Mục đích:** game một người kiểu kéo khối vào lưới (hay gọi là Block Blast, block puzzle). Thong thả nghĩ, chơi tới khi hết chỗ, cố phá kỷ lục của mình. Khác Ghép ảnh (ghép mảnh thành ảnh) và khác Xếp gạch (khối rơi).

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
- **Gỗ:** ô trống là lòng bàn tối màu, khối là gỗ sáng, để không nhìn lẫn. 6 màu gỗ theo kiểu khối, chỉ để trang trí. Ô trống `#3d2614`; gỗ `#b5613a`, `#c98242`, `#d99a4e`, `#e3b673`, `#efd09a`, `#bd7a55`, đều tương phản với ô trống từ 3:1 trở lên. Ô trống và khối là ảnh dựng 3D xuất sẵn (`xepkhoi/hinh/`), màu lấy từ `WOOD` trong `main.js`.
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
- **`xepkhoi/main.js`:** không dùng `runTable`. Bàn vẽ trên một canvas, chỉ vẽ lại khi bóng đổi chỗ hoặc có hiệu ứng. Khối đang kéo là một canvas riêng nằm trên cùng, chỉ dời chỗ chứ không vẽ lại. Kéo bằng pointer events, nghe ở `window` như Ghép ảnh. Ảnh gỗ chưa tải xong thì tạm tô màu trơn.
- **Lưu** ở `localStorage`, khoá `bg.xepkhoi`: `{ best, was, game }`, ghi sau mỗi lần đặt; `was` là kỷ lục trước ván này, để tải lại trang vẫn báo đúng kỷ lục mới. Khay cũng được lưu nên tải lại trang không đổi được khối. `restore` bỏ ván hỏng.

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

## Xếp gạch

Mã phòng `R` · 1–8 người · thư mục `xepgach/` · xong 23/12/2026, đích 10.000 điểm 24/12/2026

**Mục đích:** game khối rơi kiểu Tetris để cả hội đua. Mọi người nhận cùng một chuỗi khối, mỗi người xếp trên máy mình, ai đạt 10.000 điểm trước thì thắng.

**Thất bại nếu:** hai người nhận hai chuỗi khối khác nhau; bấm nút mà khối đi lệch hoặc đi chậm; hai máy rơi hai tốc độ khác nhau; về đích mà không được ghi nhận; tải lại trang hay tắt màn hình để câu giờ được; điện thoại phải cuộn mới thấy nút.

### ANam đã chốt
- **Cả hội đua, 1–8 người**, 1 người là tự luyện.
- **Đua tới 10.000 điểm, khối rơi đều một nhịp cả ván, không tăng tốc.** Không có hàng rác gửi sang người khác.
- **Không có bóng khối** (hình mờ báo chỗ khối sẽ rơi vào). **Có ô xem khối kế tiếp.**
- **Điều khiển bằng nút bấm** trên điện thoại, không vuốt.
- **Nút xuống là rơi thẳng xuống đáy**; nút đặt thuận tay người chơi điện thoại.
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
- **Gạch bông:** mọi khối chung một màu xanh ngọc đậm và một hoa văn bốn cánh nhạt hơn. Viên gạch là ảnh dựng 3D (`xepgach/hinh/`), tông tối cho đỡ chói (ANam chốt 24/12/2026); màu trung bình so với nền là 4,2:1 ở giao diện tối và 3,6:1 ở giao diện sáng, làm tối thêm thì chìm vào nền tối. Các kiểu khối phân biệt bằng hình dáng. **Khối đang rơi có viền nổi**, vì trùng màu với gạch đã xếp; nằm xuống thì mất viền.
- **Sáng, tối** theo máy người chơi như `shared/ui.css`; đổi giữa ván thì bàn vẽ lại ngay. Màu khai báo bằng biến CSS trong `index.html`, canvas đọc từ đó:

  | | Nền bàn | Gạch | Hoa văn | Viền khối đang rơi |
  |---|---|---|---|---|
  | Sáng | `#eadfcb` | `#1f4f4a` | `#8fc0b5` | `#c2470a` |
  | Tối | `#0f0c0a` | `#26695f` | `#7fb5a9` | `#fff6e0` |

  Màu gạch và hoa văn trong bảng dùng cho nút bấm và để vẽ tạm khi ảnh gạch chưa tải xong.
- **Không giống Tetris về hình thức:** tên riêng, bàn không phải 10×20, hoa văn tự vẽ, các khối không chia màu theo kiểu.
- **Xoá hàng** thì các ô loé lên rồi mất trong khoảng 0,2 giây, khối sau vẫn rơi, không phải chờ. Máy bật giảm chuyển động thì bỏ hiệu ứng.
- **Không hiện điểm người khác khi mình còn chơi**, chỉ có tiếng báo khi có người về đích hoặc dừng. Dừng rồi thì thấy ai đã về đích sau bao lâu, ai hết chỗ, còn chờ ai.
- **Âm thanh** dùng tiếng có sẵn trong `shared/sound.js`.

### Cách làm
- **`xepgach/engine.js`** (thuần, có test):
  - Phần ván: `start`, `apply`, `viewFor`, `forceSkip` trên `shared/race.js`. Thao tác `done` khi về đích, `out` kèm điểm khi hết chỗ, như Nối thú. Điểm đích là `TARGET`, nhịp rơi là `FALL`.
  - Phần chơi trên máy từng người: `pieceAt(seed, n)` cho khối thứ `n`; `open(seed)`, `move`, `turn`, `drop`, `step(game, ms)`. `step` tính một lần mọi hàng đã rơi tới giờ `ms`, nên vẽ nhanh hay chậm, tắt màn hình hay tải lại trang đều ra cùng kết quả. Hàm trả ván mới, không sửa ván cũ.
- **`shared/race.js`:** `crown` (không ai xong thì người nhiều điểm nhất thắng) dùng chung với Nối thú.
- **`xepgach/main.js`:** `runTable` như Nối thú. Bàn là một canvas, vẽ theo `requestAnimationFrame`, chỉ vẽ lại khi có gì đổi. Thêm một nhịp 1 giây để máy tính ẩn tab vẫn tự chạy tới hết ván.
- **Lưu chỗ đang chơi** ở `localStorage`, khoá `bg.xepgach`, ghi mỗi khi một khối nằm xuống. Dữ liệu hỏng hoặc khác ván thì bỏ.
- **Báo về đích, báo hết chỗ:** gửi lại nếu chủ bàn chưa ghi nhận, như Nối thú.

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
- Máy tự chơi tới lúc hết chỗ và tới lúc về đích (chạy khi đích còn 5.000), đối chiếu từng khối: hình vẽ, điểm khớp với luật.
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

## Hình ảnh

Hình là ảnh WebP xuất sẵn, nguồn vẽ là SVG viết bằng code hoặc cảnh dựng bằng Blender, chỉ chạy khi sửa hình. Cách sửa hình riêng của [Cờ Tỷ Phú](#cờ-tỷ-phú), [Cờ cá ngựa](#cờ-cá-ngựa), [Cờ vua](#cờ-vua), [Nối thú](#nối-thú) nằm ở mục của game đó.

### 20 nhân vật

Đậm chất Việt, nhiều chi tiết (ANam chốt). Đã thử kiểu shonen anime nhưng ANam không ưng. Không vẽ lại nhân vật có bản quyền (Goku, Luffy, Zoro) vì trang đang công khai.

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
| Bà cụ | Khăn mỏ quạ, tóc bạc, quạt mo, miếng trầu |
| Chị Hằng | Tóc vấn cao cài trăng khuyết, dải lụa, thỏ ngọc |
| Trà sữa | Tóc ngắn nhuộm hồng, tai nghe tai mèo, ly trà sữa trân châu |
| Đầu bếp | Mũ bếp trắng cao, tạp dề, ổ bánh mì |
| Thánh Gióng | Mũ sắt, giáp sắt, tre đằng ngà |
| Chú Tễu | Rối nước da sơn mài đỏ, tóc trái đào, cờ hội |
| Ông Táo | Mũ cánh chuồn, sớ, cá chép |
| Múa lân | Bé đội đầu lân, hai dùi trống |

**Vì sao 20:** Ma Sói cho tới 16 người, ít hơn thì phòng đông bị trùng mặt. Thêm người mới thì thêm vào cuối danh sách, để không ai phải chọn lại và ghế chưa chọn vẫn lấy đúng người cũ.

**Dựng 3D bằng Blender (ANam chốt 24/12/2026).** Áo đổi theo màu người chơi và ảnh mặt ở phòng chờ chỉ 30px, nên mỗi người phải nhận ra được từ **cái đầu**: mũ, tóc, màu da.

**Mặt nam và nữ khác nhau từ khối đầu (ANam chốt 24/12/2026):**
- **Nữ** (`head(..., nu=True)`): má thon, cằm nhỏ, mũi bé, mày mảnh, môi và má hồng.
- **Nam:** hàm rộng (`vuong` là bề ngang cằm), mũi to, mày dày, không hồng má. Trẻ con (Tóc ngắn, Múa lân) và chú Tễu để cằm tròn, má hơi hồng.
- Bề ngang hàm, dáng mày, kiểu cười chỉnh riêng từng người.

**Mỗi người một kiểu mắt (ANam chốt 24/12/2026).** Cùng giới cũng không được chung mẫu; chỉ đổi cỡ, đổi màu thì vẫn bị xem là cùng mẫu, phải khác ở hình dáng mí, hướng nhìn, sợi mi hoặc đốm sáng. Khai trong bảng `MAT` của `shared/ve/nguoi3d.py`; hai dòng giống hệt nhau thì script báo lỗi.

| Nam | Mắt | Nữ | Mắt |
|---|---|---|---|
| Tóc ngắn | Tròn xoe | Búi hai bên | Tròn, ba sợi mi rời |
| Mũ lưỡi trai | Cao, long lanh ánh sao | Nón lá | E lệ nhìn xuống, mí hồng |
| Kính cận | Một mí, nhỏ | Tóc dài kẹp nơ | Liếc ngang, nốt ruồi |
| Áo dài khăn đóng | Mắt phượng | Áo dài | Mắt mèo, phấn đỏ |
| Mũ bảo hiểm | Cười tít, mí dưới đẩy lên | Tóc tết | Tròng hổ phách, có mi dưới |
| Khăn rằn | Nháy một bên, mí nặng | Bà cụ | Móm mém cười, mí cụp |
| Ông Địa | Nhắm cười | Chị Hằng | Mơ màng, tròng tím, đốm sáng trăng khuyết |
| Thánh Gióng | Mắt hổ, tròng vàng | Trà sữa | Mắt anime, tím chuyển hồng |
| Chú Tễu | Mắt rối, con ngươi nhỏ liếc ngang | Đầu bếp | Nhắm cười, có mi |
| Ông Táo | Cụp hiền, có bọng mắt | | |
| Múa lân | Hạt nhãn, gần kín tròng | | |

**Sửa hình:**
1. Sửa `shared/ve/nguoi3d.py` (bảng `CAST`: hàm dựng, màu áo riêng, khung cắt; bảng `MAT`: kiểu mắt).
2. Chạy `blender -b --factory-startup --python-exit-code 1 -P shared/ve/nguoi3d.py` (cả 20, khoảng 10 phút) hoặc thêm `-- non-la ong-dia` (vài người). Cần Blender 5.3 và Node. Script tự xuất đủ màu người chơi ra `shared/nhanvat/`.
3. Tăng `AVA_V` trong `shared/avatars.js` để trình duyệt tải ảnh mới.
4. Đổi Áo dài khăn đóng, Áo dài hoặc Ông Địa thì xuất lại các bìa có họ (`node typhu/ve/xuat.mjs bia/C bia/F bia/L bia/P`), xem lại khung cắt `FACE` trong `shared/playingcard.js`.

`shared/ve/nguoi.js` là đồ nghề vẽ người bằng SVG cho tranh bìa, Ma Sói và Exploding Kittens.

- Mỗi người có ảnh cả người và ảnh mặt (`-dau`), theo màu riêng và theo từng màu người chơi (`-0`..`-6`). Mỗi máy chỉ tải ảnh đang hiện.
- `avatarSvg()` vẫn trả về thẻ `<svg>` (bọc ảnh bên trong) để đặt được vào bàn cờ SVG và để máy còn cache file cũ không lỗi.

### Tranh bìa và mặt bàn đánh bài

- **21 tranh bìa** 640×400 (`shared/bia/<ký tự đầu mã phòng>.webp`, Gom thú, Xếp khối không có phòng nên là `gomthu.webp`, `xepkhoi.webp`), mỗi game một cảnh riêng. Lá J, Q, K trên bìa dùng nhân vật Áo dài khăn đóng, Áo dài, Ông Địa. Hình UNO, BANG!, Exploding Kittens tự vẽ, không có logo hay nhân vật gốc.
- **Mặt bàn** cho mọi game dùng `roundTable`, dựng 3D bằng Blender (ANam chốt 24/12/2026, thay hình SVG). Ảnh đặt ở `.rt-felt`, đúng tỉ lệ 1:1,02 của `.rt-stage`; vành bàn trùng vòng ghế, đồ bày chỉ nằm ở góc sàn. Tên và dòng phụ của ghế có nhãn nền tối để đọc được ở cả giao diện sáng và tối.
  - **Bàn trà** (`shared/bia/ban.webp`), 8 game bài dùng chung: nỉ xanh dập hoa văn trống đồng, vành gỗ khảm xà cừ, sàn ván gỗ tối vân mờ, đĩa hạt dưa ở góc phải trên, ấm trà ở góc trái dưới (góc trái trên có nút Nhật ký che). ANam chọn sàn này 28/12/2026 thay gạch bông vì hoa văn gạch nổi ngang lá bài, rối mắt: nền quanh bàn phải dịu hơn lá bài và tên người chơi.
  - **Bàn poker quán rượu** (`loanda/hinh/mat-ban.webp`), riêng BANG!: nỉ xanh sẫm dập sao cảnh sát, móng ngựa, dây thừng; vành da đóng đinh đồng, sàn ván gỗ, chai rượu, phỉnh, súng, mũ. ANam chọn nỉ xanh; nỉ hạ tối để mũi tên cam "ai bắn ai" tương phản 3,8:1. Không đặt tên `ban.webp` vì đó là hình lá Bang!, có test báo.

**Sửa hình:**
1. Sửa `shared/ve/bia.js`. Thêm game mới thì thêm một mục trong `BIA`. Riêng **Cờ vua (`V`) và Cờ cá ngựa (`N`)** (ANam chốt 24/12/2026) dựng 3D từ chính quân cờ, ngựa, bàn, xúc xắc trong game: sửa `shared/ve/bia3d.py`, chạy `blender -b --factory-startup --python-exit-code 1 -P shared/ve/bia3d.py` (thêm `-- V` hoặc `-- N` để xuất một bìa), rồi làm bước 3. Mỗi bìa chỉ để ở một nguồn, có test báo.
2. Chạy `node typhu/ve/xuat.mjs bia` (hoặc `bia/T` cho một bìa); mặt bàn thì chạy `blender -b --factory-startup --python-exit-code 1 -P shared/ve/ban3d.py` (thêm `-- bai`, `-- bang` hoặc `-- vua` để xuất một bàn). Bìa Cờ Tỷ Phú ghép từ ảnh trong `typhu/hinh/` nên xuất sau khi đổi ảnh Tỷ Phú.
   - Ảnh xem trước khi gửi link (`shared/bia/xem-truoc/`, 640×336 .jpg) tự xuất kèm; bìa V, N dựng bằng Blender xong thì chạy thêm `node typhu/ve/xuat.mjs xem`. Zalo, Facebook giữ ảnh cũ một thời gian, muốn mới ngay thì dùng công cụ kiểm tra chia sẻ của họ.
3. Tăng `BIA_V` trong `shared/covers.js`; mặt bàn thì tăng `?v=` của ảnh: bàn trà trong `shared/cards.css` (kèm `cards.css?v=` trong các `index.html`), bàn BANG! trong `loanda/index.html`, bàn Cờ vua trong `covua/board.js`.

- **Dung lượng:** 21 bìa khoảng 630KB, bàn trà khoảng 87KB (tải một lần, 8 game dùng chung), bàn BANG! 93KB, bàn Cờ vua 40KB.

### Hình trong từng game

| Game | Hình | Nguồn vẽ |
|---|---|---|
| 6 game bài tây | J, Q, K là Áo dài khăn đóng, Áo dài, Ông Địa như trên bìa, áo đỏ cho ♥♦, xanh cho ♠♣; dùng thẳng ảnh `shared/nhanvat/` nên đổi nhân vật thì lá bài đổi theo | `shared/playingcard.js` |
| Ma Sói | 16 chân dung vai: thẻ vai, bảng luật, cài đặt, kết quả | `masoi/ve.js` |
| Dò mìn | Ô cỏ, ô đất, mìn, cờ đuôi nheo, khung gỗ | `shared/ve/do3d.py` |
| Cờ ca rô | Tập giấy ô ly, X và O viết tay, gạch ngang 5 quân thắng; vẽ ngay trong trang, không có ảnh | `caro/main.js`, `caro/index.html` |
| BANG! | 59 lá dựng 3D phủ màu nước (xem mục dưới) | `loanda/ve/la.py` |
| BANG! | 36 chân dung nhân vật dựng 3D ở bước chọn, bảng Nhân vật và khung của mình | `loanda/ve/nhanvat.py` |
| Cờ tướng | Bàn gỗ khắc nét, 14 quân gỗ | `shared/ve/do3d.py` |
| Xếp khối, Xếp gạch | Khối gỗ 6 màu, ô trống lõm, viên gạch bông | `shared/ve/do3d.py` |
| Exploding Kittens, UNO | 13 lá mèo có lông; 54 lá UNO có khối | `bomxit/ve.js`, `sacbai/ve.js` |

**Sửa hình:**
- **Vẽ bằng code SVG** (`ve.js`): chạy `node typhu/ve/xuat.mjs masoi` (hoặc `bomxit`, `sacbai`; thêm `/tên` để xuất một hình, ví dụ `masoi/soi`), rồi tăng `VAI_V` (Ma Sói) hoặc `PIC_V` (2 game kia).
- **Dựng bằng Blender** (`shared/ve/do3d.py`): chạy `blender -b --factory-startup --python-exit-code 1 -P shared/ve/do3d.py -- domin` (hoặc `cotuong`, `xepkhoi`, `xepgach`, thêm `/tên` cho một hình), rồi tăng `?v=` của ảnh trong game đó. Script đọc cỡ bàn từ `cotuong/board.js` và màu gỗ từ `WOOD` trong `xepkhoi/main.js`.
- **BANG!** (`loanda/ve/la.py` cho lá bài, `loanda/ve/nhanvat.py` cho nhân vật): chạy `blender -b --factory-startup --python-exit-code 1 -P loanda/ve/la.py` (thêm `-- ban sung3`, hoặc `-- belle` với `nhanvat.py`, để chỉ xuất vài hình), rồi tăng `PIC_V` trong `loanda/art.js`.
- `tests/hinh.test.js` báo nếu thiếu ảnh.

**Cách làm** *(em tự quyết)*:
- `shared/ve/khoi.js` nhận hình nét phẳng khung 64×64, bỏ viền đen, chiếu sáng từng mảnh và đổ bóng (Exploding Kittens, UNO dùng). `shared/ve/chandung.js` là đồ nghề chân dung của Ma Sói, Exploding Kittens mượn vài hàm.
- Lật gương (`scale(-1 1)`) một hình có bộ lọc chiếu sáng thì Chrome tô đen; xoay kèm một góc rất nhỏ là hết.
- **Dung lượng đã đo:** BANG! 638KB (59 lá 376KB, nhân vật 262KB, chỉ tải hình đang hiện) và font tên lá 27KB, UNO 444KB (tải trước từ phòng chờ vì số nằm trong ảnh), Ma Sói 148KB, Exploding Kittens 108KB, bốn game dựng 3D cộng lại khoảng 300KB.

**Lá bài BANG! theo không khí bản gốc** (ANam chốt 24/12/2026): bám chủ đề và không khí phim cao bồi của bản gốc, nhưng cảnh tự nghĩ, không chép bố cục từng tranh, vì tranh gốc có bản quyền và trang đang công khai.
- **Súng (12 lá):** dựng đúng mẫu súng ngoài đời, nằm trên giấy cũ; số tầm bắn trong vòng tròn ở góc dưới bên phải, Volcanic ghi ∞.
- **Đồ vật, con vật (26 lá):** chụp gần một vật, nền quán rượu, vách gỗ hoặc sa mạc mờ.
- **Người (9 lá):** dáng chibi 3D như nhân vật dùng chung, mặc đồ cao bồi. Mặt cũng theo kiểu của nhân vật dùng chung (ANam chốt 24/12/2026): mắt có lòng trắng và tròng màu, nam nữ khác nhau từ khối đầu, mỗi người một kiểu mắt riêng (`MAT` trong `loanda/ve/la.py`). Đã thử người dáng thật, trông như búp bê nên bỏ.
- **Cảnh rộng (12 lá):** bóng đen trên nền hoàng hôn, riêng Saloon và General Store là mặt tiền nhà phố.
- Lá trên tay chỉ rộng 66px nên mỗi lá chỉ có một vật hoặc một nhóm người. Lớp màu nước để nhẹ, đậm hơn thì hình bị đục ở cỡ này.
- Viền nâu (đánh ngay), viền xanh (trang bị) giữ nguyên. Tên trên lá dùng font Rye (`loanda/rye.woff2`, giấy phép mở OFL); font chỉ có chữ không dấu, đủ cho tên tiếng Anh.

**36 nhân vật BANG!** (ANam chốt 24/12/2026, thay hình SVG): giữ hình tượng cũ của từng người (mũ, râu, đồ cầm tay, màu nền), dựng 3D cùng khuôn người với lá bài và cùng lớp màu nước. Mặt theo kiểu của nhân vật dùng chung; mỗi người một kiểu mắt khai trong `MAT` của `nhanvat.py`, script dừng lại nếu hai người trùng dáng mắt.
