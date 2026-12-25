// Bot Ma Sói: để chủ bàn chơi thử một mình hoặc cho đủ 5 người, không phải để đấu trí. Chỉ dùng góc nhìn của ghế nó (viewFor), như người chơi.
// Trả null khi lúc này không có việc: Ma Sói giấu danh sách đang chờ ban đêm nên bot tự xét (botDue ở main.js).
const isBot = (id) => id.startsWith('bot-'); // mã ghế bot do shared/lobby.js đặt

export function botAction(v, _level, rng = Math.random) {
  const me = v.me.id;
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const two = (a) => { const x = pick(a); return [x, pick(a.filter((y) => y !== x))]; };
  const alive = v.players.filter((p) => p.alive).map((p) => p.id);
  const others = alive.filter((id) => id !== me);
  const friends = [...(v.wolves?.ids || v.masters || []), v.lover]; // người bot biết là cùng phe: không cắn, không treo, không bắn
  const foes = others.filter((id) => !friends.includes(id));
  const target = () => pick(foes.length ? foes : others);

  if (v.pick?.id === me && (v.phase === 'hunter' || v.phase === 'successor')) return { type: 'pick', target: target() };
  if (v.phase === 'tie' && v.elder === me) return { type: 'pick', target: pick(v.tieIds.filter((id) => foes.includes(id))) ?? pick(v.tieIds) };
  if (!v.me.alive) return null;

  if (v.phase === 'elect' || v.phase === 'vote') {
    if (!v.waitingOn.includes(me)) return null;
    if (v.phase === 'elect') return { type: 'vote', target: pick(alive) };
    const wolf = v.seer?.find((x) => x.wolf && foes.includes(x.target))?.target; // Tiên tri đã soi ra Sói
    const top = foes.filter((id) => v.votes[id]).sort((a, b) => v.votes[b] - v.votes[a])[0]; // hùa theo số đông để làng bớt hoà phiếu
    return { type: 'vote', target: wolf ?? (top && rng() < 0.5 ? top : target()) };
  }
  if (v.phase !== 'night') return null;

  if (v.me.wolf) {
    const { ids, picks, picks2, two: double, curseUsed } = v.wolves;
    const mates = ids.filter((id) => id !== me && alive.includes(id));
    // Có người thật trong bầy thì chờ và cắn theo người đó; toàn bot thì theo con chọn trước.
    const human = mates.find((id) => !isBot(id));
    const lead = human ?? mates.find((id) => picks[id]);
    if (human && !picks[human]) return null;
    if (v.myAct && (!lead || (picks[lead] === picks[me] && picks2[lead] === picks2[me]))) return null;
    const prey = alive.filter((id) => !ids.includes(id));
    const bite = lead ? [picks[lead], picks2[lead]] : double ? two(prey) : [pick(prey)];
    return { type: 'night', ...(double ? { targets: bite } : { target: bite[0] }),
      ...(v.me.role === 'soinguyen' && !double && !curseUsed ? { curse: rng() < 0.3 } : {}),
      ...(v.me.role === 'soigayme' ? { drug: target() } : {}) };
  }
  if (v.myAct) return null;
  switch (v.me.role) {
    case 'tientri': { const fresh = others.filter((id) => !v.seer.some((x) => x.target === id)); return { type: 'night', target: pick(fresh.length ? fresh : others) }; }
    case 'thamtu': return others.length > 1 ? { type: 'night', targets: two(others) } : null;
    case 'baove': return { type: 'night', target: pick(alive.filter((id) => id !== v.guardLast)) };
    case 'cupid': return v.night === 1 ? { type: 'night', targets: two(alive) } : { type: 'night', ready: true };
    case 'phuthuy': {
      const { victims, potions } = v.witch;
      if (!victims.length) return null; // chờ bầy Sói chọn xong
      return { type: 'night', save: potions.save && (victims.includes(me) || rng() < 0.4) ? (victims.includes(me) ? me : victims[0]) : null,
        poison: potions.poison && foes.length && rng() < 0.15 ? pick(foes) : null };
    }
    default: return { type: 'night', ready: true };
  }
}
