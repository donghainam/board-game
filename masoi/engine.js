// Luật Ma Sói — thuần logic. Máy làm quản trò, hoặc chủ bàn chọn 1 người (config.gm): người đó không có vai, thấy hết và công bố buổi sáng.
// Mọi thông tin bí mật chỉ đi ra qua viewFor.

import { shuffle, fail } from '../shared/util.js';

export const SPECIAL = ['tientri', 'thamtu', 'baove', 'phuthuy', 'thosan', 'cupid', 'truonglao', 'khongoc', 'bansoi', 'chandoi', 'taysai', 'soinguyen', 'soigayme', 'soicon'];
const WOLF_ROLES = ['soi', 'soinguyen', 'soigayme', 'soicon'];
// Phe thật (khác với p.wolf: Tay sai theo Sói nhưng không phải Sói, soi vẫn ra "không phải Sói").
const teamOf = (p) => (p.wolf || p.role === 'taysai' ? 'soi' : p.role === 'chandoi' ? 'chandoi' : 'dan');

export function validate(ids, c) {
  if (!c) return 'Chưa cài đặt vai.';
  if (c.gm && !ids.includes(c.gm)) return 'Quản trò đang không online. Chọn người khác hoặc để máy làm quản trò.';
  const n = ids.length - (c.gm ? 1 : 0);
  if (n < 5) return c.gm ? 'Cần ít nhất 5 người chơi, không tính quản trò.' : 'Cần ít nhất 5 người.';
  const wolves = (c.wolves | 0) + ['soinguyen', 'soigayme', 'soicon'].filter((r) => c[r]).length;
  if (wolves < 1) return 'Cần ít nhất 1 Sói.';
  if (wolves * 2 >= n) return `Tổng số Sói (${wolves}) phải ít hơn nửa số người (${n}).`;
  if ((c.wolves | 0) + SPECIAL.filter((r) => c[r]).length > n) return 'Số vai nhiều hơn số người.';
  return undefined;
}

export function start(allIds, { config }, rng = Math.random) {
  const gm = config.gm || null;
  const ids = allIds.filter((id) => id !== gm);
  const roles = [...Array(config.wolves | 0).fill('soi'), ...SPECIAL.filter((r) => config[r])];
  while (roles.length < ids.length) roles.push('dan');
  shuffle(roles, rng);
  return {
    players: ids.map((id, i) => ({ id, role: roles[i], alive: true, wolf: WOLF_ROLES.includes(roles[i]) })),
    talkMs: [2, 3, 5].includes(config.talkMin) ? config.talkMin * 60000 : 180000,
    hostId: allIds[0], gm, phase: 'night', night: 1, day: 0, acts: {}, votes: {},
    lovers: null, guardLast: null, potions: { save: true, poison: true }, curseUsed: false,
    drugged: null, elder: null, tieIds: null, queue: [], after: null, until: null,
    seerLog: {}, detLog: {}, cubDied: false, doubleBite: false, lynched: null, news: { deaths: [] }, winner: null, winTeam: null,
    history: [], // sổ từng đêm, chỉ quản trò xem: { night, roles, acts, out: [[lý do, id], …] }
  };
}

const P = (s, id) => s.players.find((p) => p.id === id);
const isAlive = (s, id) => !!P(s, id)?.alive;
const aliveIds = (s) => s.players.filter((p) => p.alive).map((p) => p.id);
const rolesOf = (s) => Object.fromEntries(s.players.map((p) => [p.id, p.role]));
const wolves = (s) => s.players.filter((p) => p.alive && p.wolf);

// Đêm sau khi Sói con chết: cả bầy cắn 2 người (nếu còn đủ 2 người không phải Sói).
const biteTwo = (s) => !!s.doubleBite && s.players.filter((p) => p.alive && !p.wolf).length >= 2;
// Những người cả bầy đã thống nhất cắn; chưa thống nhất thì [].
function victims(s) {
  const ws = wolves(s);
  const bite = (w) => [s.acts[w?.id]?.target, s.acts[w?.id]?.target2].filter(Boolean);
  const t = bite(ws[0]);
  return ws.every((w) => bite(w).join() === t.join()) ? t : [];
}
const consensus = (s) => victims(s)[0] || null;

// Người này đã xong phần việc ban đêm chưa.
function nightDone(s, p) {
  const a = s.acts[p.id];
  if (!a) return false;
  if (p.wolf) {
    if (!a.target || consensus(s) !== a.target) return false; // cả bầy phải thống nhất
    if (p.role === 'soinguyen' && !s.curseUsed && !biteTwo(s) && a.curse === undefined) return false;
    if (p.role === 'soigayme' && a.drug === undefined) return false;
    return true;
  }
  return true;
}

// ---------- Chết & thắng thua ----------
const note = (s, how, id) => s.history?.at(-1)?.out.push([how, id]);

// deaths: [[lý do, id], …]
function killAll(s, deaths) {
  const queue = [...deaths];
  while (queue.length) {
    const [how, id] = queue.shift();
    const p = P(s, id);
    if (!p || !p.alive) continue;
    p.alive = false;
    s.news.deaths.push(id);
    note(s, how, id);
    if (s.lovers?.includes(id)) queue.push(['yeu', s.lovers.find((x) => x !== id)]);
    if (p.role === 'soicon') s.cubDied = true;
    if (p.role === 'thosan') s.queue.push({ kind: 'hunter', id });
    if (s.elder === id) s.queue.push({ kind: 'successor', id });
  }
}

// Treo cổ: Thằng ngốc bị treo lần đầu thì lộ mặt và sống tiếp, mất quyền bỏ phiếu; Kẻ chán đời bị treo thì thắng ngay.
function lynch(s, id) {
  const p = P(s, id);
  if (p.role === 'khongoc' && !p.shown) { p.shown = true; s.news.spared = id; return; }
  if (p.role === 'chandoi') s.lynched = id;
  killAll(s, [['treo', id]]);
}

function checkWin(s) {
  const alive = s.players.filter((p) => p.alive);
  const cross = s.lovers && P(s, s.lovers[0]).wolf !== P(s, s.lovers[1]).wolf ? s.lovers : [];
  if (cross.length && alive.length === 2 && alive.every((p) => cross.includes(p.id))) return ['doi', cross];
  const w = alive.filter((p) => p.wolf).length;
  if (w === 0) return ['dan', s.players.filter((p) => teamOf(p) === 'dan' && !cross.includes(p.id)).map((p) => p.id)];
  if (w >= alive.length - w) return ['soi', s.players.filter((p) => teamOf(p) === 'soi' && !cross.includes(p.id)).map((p) => p.id)];
  return null;
}

function proceed(s, now) {
  if (s.lynched) { s.winTeam = 'chandoi'; s.winner = [s.lynched]; s.queue = []; s.phase = 'end'; return s; }
  if (s.queue.length) { s.phase = s.queue[0].kind; return s; }
  const win = checkWin(s);
  if (win) { [s.winTeam, s.winner] = win; s.phase = 'end'; return s; }
  if (s.after === 'day') {
    s.day++;
    if (!s.elder) { s.phase = 'elect'; s.votes = {}; } else startTalk(s, now);
  } else {
    s.night++;
    s.phase = 'night';
    s.acts = {};
    s.drugged = null;
    s.doubleBite = !!s.cubDied;
    s.cubDied = false;
  }
  return s;
}

function startTalk(s, now) {
  s.phase = 'talk';
  s.votes = {};
  s.until = now + s.talkMs;
}

// Đủ việc ban đêm: có quản trò thì dừng ở 'dawn', để nguyên mọi thứ như trong đêm tới khi quản trò công bố, nên máy người chơi không lộ gì trước.
function endNight(s, now) {
  if (!s.gm) return resolveNight(s, now);
  s.phase = 'dawn';
  return s;
}

function resolveNight(s, now) {
  (s.history ||= []).push({ night: s.night, roles: rolesOf(s), acts: s.acts, out: [] });
  const bitten = victims(s);
  const find = (role) => s.players.find((p) => p.role === role && p.alive);
  const act = (role) => s.acts[find(role)?.id] || {};
  const cupid = act('cupid');
  if (s.night === 1 && cupid.targets) s.lovers = cupid.targets;
  const guarded = act('baove').target || null;
  s.guardLast = guarded;
  const witch = act('phuthuy');
  const saved = bitten.includes(witch.save) ? witch.save : null;
  if (saved) s.potions.save = false;
  if (witch.poison) s.potions.poison = false;
  const curse = !!(bitten.length === 1 && act('soinguyen').curse && !s.curseUsed);
  if (curse) s.curseUsed = true;
  s.news = { deaths: [] };
  s.drugged = act('soigayme').drug || null;
  const deaths = [];
  for (const id of bitten) {
    const p = P(s, id);
    if (guarded === id) note(s, 'che', id);
    else if (saved === id) note(s, 'cuu', id);
    else if (curse || p.role === 'bansoi') { // Bán Sói bị cắn thì tự thành Sói
      note(s, curse ? 'nguyen' : 'bansoi', id);
      Object.assign(p, { role: 'soi', wolf: true, converted: true });
    } else if (p.role === 'truonglao' && !p.scarred) { p.scarred = true; note(s, 'gialang', id); } // Già làng chịu được vết cắn đầu
    else deaths.push(['soi', id]);
  }
  if (witch.poison) deaths.push(['doc', witch.poison]);
  s.acts = {};
  s.after = 'day';
  killAll(s, deaths);
  return proceed(s, now);
}

const voters = (s) => s.players.filter((p) => p.alive && (s.phase === 'elect' || (p.id !== s.drugged && !p.shown))).map((p) => p.id);

function tally(s) {
  const n = {};
  Object.values(s.votes).forEach((t) => { if (t) n[t] = (n[t] || 0) + 1; });
  const max = Math.max(0, ...Object.values(n));
  return { n, max, top: Object.keys(n).filter((k) => n[k] === max) };
}

function resolveVotes(s, now, rng) {
  const { max, top } = tally(s);
  if (s.phase === 'elect') {
    const pool = max ? top : aliveIds(s);
    s.elder = pool[Math.floor(rng() * pool.length)];
    startTalk(s, now);
    return s;
  }
  s.news = { deaths: [], lynch: true };
  s.after = 'night';
  if (!max) return proceed(s, now);
  if (top.length > 1) { s.phase = 'tie'; s.tieIds = top; return s; }
  lynch(s, top[0]);
  return proceed(s, now);
}

// ---------- Hành động ----------

export function apply(state, id, action, rng = Math.random, now = Date.now()) {
  if (state.winner) return fail('Ván đã kết thúc.');
  const me = P(state, id);
  if (!me && id !== state.gm) return fail('Bạn không chơi ván này.');
  const s = structuredClone(state);
  const type = action?.type;
  const valid = (t) => typeof t === 'string' && isAlive(s, t);

  if (type === 'skip-talk') {
    if (id !== (s.gm || s.hostId) || s.phase !== 'talk') return fail(`Chỉ ${s.gm ? 'quản trò' : 'chủ bàn'} mới bỏ qua thảo luận được.`);
    s.phase = 'vote';
    s.until = null;
    return { ok: true, state: s };
  }

  if (type === 'announce') {
    if (id !== s.gm || s.phase !== 'dawn') return fail('Chưa tới lúc công bố.');
    return { ok: true, state: resolveNight(s, now) };
  }
  if (!me) return fail('Quản trò không làm thay người chơi.');

  if (type === 'pick') {
    const t = action.target ?? null;
    if (s.phase === 'tie') {
      if (id !== s.elder || !s.tieIds.includes(t)) return fail('Trưởng làng chọn 1 người trong số người hoà phiếu.');
      s.tieIds = null;
      lynch(s, t);
      return { ok: true, state: proceed(s, now) };
    }
    const q = s.queue[0];
    if (!q || s.phase !== q.kind || q.id !== id) return fail('Chưa tới lượt bạn chọn.');
    if (q.kind === 'hunter') {
      if (t !== null && !valid(t)) return fail('Chọn người còn sống.');
      s.queue.shift();
      if (t) killAll(s, [['ban', t]]);
    } else {
      if (!valid(t)) return fail('Chọn người kế nhiệm còn sống.');
      s.queue.shift();
      s.elder = t;
    }
    return { ok: true, state: proceed(s, now) };
  }

  if (!me.alive) return fail('Bạn đã chết.');

  if (type === 'vote') {
    if (s.phase !== 'elect' && s.phase !== 'vote') return fail('Chưa tới lúc bỏ phiếu.');
    if (!voters(s).includes(id)) return fail(me.shown ? 'Bạn đã lộ là Thằng ngốc, không còn quyền bỏ phiếu.' : 'Bạn bị gây mê, hôm nay không được bỏ phiếu.');
    const t = action.target ?? null;
    if (t !== null && !valid(t)) return fail('Chọn người còn sống.');
    s.votes[id] = t;
    if (voters(s).every((v) => v in s.votes)) return { ok: true, state: resolveVotes(s, now, rng) };
    return { ok: true, state: s };
  }

  if (type !== 'night' || s.phase !== 'night') return fail('Thao tác không hợp lệ.');
  const prev = s.acts[id];
  const a = { ...(prev || {}) };
  if (me.wolf) {
    const two = biteTwo(s);
    const picks = two ? action.targets : [action.target];
    if (!Array.isArray(picks) || picks.length !== (two ? 2 : 1) || new Set(picks).size !== picks.length || !picks.every((t) => valid(t) && !P(s, t).wolf)) {
      return fail(two ? 'Đêm nay cắn 2 người: chọn đúng 2 người không phải Sói.' : 'Chọn 1 người không phải Sói.');
    }
    const bite = s.players.map((p) => p.id).filter((x) => picks.includes(x)); // theo thứ tự ghế: ai chọn trước sau cũng tính là giống nhau
    const agreed = victims(s); // đã thống nhất thì khoá, để Phù thuỷ thấy đúng người bị cắn
    if (agreed.length && bite.join() !== agreed.join()) return fail('Bầy Sói đã thống nhất, không đổi người được nữa.');
    [a.target, a.target2] = bite;
    if (me.role === 'soinguyen' && action.curse !== undefined) {
      if (action.curse && s.curseUsed) return fail('Bạn đã dùng quyền nguyền rồi.');
      a.curse = !!action.curse;
    }
    if (me.role === 'soigayme' && action.drug !== undefined) {
      if (action.drug !== null && !valid(action.drug)) return fail('Chọn người còn sống để gây mê.');
      a.drug = action.drug;
    }
  } else {
    if (prev) return fail('Bạn đã chọn rồi.');
    const r = me.role;
    if (r === 'tientri') {
      if (!valid(action.target) || action.target === id) return fail('Chọn 1 người để soi.');
      a.target = action.target;
      a.wolf = P(s, a.target).wolf;
      (s.seerLog[id] ||= []).push({ target: a.target, wolf: a.wolf, night: s.night });
    } else if (r === 'thamtu') {
      const t = action.targets;
      if (!Array.isArray(t) || t.length !== 2 || t[0] === t[1] || t.includes(id) || !t.every(valid)) return fail('Chọn 2 người khác để so phe.');
      a.targets = [...t];
      a.same = teamOf(P(s, t[0])) === teamOf(P(s, t[1]));
      ((s.detLog ||= {})[id] ||= []).push({ targets: a.targets, same: a.same, night: s.night });
    } else if (r === 'baove') {
      if (!valid(action.target) || action.target === s.guardLast) return fail('Không che cùng 1 người 2 đêm liền.');
      a.target = action.target;
    } else if (r === 'cupid' && s.night === 1) {
      const t = action.targets;
      if (!Array.isArray(t) || t.length !== 2 || t[0] === t[1] || !t.every(valid)) return fail('Chọn 2 người để ghép đôi.');
      a.targets = [...t];
    } else if (r === 'phuthuy') {
      const bitten = victims(s);
      if (!bitten.length) return fail('Chờ bầy Sói chọn xong đã.');
      if (action.save && !s.potions.save) return fail('Bình cứu đã dùng.');
      if (action.poison && (!s.potions.poison || !valid(action.poison))) return fail('Không dùng được bình độc.');
      if (action.save && action.save !== true && !bitten.includes(action.save)) return fail('Chỉ cứu được người vừa bị cắn.');
      a.save = action.save === true ? bitten[0] : action.save || null; // đêm cắn 2 người thì bình cứu chỉ cứu 1 người, Phù thuỷ chọn
      a.poison = action.poison || null;
    } else {
      if (action.ready !== true) return fail('Bấm "Tôi đã sẵn sàng".');
      a.ready = true;
    }
  }
  s.acts[id] = a;
  if (s.players.filter((p) => p.alive).every((p) => nightDone(s, p))) return { ok: true, state: endNight(s, now) };
  return { ok: true, state: s };
}

export const nextTimer = (s) => (s.phase === 'talk' && !s.winner ? s.until : null);

export function onTimer(state, now) {
  if (state.phase !== 'talk' || now < state.until) return state;
  return { ...state, phase: 'vote', until: null };
}

// Bỏ qua người chậm/offline: phần còn thiếu tính là "không làm gì".
export function forceSkip(state, rng = Math.random, now = Date.now()) {
  if (state.winner) return state;
  const s = structuredClone(state);
  if (s.phase === 'night') return endNight(s, now);
  if (s.phase === 'dawn') return resolveNight(s, now); // quản trò offline: công bố thay
  if (s.phase === 'elect' || s.phase === 'vote') return resolveVotes(s, now, rng);
  if (s.phase === 'talk') { s.phase = 'vote'; s.until = null; return s; }
  if (s.phase === 'tie') { const t = s.tieIds[Math.floor(rng() * s.tieIds.length)]; s.tieIds = null; lynch(s, t); return proceed(s, now); }
  const q = s.queue.shift();
  if (q?.kind === 'successor') { const pool = aliveIds(s); s.elder = pool[Math.floor(rng() * pool.length)] || null; }
  return proceed(s, now);
}

function waitingOn(s) {
  if (s.phase === 'night') return s.players.filter((p) => p.alive && !nightDone(s, p)).map((p) => p.id);
  if (s.phase === 'dawn') return [s.gm];
  if (s.phase === 'elect' || s.phase === 'vote') return voters(s).filter((v) => !(v in s.votes));
  if (s.phase === 'tie') return [s.elder];
  if (s.queue[0]) return [s.queue[0].id];
  return [];
}

export function viewFor(s, id) {
  const p = P(s, id), isGm = !!s.gm && id === s.gm;
  if (!p && !isGm) return null;
  const v = {
    phase: s.phase, night: s.night, day: s.day, hostId: s.hostId, gm: s.gm || null,
    me: isGm ? { id } : { id, role: p.role, alive: p.alive, wolf: p.wolf, converted: !!p.converted, scarred: !!p.scarred },
    players: s.players.map((x) => ({ id: x.id, alive: x.alive, fool: !!x.shown })), // fool: Thằng ngốc đã lộ mặt (cả làng biết)
    elder: s.elder, drugged: s.drugged, news: s.news, until: s.until,
    tieIds: s.tieIds, pick: s.queue[0] || null, winner: s.winner, winTeam: s.winTeam,
    myAct: s.phase === 'night' ? s.acts[id] || null : null,
  };
  if (s.phase === 'elect' || s.phase === 'vote') { v.votes = tally(s).n; v.myVote = s.votes[id]; }
  // Danh sách người đang được chờ ban đêm chỉ gửi cho chủ bàn (để bỏ qua người offline) và quản trò.
  if (s.phase !== 'night' || id === s.hostId || isGm) v.waitingOn = waitingOn(s);
  if (isGm || s.winner || (!p.alive && !s.queue.some((q) => q.id === id))) v.roles = rolesOf(s); // còn phải bắn / chọn người kế thì chưa cho xem
  if (isGm) {
    v.acts = s.phase === 'night' ? s.acts : {};
    v.history = (s.phase === 'dawn' ? resolveNight(structuredClone(s), 0) : s).history; // chờ công bố: tính thử trên bản sao để quản trò đọc trước
    return v;
  }
  if (s.lovers?.includes(id)) v.lover = s.lovers.find((x) => x !== id);
  if (p.alive && p.wolf) {
    v.wolves = { ids: s.players.filter((x) => x.wolf).map((x) => x.id), picks: {}, picks2: {}, two: biteTwo(s), curseUsed: s.curseUsed };
    wolves(s).forEach((w) => { v.wolves.picks[w.id] = s.acts[w.id]?.target || null; v.wolves.picks2[w.id] = s.acts[w.id]?.target2 || null; });
  }
  if (p.role === 'tientri') v.seer = s.seerLog[id] || [];
  if (p.role === 'thamtu') v.detective = s.detLog?.[id] || [];
  if (p.role === 'taysai') v.masters = s.players.filter((x) => x.wolf).map((x) => x.id); // Tay sai biết Sói, Sói không biết Tay sai
  if (p.role === 'baove') v.guardLast = s.guardLast;
  if (p.role === 'phuthuy' && p.alive) v.witch = { victim: s.phase === 'night' ? consensus(s) : null, victims: s.phase === 'night' ? victims(s) : [], potions: s.potions };
  return v;
}
