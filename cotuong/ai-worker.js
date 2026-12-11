// Chạy bot trong Web Worker (xem shared/botworker.js): nhận góc nhìn + mức bot, trả nước đi.
import { botAction } from './bot.js';

onmessage = (e) => postMessage({ id: e.data.id, action: botAction(e.data.v, e.data.level) });
