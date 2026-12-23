// Âm thanh dùng chung cho mọi game (ANam chốt đợt 1). Tiếng tự tổng hợp bằng Web Audio, không tải file nào.
// Nút 🔊 / 🔇 ở góc phải thanh tiêu đề; tắt / bật lưu trên máy này, dùng chung mọi game (bg.mute).
import { el, store } from './lobby.js';

let ctx = null, hiss = null;
let muted = store.get('bg.mute') === '1';

// Trình duyệt chỉ cho phát tiếng sau khi người dùng chạm; iPhone còn tự ngắt khi có cuộc gọi, nên lần chạm nào cũng thử mở lại.
function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || muted) return;
  ctx ||= new AC();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
// Mở bộ âm thanh mất khoảng 60ms nên làm từ lúc chạm xuống, khỏi khựng lúc nhấc tay; pointerup và click vẫn cần để điện thoại cho phát tiếng.
['pointerdown', 'pointerup', 'click', 'keydown'].forEach((t) => document.addEventListener(t, unlock, true));

function out(at, len, vol) { // âm lượng tắt dần từ vol về 0
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + len);
  g.connect(ctx.destination);
  return g;
}
function tone(at, freq, len, vol, { to = freq, type = 'sine' } = {}) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len);
  o.connect(out(at, len, vol));
  o.start(at); o.stop(at + len);
}
function noise(at, freq, len, vol, type = 'bandpass') {
  if (!hiss) {
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = hiss; f.type = type; f.frequency.value = freq;
  s.connect(f); f.connect(out(at, len, vol));
  s.start(at, Math.random() * 0.3, len);
}
const knock = (t, vol = 0.5) => { noise(t, 1400, 0.05, vol); tone(t, 260, 0.08, vol * 0.6, { to: 140 }); };

// t: giờ bắt đầu. Quân cờ trượt ~0,24 giây (shared/motion.js) nên tiếng gõ kêu lúc quân tới nơi.
const SOUNDS = {
  tap: (t) => noise(t, 2200, 0.03, 0.25),
  wrong: (t) => tone(t, 190, 0.16, 0.2, { to: 130, type: 'triangle' }),
  move: (t) => knock(t + 0.18),
  capture: (t) => { knock(t + 0.18, 0.7); knock(t + 0.27, 0.45); },
  check: (t) => { knock(t + 0.18); tone(t + 0.26, 740, 0.14, 0.18, { type: 'triangle' }); tone(t + 0.4, 740, 0.22, 0.18, { type: 'triangle' }); },
  card: (t) => noise(t, 3200, 0.09, 0.3, 'highpass'),
  dice: (t) => [0, 0.09, 0.17, 0.28, 0.4, 0.55].forEach((d, i) => noise(t + d, 1700 + 250 * (i % 3), 0.045, 0.5 - i * 0.05)),
  gallop: (t) => [0.05, 0.17, 0.29, 0.41].forEach((d, i) => noise(t + d, i % 2 ? 900 : 1200, 0.05, 0.4)),
  kick: (t) => { SOUNDS.gallop(t); tone(t + 0.5, 700, 0.35, 0.22, { to: 180, type: 'triangle' }); },
  coin: (t) => { tone(t, 988, 0.08, 0.14); tone(t + 0.08, 1319, 0.25, 0.14); },
  boom: (t) => { noise(t, 500, 0.7, 0.8, 'lowpass'); tone(t, 110, 0.5, 0.6, { to: 40 }); },
  turn: (t) => { tone(t, 660, 0.12, 0.14); tone(t + 0.11, 880, 0.2, 0.14); },
  night: (t) => { tone(t, 330, 0.5, 0.18); tone(t + 0.35, 220, 0.9, 0.18); },
  bell: (t) => { tone(t, 784, 0.8, 0.16); tone(t, 1568, 0.4, 0.06); },
  win: (t) => [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.12, f, i === 3 ? 0.5 : 0.16, 0.18, { type: 'triangle' })),
  end: (t) => { tone(t, 440, 0.2, 0.15, { type: 'triangle' }); tone(t + 0.18, 349, 0.4, 0.15, { type: 'triangle' }); },
};

// Chưa mở được tiếng hoặc tab đang ẩn thì bỏ qua: khỏi dồn cả loạt tiếng lúc quay lại.
export function play(name, delay = 0) {
  if (muted || !ctx || ctx.state !== 'running' || document.hidden) return;
  SOUNDS[name]?.(ctx.currentTime + 0.01 + delay);
}

export function soundButton() {
  const b = el('button', { class: 'icon-btn', type: 'button', onclick: () => {
    muted = !muted;
    store.set('bg.mute', muted ? '1' : null);
    draw();
    if (!muted) { unlock(); setTimeout(() => play('turn'), 80); } // cho nghe thử
  } });
  const draw = () => {
    b.textContent = muted ? '🔇' : '🔊';
    b.title = muted ? 'Bật tiếng' : 'Tắt tiếng';
    b.setAttribute('aria-label', b.title);
  };
  draw();
  return b;
}
