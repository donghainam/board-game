// Hình lá bài và nhân vật BANG! (ảnh xuất sẵn trong hinh/, nguồn vẽ: lá bài ở ve/la.py, nhân vật ở ve/nhanvat.py) + ý nghĩa từng lá.
import { CHARS } from './engine.js';

export const CARD = {
  ban: ['Bang!', 'Bắn 1 người trong tầm. Họ phải đánh Missed! hoặc mất 1 máu. Mỗi lượt 1 lần.'],
  ne: ['Missed!', 'Chỉ đánh khi bị bắn / bắn loạt: tránh được 1 phát.'],
  bangbo: ['Beer', 'Trong lượt mình: hồi 1 máu. Sắp gục mà còn lá này thì tự dùng để sống, kể cả lượt người khác. Chỉ còn 2 người thì không có tác dụng.'],
  ruou: ['Saloon', 'Mọi người còn sống, cả bạn, hồi 1 máu.'],
  cuop: ['Panic!', 'Lấy 1 lá của người ở khoảng cách 1 (trên tay hoặc trang bị).'],
  pha: ['Cat Balou', 'Bỏ 1 lá của bất kỳ ai (trên tay hoặc trang bị).'],
  duel: ['Duel', 'Thách 1 người: hai bên lần lượt đánh Bang!, ai hết thì mất 1 máu.'],
  loat: ['Gatling', 'Mọi người khác phải đánh Missed! hoặc mất 1 máu.'],
  phuckich: ['Indians!', 'Mọi người khác phải đánh Bang! hoặc mất 1 máu.'],
  tiepte: ['Stagecoach', 'Bốc thêm 2 lá.'],
  tieptelon: ['Wells Fargo', 'Bốc thêm 3 lá.'],
  chophien: ['General Store', 'Lật số lá bằng số người còn sống; lần lượt từ bạn, mỗi người lấy 1 lá.'],
  dam: ['Punch', 'Đánh 1 người ở khoảng cách 1: họ phải đánh Missed! hoặc mất 1 máu. Không tính vào lượt Bang!'],
  lach: ['Dodge', 'Dùng như Missed!, rồi bốc thêm 1 lá.'],
  ruoumanh: ['Tequila', 'Bỏ kèm 1 lá trên tay: 1 người tự chọn (cả bạn) hồi 1 máu.'],
  bantia: ['Springfield', 'Bỏ kèm 1 lá trên tay: bắn 1 người ở bất kỳ khoảng cách nào (phải đánh Missed! hoặc mất 1 máu). Không tính vào lượt Bang!'],
  taydai: ['Rag Time', 'Bỏ kèm 1 lá trên tay: lấy 1 lá của bất kỳ ai (trên tay hoặc trang bị), không kể khoảng cách.'],
  ruounong: ['Whisky', 'Bỏ kèm 1 lá trên tay: bạn hồi 2 máu.'],
  audai: ['Brawl', 'Bỏ kèm 1 lá trên tay: mỗi người khác mất ngẫu nhiên 1 lá trên tay.'],
  sung2: ['Schofield', 'Trang bị: tầm bắn 2.'], sung3: ['Remington', 'Trang bị: tầm bắn 3.'],
  sung4: ['Rev. Carabine', 'Trang bị: tầm bắn 4.'], sung5: ['Winchester', 'Trang bị: tầm bắn 5.'],
  lienthanh: ['Volcanic', 'Trang bị: tầm 1, bắn không giới hạn mỗi lượt.'],
  ngua: ['Mustang', 'Trang bị: người khác nhìn bạn xa thêm 1.'],
  ongnhom: ['Scope', 'Trang bị: bạn nhìn người khác gần lại 1.'],
  thung: ['Barrel', 'Trang bị: bị bắn thì lật bài, ra ♥ là né được.'],
  tu: ['Jail', 'Đặt lên người khác (trừ Sheriff): đầu lượt lật ra ♥ mới thoát, không thì mất lượt.'],
  sunggiau: ['Derringer', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để bắn 1 người ở khoảng cách 1 và bốc 1 lá.'],
  binhnuoc: ['Canteen', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để hồi 1 máu (trong lượt mình).'],
  mu: ['Sombrero', 'Trang bị 1 lần, dùng được từ lượt sau: bị bắn thì bỏ đi để né 1 phát.'],
  xetho: ['Conestoga', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để lấy 1 lá của bất kỳ ai, không kể khoảng cách.'],
  dao: ['Knife', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để đánh 1 người ở khoảng cách 1 (phải đánh Missed! hoặc mất 1 máu). Không tính vào lượt Bang!'],
  kinhvien: ['Binocular', 'Trang bị: như Scope, bạn nhìn người khác gần lại 1 (cộng dồn với Scope).'],
  chonap: ['Hideout', 'Trang bị: như Mustang, người khác nhìn bạn xa thêm 1 (cộng dồn với Mustang).'],
  mucao: ['Ten Gallon Hat', 'Trang bị 1 lần, dùng được từ lượt sau: bị bắn thì bỏ đi để né 1 phát.'],
  tamthep: ['Iron Plate', 'Trang bị 1 lần, dùng được từ lượt sau: bị bắn thì bỏ đi để né 1 phát.'],
  bua: ['Bible', 'Trang bị 1 lần, dùng được từ lượt sau: bị bắn thì bỏ đi để né 1 phát, rồi bốc 1 lá.'],
  sungbo: ['Buffalo Rifle', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để bắn 1 người ở bất kỳ khoảng cách nào. Không tính vào lượt Bang!'],
  oquay: ['Pepperbox', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để bắn 1 người trong tầm súng. Không tính vào lượt Bang!'],
  daibac: ['Howitzer', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để bắn loạt, mọi người khác phải đánh Missed! hoặc mất 1 máu.'],
  vucong: ['Can Can', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để phá 1 lá của bất kỳ ai (trên tay hoặc trang bị).'],
  ngutram: ['Pony Express', 'Trang bị 1 lần, dùng được từ lượt sau: bỏ đi để bốc 3 lá.'],
  treo: ['Bounty', 'Đặt trước mặt 1 người khác: ai làm người đó mất máu thì được bốc 1 lá.'],
  daudoc: ['Rattlesnake', 'Đặt trước mặt 1 người khác: đầu lượt người đó lật bài, ra ♠ thì mất 1 máu (lá vẫn nằm đó).'],
  ghost: ['Ghost', 'Đặt lên 1 người đã gục: họ quay lại chơi với 0 máu, không mất cũng không hồi máu, cuối lượt phải bỏ hết bài. Lá này bị phá hoặc bị lấy thì họ lại ra khỏi ván.'],
  lemat: ['Lemat', 'Trang bị: tầm bắn 1. Trong lượt mình, lá nào trên tay cũng dùng được như Bang! (vẫn tính vào lượt Bang!).'],
  shotgun: ['Shotgun', 'Trang bị: tầm bắn 1. Ai mất máu vì bạn thì phải bỏ thêm 1 lá trên tay, họ tự chọn.'],
  lastcall: ['Last Call', 'Trong lượt mình: hồi 1 máu, kể cả khi chỉ còn 2 người.'],
  tomahawk: ['Tomahawk', 'Đánh 1 người trong khoảng cách 2: họ phải đánh Missed! hoặc mất 1 máu. Không tính vào lượt Bang!'],
  fanning: ['Fanning', 'Tính là lá Bang! của lượt: bắn 1 người trong tầm, rồi bắn thêm 1 người ở khoảng cách 1 tính từ người đó.'],
  bandidos: ['Bandidos', 'Mỗi người khác chọn: bỏ 2 lá trên tay (còn 1 lá thì bỏ 1) hoặc mất 1 máu.'],
  aim: ['Aim', 'Đánh kèm 1 lá Bang!: trúng thì mất 2 máu, vẫn chỉ cần 1 Missed! để né.'],
  poker: ['Poker', 'Mỗi người khác bỏ 1 lá tự chọn. Không ai bỏ lá A thì bạn lấy tối đa 2 lá trong số đó.'],
  backfire: ['Backfire', 'Chỉ đánh khi bị bắn: né như Missed!, rồi bắn trả người vừa bắn bạn.'],
  tornado: ['Tornado', 'Mọi người, cả bạn, bỏ 1 lá trên tay rồi bốc 2 lá.'],
  escape: ['Escape', 'Đánh khi bị nhắm bằng lá viền nâu không phải Bang! (Panic!, Cat Balou, Duel, Gatling, Indians!…): lá đó không có tác dụng với bạn.'],
  saved: ['Saved!', 'Ngoài lượt mình, khi người khác sắp mất máu vì bị đánh: cứu họ 1 máu.'],
  no: ['Dynamite', 'Đặt trước mặt: đầu lượt lật ra ♠ từ 2 đến 9 thì nổ mất 3 máu, không thì chuyền sang người kế.'],
};
export const EQUIP = new Set(['sung2', 'sung3', 'sung4', 'sung5', 'lienthanh', 'ngua', 'ongnhom', 'thung', 'tu', 'no', 'sunggiau', 'binhnuoc', 'mu', 'xetho', 'dao',
  'treo', 'daudoc', 'ghost', 'lemat', 'shotgun', 'kinhvien', 'chonap', 'mucao', 'tamthep', 'bua', 'sungbo', 'oquay', 'daibac', 'vucong', 'ngutram']);

const PIC_V = 4; // tăng khi xuất lại hình
// Bọc ảnh trong <svg> để giữ nguyên khung và cỡ trong cards.css. Chỉ nhận mã có trong CARD (dữ liệu từ máy khác).
const url = (file) => new URL(`./hinh/${file}.webp?v=${PIC_V}`, import.meta.url).href;
const pic = (file) => { const s = document.createElement('span'); s.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${file ? `<image href="${url(file)}" width="64" height="64"/>` : ''}</svg>`; return s.firstChild; };
// Tải trước từ phòng chờ: lá mới lên bàn là có hình ngay.
if (typeof Image !== 'undefined') for (const t in CARD) new Image().src = url(t);
export const art = (t) => pic(Object.hasOwn(CARD, t) && t);
export const charPic = (c) => pic(Object.hasOwn(CHARS, c) && `nv-${c}`);
