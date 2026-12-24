import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { validate, start, apply, viewFor, forceSkip, nextTimer, onTimer, CHARS, ONESHOT, DODGE_EQ, defaultRoles, MAX_PLAYERS } from './engine.js';
import { botAction } from './bot.js';
import { art, charPic, CARD, EQUIP } from './art.js?v=10';
import { roundTable, sideLayout, seatFace } from '../shared/roundtable.js?v=2'; // ?v: body dạng hàm cần bản mới, không lấy bản cũ trong cache

const ROLE = { cst: ['⭐', 'Sheriff'], pho: ['🎖️', 'Deputy'], cuop: ['🦹', 'Outlaw'], phanboi: ['🐍', 'Renegade'] };
const GOAL = {
  cst: 'Diệt hết Outlaw và Renegade.', pho: 'Bảo vệ Sheriff, diệt Outlaw và Renegade.',
  cuop: 'Hạ gục Sheriff.', phanboi: 'Là người cuối cùng còn sống.',
};
const SUIT = ['♥', '♦', '♣', '♠'];
const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const face = (c) => `${RANK[c.r] ?? ''}${SUIT[c.s] ?? ''}`; // vd "7♠"
const TARGETED = ['ban', 'cuop', 'pha', 'duel', 'tu', 'treo', 'daudoc', 'dam', 'ruoumanh', 'sunggiau', 'dao', 'xetho', 'bantia', 'taydai', 'sungbo', 'oquay', 'vucong', 'fanning', 'tomahawk', 'ghost'];
const HURTS = ['ban', 'dam', 'bantia', 'tomahawk', 'fanning', 'sunggiau', 'dao', 'sungbo', 'oquay']; // lá chỉ để làm mất máu: vô ích với hồn ma
const isGhost = (p) => p.eq.some((c) => c.t === 'ghost');
const PICK_CARD = ['cuop', 'pha', 'xetho', 'taydai', 'vucong']; // chọn người rồi chọn lá của họ
const NEEDS_EXTRA = ['ruoumanh', 'audai', 'bantia', 'taydai', 'ruounong']; // phải bỏ kèm 1 lá trên tay

let sel = null;       // id lá đang chọn (trên tay, hoặc trang bị dùng 1 lần)
let extra = null;     // lá bỏ kèm cho Tequila / Brawl
let target = null;    // người đang chọn cho Panic!/Cat Balou
let showRole = false;
let roleMin = false;   // ô vai trên bàn đang thu gọn
let logOpen = false;   // nhật ký đang xổ xuống
let picks = new Set(); // lá chọn để bỏ khi thừa bài
let healMode = false;  // Sid Ketchum đang chọn 2 lá để hồi máu
let asBang = false;    // LeMat: lá đang chọn sẽ đánh như Bang!
let aimOn = false;     // đánh Bang! kèm Aim
let fan1 = null;       // Fanning: mục tiêu đầu, đang chờ chọn người thứ hai
let holyMode = false;  // Doc Holyday đang chọn 2 lá để bắn
let swapMode = false;  // Flint Westwood: đang chọn người để đổi lá đang chọn
const charName = (c) => CHARS[c]?.name || '';
const charsOf = (p) => (p.chars?.length ? p.chars : p.char ? [p.char] : []); // Greygory Deck có 3 chức năng
const charsLabel = (p) => charsOf(p).map(charName).join(' + ');
let lastRound = null; // đổi ván thì che thẻ vai lại

// Khung nghĩa lá ở đáy màn hình. hideAfter: tự ẩn sau bấy nhiêu ms (null = giữ tới khi gọi hideTipSoon).
let tip = null, tipTimer = null;
function showTip(t, hideAfter = null) {
  clearTimeout(tipTimer); tip?.remove();
  // chạm vào khung là tắt: lỡ kẹt (vd nhả tay ở chỗ khác) vẫn đóng được
  tip = el('div', { class: 'ac-tip', role: 'status', onclick: () => { clearTimeout(tipTimer); tip?.remove(); tip = null; } }, art(t), el('div', {}, el('b', {}, CARD[t]?.[0] || '?'), el('small', {}, CARD[t]?.[1] || '')));
  document.body.append(tip);
  if (hideAfter) tipTimer = setTimeout(() => { tip?.remove(); tip = null; }, hideAfter);
}
const hideTipSoon = () => { clearTimeout(tipTimer); tipTimer = setTimeout(() => { tip?.remove(); tip = null; }, 900); };

// Chạm giữ ~0,45 giây: hiện nghĩa lá; nhả tay thì ẩn, và cú bấm đi kèm không tính.
// Nhả tay nghe trên cả window: bàn vẽ lại lúc đang giữ (bot đánh, bị bắn) thì lá cũ bị thay, pointerup không còn tới lá
// → trước đây khung nghĩa lá kẹt mãi ở đáy màn hình, che chỗ bấm (lỗi ANam gặp).
function holdToExplain(t) {
  let timer = null, shown = false;
  const stop = () => {
    clearTimeout(timer);
    ['pointerup', 'pointercancel'].forEach((ev) => window.removeEventListener(ev, stop));
    if (shown) hideTipSoon();
  };
  return {
    shown: () => shown,
    onpointerdown: () => {
      shown = false;
      timer = setTimeout(() => { shown = true; showTip(t); }, 450);
      ['pointerup', 'pointercancel'].forEach((ev) => window.addEventListener(ev, stop));
    },
    onpointerleave: stop,
    oncontextmenu: (e) => e.preventDefault(),
  };
}

// Trang bị trước mặt mỗi người (hình nhỏ dưới ghế): chạm giữ để xem nghĩa;
// chạm nhanh cũng xem được, trừ khi ghế đang chọn làm mục tiêu (khi đó chạm = chọn người).
function eqIcon(c, seatPickable) {
  const { shown, ...hold } = holdToExplain(c.t);
  return el('span', {
    class: 'rt-eq', role: 'button', tabindex: 0, title: `${CARD[c.t]?.[0]}: ${CARD[c.t]?.[1]}`, 'aria-label': CARD[c.t]?.[0], ...hold,
    onclick: (e) => {
      if (shown()) { e.stopPropagation(); e.preventDefault(); return; }
      if (!seatPickable) { e.stopPropagation(); showTip(c.t, 2200); }
    },
  }, art(c.t));
}

// Lá bài có minh hoạ: c = {t, s}; attrs: {sel, disabled, onclick, style, big}
const acard = (c, attrs = {}) => {
  const { shown, ...hold } = holdToExplain(c.t);
  const live = attrs.onclick && !attrs.disabled; // lá bị khoá dùng div (nút disabled không nhận chạm giữ)
  return el(live ? 'button' : 'div', {
    class: 'ac' + (EQUIP.has(c.t) ? ' eq' : '') + (attrs.big ? ' big' : '') + (attrs.sel ? ' sel' : ''), style: attrs.style,
    onclick: live ? (e) => { if (!shown()) attrs.onclick(e); } : undefined, ...hold,
    title: CARD[c.t]?.[1], 'aria-label': CARD[c.t]?.[0],
  }, el('span', { class: 'su' + (c.s <= 1 ? ' r' : '') }, face(c)), art(c.t), el('span', { class: 't' }, CARD[c.t]?.[0] || '?'));
};
let wasMine = false; // để rung máy đúng lúc vừa tới lượt mình

function renderTable(v, { me, nameOf, avatarOf, online, send, pending, rerender, endPanel }) {
  if (v.winner) { sel = extra = target = null; healMode = swapMode = holyMode = false; }
  if (sel === null) { asBang = aimOn = false; fan1 = null; } // hết ván: bỏ mọi lựa chọn dở dang
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  // shortcut: nhận biết ván mới qua vai của mình + ghế Sheriff (ngẫu nhiên mỗi ván); trùng cả hai thì thẻ vai giữ nguyên trạng thái
  const round = v.me.role + v.players.findIndex((p) => p.role === 'cst');
  if (round !== lastRound) { lastRound = round; showRole = false; }
  const actor = v.turn === me;
  const myTurn = v.turnPlayer === me && v.phase !== 'react' && v.phase !== 'store';
  const hand = v.me.hand;
  const myEq = v.players.find((p) => p.id === me)?.eq || [];
  const card = hand.find((c) => c.id === sel) || myEq.find((c) => c.id === sel && ONESHOT.includes(c.t));
  const kind = card && !hand.includes(card) ? 'use' : 'play'; // trang bị 1 lần thì gửi 'use'
  if (!card) { sel = null; target = null; }
  const needsExtra = !!card && !asBang && NEEDS_EXTRA.includes(card.t);
  if (!needsExtra || !hand.some((c) => c.id === extra)) extra = null;
  if (v.phase !== 'play' || v.turnPlayer !== me || v.holyUsed) holyMode = false;
  const multi = v.phase === 'react' && actor && ['bandidos', 'pokerpick'].includes(v.pending?.kind); // đang chọn nhiều lá trong khung nổi
  if (v.phase !== 'discard' && !healMode && !holyMode && !multi) picks.clear();
  const mine = (ch) => charsOf(v.me).includes(ch);
  if (!v.lemat || v.phase !== 'play') asBang = false;
  const asType = (c) => (asBang || (c.t === 'ne' && mine('haisung')) ? 'ban' : c.t); // Calamity Janet: Missed! dùng như Bang!
  const swapping = swapMode && !!card && kind === 'play' && myTurn && v.phase === 'play' && mine('taybuon') && !v.swapUsed;
  if (!swapping) swapMode = false;
  const P = Object.fromEntries(v.players.map((p) => [p.id, p]));
  const r = v.me.role;

  // Thẻ vai (che mặc định, trừ Sheriff vốn công khai)
  const roleCard = el('div', { class: 'card-tile rolebar' },
    showRole || r === 'cst'
      ? [el('b', {}, `${ROLE[r][0]} ${ROLE[r][1]}`), el('small', { class: 'muted' }, GOAL[r])]
      : el('div', { class: 'muted' }, 'Vai của bạn đang được che.'),
    r === 'cst' ? null : el('button', { class: 'btn btn-small', onclick: () => { showRole = !showRole; rerender(); } }, showRole ? '🙈 Che vai' : '👁 Xem vai'),
    charsOf(v.me).map((c) => el('small', {}, charPic(c), ` ${charName(c)} – ${CHARS[c]?.text || ''}`)));

  // Hai bảng bên: ý nghĩa lá bài / nhân vật trong ván
  const left = { icon: '📖', title: 'Lá bài', body: () => Object.entries(CARD).map(([t, [n, d]]) => el('div', { class: 'gl' + (EQUIP.has(t) ? ' eq' : '') }, art(t), el('div', {}, el('b', {}, n), el('small', {}, d)))) };
  const right = {
    icon: '🎭', title: 'Nhân vật',
    body: () => (v.phase === 'pick'
      ? [el('p', { class: 'muted' }, 'Chức năng của mọi người sẽ hiện khi cả bàn chọn xong.')]
      : v.players.map((p) => el('div', { class: 'chr' }, el('span', { class: 'pics' }, charsOf(p).map(charPic)), el('b', {}, `${who(p.id)}: ${charsLabel(p)}`),
        charsOf(p).map((c) => el('small', {}, (charsOf(p).length > 1 ? `${charName(c)}: ` : '') + (CHARS[c]?.text || '')))))),
  };

  if (v.phase === 'pick') {
    const main = [roleCard];
    if (v.me.offer) {
      main.push(el('h3', {}, '🎭 Chọn 1 trong 2 chức năng (công khai khi cả bàn chọn xong):'),
        ...v.me.offer.map((c) => el('div', { class: 'card-tile stack', style: 'gap:6px' },
          el('div', { class: 'offer' }, charPic(c), el('div', {}, el('b', {}, CHARS[c].name), el('div', { class: 'hp' }, '❤️'.repeat(CHARS[c].hp)), el('div', {}, CHARS[c].text))),
          el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'pick', char: c }) }, 'Chọn chức năng này'))));
    } else main.push(el('div', { class: 'status' }, `✓ Bạn đã chọn ${charsLabel(v.me)}. Đang chờ: ${v.waitingOn.map(who).join(', ')}`));
    return [sideLayout({ left, right, main: [el('div', { class: 'lz stack', style: 'overflow:auto;padding-bottom:48px' }, main)] })]; // .lz: khít màn hình như lúc chơi, bảng hai bên tự cuộn; chừa đáy cho 2 nút nổi khi xoay ngang
  }

  // ----- Ghế quanh bàn -----
  // Trang bị 1 lần: lúc đặt từ tay ra trước mặt thì không chọn người, lúc dùng mới chọn.
  const aimed = !!card && TARGETED.includes(asType(card)) && (kind === 'use' || !ONESHOT.includes(card.t));
  const needs = aimed && myTurn && (!needsExtra || extra != null);
  const inRange = (p) => {
    if (!card || p.dist == null) return true;
    if (asType(card) === 'ban' || card.t === 'fanning') return p.dist <= v.me.range;
    if (card.t === 'ruoumanh') return p.hp < p.max && !isGhost(p);
    if (card.t === 'tomahawk') return p.dist <= 2;
    if (card.t === 'oquay') return p.dist <= v.me.range;
    if (card.t === 'dam' || card.t === 'sunggiau' || card.t === 'dao') return p.dist <= 1;
    if (card.t === 'cuop') return p.dist <= 1;
    if (card.t === 'tu') return p.role !== 'cst';
    return true;
  };
  const hits = (c, p) => !(c.s === 1 && p.chars?.includes('apache')); // Apache Kid không bị lá ♦ ảnh hưởng (Duel không tính)
  const holyCards = hand.filter((c) => picks.has(c.id));
  const shooting = holyMode && holyCards.length === 2;
  const canPick = (p) => (shooting ? p.alive && p.id !== me && p.dist <= v.me.range && holyCards.some((c) => hits(c, p)) : swapping ? p.alive && p.id !== me && p.handCount > 0 : card?.t === 'ghost' && !asBang ? needs && !p.alive
    : fan1 ? v.fan?.[fan1]?.includes(p.id) : needs && p.alive && !(HURTS.includes(asType(card)) && isGhost(p)) && (p.id !== me || card.t === 'ruoumanh') && inRange(p) && (p.id === me || asType(card) === 'duel' || hits(card, p)));
  const targeting = needs || swapping || shooting;
  // Huy hiệu vai chỉ hiện khi vai đã công khai (hoặc mình đang mở xem vai); người gục hiện 💀.
  const roleIcon = (p) => (p.role && (p.id !== me || showRole || p.role === 'cst' || !p.alive || v.winner) ? ROLE[p.role][0] : (p.alive ? '' : '💀'));
  const seat = (id) => {
    const p = P[id];
    return [
      seatFace(avatarOf?.(id), v.players.indexOf(p), roleIcon(p) ? el('span', { class: 'rt-role' }, roleIcon(p)) : null, el('span', { class: 'rt-cnt' }, `🂠${p.handCount}`)),
      el('div', { class: 'rt-nm' }, el('span', { class: 'dot' + (online(id) ? ' on' : '') }), ' ', who(id)),
      el('div', { style: 'font-size:11px;letter-spacing:-1px' }, p.alive && isGhost(p) ? '👻 Hồn ma' : p.alive ? '❤️'.repeat(p.hp) + '🤍'.repeat(Math.max(0, p.max - p.hp)) : 'Đã gục'),
      p.char ? el('div', { class: 'rt-sub' }, `🎭 ${charsLabel(p)}`, p.dist ? ` · cách ${p.dist}` : '') : null,
      // trang bị hiện bằng hình nhỏ (xem nghĩa ở bảng Lá bài) để ghế không cao quá đè lên phần dưới
      p.eq.length ? el('div', {}, p.eq.map((c) => eqIcon(c, canPick(p)))) : null,
    ];
  };
  const seatAttrs = (id) => {
    const p = P[id];
    const pickable = canPick(p);
    return {
      cls: [id === v.turnPlayer ? 'turn' : '', !p.alive ? 'dead' : '', pickable ? 'pick' : '', targeting && !pickable && id !== me ? 'far' : ''].join(' '),
      onclick: pickable && !pending ? () => {
        if (shooting) { const cards = [...picks]; holyMode = false; picks.clear(); send({ type: 'holyday', cards, target: id }); return; }
        if (swapping) { const cid = sel; sel = null; swapMode = false; send({ type: 'swap', card: cid, target: id }); return; }
        if (PICK_CARD.includes(asType(card))) { target = id; rerender(); return; }
        if (card.t === 'fanning' && !asBang) {
          if (!fan1 && v.fan[id].length) { fan1 = id; rerender(); return; }
          const cid = sel, first = fan1 || id; sel = fan1 = null;
          send({ type: 'play', card: cid, target: first, ...(first !== id ? { target2: id } : {}) });
          return;
        }
        const cid = sel, ex = extra; sel = extra = null;
        const aim = aimOn && asType(card) === 'ban' && hand.find((c) => c.t === 'aim' && c.id !== cid);
        send({ type: kind, card: cid, target: id, ...(ex != null ? { extra: ex } : {}), ...(asBang ? { as: 'ban' } : {}), ...(aim ? { aim: aim.id } : {}) });
      } : undefined,
      label: who(id),
    };
  };

  // ----- Giữa bàn: chồng bài + lá vừa đánh + mô tả -----
  const pd = v.pending;
  const lp = v.lastPlay;
  let msg;
  if (v.phase === 'react' && pd) msg = {
    save: `${who(pd.from)} sắp mất máu!`, grab: `${who(pd.from)} định ${pd.mode === 'cuop' ? 'lấy' : 'phá'} 1 lá của ${who(pd.victim)}`, brawl: `Brawl: ${who(pd.from)} chọn lá của ${who(pd.victim)}`,
    bandidos: `Bandidos: ${who(pd.responder)} bỏ 2 lá hoặc mất 1 máu`, poker: `Poker: ${who(pd.responder)} chọn 1 lá để bỏ`, pokerpick: `Poker: ${who(pd.from)} được lấy tối đa 2 lá`,
    tornado: `Tornado: ${who(pd.responder)} bỏ 1 lá rồi bốc 2`, shotgun: `Shotgun: ${who(pd.responder)} phải bỏ 1 lá`,
    ban: `${who(pd.from)} ${pd.how || 'bắn'} ${who(pd.responder)}!${pd.dmg > 1 ? ' (Aim: 2 máu)' : ''}`, loat: `${who(pd.from)} bắn loạt cả làng!`, phuckich: `${who(pd.from)} phục kích cả làng!`, duel: `Duel: ${who(pd.a)} vs ${who(pd.b)}` }[pd.kind];
  else if (lp) msg = `${who(lp.by)} đánh ${CARD[lp.card.t]?.[0]}${lp.target ? ' → ' + who(lp.target) : ''}`;
  const center = [
    el('div', { class: 'row', style: 'gap:10px;justify-content:center;align-items:flex-end' },
      el('div', { class: 'ac back', title: `Chồng bài: ${v.deckCount} lá` }),
      lp ? acard(lp.card, { big: true }) : null),
    msg ? el('div', { class: 'msg' }, msg) : null,
    // Đang phản ứng mà lá giữa bàn là lá đáp trả: nói rõ ai vừa đánh và tới lượt ai.
    v.phase === 'react' && pd && lp && lp.by !== pd.from
      ? el('div', { class: 'msg', style: 'background:#e8590ccc' }, `↩ ${who(lp.by)} vừa đánh ${CARD[lp.card.t]?.[0]} · tới lượt ${who(pd.responder)}${pd.kind === 'duel' ? ' đánh Bang!' : ''}`)
      : null,
    v.lastFlip ? el('div', { class: 'msg' }, v.lastFlip.alt
      ? `🃏 ${who(v.lastFlip.by)} (Lucky Duke) lật 2 lá (${v.lastFlip.why}): ${face(v.lastFlip.card)}, ${face(v.lastFlip.alt)} → chọn ${face(v.lastFlip.card)}`
      : `🃏 ${who(v.lastFlip.by)} lật (${v.lastFlip.why}): ${CARD[v.lastFlip.card.t]?.[0]} ${face(v.lastFlip.card)}`) : null,
  ];
  const arrow = lp?.target ? { from: lp.by, to: lp.target } : null; // luôn theo lá vừa đánh (kể cả lá đáp trả)
  const table = roundTable({ order: v.players.map((p) => p.id), me, seat, seatAttrs, center, arrow });
  const main = [];
  const pops = []; // khung hành động (phản ứng, General Store, Kit Carlson…) hiện nổi trên bàn, không làm bàn co lại
  // Ô vai nổi mờ ở góc phải bàn (thu gọn được) + nhật ký xổ xuống ở góc trái: vẫn nhìn thấy bàn bên dưới
  const roleBox = roleMin
    ? el('button', { class: 'ov ov-r ov-btn', onclick: () => { roleMin = false; rerender(); } }, '🎭 Vai ▾')
    : el('div', { class: 'ov ov-r' },
      el('button', { class: 'ov-x', 'aria-label': 'Thu gọn', onclick: () => { roleMin = true; rerender(); } }, '–'),
      [...roleCard.childNodes]);
  const lines = v.log.map((t) => v.players.reduce((x, p) => x.split(p.id).join(who(p.id)), t));
  const logBox = el('div', { class: 'ov ov-l' + (logOpen ? ' open' : '') },
    el('button', { class: 'ov-btn', onclick: () => { logOpen = !logOpen; rerender(); } }, `📜 Nhật ký ${logOpen ? '▴' : '▾'}`),
    logOpen ? el('ul', {}, lines.length ? lines.map((t) => el('li', {}, t)) : el('li', { class: 'muted' }, 'Chưa có gì.')) : null);

  // Chọn lá của mục tiêu cho Panic!/Cat Balou
  if (card && target && PICK_CARD.includes(asType(card))) {
    const tp = P[target];
    pops.push(el('div', { class: 'card-tile stack' }, el('b', {}, `${CARD[card.t][0]} lá nào của ${who(target)}?`),
      el('div', { class: 'actions' },
        tp.handCount ? el('button', { class: 'btn', disabled: pending, onclick: () => { const id = sel; sel = target = null; const ex = extra; extra = null; send({ type: kind, card: id, target: tp.id, which: 'hand', ...(ex != null ? { extra: ex } : {}) }); } }, 'Lá ngẫu nhiên trên tay') : null,
        tp.eq.map((c) => el('button', { class: 'btn', disabled: pending, onclick: () => { const id = sel; sel = target = null; const ex = extra; extra = null; send({ type: kind, card: id, target: tp.id, which: c.id, ...(ex != null ? { extra: ex } : {}) }); } }, CARD[c.t][0])),
        el('button', { class: 'btn', onclick: () => { target = null; rerender(); } }, 'Huỷ'))));
  }

  // General Store: lá lật giữa bàn, ai tới lượt thì chạm 1 lá để lấy
  if (v.store) {
    const myPick = v.store.turn === me;
    pops.push(el('div', { class: 'card-tile stack', style: 'align-items:center' },
      el('b', {}, myPick ? '🏪 General Store: chạm 1 lá để lấy' : `🏪 General Store: đang chờ ${who(v.store.turn)} chọn`),
      el('div', { class: 'row', style: 'gap:6px;justify-content:center;flex-wrap:wrap' },
        myPick ? v.store.cards.map((c) => acard(c, { disabled: pending, onclick: () => send({ type: 'store', card: c.id }) }))
          : Array.from({ length: v.store.count }, () => el('div', { class: 'ac back', 'aria-label': 'Lá úp' })))));
  }

  // Kit Carlson: 3 lá trên cùng (chỉ mình thấy), chạm 1 lá để trả về đầu chồng bài, 2 lá còn lại vào tay
  if (v.scout) {
    pops.push(el('div', { class: 'card-tile stack', style: 'align-items:center' },
      el('b', {}, v.scout.length >= 3 ? '🕵️ Kit Carlson: chạm 1 lá để trả về đầu chồng bài (2 lá còn lại vào tay)' : '🕵️ Kit Carlson: lấy các lá này'),
      el('div', { class: 'row', style: 'gap:6px;justify-content:center;flex-wrap:wrap' },
        v.scout.map((c) => acard(c, v.scout.length >= 3 ? { disabled: pending, onclick: () => send({ type: 'scout', back: c.id }) } : {}))),
      v.scout.length < 3 ? el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'scout' }) }, 'Lấy') : null));
  }

  // Lemonade Jim: người khác vừa hồi máu → chạm 1 lá để bỏ và hồi theo
  if (v.docOffer) {
    pops.push(el('div', { class: 'card-tile stack', style: 'border-color:var(--ok)' },
      el('b', {}, '🩺 Lemonade Jim: có người vừa hồi máu. Chạm 1 lá để bỏ và hồi 1 máu theo (3 giây).'),
      el('div', { class: 'fan', style: `--n:${hand.length}` }, hand.map((c) => acard(c, { disabled: pending, onclick: () => send({ type: 'doc', card: c.id }) }))),
      el('button', { class: 'btn btn-small', disabled: pending, onclick: () => send({ type: 'doc', card: null }) }, 'Bỏ qua')));
  }

  if (v.phase === 'copy' && myTurn) {
    pops.push(el('div', { class: 'card-tile stack' }, el('b', {}, '🪞 Vera Custer: mượn khả năng của ai tới lượt sau?'),
      v.players.filter((p) => p.alive && p.id !== me).map((p) => el('button', { class: 'btn', disabled: pending, title: charsOf(p).map((c) => CHARS[c]?.text).join(' '), onclick: () => send({ type: 'copy', target: p.id }) }, `${charsLabel(p)} (${who(p.id)})`))));
  }

  if (v.phase === 'pat' && myTurn) {
    pops.push(el('div', { class: 'card-tile stack' }, el('b', {}, '🎯 Pat Brennan: lấy 1 trang bị trên bàn thay cho bốc 2 lá?'),
      el('div', { class: 'actions' },
        v.players.filter((p) => p.alive).flatMap((p) => p.eq.map((c) => el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'pat', target: p.id, card: c.id }) }, `${CARD[c.t][0]} (${who(p.id)})`))),
        el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'pat', target: null }) }, 'Bốc bình thường'))));
  }

  if (v.phase === 'dig' && myTurn) {
    pops.push(el('div', { class: 'card-tile stack', style: 'align-items:center' }, el('b', {}, '🧤 Pedro Ramirez: lấy lá này từ chồng bỏ thay cho lá đầu tiên?'),
      acard(v.dig),
      el('div', { class: 'actions' },
        el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'dig', take: true }) }, `Lấy ${CARD[v.dig.t][0]}`),
        el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'dig', take: false }) }, 'Bốc bình thường'))));
  }

  if (v.phase === 'steal' && myTurn) {
    pops.push(el('div', { class: 'card-tile stack' }, el('b', {}, '🤏 Jesse Jones: rút lá đầu tiên từ tay ai?'),
      el('div', { class: 'actions' },
        v.players.filter((p) => p.alive && p.id !== me && p.handCount).map((p) => el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'steal', target: p.id }) }, `${who(p.id)} (${p.handCount} lá)`)),
        el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'steal', target: null }) }, 'Bốc bình thường'))));
  }

  // Các lá phải hỏi chọn bài (Poker, Tornado, Shotgun, Bandidos, Brawl, Escape, Saved!)
  if (v.phase === 'react' && pd && actor && !pd.need && pd.kind !== 'duel') {
    const answer = (more = {}) => { picks.clear(); send({ type: 'respond', ...more }); };
    const btn = (text, onclick, primary = false, disabled = false) => el('button', { class: 'btn' + (primary ? ' btn-primary' : ''), disabled: disabled || pending, onclick }, text);
    const fan = (cards, onclick) => el('div', { class: 'fan', style: `--n:${cards.length}` }, cards.map((c) => acard(c, { sel: picks.has(c.id), disabled: pending, onclick: () => onclick(c) })));
    const toggle = (c) => { picks.has(c.id) ? picks.delete(c.id) : picks.add(c.id); rerender(); };
    const escape = pd.escape && hand.find((c) => c.t === 'escape');
    const need = Math.min(2, hand.length), vp = P[pd.victim];
    const body = {
      save: () => [el('div', { class: 'actions' }, btn('🛟 Đánh Saved!', () => answer({ card: hand.find((c) => c.t === 'saved').id }), true), btn('Không cứu', () => answer()))],
      grab: () => [el('div', { class: 'actions' }, btn('Chịu mất lá', () => answer()))],
      brawl: () => [el('div', { class: 'actions' }, vp.handCount ? btn(`🂠 Bài trên tay (${vp.handCount})`, () => answer({ which: 'hand' })) : null, vp.eq.map((c) => btn(CARD[c.t][0], () => answer({ which: c.id }))))],
      bandidos: () => [need ? fan(hand, toggle) : null, el('div', { class: 'actions' },
        need ? btn(`Bỏ ${picks.size}/${need} lá`, () => answer({ cards: [...picks] }), true, picks.size !== need) : null, btn('Chịu mất 1 máu', () => answer()))],
      pokerpick: () => [fan(pd.pot, toggle), el('div', { class: 'actions' }, btn(picks.size ? `Lấy ${picks.size} lá` : 'Không lấy lá nào', () => answer({ cards: [...picks] }), true, picks.size > 2))],
    }[pd.kind] || (() => [el('div', {}, 'Chạm 1 lá để bỏ.'), fan(hand, (c) => answer({ cards: [c.id] }))]);
    pops.push(el('div', { class: 'card-tile stack', style: 'border-color:var(--danger)' }, el('b', {}, `⚠️ ${msg}`), body(),
      escape ? btn('🚪 Đánh Escape', () => answer({ card: escape.id })) : null));
  }

  // Khung phản ứng
  if (v.phase === 'react' && pd && actor && (pd.need || pd.kind === 'duel')) {
    const need = pd.kind === 'duel' ? 'ban' : pd.need;
    const noNe = need === 'ne' && mine('khonglo'); // Big Spencer không dùng được lá Missed!
    const swap = mine('haisung') && !mine('khonglo') ? { ne: 'ban', ban: 'ne' }[need] : null;
    const resp = noNe ? null : hand.find((c) => c.t === need) || (need === 'ne' ? hand.find((c) => c.t === 'lach') : null) || hand.find((c) => c.t === swap);
    const anyCard = hand.length > 0 && ((need === 'ne' && !noNe && mine('elena')) || (need === 'ban' && v.lemat)); // Elena Fuente (thay Missed!), LeMat (thay Bang!): chạm lá nào thì dùng lá đó
    const backfire = need === 'ne' && !noNe && hand.find((c) => c.t === 'backfire'), escape = pd.escape && hand.find((c) => c.t === 'escape');
    const hat = need === 'ne' && !v.eqOff ? myEq.find((c) => DODGE_EQ.includes(c.t) && !v.fresh.includes(c.id)) : null; // trang bị né 1 phát (Sombrero, Iron Plate, Bible…)
    pops.push(el('div', { class: 'card-tile stack', style: 'border-color:var(--danger)' }, el('b', {}, `⚠️ ${msg}`),
      noNe ? el('div', { class: 'muted' }, 'Big Spencer không dùng được lá Missed!') : null,
      need === 'ne' && v.eqOff && myEq.length ? el('div', { class: 'muted' }, 'Lượt của Belle Star: trang bị của bạn không có tác dụng.') : null,
      anyCard ? el('div', {}, `${need === 'ne' ? 'Elena Fuente' : 'Lemat'}: chạm 1 lá bất kỳ để thay ${CARD[need][0]}`) : null,
      anyCard ? el('div', { class: 'fan', style: `--n:${hand.length}` }, hand.map((c) => acard(c, { disabled: pending, onclick: () => send({ type: 'respond', card: c.id }) }))) : null,
      pd.left > 1 ? el('div', {}, `Đòn của Slab the Killer: cần ${pd.left} lá Missed! nữa`) : null,
      el('div', { class: 'actions' },
        anyCard ? null : el('button', { class: 'btn btn-primary', disabled: !resp || pending, onclick: () => send({ type: 'respond', card: resp.id }) }, resp ? `Đánh ${CARD[resp.t][0]}` : `Không có lá ${CARD[need][0]}`),
        backfire ? el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'respond', card: backfire.id }) }, '↩️ Backfire') : null,
        escape ? el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'respond', card: escape.id }) }, '🚪 Escape') : null,
        hat ? el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'respond', card: hat.id }) }, `🎩 ${CARD[hat.t][0]}`) : null,
        el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'respond' }) }, `Chịu mất ${pd.dmg} máu`))));
  }

  // Trạng thái
  let status = '';
  if (!v.me.alive) status = '💀 Bạn đã gục. Ngồi xem tiếp nhé.';
  else if (v.phase === 'discard' && myTurn) status = `Bài nhiều hơn mức được giữ (${v.me.handLimit} lá): chọn ${hand.length - v.me.handLimit} lá để bỏ.`;
  else if (v.phase === 'scout' && !myTurn) status = `${nameOf(v.turnPlayer)} (Kit Carlson) đang xem lá trên cùng…`;
  else if (v.phase === 'copy' && !myTurn) status = `${nameOf(v.turnPlayer)} (Vera Custer) đang chọn khả năng để mượn…`;
  else if (v.phase === 'pat' && !myTurn) status = `${nameOf(v.turnPlayer)} (Pat Brennan) đang chọn trang bị…`;
  else if (holyMode) status = shooting ? 'Chạm vào người để bắn.' : 'Chọn 2 lá để bỏ rồi chạm vào người để bắn.';
  else if (v.phase === 'dig' && !myTurn) status = `${nameOf(v.turnPlayer)} đang xem chồng bài bỏ…`;
  else if (v.phase === 'steal' && !myTurn) status = `${nameOf(v.turnPlayer)} đang chọn người để móc túi…`;
  else if (v.phase === 'store') status = v.store.turn === me ? 'General Store: chọn 1 lá.' : `General Store: chờ ${who(v.store.turn)} chọn…`;
  else if (swapping) status = 'Chạm vào người để đưa lá đang chọn và rút 2 lá của họ.';
  else if (myTurn && v.phase === 'play') status = card ? (needsExtra && extra == null ? 'Chạm thêm 1 lá trên tay để bỏ kèm.' : fan1 ? `Fanning: chạm thêm 1 người ở cạnh ${who(fan1)}.` : needs ? `Chạm vào người để ${CARD[asType(card)][0]}.` : `Đánh ${CARD[card.t][0]}?`) : `Lượt của bạn · tầm bắn ${v.me.range}${v.bangUsed >= v.me.bangLimit ? ' · đã bắn đủ' : ''}`;
  else if (myTurn) status = 'Lượt của bạn';
  else if (v.phase === 'react' && !actor) status = `Đang chờ ${who(v.turn)} phản ứng…`;
  else status = `Lượt của ${nameOf(v.turnPlayer)}`;
  main.push(el('div', { class: 'status' + (myTurn || actor ? ' me' : ''), role: 'status' }, status));

  // Bài trên tay (xếp quạt)
  if (v.me.alive) {
    const discarding = v.phase === 'discard' && myTurn;
    const canHeal = mine('langvuon') && P[me].hp < P[me].max && !isGhost(P[me]) && hand.length >= 2;
    if (!canHeal) healMode = false;
    const picking = discarding || healMode || holyMode;
    const mid = (hand.length - 1) / 2;
    main.push(el('div', { class: 'fan', style: `--n:${hand.length}` }, hand.map((c, i) => acard(c, {
      sel: picking ? picks.has(c.id) : sel === c.id || extra === c.id,
      disabled: !(myTurn || picking || v.docOffer) || pending,
      style: `transform: rotate(${(i - mid) * Math.min(6, 30 / hand.length)}deg) translateY(${Math.abs(i - mid) * 3}px)`,
      onclick: () => {
        if (v.docOffer) { send({ type: 'doc', card: c.id }); return; }
        if (picking) { picks.has(c.id) ? picks.delete(c.id) : picks.add(c.id); } else if (needsExtra && c.id !== sel) extra = extra === c.id ? null : c.id;
        else { sel = sel === c.id ? null : c.id; target = null; extra = null; swapMode = asBang = aimOn = false; fan1 = null; }
        rerender();
      },
    }))));
    const acts = el('div', { class: 'actions' });
    if (canHeal) {
      if (healMode) acts.append(el('button', { class: 'btn btn-primary', disabled: picks.size !== 2 || pending, onclick: () => { const cards = [...picks]; healMode = false; picks.clear(); send({ type: 'heal2', cards }); } }, `🩺 Bỏ ${picks.size}/2 lá để hồi 1 máu`),
        el('button', { class: 'btn', onclick: () => { healMode = false; picks.clear(); rerender(); } }, 'Huỷ'));
      else acts.append(el('button', { class: 'btn', onclick: () => { healMode = true; picks.clear(); sel = null; rerender(); } }, '🩺 Bỏ 2 lá hồi máu'));
    }
    if (discarding) acts.append(el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'discard', cards: [...picks] }) }, `Bỏ ${picks.size} lá`));
    else if (myTurn && v.phase === 'play') {
      const fire = (more = {}) => { const id = sel, ex = extra; sel = extra = null; send({ type: kind, card: id, ...(ex != null ? { extra: ex } : {}), ...more }); };
      if (v.lemat && card && kind === 'play' && card.t !== 'ban' && v.bangUsed < v.me.bangLimit) acts.append(el('button', { class: 'btn' + (asBang ? ' btn-primary' : ''), disabled: pending, onclick: () => { asBang = !asBang; target = extra = fan1 = null; rerender(); } }, asBang ? '🔫 Huỷ dùng như Bang!' : '🔫 Dùng như Bang!'));
      if (card && kind === 'play' && asType(card) === 'ban' && hand.some((c) => c.t === 'aim' && c !== card)) acts.append(el('button', { class: 'btn' + (aimOn ? ' btn-primary' : ''), 'aria-pressed': String(aimOn), disabled: pending, onclick: () => { aimOn = !aimOn; rerender(); } }, aimOn ? '🎯 Có kèm Aim' : '🎯 Kèm Aim (2 máu)'));
      if (card && !aimed) acts.append(el('button', { class: 'btn btn-primary', disabled: pending || (needsExtra && extra == null), onclick: () => fire() }, `${kind === 'use' ? 'Dùng' : ONESHOT.includes(card.t) ? 'Đặt' : 'Đánh'} ${CARD[card.t][0]}`));
      myEq.filter((c) => ONESHOT.includes(c.t) && !DODGE_EQ.includes(c.t) && !v.fresh.includes(c.id)).forEach((c) => acts.append(el('button', { class: 'btn' + (sel === c.id ? ' btn-primary' : ''), disabled: pending, onclick: () => { sel = sel === c.id ? null : c.id; target = extra = null; rerender(); } }, `🎒 ${CARD[c.t][0]}`)));
      if (mine('holyday') && !v.holyUsed && (holyMode || hand.length >= 2)) acts.append(el('button', { class: 'btn' + (holyMode ? ' btn-primary' : ''), disabled: pending, onclick: () => { holyMode = !holyMode; picks.clear(); sel = target = extra = null; rerender(); } }, holyMode ? '🔫 Huỷ' : '🔫 Bỏ 2 lá để bắn'));
      if (mine('jose') && v.joseUsed < 2 && card && kind === 'play' && EQUIP.has(card.t) && !ONESHOT.includes(card.t)) acts.append(el('button', { class: 'btn', disabled: pending, onclick: () => { const id = sel; sel = null; send({ type: 'jose', card: id }); } }, '♻️ Bỏ lá này, bốc 2'));
      if (mine('lieumang') && P[me].hp > 1) acts.append(el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'gamble' }) }, '🎲 Mất 1 máu, bốc 2 lá'));
      if (mine('taybuon') && !v.swapUsed && card && kind === 'play') acts.append(el('button', { class: 'btn' + (swapMode ? ' btn-primary' : ''), disabled: pending, onclick: () => { swapMode = !swapMode; target = extra = null; rerender(); } }, swapMode ? '🔁 Huỷ đổi bài' : '🔁 Đưa lá này, lấy 2 lá'));
      acts.append(el('button', { class: 'btn', disabled: pending, onclick: () => { sel = null; send({ type: 'end' }); } }, 'Kết thúc lượt ➜'));
    }
    main.push(acts);
    if (card) main.push(el('small', { class: 'muted', style: 'text-align:center' }, `${CARD[card.t][0]}: ${CARD[card.t][1]}`));
  }

  const mineNow = !!(v.me.alive && !v.winner && (actor || v.docOffer || v.store?.turn === me));
  // iPhone (Safari) không hỗ trợ rung; Chrome chỉ cho rung sau khi người dùng đã chạm vào trang
  if (mineNow && !wasMine && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(200);
  wasMine = mineNow;

  // Khít màn hình: bàn tròn co giãn theo chỗ trống; dọc: bàn trên, điều khiển dưới; ngang: trái / phải
  return [sideLayout({ left, right, main: [el('div', { class: 'lz' }, el('div', { class: 'lz-in' },
    el('div', { class: 'lz-table' }, table, logBox, endPanel ? null : roleBox), el('div', { class: 'lz-ctrl stack' }, endPanel || main),
    pops.length && !endPanel ? el('div', { class: 'ov-pop' }, pops) : null))] })];
}

// Sảnh chờ: số lượng từng vai (cả bàn xem, chỉ chủ phòng chỉnh). Mặc định theo số người; chỉnh tay thì tổng phải bằng số người.
function setupPanel(config, set, { players: n }) {
  const def = defaultRoles(n);
  const roles = config?.roles || def;
  const total = 1 + roles.pho + roles.cuop + roles.phanboi;
  const change = (k, d) => set({ ...config, roles: { ...roles, [k]: Math.max(0, Math.min(MAX_PLAYERS, roles[k] + d)) } });
  const row = (k, count, fixed) => el('div', { class: 'row', style: 'justify-content:space-between;flex-wrap:nowrap' },
    el('span', {}, `${ROLE[k][0]} ${ROLE[k][1]}`),
    el('div', { class: 'row', style: 'gap:6px;flex-wrap:nowrap' },
      set && !fixed ? el('button', { class: 'btn btn-small', 'aria-label': `Bớt ${ROLE[k][1]}`, disabled: count <= 0, onclick: () => change(k, -1) }, '−') : null,
      el('b', { style: 'min-width:1.5em;text-align:center' }, String(count)),
      set && !fixed ? el('button', { class: 'btn btn-small', 'aria-label': `Thêm ${ROLE[k][1]}`, onclick: () => change(k, 1) }, '+') : null,
      fixed && set ? el('small', { class: 'muted' }, 'cố định') : null));
  const ok = total === n;
  return el('div', { class: 'card-tile stack', style: 'gap:8px' },
    el('h3', { style: 'margin:0' }, `🎭 Vai trong ván${config?.roles ? ' (chủ phòng chỉnh)' : ' (mặc định)'}`),
    row('cst', 1, true), row('pho', roles.pho), row('cuop', roles.cuop), row('phanboi', roles.phanboi),
    el('div', { style: ok ? 'color:var(--muted)' : 'color:var(--danger);font-weight:700' }, `Tổng ${total} vai · ${n} người${ok ? '' : ' – phải bằng nhau mới bắt đầu được'}`),
    !roles.cuop && !roles.phanboi ? el('small', { style: 'color:var(--danger)' }, 'Không có Outlaw / Renegade: Phe Luật thắng ngay khi có người gục đầu tiên.') : null,
    set && config?.roles ? el('button', { class: 'btn btn-small', style: 'align-self:flex-start', onclick: () => set({ ...config, roles: null }) }, '↺ Về mặc định') : null);
}

runTable({
  gameCode: 'W', minPlayers: 4, maxPlayers: MAX_PLAYERS,
  setup: { initial: { roles: null }, render: setupPanel, public: true },
  engine: { validate, start, apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip: (s, stuck) => forceSkip(s, Math.random, stuck), nextTimer, onTimer },
  renderTable,
  bot: botAction,
  resultOf: (v, nameOf) => ({
    title: { luat: '⭐ Phe Luật thắng!', cuop: '🦹 Outlaw thắng!', phanboi: '🐍 Renegade thắng!' }[v.winTeam],
    reason: `Người thắng: ${[].concat(v.winner).map(nameOf).join(', ')}`,
    lines: v.players.map((p) => `${nameOf(p.id)}: ${p.role ? ROLE[p.role][1] : '?'}${p.char ? ` (${charsLabel(p)})` : ''}`),
  }),
});
