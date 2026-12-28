// Bàn chơi của các game đánh theo bộ: Tiến Lên miền Nam, miền Bắc, Sâm Lốc. Ghế, bộ trên bàn, chọn lá có gợi ý, nút Bỏ lượt / Bỏ chọn / Đánh là chung;
// mỗi game đưa vào luật và phần riêng của mình:
//   ranks, classify: của engine. rules: bảng Luật [[tên mục, nội dung], …].
//   error(v, cards, trick): lý do không đánh được cards (null = được), bằng đúng hàm của engine; trick: bộ trên bàn đã classify, null = được đi trước.
//     Dùng cho gợi ý chọn bài, dòng báo dưới tay bài và khoá nút Đánh.
//   seat(v, id, số lá): phần riêng ở ghế { sub: dòng chữ nhỏ, flag: biểu tượng, cls: lớp CSS }; thiếu mục nào thì mục đó như mặc định.
//   status(v, text, { me, who }): đổi dòng trạng thái.
//   asking(v, { who, send, pending }): cả bàn đang được hỏi trước khi đánh (báo Sâm) → { center, status, mine: đang hỏi mình, note, buttons }; không thì null.
import { el } from './lobby.js';
import { dealFx } from './deal.js'; // hiệu ứng chia bài
import { roundTable, sideLayout, fitTable, fanHand, logOverlay, seatFace } from './roundtable.js';
import { handOrder, dragAttrs, sortButton } from './handsort.js'; // kéo thả và nút Xếp bài trên tay
import { turnText } from './turntext.js'; // dòng trạng thái: đi trước hay đang chặn bộ gì
import { suggest, suggestRun } from './suggest.js'; // chạm lá đầu tiên thì tự rút cả bộ đánh được; còn 1 lá thì chạm lá khác số rút sảnh
import { cardMaker, rulesPanel } from './cardui.js';

export function comboTable({ ranks, rules, classify, error, seat: seatOf = () => ({}), status: statusOf = (v, text) => text, asking = () => null }) {
  const pc = cardMaker(ranks), name = (c) => ranks[c >> 2] + '♠♣♦♥'[c & 3];
  let selected = new Set(); // chạm lá để chọn (lá rút lên), bấm Đánh mới đánh

  function renderTable(v, { me, fresh, nameOf, avatarOf, online, send, pending, rerender, endPanel }) {
    selected = new Set(fresh ? [] : [...selected].filter((c) => v.me.hand.includes(c)));
    const myTurn = v.turn === me;
    const who = (id) => (id === me ? 'Bạn' : nameOf(id));
    const count = Object.fromEntries(v.others.map((o) => [o.id, o.count]));
    count[me] = v.me.hand.length;
    dealFx({ order: v.order, me, counts: count, logs: v.logs });

    const trick = v.trick && classify(v.trick.cards);
    const err = (cards) => error(v, cards, trick);
    const ask = asking(v, { who, send, pending });
    const look = (id) => ({ sub: v.passed.includes(id) ? 'bỏ lượt' : '', cls: v.turn === id ? 'turn' : '', ...seatOf(v, id, count[id]) });

    const seat = (id) => {
      const { flag, sub } = look(id);
      return [
        seatFace(avatarOf(id), v.order.indexOf(id), el('span', { class: 'rt-cnt', role: 'img', 'aria-label': `${count[id]} lá` }, `🂠${count[id]}`), flag ? el('span', { class: 'rt-flag' }, flag) : null),
        el('div', { class: 'rt-nm' }, el('span', { class: 'dot' + (online(id) ? ' on' : '') }), ' ', who(id)),
        el('div', { class: 'rt-sub' }, sub),
      ];
    };
    const center = v.trick
      ? [el('div', { class: 'cards' }, v.trick.cards.map((c) => pc(c, { tabindex: -1 }))), el('div', { class: 'msg' }, `${who(v.trick.by)} vừa đánh`)]
      : [el('div', { class: 'msg' }, ask ? ask.center : `Vòng mới · ${myTurn ? 'bạn' : nameOf(v.turn)} được đi trước`)];

    let text = ask ? ask.status : myTurn ? turnText(v.trick, trick?.type, name) : `Đang chờ ${nameOf(v.turn)}…`;
    if (myTurn && v.mustInclude != null) text += ` (phải có lá ${name(v.mustInclude)})`;
    if (v.passed.includes(me)) text = 'Bạn đã bỏ lượt vòng này';
    const status = el('div', { class: 'status' + (myTurn || ask?.mine ? ' me' : ''), role: 'status' }, statusOf(v, text, { me, who }));

    const hand = fanHand(handOrder(v.me.hand, fresh).map((c) => pc(c, { ...dragAttrs(c, rerender),
      class: 'pc' + ((c & 3) >= 2 ? ' red' : '') + (selected.has(c) ? ' sel' : ''),
      'aria-pressed': selected.has(c) ? 'true' : 'false',
      onclick: () => {
        const run = selected.size === 1 && !selected.has(c) && suggestRun(v.me.hand, [...selected][0], c, err, classify);
        if (!selected.size) suggest(v.me.hand, c, v.trick?.cards || null, err, classify).forEach((x) => selected.add(x));
        else if (run) run.forEach((x) => selected.add(x));
        else selected.has(c) ? selected.delete(c) : selected.add(c);
        rerender();
      },
    })), 46);

    const bad = selected.size ? err([...selected]) : null, note = ask?.note || bad;
    const info = note ? el('small', { class: 'muted', style: 'text-align:center' }, note) : null;
    const actions = el('div', { class: 'actions' }, ask?.buttons || [
      el('button', { class: 'btn', disabled: !myTurn || !v.trick || pending, onclick: () => send({ type: 'pass' }) }, 'Bỏ lượt'),
      el('button', { class: 'btn', disabled: !selected.size, onclick: () => { selected.clear(); rerender(); } }, 'Bỏ chọn'),
      el('button', { class: 'btn btn-primary', disabled: !myTurn || !selected.size || !!bad || pending,
        onclick: () => { const cards = [...selected]; selected.clear(); send({ type: 'play', cards }); } }, 'Đánh')]);

    const table = roundTable({ order: v.order, me, seat, seatAttrs: (id) => ({ cls: look(id).cls }), center });
    const sort = el('div', { class: 'row', style: 'justify-content:center;flex-wrap:nowrap' }, status, sortButton(v.me.hand, rerender, { classify }));
    return [sideLayout({ left: rulesPanel(rules), main: [fitTable({ table, over: [logOverlay(v.logs, v.order, who, rerender)], ctrl: endPanel ? [endPanel] : [sort, hand, info, actions] })] })];
  }

  return { pc, renderTable };
}
