/* Search quality tests: the right tool must come first for the ways people really type. */
const path = require('path');
global.window = {};
require('../app/tools.js');
const S = require('../hey-search.js');
const tools = window.HEY_TOOLS.filter(t => !t.hide || true);
let failed = 0;
const top = (q, n = 1) => S.search(tools, q).slice(0, n).map(t => t.id);
function expect(q, id, within = 1) {
  const got = top(q, within);
  if (got.includes(id)) console.log('PASS:', JSON.stringify(q), '->', id);
  else { failed++; console.error('FAIL:', JSON.stringify(q), 'expected', id, 'in top', within, 'got', top(q, 4).join(', ') || '(nothing)'); }
}
const CASES = [
  ['bg remove', 'background-removal'], ['remove bg', 'background-removal'], ['remove background', 'background-removal'], ['backgrnd removal', 'background-removal'],
  ['cutout', 'background-removal'], ['transparent png', 'background-removal'], ['bgr', 'background-removal'], ['erase background', 'background-removal'],
  ['compress photo', 'image-compress'], ['reduce image size', 'image-compress'], ['shrink pic', 'image-compress'], ['compres', 'image-compress'],
  ['jpg to pdf', 'image-to-pdf-converter'], ['photos to pdf', 'image-to-pdf-converter'], ['make pdf', 'image-to-pdf-converter'],
  ['qr code maker', 'barcode-generate'], ['create qr', 'barcode-generate'], ['scan qr', 'qr-scanner'], ['barcode reader', 'qr-scanner'],
  ['scan document', 'document-scanner'], ['scan paper to pdf', 'document-scanner'],
  ['mp3', 'music-player'], ['songs', 'music-player'], ['play music', 'music-player'], ['movie', 'video-player'], ['mp4', 'video-player'], ['live tv', 'video-player'],
  ['voice recorder', 'recorder'], ['record screen', 'recorder'], ['mic', 'recorder'],
  ['password', 'password-generator'], ['pw gen', 'password-generator'], ['strong pass', 'password-generator'],
  ['emi', 'calculator'], ['gst', 'calculator'], ['bmi', 'calculator'], ['sin cos', 'scientific-calculator'],
  ['convert units', 'unit-converter'], ['kg to lb', 'unit-converter'],
  ['pomodoro', 'focus-timer'], ['wake me', 'alarm-clock'], ['countdown', 'countdown-timers'],
  ['todo', 'notes-to-do-list'], ['tasks', 'notes-to-do-list'], ['budget', 'expense-tracker'], ['spending', 'expense-tracker'],
  ['streak', 'habit-tracker'], ['time zone', 'world-clock'], ['stopwatch', 'world-clock'],
  ['json', 'json-formatter'], ['base64', 'encoder-hash'], ['hex color', 'color-picker'], ['md editor', 'markdown-editor'],
  ['resize image', 'image-resizer'], ['rotate photo', 'image-resizer'], ['torch', 'flashlight'], ['speed test', 'internet-speed'], ['pin code', 'earth-zipcode'],
  ['sleep', 'sleep-calculator'], ['bedtime', 'sleep-calculator'], ['breath', 'breathing'], ['tasbih', 'tally-counter'], ['split', 'split-bills'],
  ['age', 'date-calculator'], ['days between dates', 'date-calculator'], ['wpm', 'typing-test'], ['dice', 'dice-roller'], ['roulette', 'spin-wheel'],
  ['anti theft', 'charge-guard'], ['stolen phone', 'charge-guard'], ['gps photo', 'geo-camera'], ['photo editor', 'emulsion'], ['loop', 'video-loop'],
  ['clipboard', 'clipboard-manager'], ['free space', 'storage-analyzer'], ['permissions', 'privacy-dashboard'], ['north', 'compass'], ['level', 'spirit-level'],
  ['download video', 'media-downloads'], ['wordcount', 'word-counter'], ['calculater', 'calculator'], ['recoder', 'recorder']
];
CASES.forEach(([q, id]) => expect(q, id, 1));
/* every tool is found by its own full name, first */
tools.forEach(t => expect(t.name, t.id, 1));
/* and by its name with one typo, within the top 3 */
tools.forEach(t => { const n = t.name.toLowerCase(); if (n.length >= 6) expect(n.slice(0, 3) + n.slice(4), t.id, 3); });
/* nonsense finds nothing; empty keeps everything */
['zzzzqx', 'qwertyuiop'].forEach(q => { if (top(q, 5).length) { failed++; console.error('FAIL: nonsense matched', q, top(q, 3)); } else console.log('PASS: no match for', q); });
if (S.search(tools, '').length !== tools.length) { failed++; console.error('FAIL: empty query must keep all tools'); } else console.log('PASS: empty query keeps all tools');
if (failed) { console.error(failed + ' search test(s) failed'); process.exit(1); } else console.log('All search tests passed');
