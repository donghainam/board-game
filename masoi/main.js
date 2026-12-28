import { el, avatarEl } from '../shared/lobby.js';
import { runTable } from '../shared/table.js?v=2'; // ?v: bot ban đêm cần botDue, không ghép với table.js cũ trong cache
import { validate, start, apply, viewFor, forceSkip, nextTimer, onTimer, SPECIAL } from './engine.js?v=2'; // ?v: màn quản trò cần luật mới, không ghép với engine.js cũ trong cache
import { botAction } from './bot.js';

const ROLE = {
  soi: ['Sói', 'Mỗi đêm cùng bầy chọn 1 người để cắn (phải thống nhất).'],
  soinguyen: ['Sói nguyền', 'Là Sói. Một lần cả ván: biến người bị cắn thành Sói thay vì giết.'],
  soigayme: ['Sói gây mê', 'Là Sói. Mỗi đêm gây mê 1 người: ngày hôm sau họ không được bỏ phiếu.'],
  soicon: ['Sói con', 'Là Sói. Khi Sói con chết, đêm kế tiếp cả bầy được cắn 2 người (đêm đó không nguyền được).'],
  taysai: ['Tay sai', 'Theo phe Sói và biết ai là Sói, nhưng Sói không biết bạn. Bạn không phải Sói: Tiên tri soi không ra.'],
  dan: ['Dân làng', 'Không có khả năng đặc biệt. Tìm ra Sói và treo cổ chúng!'],
  tientri: ['Tiên tri', 'Mỗi đêm soi 1 người: biết người đó có phải Sói không.'],
  baove: ['Bảo vệ', 'Mỗi đêm che 1 người khỏi bị Sói cắn (không che 1 người 2 đêm liền).'],
  phuthuy: ['Phù thuỷ', '1 bình cứu + 1 bình độc, mỗi bình dùng 1 lần cả ván.'],
  thamtu: ['Thám tử', 'Mỗi đêm chọn 2 người: biết họ cùng phe hay khác phe.'],
  truonglao: ['Già làng', 'Bị Sói cắn lần đầu thì vẫn sống. Bình độc, treo cổ, Thợ săn thì chết ngay.'],
  khongoc: ['Thằng ngốc', 'Bị làng treo lần đầu thì lộ mặt và sống tiếp, nhưng mất quyền bỏ phiếu.'],
  bansoi: ['Bán Sói', 'Ban đầu theo phe Dân. Bị Sói cắn thì không chết mà thành Sói.'],
  chandoi: ['Kẻ chán đời', 'Một mình một phe: bị làng treo cổ thì thắng ngay. Chết kiểu khác thì thua.'],
  thosan: ['Thợ săn', 'Khi chết được bắn kéo theo 1 người.'],
  cupid: ['Cupid', 'Đêm đầu ghép đôi 2 người: 1 người chết thì người kia chết theo.'],
};
const roleName = (r) => (ROLE[r] ? ROLE[r][0] : '?');
// Sổ của quản trò: việc ban đêm của 1 người, và vì sao một người chết / thoát chết (khoá trùng engine.js).
function actText(r, a, who) {
  if (a.ready) return 'đã sẵn sàng';
  const pair = a.targets?.map(who).join(' và ');
  if (r === 'tientri') return `soi ${who(a.target)}: ${a.wolf ? 'LÀ SÓI 🐺' : 'không phải Sói'}`;
  if (r === 'thamtu') return `so ${pair}: ${a.same ? 'CÙNG phe' : 'KHÁC phe'}`;
  if (r === 'cupid') return `ghép đôi ${pair}`;
  if (r === 'baove') return `che ${who(a.target)}`;
  if (r === 'phuthuy') return [a.save && `cứu ${who(a.save)}`, a.poison && `đầu độc ${who(a.poison)}`].filter(Boolean).join(', ') || 'không dùng bình';
  return [`cắn ${[a.target, a.target2].filter(Boolean).map(who).join(' và ')}`, a.curse && 'nguyền thành Sói', a.drug && `gây mê ${who(a.drug)}`].filter(Boolean).join(', ');
}
const OUT = {
  soi: (n) => `💀 ${n} bị Sói cắn chết`,
  doc: (n) => `💀 ${n} chết vì bình độc`,
  yeu: (n) => `💀 ${n} chết theo người yêu`,
  ban: (n) => `💀 ${n} bị Thợ săn bắn`,
  treo: (n) => `💀 ${n} bị làng treo cổ`,
  che: (n) => `🛡️ ${n} bị cắn nhưng được Bảo vệ che`,
  cuu: (n) => `🧪 ${n} bị cắn nhưng được Phù thuỷ cứu`,
  nguyen: (n) => `🩸 ${n} bị nguyền, hoá Sói`,
  bansoi: (n) => `🐺 ${n} là Bán Sói, bị cắn nên hoá Sói`,
  gialang: (n) => `🩹 ${n} là Già làng, chịu được vết cắn đầu`,
};
const VAI_V = 1; // tăng khi xuất lại hình; nguồn vẽ ở ve.js
const rolePic = (r, cls = 'vai') => el('img', { class: cls, src: `hinh/${r}.webp?v=${VAI_V}`, alt: '' });

let showRole = false;
let draft = { curse: false, cupid: [], save: false, poison: null };
let lastPhaseKey = '';

// Đồng hồ thảo luận: chỉ cập nhật chữ, không vẽ lại cả trang.
let hostNow = () => Date.now();
setInterval(() => {
  const e = document.getElementById('cd');
  if (!e) return;
  const left = Math.max(0, Number(e.dataset.until) - hostNow());
  e.textContent = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
}, 500);

function setupPanel(config, set, { seats = [] }) {
  const c = config || {};
  const upd = (patch) => set({ ...c, ...patch });
  return el('div', { class: 'card-tile stack' }, el('h3', {}, 'Cài đặt vai (chủ bàn)'),
    el('label', { class: 'row' }, 'Quản trò: ',
      el('select', { class: 'input', style: 'width:auto', onchange: (e) => upd({ gm: e.target.value || null }) },
        el('option', { value: '', selected: !c.gm }, 'Máy (ai cũng được chơi)'),
        seats.filter((s) => !s.bot).map((s) => el('option', { value: s.id, selected: c.gm === s.id }, s.name)),
        c.gm && !seats.some((s) => s.id === c.gm) ? el('option', { value: c.gm, selected: true }, '(đã rời phòng)') : null)),
    c.gm ? el('small', { class: 'muted' }, 'Quản trò không nhận vai, thấy hết việc ban đêm và bấm Công bố khi trời sáng. Cần ít nhất 5 người chơi còn lại.') : null,
    el('label', { class: 'row' }, 'Số Sói thường: ',
      el('input', { type: 'number', min: 0, max: 5, value: c.wolves ?? 1, class: 'input', style: 'width:90px',
        onchange: (e) => upd({ wolves: Math.max(0, Math.min(5, parseInt(e.target.value, 10) || 0)) }) })),
    el('div', { class: 'stack', style: 'gap:6px' }, SPECIAL.map((r) => el('label', { class: 'row', title: ROLE[r][1] },
      el('input', { type: 'checkbox', checked: !!c[r], onchange: (e) => upd({ [r]: e.target.checked }) }),
      rolePic(r), roleName(r)))),
    el('label', { class: 'row' }, 'Thời gian thảo luận: ',
      el('select', { class: 'input', style: 'width:auto', onchange: (e) => upd({ talkMin: Number(e.target.value) }) },
        [2, 3, 5].map((m) => el('option', { value: m, selected: (c.talkMin ?? 3) === m }, `${m} phút`)))));
}

function renderTable(v, api) {
  const { me, nameOf, avatarOf, send, pending, rerender, endPanel } = api;
  hostNow = api.hostNow;
  const key = v.phase + v.night + v.day;
  if (key !== lastPhaseKey || api.fresh) { lastPhaseKey = key; showRole = false; draft = { curse: undefined, drug: undefined, cupid: [], save: false, poison: null }; }
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const alive = v.players.filter((p) => p.alive);
  const r = v.me.role;
  const gm = v.gm === me; // máy này là quản trò: không có vai, thấy hết
  const dawn = v.phase === 'dawn'; // đêm đã xong, chờ quản trò công bố
  const out = [];

  // Thẻ vai: mặc định che để người ngồi cạnh không nhìn thấy. Hết ván thì khung Kết quả đã ghi vai của mọi người.
  if (!endPanel && !gm) out.push(el('div', { class: 'card-tile rolecard stack', style: 'gap:6px' },
    showRole
      ? [ROLE[r] ? rolePic(r, 'vai-to') : null, el('b', {}, roleName(r) + (v.me.converted ? ' – bạn đã bị cắn và hoá Sói!' : '')),
        el('small', { class: 'muted' }, ROLE[r]?.[1] || ''),
        v.me.scarred ? el('small', {}, '🩹 Bạn đã bị cắn 1 lần, lần sau sẽ chết.') : null,
        v.masters ? el('small', {}, '🐺 Sói là: ', v.masters.map(who).join(', ')) : null,
        v.wolves ? el('small', {}, '🐺 Bầy Sói: ', v.wolves.ids.map(who).join(', ')) : null,
        v.lover ? el('small', {}, `💘 Người yêu của bạn: ${who(v.lover)}`) : null]
      : el('div', { class: 'muted' }, 'Vai của bạn đang được che.'),
    el('button', { class: 'btn btn-small', onclick: () => { showRole = !showRole; rerender(); } }, showRole ? '🙈 Che vai' : '👁 Xem vai')));
  // Lời nhắc giống hệt nhau trên mọi máy: không lộ ai có việc ban đêm hay ai vừa bị nguyền.
  if (!showRole && v.me.alive && !endPanel && !dawn) out.push(el('div', { class: 'muted', style: 'text-align:center' },
    v.phase === 'night' ? '🌙 Bấm 👁 Xem vai để thấy việc của bạn đêm nay.' : '☀️ Đầu mỗi ngày hãy bấm 👁 Xem vai để kiểm tra vai của mình.'));

  const night = v.phase === 'night';
  out.push(el('div', { class: 'phase' }, el('h2', {}, night ? `🌙 Đêm ${v.night}` : dawn ? '🌅 Trời sáng' : `☀️ Ngày ${v.day}`),
    v.gm ? el('small', { class: 'muted' }, gm ? '🎩 Bạn là quản trò. Đừng để ai nhìn thấy màn hình này. ' : `Quản trò: ${who(v.gm)}. `) : null,
    v.elder ? el('small', { class: 'muted' }, `Trưởng làng: ${who(v.elder)}`) : null));

  if (!night && !dawn && v.news) {
    const d = v.news.deaths;
    out.push(el('div', { class: 'day-bg stack', style: 'gap:4px' },
      el('div', {}, d.length ? `💀 ${v.news.lynch ? 'Bị treo / chết' : 'Đêm qua đã chết'}: ${d.map(who).join(', ')}` : (v.news.lynch ? 'Không ai bị treo.' : '🌤 Đêm qua bình yên, không ai chết.')),
      v.news.spared ? el('div', {}, `🤪 ${who(v.news.spared)} là Thằng ngốc: được tha, từ giờ không được bỏ phiếu.`) : null,
      v.drugged ? el('div', {}, `💤 ${who(v.drugged)} bị gây mê, hôm nay không được bỏ phiếu.`) : null));
  }

  const nightCard = (e) => el('div', { class: 'card-tile' }, el('b', {}, `🌙 Đêm ${e.night}`),
    el('ul', {}, Object.entries(e.acts).filter(([, a]) => !a.ready).map(([id, a]) => el('li', {}, `${who(id)} (${roleName(e.roles[id])}): ${actText(e.roles[id], a, who)}`)),
      e.out.map(([how, id]) => el('li', {}, el('b', {}, OUT[how](who(id))))),
      e.out.length ? null : el('li', {}, el('b', {}, '🌤 Không ai bị hại'))));
  const book = gm ? v.history.map(nightCard).reverse() : []; // đêm mới nhất nằm trên

  if (endPanel) return [...out, endPanel, ...book];

  // Quản trò thấy vai (và việc đêm nay) dưới tên từng người.
  const gmLine = (id) => [rolePic(v.roles[id]), ` ${roleName(v.roles[id])}`, night && v.players.find((p) => p.id === id).alive
    ? el('div', {}, (v.waitingOn.includes(id) ? '⏳ ' : '✓ ') + (v.acts[id] ? actText(v.roles[id], v.acts[id], who) : 'chưa làm gì')) : null];

  const list = (opts) => el('div', { class: 'plist' }, v.players.map((p, i) => {
    const extra = opts.extra?.(p.id);
    return el('button', {
      class: 'pbtn' + (p.alive ? '' : ' dead') + (opts.sel?.(p.id) ? ' sel' : ''),
      disabled: !p.alive || !opts.onPick || pending || opts.disabled?.(p.id),
      onclick: () => opts.onPick(p.id),
    }, el('span', { class: 'row', style: 'flex-wrap:nowrap' }, avatarEl(avatarOf(p.id), i), who(p.id), p.fool ? ' 🤪' : ''), extra ? el('small', {}, extra) : null, gm ? el('small', {}, gmLine(p.id)) : null);
  }));

  if (dawn) {
    out.push(gm
      ? el('div', { class: 'day-bg stack' }, el('div', {}, 'Đọc kết quả đêm qua cho cả làng, rồi bấm Công bố để các máy hiện ai chết và ván đi tiếp.'), book.shift(),
        el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'announce' }) }, '📢 Công bố'))
      : el('div', { class: 'day-bg', style: 'text-align:center' }, `Chờ quản trò ${who(v.gm)} công bố chuyện đêm qua…`));
  }
  if (gm && !['elect', 'vote', 'tie'].includes(v.phase)) out.push(list({})); // các pha kia đã có danh sách để bầu / treo

  if (!v.me.alive && !gm && v.phase !== 'hunter' && v.phase !== 'successor') {
    out.push(el('div', { class: 'card-tile' }, '💀 Bạn đã chết. Ngồi xem và đừng nhắc bài nhé!'));
  }

  if (night && v.me.alive && showRole) {
    const box = el('div', { class: 'night-bg stack' });
    if (v.me.wolf) {
      const { picks, picks2, two } = v.wolves;
      // Đêm sau khi Sói con chết: chọn đủ 2 người mới gửi. bite(): phần "cắn ai" gửi lại kèm khi đổi nguyền / gây mê.
      const bite = (t) => (two ? { targets: t || [v.myAct?.target, v.myAct?.target2] } : { target: t || v.myAct?.target });
      const extras = () => ({ ...(draft.curse !== undefined ? { curse: draft.curse } : {}), ...(draft.drug !== undefined ? { drug: draft.drug } : {}) });
      box.append(el('b', {}, two ? '🐺🍼 Sói con đã chết: đêm nay cắn 2 người (cả bầy phải chọn giống nhau):' : '🐺 Chọn người để cắn (cả bầy phải chọn giống nhau):'),
        list({
          onPick: (t) => {
            if (!two) return send({ type: 'night', ...bite(t), ...extras() });
            draft.bite = (draft.bite || []).includes(t) ? draft.bite.filter((x) => x !== t) : [...(draft.bite || []), t].slice(-2);
            if (draft.bite.length === 2) send({ type: 'night', ...bite(draft.bite), ...extras() }); else rerender();
          },
          sel: (id) => (two ? draft.bite || [v.myAct?.target, v.myAct?.target2] : [v.myAct?.target]).includes(id),
          disabled: (id) => v.wolves.ids.includes(id),
          extra: (id) => Object.keys(picks).filter((w) => picks[w] === id || picks2[w] === id).map((w) => '🐺' + who(w)).join(' '),
        }));
      if (r === 'soinguyen' && !v.wolves.curseUsed && !two) {
        const cur = v.myAct?.curse ?? draft.curse;
        const setCurse = (val) => { draft.curse = val; if (v.myAct?.target) send({ type: 'night', ...bite(), curse: val }); else rerender(); };
        box.append(el('div', { class: 'row' }, '🩸 Đêm nay: ',
          el('button', { class: 'btn btn-small' + (cur === false ? ' btn-primary' : ''), onclick: () => setCurse(false) }, 'Cắn chết'),
          el('button', { class: 'btn btn-small' + (cur === true ? ' btn-primary' : ''), onclick: () => setCurse(true) }, 'Nguyền thành Sói (1 lần)')));
      }
      if (r === 'soigayme') {
        const curDrug = v.myAct?.drug !== undefined ? v.myAct.drug : draft.drug;
        box.append(el('label', { class: 'row' }, '💤 Gây mê: ', el('select', { class: 'input', style: 'width:auto',
          onchange: (e) => {
            if (!e.target.value) return;
            draft.drug = e.target.value === 'none' ? null : e.target.value;
            if (v.myAct?.target) send({ type: 'night', ...bite(), drug: draft.drug });
          } },
        el('option', { value: '', selected: curDrug === undefined }, '— hãy chọn —'),
        el('option', { value: 'none', selected: curDrug === null }, 'Không gây mê ai'),
        alive.map((p) => el('option', { value: p.id, selected: curDrug === p.id }, who(p.id))))));
      }
    } else if (r === 'tientri') {
      box.append(el('b', {}, '🔮 Soi 1 người:'), list({ onPick: v.myAct ? null : (t) => send({ type: 'night', target: t }), sel: (id) => v.myAct?.target === id, disabled: (id) => id === me }));
    } else if (r === 'baove') {
      box.append(el('b', {}, '🛡️ Che 1 người:'), list({ onPick: v.myAct ? null : (t) => send({ type: 'night', target: t }), sel: (id) => v.myAct?.target === id, disabled: (id) => id === v.guardLast }));
    } else if (r === 'thamtu' || (r === 'cupid' && v.night === 1)) {
      box.append(el('b', {}, r === 'cupid' ? '💘 Chọn 2 người để ghép đôi:' : '🕵️ Chọn 2 người để so phe:'),
        list({ onPick: v.myAct ? null : (t) => { draft.cupid = draft.cupid.includes(t) ? draft.cupid.filter((x) => x !== t) : [...draft.cupid, t].slice(-2); rerender(); },
          disabled: (id) => r === 'thamtu' && id === me,
          sel: (id) => (v.myAct?.targets || draft.cupid).includes(id) }),
        v.myAct ? null : el('button', { class: 'btn btn-primary', disabled: draft.cupid.length !== 2 || pending, onclick: () => send({ type: 'night', targets: draft.cupid }) }, r === 'cupid' ? 'Ghép đôi' : 'So phe'));
    } else if (r === 'phuthuy') {
      const w = v.witch;
      if (!w.victim) box.append(el('div', {}, '🧪 Chờ bầy Sói chọn xong…'));
      else if (!v.myAct) {
        box.append(el('div', {}, `🧪 Đêm nay Sói cắn: `, el('b', {}, w.victims.map(who).join(' và '))),
          w.potions.save ? el('label', { class: 'row' }, el('input', { type: 'checkbox', checked: draft.save, onchange: (e) => { draft.save = e.target.checked; } }), 'Dùng bình cứu',
            w.victims.length > 1 ? el('select', { class: 'input', style: 'width:auto', 'aria-label': 'Cứu ai', onchange: (e) => { draft.saveWho = e.target.value; } },
              w.victims.map((id) => el('option', { value: id, selected: draft.saveWho === id }, who(id)))) : null) : el('small', {}, 'Bình cứu đã dùng'),
          w.potions.poison ? el('label', { class: 'row' }, 'Bình độc: ', el('select', { class: 'input', style: 'width:auto', onchange: (e) => { draft.poison = e.target.value || null; } },
            el('option', { value: '' }, '— không dùng —'), alive.map((p) => el('option', { value: p.id, selected: draft.poison === p.id }, who(p.id))))) : el('small', {}, 'Bình độc đã dùng'),
          el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'night', save: draft.save && (draft.saveWho || w.victims[0]), poison: draft.poison }) }, 'Xong'));
      }
    }
    if (!v.me.wolf && !['tientri', 'thamtu', 'baove', 'phuthuy'].includes(r) && !(r === 'cupid' && v.night === 1)) {
      box.append(el('b', {}, '😴 Nhắm mắt chờ trời sáng…'), list({}),
        v.myAct ? null : el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'night', ready: true }) }, 'Tôi đã sẵn sàng'));
    }
    if (v.myAct && !v.me.wolf) box.append(el('div', {}, '✓ Đã xong. Chờ mọi người…'));
    out.push(box);
  }

  if (showRole && v.seer?.length) out.push(el('div', { class: 'card-tile' }, el('b', {}, '🔮 Kết quả soi:'),
    el('ul', {}, v.seer.map((x) => el('li', {}, `Đêm ${x.night}: ${who(x.target)} ${x.wolf ? 'LÀ SÓI 🐺' : 'không phải Sói'}`)))));

  if (showRole && v.detective?.length) out.push(el('div', { class: 'card-tile' }, el('b', {}, '🕵️ Kết quả so phe:'),
    el('ul', {}, v.detective.map((x) => el('li', {}, `Đêm ${x.night}: ${x.targets.map(who).join(' và ')} ${x.same ? 'CÙNG phe' : 'KHÁC phe'}`)))));

  if (v.phase === 'elect' || v.phase === 'vote') {
    const canVote = v.waitingOn?.includes(me) || v.myVote !== undefined;
    out.push(el('b', {}, v.phase === 'elect' ? '🗳 Bầu Trưởng làng:' : '🗳 Bỏ phiếu treo cổ:'),
      list({ onPick: v.me.alive && canVote ? (t) => send({ type: 'vote', target: t }) : null, sel: (id) => v.myVote === id,
        extra: (id) => (v.votes?.[id] ? `${v.votes[id]} phiếu` : '') }),
      v.phase === 'vote' && v.me.alive && canVote ? el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'vote', target: null }) }, v.myVote === null ? '✓ Không treo ai' : 'Không treo ai') : null,
      v.me.alive && !canVote && v.phase === 'vote' ? el('div', { class: 'muted' }, 'Bạn không được bỏ phiếu hôm nay.') : null,
      el('small', { class: 'muted' }, `Còn chờ: ${(v.waitingOn || []).map(who).join(', ') || '—'}`));
  }

  if (v.phase === 'talk') {
    out.push(el('div', { class: 'day-bg stack' }, el('b', { style: 'text-align:center' }, '🗣 Thảo luận'),
      el('div', { class: 'countdown', id: 'cd', 'data-until': v.until }, '…'),
      me === (v.gm || v.hostId) ? el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'skip-talk' }) }, 'Bỏ phiếu luôn') : null));
  }

  if (v.phase === 'tie') {
    out.push(el('b', {}, `⚖️ Hoà phiếu – Trưởng làng ${who(v.elder)} chọn người bị treo:`),
      list({ onPick: v.elder === me ? (t) => send({ type: 'pick', target: t }) : null, disabled: (id) => !v.tieIds.includes(id) }));
  }
  if (v.phase === 'hunter' || v.phase === 'successor') {
    const mine = v.pick?.id === me;
    const hunter = v.phase === 'hunter';
    out.push(el('b', {}, hunter ? `🏹 Thợ săn ${who(v.pick.id)} đang ngắm bắn…` : `👴 Trưởng làng ${who(v.pick.id)} chọn người kế nhiệm…`),
      mine ? list({ onPick: (t) => send({ type: 'pick', target: t }) }) : null,
      mine && hunter ? el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'pick', target: null }) }, 'Không bắn') : null);
  }

  if (showRole && v.roles) out.push(el('div', { class: 'card-tile' }, el('b', {}, 'Vai của mọi người:'),
    el('ul', {}, Object.entries(v.roles).map(([id, rr]) => el('li', {}, `${who(id)}: `, ROLE[rr] ? rolePic(rr) : null, ` ${roleName(rr)}`)))));
  return [...out, ...book];
}

const RULES = [
  ['Mục tiêu', 'Phe Dân thắng khi hết Sói. Phe Sói thắng khi số Sói bằng hoặc hơn số người còn lại. Cặp đôi khác phe thắng khi chỉ còn 2 người họ. Kẻ chán đời thắng ngay khi bị treo cổ.'],
  ['Ban đêm', 'Ai cũng bấm 👁 Xem vai rồi làm việc của mình trên máy; người không có việc bấm "Tôi đã sẵn sàng". Đủ mọi người thì trời sáng.'],
  ['Ban ngày', 'Máy báo ai chết, không lật vai. Ngày đầu bầu Trưởng làng, sau đó thảo luận rồi bỏ phiếu treo cổ. Hoà phiếu thì Trưởng làng quyết.'],
  ['Quản trò', 'Bình thường máy làm quản trò. Chủ bàn có thể chọn 1 người làm quản trò: người đó không nhận vai, không bỏ phiếu, thấy hết vai và việc ban đêm. Trời sáng, các máy khác chỉ hiện ai chết sau khi quản trò bấm Công bố.'],
  ['Trưởng làng chết', 'Trưởng làng chỉ định người kế nhiệm trong số người còn sống.'],
  ...Object.entries(ROLE).map(([r, [name, text]]) => [el('span', {}, rolePic(r), ' ', name), text]),
];

runTable({
  rules: RULES,
  gameCode: 'M', minPlayers: 5, maxPlayers: 16,
  setup: { initial: { wolves: 1, talkMin: 3 }, render: setupPanel },
  engine: { validate, start, apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip: (s) => forceSkip(s), nextTimer, onTimer },
  renderTable,
  bot: botAction, botDue: (v) => !!botAction(v),
  soundOf: (p, v) => (p.phase === v.phase ? null : v.phase === 'night' ? 'night' : 'bell'), // chỉ theo pha chung của cả làng, không lộ vai
  resultOf: (v, nameOf) => ({
    title: { soi: '🐺 Phe Sói thắng!', dan: '🧑‍🌾 Phe Dân thắng!', doi: '💘 Cặp đôi thắng!', chandoi: '🥀 Kẻ chán đời thắng!' }[v.winTeam],
    reason: `Người thắng: ${[].concat(v.winner).map(nameOf).join(', ')}`,
    lines: Object.entries(v.roles || {}).map(([id, r]) => `${nameOf(id)}: ${roleName(r)}`),
  }),
});
