import { el, toast } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { confirmBox } from '../shared/confirm.js';
import { ANIM, segMs, midway, BOARD, rentAt, BEACH_RENT, BEACHES, JAIL_FINE, start, apply, viewFor, forceSkip, nextTimer, onTimer, rentOf, buildCost, buyCost, squareValue, sellValue, FEST_MAX, FEST_FEE, nextFest, THEME_IDS, FLY_FEE, HOT_X, TAX_RATE, taxOf, canPick } from './engine.js?v=18'; // ?v: main.js mới luôn đi với engine.js mới, không lấy bản cũ trong cache
import { botAction } from './bot.js';
import { THEMES } from './scenes.js?v=17';
import { ANH } from './anh.js?v=1';
import { avatarSvg, avatarFor } from '../shared/avatars.js'; // file mới, không lấy từ lobby.js: lobby.js bản cũ trong cache chưa có

// CSS của bàn cờ nằm chung file với code vẽ: GitHub Pages cho trình duyệt giữ mỗi file tới 10 phút, nếu CSS ở index.html
// còn bản cũ mà main.js đã bản mới (hoặc ngược lại) thì nhà / quân cờ bị đặt sai chỗ. Chung một file thì luôn khớp nhau.
const CSS = `
  /* Bộ màu "Trời biển" (ANam chọn): quanh bàn vẽ cảnh trời biển (SEA trong scenes.js), giữa bàn sơn mài đỏ son viền chỉ vàng. Nền cả trang theo giao diện sáng / tối của máy. */
  :root { --p0:#e03131; --p1:#1c7ed6; --p2:#2f9e44; --p3:#f08c00; --p4:#ae3ec9; --p5:#15aabf; --tile:#fbf7f0; --tile-ink:#2a2118; }
  .wrap { max-width: 980px; }
  /* Sân khấu: bàn cờ xoay 45° và nghiêng 55° (isometric); 4 góc trống đặt thẻ người chơi. Đơn vị cqw = % bề rộng sân khấu. */
  .stage { --bt:53%; --bw:7.4cqw; position:relative; width:100%; max-width:max(320px, (100dvh - var(--chua, 230px)) * 1.4); margin-inline:auto; aspect-ratio:1.4; container-type:inline-size; border-radius:var(--radius); overflow:hidden; box-shadow:var(--shadow);
           background:#8fd3f4; }
  /* Bộ nền (ve/nen3d.py): một ảnh gồm cả cảnh, sập và mặt giữa bàn, khung 100×83,3cqw có tâm bàn ở 57% chiều cao. */
  .canh { position:absolute; left:0; top:calc(var(--bt) - 47.5cqw); width:100cqw; }
  .canh img { display:block; width:100%; }
  .board3d { position:absolute; left:50%; top:var(--bt); width:66cqw; aspect-ratio:1; display:grid; grid-template:repeat(9,1fr)/repeat(9,1fr); gap:.3cqw; padding:.4cqw;
             transform:translate(-50%,-50%) rotateX(55deg) rotateZ(45deg); transform-style:preserve-3d; }
  /* Ô là khối đất: thành ô vẽ bằng box-shadow xếp lớp lệch về (+x,+y) — sau khi xoay 45° và nghiêng 55° chính là hướng xuống màn hình.
     Trên là mép đá sáng, dưới là gỗ nâu sẫm dần, cuối là bóng đổ. Ô được vẽ từ xa đến gần (renderTable sắp theo r+c) để ô gần che thành ô xa. */
  .sq { box-shadow:.15cqw .15cqw 0 #fff6df, .35cqw .35cqw 0 #efe2c4, .55cqw .55cqw 0 #d9c69c, .75cqw .75cqw 0 #bfa878, .95cqw .95cqw 0 #7a4f2a, 1.2cqw 1.2cqw 0 #6b4425,
        1.45cqw 1.45cqw 0 #5e3b1f, 1.7cqw 1.7cqw 0 #52331a, 2cqw 2cqw 0 #452a15, 2.4cqw 2.4cqw 1cqw rgb(0 0 0 / .4); }
  .sq { position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.1cqw; min-width:0; min-height:0; overflow:hidden;
        padding:.2cqw; border:0; border-radius:.4cqw; background:var(--tile); color:var(--tile-ink); font:600 clamp(5px,1.15cqw,11px)/1.05 system-ui, sans-serif; text-align:center; cursor:pointer; }
  /* Tranh ô (hinh/o, xuất từ ve/o3d.py; 4 ô góc từ ve/o.js) nằm trên, dải tên nằm ở mép gần người xem; cạnh 2 và 4 xoay để chạy dọc theo cạnh bàn.
     Viền chủ / tăng giá / sọc thế chấp vẽ trên lớp ::after phủ lên trên. */
  .sq .scene { position:absolute; inset:0; }
  .sq .scene img { display:block; width:100%; height:77%; object-fit:cover; }
  .corner .scene img { height:100%; }
  .s2 .scene, .s4 .scene { transform:rotate(-90deg); }
  .sq::after { content:''; position:absolute; inset:0; pointer-events:none; }
  .sq.hot::after { box-shadow:inset 0 0 0 .3cqw #ff922b; }
  .sq[style*="--own"]::after { background:color-mix(in srgb, var(--own) 14%, transparent); box-shadow:inset 0 0 0 .35cqw var(--own); }
  .sq.hot[style*="--own"]::after { box-shadow:inset 0 0 0 .35cqw var(--own), inset 0 0 0 .65cqw #ff922b; }
  .sq.mort::after { background:repeating-linear-gradient(45deg, rgb(255 255 255 / .6) 0 4px, transparent 4px 8px); }
  .sq.sel { outline:.5cqw solid var(--accent); z-index:1; }
  .sq.can::after { background:rgb(255 255 255 / .28); box-shadow:inset 0 0 0 .5cqw #fff; animation:none; } /* ô chọn được */
  /* Đang chọn 1 ô: ô không liên quan (xem keep) tối đi, nhà và dấu hiệu trên đó ẩn để không che ô cần chọn. Lúc chọn chỗ bay thì vẫn để nhà: bay xong gieo tiếp, cần thấy nhà đối thủ mà tránh. */
  .focus .sq:not(.keep)::after { background:rgb(20 14 8 / .6); box-shadow:none; animation:none; }
  .focus:not(.bay) .stand:not(.keep) :is(.bld, .mark, .flag, .crown, .tang, .fw) { display:none; }
  .sq.corner { font-size:clamp(6px,1.3cqw,12px); }
  .sq .in { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; }
  .s2 .in, .s4 .in { transform:rotate(-90deg); }
  /* Dải tên tô màu nhóm; ô có chủ thêm dòng tiền thuê. Màu nhạt (xanh trời, cam, vàng) dùng chữ nâu cho dễ đọc. */
  .strip { align-self:stretch; display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:24%; padding:.1cqw 0; color:#fff; font-weight:700; line-height:1.2; border-top:.12cqw solid rgb(255 255 255 / .75); }
  .strip.two { font-size:clamp(5px,1.05cqw,10px); line-height:1.03; padding:0 0 .1cqw; } .strip.two .rent { font-size:.92em; font-weight:600; }
  .strip.g2, .strip.g4, .strip.g6 { color:#2a2118; }
  .sq .nm { word-break:break-word; }
  /* Vòng quay Cơ hội: đĩa (hinh/dung/wheel) quay dưới vành đèn + kim (rim) đứng yên. */
  .spinner { position:relative; width:clamp(84px,19cqw,190px); aspect-ratio:280/300; }
  .spinner img { display:block; width:100%; }
  .wheel { position:absolute; left:10%; top:16%; width:80%; border-radius:50%; box-shadow:0 1cqw 1.6cqw rgb(0 0 0 / .45); animation:spin 1.2s cubic-bezier(.2,.7,.3,1) both; }
  .rim { position:absolute; inset:0; }
  @keyframes spin { from { transform:rotate(0); } to { transform:rotate(1440deg); } }
  .corner .in { justify-content:flex-end; padding-bottom:.4cqw; }
  .corner .nm { background:rgb(255 255 255 / .88); border-radius:.4cqw; padding:0 .4cqw; }
  .g1{background:#6d4c41}.g2{background:#4fc3f7}.g3{background:#c2185b}.g4{background:#ffb74d}
  .g5{background:#c62828}.g6{background:#fdd835}.g7{background:#2e7d32}.g8{background:#1e3a8a}
  .t-beach{background:#0b7285}.t-event{background:#a61e1e}.t-tax{background:#495057}
  /* Nhà và quân cờ "đứng" trên ô: lớp phẳng phủ lên bàn, mỗi .stand đặt đúng tâm ô (--x, --y tính trong main.js, đơn vị cqw). */
  .standing { position:absolute; inset:0; pointer-events:none; }
  .stand { position:absolute; left:calc(50% + var(--x) * 1cqw); top:calc(var(--bt) + var(--y) * 1cqw); width:0; height:0; transform:none; place-self:auto; }
  .stand .up { position:absolute; left:0; bottom:0; transform:translateX(-50%); display:flex; flex-direction:column; align-items:center; white-space:nowrap; line-height:1; }
  /* Nhà, khu nghỉ là ảnh xuất sẵn (khung 104×154, bóng đổ vẽ sẵn), tâm ô nằm ở 122/154 chiều cao; rộng 72% ô để chừa đủ 2 dòng của dải tên. */
  .bld { position:absolute; left:0; top:0; width:var(--bw); transform:translate(-50%,-79.2%); }
  .bld img, .art img, .tang img, .crown img, .sign img { display:block; width:100%; height:auto; }
  /* Nhãn Lễ hội, vương miện: đặt trên nóc nhà (--h = độ cao nóc theo khung vẽ 104 đơn vị của .bld), không đè lên nhà. */
  .up.back { bottom:1.2cqw; } .up.back:has(.beach) { bottom:-.5cqw; } .up.back:has(.festival) { bottom:-.55cqw; } /* chân cổng ở hai góc bên của ô, giữa để trống cho ô và quân cờ lộ ra */ .up.back:has(.travel) { bottom:-.5cqw; } .up.back:has(.jail) { bottom:0; } /* máy bay đậu trên đường băng, dừa đứng trên đảo */ .up.sau { left:1.73cqw; bottom:-1cqw; } .up.sau-p { left:-1.73cqw; bottom:-1cqw; } .sau ~ .roof { left:-1.4cqw; } .sau-p ~ .roof { left:1.4cqw; } .sau ~ .roof .flag { transform:translateX(-2cqw); } .sau-p ~ .roof .flag { transform:translateX(2cqw); } /* cổng tăng giá: hai chân trên cạnh sau của ô, khớp khung ảnh của hot() trong dung3d.py; nhãn trên nóc né sang bên kia cho khỏi che số */
  .up.roof { bottom:calc(var(--bw) * var(--h) / 104); }
  .flag { font:900 clamp(8px,1.8cqw,16px)/1 system-ui, sans-serif; color:#fff; padding:.3cqw .8cqw; border-radius:99px; background:linear-gradient(#ff6b6b,#c92a2a);
          border:.2cqw solid #fff; box-shadow:0 .3cqw .5cqw rgb(0 0 0 / .35); text-shadow:0 1px 0 rgb(0 0 0 / .4); margin-bottom:.3cqw; }
  .mark { font:900 clamp(8px,1.7cqw,15px)/1 system-ui, sans-serif; color:#fff; padding:.25cqw .6cqw; border-radius:99px; background:rgb(28 22 16 / .8); border:.15cqw solid #fff; margin-bottom:.2cqw; } /* bùa hộ mệnh, cúp điện */
  .bld.toi { filter:brightness(.42) saturate(.6); }
  /* Pháo hoa ở ô Lễ hội (ve/dung3d.py): 48 khung hình xếp 8 cột × 6 hàng, lật từng khung bằng cách dời ảnh, một vòng 2,4s. */
  .fw { position:absolute; left:-10cqw; top:-22cqw; width:20cqw; height:22cqw; overflow:hidden; pointer-events:none; }
  .fw .phim { position:absolute; inset:0; animation:fwy 2.4s steps(6) infinite; animation-delay:var(--ph24); }
  .fw img { display:block; width:800%; animation:fwx .4s steps(8) infinite; animation-delay:var(--ph24); }
  @keyframes fwx { to { transform:translateX(-100%); } }
  @keyframes fwy { to { transform:translateY(-600%); } }
  /* Độc quyền nhóm màu: ô nhấp nháy viền vàng, vương miện đứng trên ô. */
  .sq.mono::after { animation:mono 1.2s ease-in-out infinite alternate; animation-delay:var(--ph24); }
  @keyframes mono { to { box-shadow:inset 0 0 0 .35cqw var(--own, #ffd43b), inset 0 0 1.4cqw .5cqw #ffd43b; } }
  /* Hình đứng (hinh/dung): bề rộng theo từng hình. */
  .art, .tang, .crown { display:block; line-height:0; }
  .crown { width:4cqw; margin-bottom:.2cqw; filter:drop-shadow(0 .3cqw .2cqw rgb(0 0 0 / .4)); }
  .art.jail { width:7.2cqw; } .art.festival { width:13.6cqw; } .art.travel { width:9.4cqw; } .art.beach { width:4.6cqw; }
  .tang { width:10cqw; } /* ô tăng giá */
  /* Biển Xuất phát dựng ở mép trước ô: tâm ô ở (22, 26) trong khung 56×66, nhích lên cho chân cột nằm trong ô. */
  .sign { position:absolute; left:0; top:0; width:5.8cqw; transform:translate(-41%,-47%); }
  /* Quân chibi: to hơn hẳn chấm tròn cũ để thấy rõ trên điện thoại; nhiều người cùng ô thì đứng chồng sát nhau. */
  .toks { display:flex; align-items:flex-end; }
  .pawn { display:block; width:auto; height:auto; background:none; border:0; border-radius:0; box-shadow:none; filter:drop-shadow(0 .2cqw .2cqw rgb(0 0 0 / .35)); }
  .pawn + .pawn { margin-left:-2cqw; }
  .pawn svg { display:block; height:clamp(30px,6.5cqw,62px); width:auto; overflow:visible; }
  .pawn.now { animation:hop 1s ease-in-out infinite; animation-delay:var(--ph10); }
  .pawn.walking { animation:hop .25s ease-in-out infinite; }
  @keyframes hop { 50% { transform:translateY(-30%); } }
  /* Thẻ người chơi ở 4 góc; người thứ 5, 6 xếp tầng thứ hai ở góc phải trên / trái dưới */
  .pcard { position:absolute; display:flex; align-items:center; gap:1cqw; max-width:31cqw; padding:.7cqw 1.5cqw .7cqw .7cqw; color:#2b1d10; background:linear-gradient(#fffaf0, #f0dfbb);
           border:.2cqw solid #c9973a; border-radius:1.6cqw; box-shadow:inset 0 0 0 .15cqw #fff8e2, inset 0 -.55cqw 0 -.05cqw var(--c), 0 .5cqw 1.2cqw rgb(0 0 0 / .45); font-size:clamp(10px,2cqw,16px); line-height:1.15; }
  .pcard.c0 { left:1.5cqw; top:1.5cqw; } .pcard.c1 { right:1.5cqw; top:1.5cqw; }
  .pcard.c2 { right:1.5cqw; bottom:1.5cqw; } .pcard.c3 { left:1.5cqw; bottom:1.5cqw; }
  .pcard.c4 { right:1.5cqw; top:11cqw; } .pcard.c5 { left:1.5cqw; bottom:11cqw; }
  .pcard.turn { box-shadow:inset 0 0 0 .15cqw #fff8e2, inset 0 -.55cqw 0 -.05cqw var(--c), 0 0 0 .45cqw var(--c), 0 0 2cqw .6cqw color-mix(in srgb, var(--c) 70%, #fff); }
  .pcard.out { opacity:.45; filter:grayscale(1); }
  .pcard .ava { flex:none; display:grid; place-items:center; width:clamp(22px,5.5cqw,48px); height:auto; aspect-ratio:1; border-radius:50%; overflow:hidden;
                background:radial-gradient(circle at 35% 28%, #fff, color-mix(in srgb, var(--c) 55%, #fff) 75%); border:.25cqw solid var(--c); box-shadow:0 0 0 .2cqw #d9a93f, 0 .2cqw .5cqw rgb(0 0 0 / .4); }
  .pcard .ava svg { width:100%; height:100%; display:block; }
  /* Đồng xu vàng trước số tiền */
  .cash::before { content:''; display:inline-block; width:.8em; height:.8em; margin-right:.3em; vertical-align:-.06em; border-radius:50%; background:radial-gradient(circle at 35% 30%, #fff6cc, #f0bd3a 55%, #a86f10); box-shadow:0 0 0 .06em #8d5f0e; }
  .cash { font-weight:600; font-variant-numeric:tabular-nums; }
  .pcard .pinfo { display:flex; flex-direction:column; min-width:0; }
  .pcard .pinfo b { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  /* Xúc xắc + thông báo ở giữa sân cỏ */
  .center { position:absolute; left:50%; top:47%; transform:translate(-50%,-50%); width:34cqw; display:flex; flex-direction:column; align-items:center; gap:1cqw; text-align:center; pointer-events:none; }
  .dice { display:flex; gap:1.4cqw; }
  /* Xúc xắc là ảnh 3D 6 mặt (hinh/dung/x1..x6), mặt trước là số gieo được. */
  .die { width:clamp(34px,8.6cqw,76px); aspect-ratio:1; filter:drop-shadow(.2cqw .7cqw .5cqw rgb(0 0 0 / .5)); }
  .die img { display:block; width:100%; }
  .die.rolling { animation:tumble .8s ease-out; }
  .dice .die.rolling:nth-child(2) { animation-duration:.7s; }
  @keyframes tumble { 0% { transform:translateY(-120%) rotate(0); } 45% { transform:translateY(0) rotate(300deg); } 70% { transform:translateY(-25%) rotate(420deg); } 100% { transform:none; } }
  /* Chữ giữa bàn nằm trên nhãn riêng (cùng kiểu thẻ người chơi) để hoa văn trống đồng bên dưới không làm rối chữ. */
  .who-rolled { font-size:clamp(10px,1.6cqw,14px); font-weight:700; color:#fff4d6; background:rgb(28 22 16 / .72); border-radius:99px; padding:.25cqw 1.3cqw; }
  .whose { font-size:clamp(11px,2.1cqw,18px); color:#2b1d10; background:linear-gradient(#fffaf0, #f0dfbb); border:.2cqw solid #c9973a; border-radius:99px; padding:.45cqw 2cqw; box-shadow:0 .4cqw 1cqw rgb(0 0 0 / .4); }
  .bubble { background:#fff; color:#2a2118; border-radius:2cqw; padding:.6cqw 1.4cqw; font-size:clamp(10px,1.7cqw,14px); box-shadow:var(--shadow); }
  /* Nhật ký: nút dưới thẻ góc trái trên (để không che cổng Lễ hội), bấm xổ danh sách. Điện thoại: giữa cạnh trên. */
  .logbox { position:absolute; top:11.5cqw; left:1.5cqw; z-index:3; width:min(36cqw, 300px); display:flex; flex-direction:column; align-items:flex-start;
            font-size:clamp(11px,1.6cqw,13px); line-height:1.35; }
  .log-btn { font:inherit; font-weight:700; color:#fff; background:rgb(28 22 16 / .62); border:1px solid rgb(255 255 255 / .14); border-radius:999px; padding:4px 12px; cursor:pointer; min-height:32px; }
  .logbox ul { margin:4px 0 0; padding:8px 10px 8px 24px; width:100%; max-height:min(40cqw, 260px); overflow:auto; color:#fff; background:rgb(28 22 16 / .78);
               -webkit-backdrop-filter:blur(3px); backdrop-filter:blur(3px); border-radius:12px; }
  .logbox li { margin:2px 0; }
  .actions { display:flex; gap:8px; flex-wrap:wrap; justify-content:center; }
  .actions .btn { flex:1; min-width:120px; }
  .detail h3 { margin:0; padding-right:36px; }
  .modal { position:fixed; inset:0; z-index:50; display:grid; place-items:center; padding:16px; background:rgb(0 0 0 / .45); }
  .modal .detail { position:relative; width:min(380px, 100%); max-height:85vh; overflow:auto; box-shadow:0 12px 40px rgb(0 0 0 / .45); }
  .detail .pic { display:block; width:100%; aspect-ratio:4/3; object-fit:cover; border-radius:10px; background:#cfe3ea; }
  .detail .nguon { font-size:12px; line-height:1.3; text-align:right; }
  .modal-x { position:absolute; top:8px; right:8px; width:32px; height:32px; border:0; border-radius:50%; background:rgb(0 0 0 / .6); color:#fff; font-size:16px; cursor:pointer; }
  /* Đang nợ: danh sách ô để đánh dấu bán, mỗi dòng 1 ô, bấm để chọn / bỏ */
  .sell-list { width:100%; display:flex; flex-direction:column; gap:6px; }
  .sell-pick { display:grid; grid-template-columns:24px 1fr auto auto; align-items:center; gap:8px; width:100%; min-height:40px; padding:6px 10px; text-align:left;
               font:inherit; color:inherit; background:var(--surface); border:2px solid rgb(127 127 127 / .35); border-radius:10px; cursor:pointer; }
  .sell-pick.on { border-color:var(--accent); background:color-mix(in srgb, var(--accent) 14%, var(--surface)); }
  .sell-pick .tick { display:grid; place-items:center; width:22px; height:22px; border-radius:6px; border:2px solid rgb(127 127 127 / .6); font-weight:900; }
  .sell-pick.on .tick { background:var(--accent); border-color:var(--accent); color:#fff; }
  .clock { text-align:center; font: 700 16px ui-monospace, Menlo, Consolas, monospace; }
  /* Màn hẹp (điện thoại): sân khấu cao hơn, hạ bàn xuống để nút Nhật ký không đè ô Lễ hội. */
  @media (max-width: 560px) { .stage { aspect-ratio:1.2; --bt:57%; } .center { top:53%; }
    .logbox { top:1.5cqw; left:50%; transform:translateX(-50%); align-items:center; } }
  @media (prefers-reduced-motion: reduce) { .die.rolling, .pawn.now, .pawn.walking, .wheel, .sq.mono::after { animation:none; } .fw { display:none; } }
`;
document.head.append(el('style', {}, CSS));

// Hình đứng trên ô, tên file trong hinh/dung (Xuất phát có biển riêng).
const STAND_ART = { jail: 'jail', festival: 'festival', travel: 'travel', beach: 'beach' };

// Quân cờ = nhân vật người chơi chọn ở màn nhập tên (shared/avatars.js); chưa chọn thì lấy theo số ghế như trước. Áo màu người chơi (seat = --p0..--p5).
function chibi(avatar, seat, color, cls) {
  const e = el('span', { class: 'pawn' + (cls ? ' ' + cls : ''), style: `--c:${color}` });
  e.innerHTML = avatarSvg(avatarFor(avatar, seat), { c: seat });
  return e;
}
// Mọi hình là ảnh xuất sẵn trong hinh/ (nguồn vẽ ở ve/). Giữ lại node theo từng chỗ dùng (key) giữa các lần vẽ lại bàn để hình không nháy.
const PIC_V = 10; // tăng khi xuất lại hình
const pics = {};
const img = (key, file, cls = null) => (pics[key + file] ??= el('img', { src: new URL(`./hinh/${file}.webp?v=${PIC_V}`, import.meta.url).href, alt: '', class: cls }));
const pic = (i, big = false) => img(i, `o/${BOARD[i].t === 'event' ? 12 : i}${big ? '-to' : ''}`, big ? 'pic' : null); // 3 ô Cơ hội dùng chung một tranh
const stand = (i, name, cls) => el('span', { class: cls }, img(i, `dung/${name}`));
img('quay', 'dung/wheel'); img('quay', 'dung/rim'); // tải sẵn: vòng quay, mặt xúc xắc chỉ hiện chốc lát, tải lúc đó thì không kịp
for (let n = 1; n <= 6; n++) { img('xucxac0', `dung/x${n}`); img('xucxac1', `dung/x${n}`); }
BOARD.forEach((_, i) => pic(i)); // tranh ô cũng tải từ phòng chờ, lúc vào ván chỉ còn chờ ảnh nền
// Độ cao nóc trong khung vẽ .bld, để đặt nhãn lên trên nóc: nhà cấp 1–5, khu nghỉ 1–4 bãi.
const ROOF = [0, 46, 64, 80, 95, 112], RESORT_ROOF = [0, 40, 42, 48, 48];
const fmt = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M$` : `${+(n / 1000).toFixed(1)}K$`);
const money = (n) => `${n.toLocaleString('vi-VN')}$`;
const shortName = (b) => b.name.replace('Biển ', '').replace('TP. Hồ Chí Minh', 'TP.HCM');
// Thẻ Cơ hội cho chọn ô (s.target): biểu tượng, chữ trên nút, lời hướng dẫn.
const TARGET = {
  quake: ['💥', 'Phá 1 nhà ở', 'Động đất: chọn 1 ô có nhà của đối thủ để phá 1 nhà.'],
  dark: ['🕯️', 'Cúp điện', 'Cúp điện: chọn 1 ô của đối thủ (cả Khách sạn), 3 lượt không thu được tiền thuê.'],
  evict: ['🚧', 'Giải toả', 'Giải toả mặt bằng: chọn 1 ô của đối thủ, ô về ngân hàng, chủ nhận lại đủ tiền.'],
  shield: ['🧿', 'Dán bùa cho', 'Bùa hộ mệnh: chọn 1 ô của bạn để chặn 1 lần tấn công hoặc mua lại.'],
  gift: ['🎁', 'Nhường', 'Nhường đất: phải chọn 1 ô của bạn tặng cho người ít tài sản nhất.'],
};
const LEVEL_NAME = ['', '1 nhà', '2 nhà', '3 nhà', '4 nhà', 'Khách sạn'];

// Dòng thời gian hiệu ứng do engine ghi (v.anim, giờ của máy chủ bàn): t = số ms kể từ anim.at.
const animEnd = (v) => (v.anim ? v.anim.until - v.anim.at : 0);
function animAt(v, t) {
  let start = 0;
  for (const g of v.anim?.segs || []) {
    const d = segMs(g);
    if (t < start + d) return { g, start };
    start += d;
  }
  return null;
}
// Ô đang hiện của quân p lúc t: đi dần từng ô theo các đoạn walk / jump của chính nó; hết hiệu ứng thì là p.pos thật.
function shownPos(v, p, t) {
  if (!v.anim || t >= animEnd(v)) return p.pos;
  let start = 0, pos = null;
  for (const g of v.anim.segs) {
    const d = segMs(g);
    if (g.id === p.id) {
      if (pos === null) pos = g.from;
      if (t < start) return pos;
      if (g.t === 'walk' && t < start + d) return (g.from + g.dir * Math.min(g.steps, Math.floor((t - start) / ANIM.step) + 1) + BOARD.length) % BOARD.length;
      pos = g.to;
    }
    start += d;
  }
  return pos ?? p.pos;
}

// Vị trí ô trên lưới 9×9: 0 ở góc dưới phải; bàn xoay 45° nên ô 0 nằm dưới cùng, Đảo hoang bên trái, Sân bay bên phải.
// Toạ độ tâm ô (r, c) trên sân khấu, đơn vị cqw, tính từ tâm bàn — khớp phép biến đổi của .board3d trong index.html
// (rộng 66cqw, padding .4, gap .3, rotateZ(45°) rồi rotateX(55°)). Lớp nhà / quân cờ vẽ phẳng tại đây, không dựa vào
// trình duyệt tự xếp chiều sâu 3D (mỗi máy xếp một kiểu, có máy giấu nhà ra sau mặt bàn).
const CELL = (66 - 0.8 - 8 * 0.3) / 9;
const off = (k) => 0.4 + k * (CELL + 0.3) + CELL / 2 - 33;
function screenOf(r, c) {
  const x = off(c), y = off(r);
  return [(x - y) * Math.SQRT1_2, (x + y) * Math.SQRT1_2 * Math.cos((55 * Math.PI) / 180)];
}

// Chỗ đứng của nhà / quân ở ô i: [thứ tự xa → gần, x, y], lùi vào trong bàn một chút để chừa dải tên.
function spotOf(i) {
  const [r, c] = cellOf(i), inn = i % 8 ? 0.15 : 0;
  return [r + c, ...(Math.floor(i / 8) % 2 ? screenOf(r, c - inn) : screenOf(r - inn, c))];
}

function cellOf(i) {
  if (i <= 8) return [8, 8 - i];
  if (i <= 16) return [16 - i, 0];
  if (i <= 24) return [0, i - 16];
  return [i - 24, 8];
}

// rolling: delay = số ms âm đã lăn được (vẽ lại giữa chừng vẫn nối tiếp hiệu ứng); data-end = lúc xúc xắc dừng hẳn (đồng hồ máy này).
// Vẽ lại giữa lúc lăn thì mặt ban đầu cũng là mặt ngẫu nhiên, không loé số thật rồi mới quay tiếp.
const matXucXac = (k, n) => img(`xucxac${k}`, `dung/x${n}`); // k: viên thứ mấy, hai viên cùng số vẫn là hai ảnh riêng
const die = (k, n, rolling, delay, dur = ANIM.roll) => {
  const settle = !rolling || dur + delay < 300, face = settle ? n : 1 + Math.floor(Math.random() * 6);
  return el('div', { class: 'die' + (rolling ? ' rolling' : ''), style: rolling ? `animation-delay:${delay}ms` : null,
    'data-k': k, 'data-n': n, 'data-face': face, 'data-end': rolling ? performance.now() + dur + delay : null, 'aria-label': `Xúc xắc ${n}` },
    matXucXac(k, face));
};

let selected = null, logOpen = false;
let settled = null; // góc nhìn gần nhất lúc quân đứng yên: vẽ bàn theo nó trong lúc quân đang đi (midway)
const sellPick = new Set(); // ô đã đánh dấu để bán khi đang nợ (bán 1 lần)
let closeDetail = null; // đóng bảng thông tin ô đang mở (phím Esc)
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDetail?.(); });
let hostNow = () => Date.now();
let seenNotice = null, animTimer = null, seenMono = null;
setInterval(() => {
  const e = document.getElementById('clock');
  if (e) {
    const left = Math.max(0, Number(e.dataset.end) - hostNow());
    e.textContent = `⏱ ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
  }
  // Đang lăn: đổi mặt ngẫu nhiên cho có cảm giác quay, càng gần lúc dừng càng đổi thưa; 300ms cuối (lúc xúc xắc nảy rồi nằm yên) hiện luôn số thật.
  const now = performance.now();
  document.querySelectorAll('.die.rolling').forEach((d) => {
    const left = Number(d.dataset.end) - now, n = Number(d.dataset.n);
    if (left < 300) { if (d.dataset.face !== String(n)) { d.dataset.face = n; d.replaceChildren(matXucXac(d.dataset.k, n)); } return; }
    if (Math.random() < Math.min(1, left / 500)) { const f = 1 + Math.floor(Math.random() * 6); d.dataset.face = f; d.replaceChildren(matXucXac(d.dataset.k, f)); }
  });
}, 90);

function renderTable(v, api) {
  const { me, nameOf, avatarOf, send, pending, rerender, endPanel } = api; // avatarOf: table.js bản cũ trong cache có thể chưa có
  hostNow = api.hostNow;
  // Hiệu ứng (lăn xúc xắc → quân đi từng ô → quay Cơ hội…) chạy theo v.anim; vẽ lại mỗi bước tới khi xong.
  const t = v.anim ? hostNow() - v.anim.at : 0;
  const busy = t < animEnd(v);
  if (busy) v = midway(v, settled, t); else settled = v;
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const color = (id) => `var(--p${v.players.findIndex((p) => p.id === id)})`;
  const myTurn = v.turn === me && !v.winner;
  const meP = v.players.find((p) => p.id === me);
  const can = myTurn && !pending && !busy;

  const seg = busy ? animAt(v, t) : null;
  clearTimeout(animTimer);
  // Đúng mốc bước kế tiếp của đoạn đang chạy (không cộng dồn độ trễ, nên không nhảy cóc ô).
  const nextStep = (ms) => Math.min(seg.start + (Math.floor((ms - seg.start) / ANIM.step) + 1) * ANIM.step, animEnd(v)) - ms + 5;
  if (busy) animTimer = setTimeout(step, nextStep(t));
  const rolling = seg?.g.t === 'roll', spinning = seg?.g.t === 'spin';
  const walking = seg?.g.t === 'walk' ? seg.g.id : null;
  // Thông báo: chỉ người vừa đi thấy, hiện khi quân đã tới nơi.
  const nt = v.notice;
  if (seenNotice !== null && nt && nt.n !== seenNotice && nt.to === me) setTimeout(() => toast(nt.text), Math.max(0, animEnd(v) - t));
  seenNotice = nt?.n ?? 0;

  // Trọn nhóm màu (tiến gần thắng Độc quyền: 3 nhóm): ô sáng vàng + vương miện; nhóm mới thành thì báo cả bàn.
  const mono = {};
  const monoNow = [];
  for (let g = 1; g <= 8; g++) {
    const cells = BOARD.map((b, k) => (b.g === g ? k : -1)).filter((k) => k >= 0);
    const owner = v.own[cells[0]]?.owner;
    if (owner && cells.every((k) => v.own[k]?.owner === owner)) { cells.forEach((k) => { mono[k] = owner; }); monoNow.push(`${g}:${owner}`); }
  }
  if (seenMono) monoNow.filter((x) => !seenMono.includes(x)).forEach((x) => {
    const [g, owner] = x.split(/:(.*)/);
    const names = BOARD.filter((b) => b.g === Number(g)).map((b) => b.name).join(', ');
    setTimeout(() => toast(`👑 ${who(owner)} sở hữu trọn nhóm ${names}, tiền thuê ×2!`), Math.max(0, animEnd(v) - t));
  });
  seenMono = monoNow;

  // Đang chọn 1 ô: ô chọn được thì sáng; trên bàn chỉ để lại nhà mình, hoặc các ô đánh được nếu là thẻ đánh đối thủ (ANam chốt).
  const pick = (i) => myTurn && !busy && i !== null && canPick(v, meP, i);
  const focus = myTurn && !busy && ['festival', 'fly', 'remote', 'upgrade', 'target'].includes(v.phase);
  const attack = v.phase === 'target' && !['shield', 'gift'].includes(v.target);
  const keep = (i) => (attack || v.phase === 'fly' ? pick(i) : v.own[i]?.owner === me);

  // ----- Bàn cờ nghiêng: lớp ô phẳng (bấm được) + lớp nhà/quân/cờ đứng (chỉ để nhìn) -----
  const tiles = [], standing = [];
  BOARD.forEach((b, i) => {
    const [r, c] = cellOf(i);
    const at = `grid-row:${r + 1};grid-column:${c + 1}`;
    const o = v.own[i];
    const corner = i % 8 === 0;
    const side = 1 + Math.floor(i / 8); // 1..4; cạnh 2 và 4 xoay chữ dọc theo cạnh bàn
    const hot = v.hot?.includes(i);
    tiles.push([r + c, el('button', {
      class: `sq ${corner ? `corner k-${b.t}` : `s${side}`}${o?.level || (o && b.t === 'beach') ? ' built' : ''}${mono[i] ? ' mono' : ''}${o?.mort ? ' mort' : ''}${hot ? ' hot' : ''}${selected === i ? ' sel' : ''}${keep(i) ? ' keep' : ''}${pick(i) ? ' can' : ''}`,
      style: at + (o ? `;--own:${color(o.owner)}` : ''), 'aria-label': b.name + (hot ? `, tiền thuê ×${HOT_X}` : '') + (o ? `, chủ ${who(o.owner)}${o.shield ? ', có bùa hộ mệnh' : ''}${o.dark ? `, cúp điện còn ${o.dark} lượt` : ''}` : ''),
      onclick: () => { selected = selected === i ? null : i; rerender(); },
    },
    el('span', { class: 'scene', 'aria-hidden': 'true' }, pic(i)),
    el('span', { class: 'in' }, corner ? (b.t === 'start' ? null : el('span', { class: 'nm' }, b.name))
      : el('span', { class: `strip ${b.g ? `g${b.g}` : `t-${b.t}`}${o && !o.mort ? ' two' : ''}` }, el('span', { class: 'nm' }, shortName(b)),
        o && !o.mort ? el('span', { class: 'rent' }, fmt(rentOf(v, i))) : null)))]);
    const toks = v.players.filter((p) => !p.out && p.id !== walking && shownPos(v, p, t) === i);
    const beachN = b.t === 'beach' && o ? BEACHES.filter((k) => v.own[k]?.owner === o.owner).length : 0;
    const seat = o && v.players.findIndex((p) => p.id === o.owner); // ảnh nhà xuất sẵn 6 màu, theo số ghế như --p0..--p5
    const quay = side % 2 ? '' : '-p'; // cổng nhà quay ra dải tên, về phía người nhìn: cạnh 1, 3 sang trái, cạnh 2, 4 sang phải
    const bld = o?.level ? el('span', { class: 'bld' + (o.dark ? ' toi' : '') }, img(i, `nha/${avatarFor(avatarOf?.(o.owner), seat)}-${o.level}-${seat}${quay}`) /* kiểu nhà theo nhân vật chủ ô: bị mua lại thì đổi sang kiểu của chủ mới */) : beachN ? el('span', { class: 'bld' }, img(i, `nghi/${beachN}-${seat}${quay}`)) : null;
    const art = beachN ? null : STAND_ART[b.t]; // bãi đã có chủ: khu nghỉ thay cho chiếc dù
    if (bld || toks.length || v.festival === i || hot || art || mono[i] || o?.shield || o?.dark || b.t === 'start') {
      const [, sx, sy] = spotOf(i);
      const badges = [o?.shield ? el('span', { class: 'mark' }, '🧿') : null, o?.dark ? el('span', { class: 'mark' }, `🕯️${o.dark}`) : null, v.festival === i ? el('span', { class: 'flag' }, `🎉×${v.festLv || 2}`) : null, mono[i] ? stand(i, 'crown', 'crown') : null];
      const roofH = o?.level ? ROOF[o.level] : RESORT_ROOF[beachN];
      standing.push([r + c, el('div', { class: 'stand' + (keep(i) ? ' keep' : ''), style: `--x:${sx.toFixed(2)};--y:${sy.toFixed(2)}` + (o ? `;--own:${color(o.owner)}` : ''), 'aria-hidden': 'true' },
        hot ? el('div', { class: `up sau${quay}` }, stand(i, `hot${quay}`, 'tang')) : null, bld, // cổng tăng giá đứng sau lưng nhà
        // Hình đứng có chỗ riêng phía sau quân, không xếp chung cột với quân: có quân vào ô thì hình vẫn đứng yên.
        art ? el('div', { class: 'up back' }, stand(i, art, `art ${art}`)) : null,
        v.festival === i ? el('span', { class: 'fw' }, stand(i, 'phaohoa', 'phim')) : null, el('div', { class: 'up' },
        roofH ? null : badges,
        toks.length ? el('span', { class: 'toks' }, toks.map((p) => chibi(avatarOf?.(p.id), v.players.indexOf(p), color(p.id), p.id === v.turn && !busy ? 'now' : ''))) : null),
        roofH ? el('div', { class: 'up roof', style: `--h:${roofH}` }, badges) : null,
        b.t === 'start' ? stand(i, 'start', 'sign') : null)]); // biển Xuất phát đứng trước quân cờ
    }
  });
  const theme = THEMES[v.theme] ? v.theme : 'bien'; // ván lưu từ trước khi có bộ nền: dùng Biển đảo
  const board = el('div', { class: 'board3d' }, tiles.sort((a, b) => a[0] - b[0]).map(([, e]) => e));
  // Vẽ từ xa tới gần (r + c tăng dần) để nhà phía trước che nhà phía sau.
  standing.sort((a, b) => a[0] - b[0]);
  const standLayer = el('div', { class: 'standing' }, standing.map(([, e]) => e));
  // Quân đang đi đứng riêng một chỗ: mỗi bước chỉ dời nó, không vẽ lại cả bàn. Hết đoạn đi mới vẽ lại.
  const walker = walking && v.players.find((p) => p.id === walking);
  const mover = walker && el('div', { class: 'stand', 'aria-hidden': 'true' }, el('div', { class: 'up' }, el('span', { class: 'toks' }, chibi(avatarOf?.(walking), v.players.indexOf(walker), color(walking), 'walking'))));
  const place = (ms) => {
    const [depth, x, y] = spotOf(shownPos(v, walker, ms));
    mover.style.cssText = `--x:${x.toFixed(2)};--y:${y.toFixed(2)}`;
    standLayer.insertBefore(mover, standing.find(([d]) => d > depth)?.[1] ?? null); // sau mọi thứ xa hơn và cùng ô, trước thứ gần hơn
  };
  if (walker) place(t);
  function step() {
    const ms = hostNow() - v.anim.at;
    if (animAt(v, ms)?.g !== seg.g) return rerender(); // sang đoạn khác hoặc đã xong
    if (walker) place(ms);
    animTimer = setTimeout(step, nextStep(ms));
  }

  // ----- Thẻ người chơi ở 4 góc -----
  const cards = v.players.map((p, k) => el('div', { class: `pcard c${k}${p.id === v.turn ? ' turn' : ''}${p.out ? ' out' : ''}`, style: `--c:${color(p.id)}` },
    (() => { const a = el('span', { class: 'ava', 'aria-hidden': 'true' }); a.innerHTML = avatarSvg(avatarFor(avatarOf?.(p.id), k), { head: true, c: k }); return a; })(),
    el('span', { class: 'pinfo' }, el('b', {}, who(p.id), p.jail ? ' 🏝️' : '', p.fly ? ' ✈️' : '', p.jailCard ? ' 🛟' : '', p.rentX == null ? '' : p.rentX > 1 ? ' 💸×2' : p.rentX ? ' 🎟️½' : ' 🎫0$'), el('span', { class: 'cash' }, money(p.cash)))));

  // ----- Nhật ký: nút giữa cạnh trên, bấm xổ xuống (giống BANG!) -----
  const lines = v.log.map((t) => v.players.reduce((x, p) => x.split(p.id).join(who(p.id)), t));
  const logBox = el('div', { class: 'logbox' + (logOpen ? ' open' : '') },
    el('button', { class: 'log-btn', 'aria-expanded': String(logOpen), onclick: () => { logOpen = !logOpen; rerender(); } }, `📜 Nhật ký ${logOpen ? '▴' : '▾'}`),
    logOpen ? el('ul', {}, lines.length ? lines.map((t) => el('li', {}, t)) : el('li', { class: 'muted' }, 'Chưa có gì.')) : null);

  const center = el('div', { class: 'center' },
    spinning
      ? el('div', { class: 'spinner', 'aria-label': 'Đang quay Cơ hội' }, el('span', { class: 'wheel', style: `animation-delay:${seg.start - t}ms` }, img('quay', 'dung/wheel')), el('span', { class: 'rim' }, img('quay', 'dung/rim')))
      : el('div', { class: 'dice' }, v.dice ? v.dice.map((d, k) => die(k, d, rolling, rolling ? seg.start - t : 0, k ? 700 : ANIM.roll)) /* xúc xắc 2 lăn .7s (CSS) */ : [die(0, 6), die(1, 6)]),
    v.dice && !rolling && !spinning ? el('span', { class: 'who-rolled' }, `${who(v.diceBy)} gieo ${v.dice[0]}-${v.dice[1]}`) : null,
    el('b', { class: 'whose' }, v.winner && !busy ? `🏆 ${v.winner === me ? 'Bạn' : nameOf(v.winner)} thắng!` : myTurn ? 'Lượt của bạn' : `Lượt của ${nameOf(v.turn)}`),
    v.lastEvent && !rolling && !spinning ? el('div', { class: 'bubble' }, `🎡 ${who(v.lastEvent.by)}: ${v.lastEvent.text}`) : null);
  // Bàn được vẽ lại liên tục (mỗi bước quân đi), phần tử mới thì hiệu ứng lặp chạy lại từ đầu → pháo hoa / viền độc quyền /
  // quân nhún bị "reset". Delay âm theo đồng hồ chung: phần tử vẽ lại tiếp đúng nhịp cũ. --ph24: chu kỳ 2,4s, --ph10: 1s.
  const nowMs = Date.now();
  const stage = el('div', { class: 'stage' + (focus ? ' focus' : '') + (v.phase === 'fly' ? ' bay' : ''), style: `--ph24:-${nowMs % 2400}ms;--ph10:-${nowMs % 1000}ms` }, el('div', { class: 'canh', 'aria-hidden': 'true' }, img('nen', `nen/${theme}`)), board, standLayer, cards, logBox, center);

  // ----- Hành động -----
  const actions = el('div', { class: 'actions' });
  // ask: câu hỏi xác nhận trước khi gửi (bán ô không lấy lại được).
  const btn = (label, action, primary = false, ask = null) => el('button', { class: 'btn' + (primary ? ' btn-primary' : ''), disabled: !can, onclick: async () => (!ask || await confirmBox(ask)) && send(action) }, label);
  const sellBtn = (pos, label) => {
    const lv = v.own[pos].level;
    const what = lv ? `đất + ${LEVEL_NAME[lv]}` : 'đất';
    return btn(`${label} (+${fmt(sellValue(v, pos))})`, { type: 'sell', pos }, false,
      `Bán cả ô ${BOARD[pos].name} (${what}) cho ngân hàng, nhận ${fmt(sellValue(v, pos))}? Ô sẽ thành đất trống, người khác mua được.`);
  };
  if (v.phase !== 'debt' || !myTurn) sellPick.clear();
  let status = myTurn ? '' : `Đang chờ ${nameOf(v.turn)}…`;
  if (myTurn && busy) status = 'Đang đi…'; // chờ quân tới nơi rồi mới hiện nút
  else if (myTurn) {
    if (v.phase === 'roll') {
      status = meP.jail ? `Bạn đang ở Đảo hoang (lượt ${meP.jail}/3). Gieo ra đôi để rời đảo.` : v.flew ? '✈️ Bay xong! Gieo đi tiếp.' : v.doubles ? '🎲 Đổ đôi! Gieo tiếp.' : 'Gieo xúc xắc!';
      actions.append(btn('Gieo 🎲', { type: 'roll' }, true));
      if (meP.jail) actions.append(btn(`Thuê thuyền ${fmt(JAIL_FINE)}`, { type: 'pay-jail' }), meP.jailCard ? btn('Dùng thẻ cứu hộ', { type: 'use-card' }) : '');
    } else if (v.phase === 'festival') {
      status = `🎉 Chọn 1 ô đất của bạn để tổ chức Lễ hội: phí ${fmt(FEST_FEE)}, tiền thuê ×${nextFest(v)} (mỗi lần có người tổ chức lại tăng thêm 1, tối đa ×${FEST_MAX}). Chạm 1 ô đang sáng rồi bấm chọn.`;
      const ok = pick(selected);
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => { const pos = selected; selected = null; send({ type: 'festival', pos }); } }, ok ? `Tổ chức ở ${BOARD[selected].name} (×${nextFest(v)}, ${fmt(FEST_FEE)})` : 'Chạm 1 ô đang sáng'),
        btn('Bỏ qua', { type: 'festival', pos: null }));
    } else if (v.phase === 'target') {
      const [icon, what, tip] = TARGET[v.target], ok = pick(selected);
      status = `${icon} ${tip} Các ô chọn được đang sáng trắng.`;
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => { const pos = selected; selected = null; send({ type: 'target', pos }); } }, ok ? `${icon} ${what} ${BOARD[selected].name}${v.own[selected].shield && v.own[selected].owner !== me ? ' (có bùa 🧿, chỉ làm mất bùa)' : v.target === 'quake' ? `: ${LEVEL_NAME[v.own[selected].level]} còn ${LEVEL_NAME[v.own[selected].level - 1] || 'đất trống'}` : ''}` : 'Chạm 1 ô đang sáng'),
        v.target === 'gift' ? '' : btn('Bỏ qua', { type: 'target', pos: null }));
    } else if (v.phase === 'fly') {
      status = `✈️ Bay tới đất trống hoặc đất của bạn, phí ${fmt(FLY_FEE)}. Chạm 1 ô đang sáng rồi bấm Bay${meP.fly ? ', hoặc gieo đi như thường' : ''}.`;
      const ok = pick(selected);
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => { const pos = selected; selected = null; send({ type: 'fly', pos }); } }, ok ? `✈️ Bay tới ${BOARD[selected].name} (${fmt(FLY_FEE)})` : 'Chạm 1 ô đang sáng'),
        btn(meP.fly ? 'Không bay, gieo 🎲' : 'Bỏ qua', { type: 'fly', pos: null }));
    } else if (v.phase === 'remote') {
      status = `🏗️ Dừng đúng ô Xuất phát: được xây thêm 1 cấp cho 1 ô đất của bạn ở bất kỳ đâu (trả tiền xây như thường). Chạm 1 ô đang sáng rồi bấm Xây, hoặc bỏ qua.`;
      const ok = pick(selected);
      const o = ok ? v.own[selected] : null;
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => { const pos = selected; selected = null; send({ type: 'remote', pos }); } },
        ok ? `🏗️ Xây ${BOARD[selected].name} lên ${LEVEL_NAME[o.level + 1]} (${fmt(buildCost(selected, o.level + 1))})` : 'Chạm 1 ô đang sáng'),
        btn('Bỏ qua', { type: 'remote', pos: null }));
    } else if (v.phase === 'upgrade') {
      status = '⬆️ Thẻ nâng cấp: chạm 1 ô đang sáng rồi bấm Nâng cấp.';
      const ok = pick(selected), o = v.own[selected];
      actions.append(el('button', { class: 'btn btn-primary', disabled: !can || !ok, onclick: () => { const pos = selected; selected = null; send({ type: 'upgrade', pos }); } }, ok ? `⬆️ Nâng ${BOARD[selected].name} lên ${LEVEL_NAME[o.level + 1]}` : 'Chạm 1 ô đang sáng'));
    } else if (v.phase === 'debt') {
      // Đánh dấu nhiều ô cùng lúc; đủ tiền trả nợ thì nút xác nhận mới bật, bán hết các ô đã chọn trong 1 lần (ANam chốt).
      const mineNow = Object.entries(v.own).filter(([, o]) => o.owner === me).map(([pos, o]) => [Number(pos), o]);
      [...sellPick].forEach((q) => { if (v.own[q]?.owner !== me) sellPick.delete(q); });
      const picked = [...sellPick], gain = picked.reduce((a, q) => a + sellValue(v, q), 0), enough = meP.cash + gain >= v.debt.amount;
      status = `⚠️ Bạn đang nợ ${fmt(v.debt.amount)} (đang có ${fmt(meP.cash)}). Chọn các ô muốn bán: đủ tiền thì bấm xác nhận. Hoặc thế chấp đất trống, hết cách mới phá sản.`;
      const list = el('div', { class: 'sell-list' }, mineNow.map(([pos, o]) => {
        const on = sellPick.has(pos);
        return el('button', { class: 'sell-pick' + (on ? ' on' : ''), 'aria-pressed': String(on), disabled: !can, onclick: () => { on ? sellPick.delete(pos) : sellPick.add(pos); rerender(); } },
          el('span', { class: 'tick', 'aria-hidden': 'true' }, on ? '✓' : ''), el('b', {}, shortName(BOARD[pos])),
          el('span', { class: 'muted' }, o.level ? LEVEL_NAME[o.level] : o.mort ? 'đang thế chấp' : BOARD[pos].t === 'beach' ? 'bãi biển' : 'đất trống'), el('span', {}, `+${fmt(sellValue(v, pos))}`));
      }));
      actions.append(list,
        el('button', { class: 'btn btn-primary', disabled: !can || !picked.length || !enough,
          onclick: async () => await confirmBox(`Bán ${picked.length} ô (${picked.map((q) => BOARD[q].name).join(', ')}) cho ngân hàng, nhận ${fmt(gain)} rồi trả nợ ${fmt(v.debt.amount)}? Các ô sẽ thành đất trống.`) && (sellPick.clear(), send({ type: 'sell', pos: picked })) },
          !picked.length ? 'Chọn ô để bán' : enough ? `✅ Bán ${picked.length} ô (+${fmt(gain)}) và trả nợ` : `Còn thiếu ${fmt(v.debt.amount - meP.cash - gain)}`));
      mineNow.filter(([, o]) => !o.mort && !o.level).forEach(([pos]) => actions.append(btn(`Thế chấp ${shortName(BOARD[pos])} (+${fmt(BOARD[pos].price / 2)})`, { type: 'mortgage', pos })));
      actions.append(el('button', { class: 'btn', disabled: !can, onclick: async () => await confirmBox('Phá sản? Bạn sẽ bị loại khỏi ván.') && send({ type: 'bankrupt' }) }, '💀 Phá sản'));
    } else if (v.phase === 'act') {
      const here = BOARD[meP.pos];
      status = `Bạn đang ở ${here.name}.`;
      const buy = v.offer.buy;
      if (buy !== undefined && BOARD[buy].t !== 'land') actions.append(btn(`Mua ${shortName(BOARD[buy])} (${fmt(BOARD[buy].price)})`, { type: 'buy' }, true));
      // Đất: mua luôn kèm 1..max nhà, mỗi lựa chọn một nút (giá = đất + nhà).
      if (buy !== undefined && BOARD[buy].t === 'land') for (let n = 1; n <= v.offer.max; n++) {
        actions.append(el('button', { class: 'btn' + (n === 1 ? ' btn-primary' : ''), disabled: !can || meP.cash < buyCost(buy, n), onclick: () => send({ type: 'buy', levels: n }) },
          `🏠 Mua + ${n} nhà (${fmt(buyCost(buy, n))})`));
      }
      if (v.offer.rebuy !== undefined) {
        const price = 2 * squareValue(v, v.offer.rebuy);
        actions.append(el('button', { class: 'btn', disabled: !can || meP.cash < price, onclick: () => send({ type: 'rebuy' }) }, `Mua lại (${fmt(price)})`));
      }
      if (v.offer.build !== undefined) {
        const pos = v.offer.build;
        const lv = v.own[pos].level;
        let cost = 0;
        for (let n = 1; lv + n <= v.offer.max; n++) {
          cost += buildCost(pos, lv + n);
          const label = lv + n === 5 ? `🏨 Khách sạn (${fmt(cost)})` : `🏠 Lên ${lv + n} nhà (${fmt(cost)})`;
          actions.append(el('button', { class: 'btn', disabled: !can || meP.cash < cost, onclick: () => send({ type: 'build', levels: n }) }, label));
        }
        if (v.offer.max === 3) actions.append(el('p', { class: 'muted', style: 'width:100%;text-align:center;margin:0' }, 'Vòng đầu chỉ được xây tối đa 3 nhà.'));
      }
      actions.append(btn(v.flew ? 'Gieo đi tiếp ➜' : v.doubles ? 'Gieo tiếp (đổ đôi) ➜' : 'Kết thúc lượt ➜', { type: 'end' }));
    }
  }

  // ----- Chi tiết ô đang chọn -----
  let detail = null;
  closeDetail = null;
  if (selected !== null) {
    const b = BOARD[selected];
    const o = v.own[selected];
    const [tacGia, giayPhep, trangGoc] = ANH[selected] || []; // giấy phép ảnh buộc ghi tác giả, có đường dẫn về trang gốc
    const rows = [selected % 8 ? pic(selected, true) : null,
      tacGia ? el('a', { class: 'nguon muted', href: trangGoc, target: '_blank', rel: 'noopener' }, `Ảnh: ${tacGia} (${giayPhep}), đã cắt và chỉnh màu`) : null, el('h3', {}, b.name)];
    if (b.price) rows.push(el('div', {}, `Giá: ${fmt(b.price)}`));
    if (b.t === 'land') rows.push(el('div', { class: 'muted' }, `Thuê: ${[1, 2, 3, 4, 5].map((l) => fmt(rentAt(b.price, l))).join(' / ')} (1–4 nhà / Khách sạn)`));
    if (b.t === 'beach') rows.push(el('div', { class: 'muted' }, `Thuê theo số bãi biển cùng chủ: ${BEACH_RENT.slice(1).map(fmt).join(' / ')}`));
    if (v.hot?.includes(selected)) rows.push(el('div', {}, `📈 Ô tăng giá ván này: tiền thuê ×${HOT_X}`));
    if (mono[selected]) rows.push(el('div', {}, '👑 Trọn nhóm màu: tiền thuê ×2'));
    if (b.t === 'tax') rows.push(el('div', {}, `Nộp ${TAX_RATE * 100}% tổng giá trị đất đang sở hữu${meP ? ` (bạn đang phải nộp ${fmt(taxOf(v, me))})` : ''}`));
    if (b.t === 'travel') rows.push(el('div', {}, `Lượt sau trả ${fmt(FLY_FEE)} để bay tới đất trống hoặc đất của mình, rồi gieo đi tiếp`));
    if (b.t === 'jail') rows.push(el('div', {}, `Thuê thuyền ${fmt(JAIL_FINE)} để rời đảo sớm`));
    if (o) {
      rows.push(el('div', {}, `Chủ: ${who(o.owner)}${o.mort ? ' · đang thế chấp' : ''}${o.level ? ` · ${LEVEL_NAME[o.level]}` : ''}`),
        o.mort ? null : el('div', {}, `Tiền thuê hiện tại: ${fmt(rentOf(v, selected))}`),
        o.shield ? el('div', {}, '🧿 Có bùa hộ mệnh: chặn 1 lần tấn công hoặc mua lại') : null, o.dark ? el('div', {}, `🕯️ Cúp điện: còn ${o.dark} lượt của chủ ô không thu tiền thuê`) : null);
      if (o.owner === me && myTurn && !['festival', 'fly', 'upgrade', 'remote', 'target', 'debt'].includes(v.phase)) {
        const row = el('div', { class: 'actions' });
        if (!o.mort && !o.level) row.append(btn(`Thế chấp (+${fmt(b.price / 2)})`, { type: 'mortgage', pos: selected }));
        else if (o.mort && v.phase !== 'debt') row.append(btn(`Chuộc (−${fmt(Math.round(b.price * 0.55))})`, { type: 'unmortgage', pos: selected }));
        row.append(sellBtn(selected, 'Bán ô'));
        rows.push(row);
      }
    } else if (b.price) rows.push(el('div', { class: 'muted' }, 'Chưa có chủ'));
    // Bảng thông tin nổi giữa màn hình (ANam chốt); bấm nền tối, nút ✕ hoặc Esc để đóng.
    // Lúc đang chọn ô để Lễ hội / Bay / Nâng cấp thì không hiện, để không che nút hành động bên dưới.
    if (!['festival', 'fly', 'upgrade', 'remote', 'target'].includes(v.phase) || !myTurn) {
      const close = () => { selected = null; rerender(); };
      closeDetail = close;
      detail = el('div', { class: 'modal', onclick: (e) => e.target === e.currentTarget && close() },
        el('div', { class: 'card-tile stack detail', role: 'dialog', 'aria-modal': 'true', 'aria-label': b.name, style: 'gap:4px' },
          el('button', { class: 'modal-x', 'aria-label': 'Đóng', onclick: close }, '✕'), rows));
      setTimeout(() => detail.querySelector('.modal-x')?.focus({ preventScroll: true }));
    }
  }

  if (endPanel && busy) endPanel.style.display = 'none'; // quân còn đang đi: tới nơi mới hiện kết quả
  return [
    v.endsAt && !v.winner ? el('div', { class: 'clock', id: 'clock', 'data-end': v.endsAt }, '⏱') : null,
    stage, ...(endPanel ? [endPanel] : [el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, status), actions]), detail,
  ];
}

function setupPanel(config, set) {
  const m = config?.minutes ?? 45, th = config?.theme ?? 'random';
  return el('div', { class: 'card-tile stack' }, el('h3', {}, 'Giới hạn thời gian (chủ bàn)'),
    el('select', { class: 'input', onchange: (e) => set({ ...config, minutes: Number(e.target.value) }) },
      [[20, '20 phút'], [30, '30 phút'], [45, '45 phút'], [60, '60 phút'], [0, 'Không giới hạn']].map(([v, t]) => el('option', { value: v, selected: m === v }, t))),
    el('h3', {}, 'Nền bàn cờ'),
    el('select', { class: 'input', onchange: (e) => set({ ...config, theme: e.target.value }) },
      [['random', '🎲 Ngẫu nhiên mỗi ván'], ...THEME_IDS.map((id) => [id, THEMES[id].name])].map(([v, t]) => el('option', { value: v, selected: th === v }, t))));
}

const REASON = { 'doc-quyen': 'độc quyền', 'pha-san': 'các người chơi khác đã phá sản', 'het-gio': 'hết giờ – tổng tài sản cao nhất' };

const RULES = [
  ['Thắng', 'Người khác phá sản hết; hoặc có 3 nhóm màu trọn vẹn, trọn một cạnh bàn, hay cả 4 bãi biển; hoặc nhiều tài sản nhất khi hết giờ.'],
  ['Gieo xúc xắc', 'Ra đôi được gieo thêm, 3 lần đôi liên tiếp thì ra Đảo hoang. Đi qua Xuất phát nhận 300.000$; dừng đúng ô đó còn được xây thêm 1 cấp ở 1 ô của mình.'],
  ['Mua đất', 'Đất trống mua kèm luôn 1 tới 3 nhà (từ vòng 2 được 4 nhà). Bãi biển không xây nhà, càng nhiều bãi tiền thuê càng cao.'],
  ['Xây nhà', 'Dừng lại ở đất của mình thì được xây thêm. Đủ 4 nhà rồi dừng lại lần nữa thì xây được Khách sạn. Xây xong là hết lượt.'],
  ['Tiền thuê, mua lại', 'Đất càng đắt càng sinh lời. Có trọn nhóm màu thì tiền thuê nhóm đó ×2. Vào đất người khác phải trả tiền thuê, sau đó được mua lại với giá gấp đôi. Không mua lại được bãi biển, ô đang thế chấp và ô có Khách sạn.'],
  ['Ô tăng giá, Lễ hội', 'Ô có cổng tre gắn mũi tên ×2 là ô tăng giá, tiền thuê ×2. Lễ hội phí 50.000$: lần đầu ×2, sau đó mỗi lần có người tổ chức (ai, ở ô nào cũng tính) lại tăng thêm 1, tối đa ×10. Nhiều hệ số trên một ô thì cộng phần tăng thêm: trọn nhóm ×2 và Lễ hội ×2 thành ×3.'],
  ['Cơ hội', 'Quay ra 1 trong 22 thẻ: nhận hoặc trả tiền, đi tới ô khác, hay được chọn 1 ô để động đất (phá 1 nhà), cúp điện (3 lượt không thu tiền thuê), giải toả (ép bán cho ngân hàng), dán bùa hộ mệnh, nhường đất. Bãi biển không bị tấn công, Khách sạn chỉ bị cúp điện; ô có bùa 🧿 chặn được 1 lần.'],
  ['Đảo hoang', 'Ra bằng cách gieo đôi, trả 200.000$ hoặc dùng thẻ cứu hộ. Lần thứ 3 vẫn không ra đôi thì phải trả tiền rồi đi.'],
  ['Sân bay', 'Lượt sau trả 50.000$ để bay tới đất trống hoặc đất của mình, xong việc ở đó thì được gieo đi tiếp luôn. Không muốn bay thì gieo như thường.'],
  ['Thuế', 'Nộp 10% tổng giá trị đất và nhà đang có.'],
  ['Thiếu tiền', 'Thế chấp ô chưa có nhà (nhận 50% giá đất, chuộc lại 55%) hoặc bán cả ô lấy 100% giá trị. Vẫn không đủ thì phá sản.'],
];

runTable({
  rules: RULES,
  gameCode: 'P', minPlayers: 2, maxPlayers: 6,
  setup: { initial: { minutes: 45, theme: 'random' }, render: setupPanel },
  engine: { start, apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip: (s) => forceSkip(s), nextTimer, onTimer },
  renderTable,
  soundOf: (p, v) => (v.anim && v.anim.n !== p.anim?.n && v.anim.segs.some((g) => g.t === 'roll') ? 'dice' : JSON.stringify(p.log) === JSON.stringify(v.log) ? null : 'coin'),
  bot: botAction,
  resultOf: (v) => ({ reason: REASON[v.winReason] || '' }),
});
