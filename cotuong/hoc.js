// Trang Học thế cờ cờ tướng (ANam chốt): giải thế cờ + học khai cuộc, chơi một mình với máy. Phần chung ở shared/learn.js.
import { learnPage } from '../shared/learn.js';
import { learnGame } from './lessons.js';
import { boardSvg, ui } from './board.js';
import { botAction } from './bot.js';
import { workerBot } from '../shared/botworker.js';

learnPage(document.getElementById('app'), { ...learnGame, boardSvg, ui, bot: workerBot(new URL('./ai-worker.js', import.meta.url), botAction) });
