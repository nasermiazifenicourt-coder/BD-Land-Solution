const { JSDOM } = require('/tmp/smoke/node_modules/jsdom');
const fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../web');
const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8').replace(/<script src="[^"]+"><\/script>/g, '');
const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://localhost/', pretendToBeVisual: true });
const w = dom.window; const errs = [];
w.addEventListener('error', e => errs.push(e.message));
w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: () => () => {}, set: () => true });
w.fetch = () => Promise.reject(new Error('Failed to fetch'));
w.localStorage.setItem('bhumi_session_v1', JSON.stringify({ token: 'x', name: 'পরীক্ষা', verifiedAt: Date.now() }));
w.URL.createObjectURL = () => 'blob:x'; w.HTMLAnchorElement.prototype.click = () => {}; w.scrollTo = () => {}; w.alert = () => {}; w.confirm = () => true; w.print = () => { w.__printed = true; };
w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : () => {}, set: () => true });
['core.js', 'divide.js', 'auth.js', 'engines2.js', 'app.js', 'tools2.js', 'tools3.js', 'tools4.js', 'hindu2.js', 'tools6.js', 'tools5.js'].forEach(f => w.eval(fs.readFileSync(path.join(W, f), 'utf8')));
w.dispatchEvent(new w.Event('load'));
const d = w.document;
const tiles = [...d.querySelectorAll('.tile')]; console.log('টাইল:', tiles.length);
let ok = 0;
for (let i = 0; i < tiles.length; i++) {
  d.querySelectorAll('.tile')[i].click();
  const t = d.getElementById('title').textContent;
  const btns = [...d.querySelectorAll('.btn')]; // খালি ইনপুটে চালালে ত্রুটি বার্তা আসবে, ক্র্যাশ নয়
  btns.forEach(b => b.click());
  console.log(' -', t, '| বোতাম', btns.length, '| বার্তা:', (d.querySelector('.err') || {}).textContent || 'ok'); ok++;
  d.querySelector('.back').click();
}
// বাস্তব ইনপুটে দুটি টুল
d.querySelectorAll('.tile')[0].click();
const inp = d.querySelector('input'); inp.value = '5'; d.querySelector('.btn').click();
console.log('একক ফল সারি:', d.querySelectorAll('.res tr').length);
d.querySelector('.back').click();
const idx = [...d.querySelectorAll('.tile')].findIndex(t => t.textContent.includes('জমি ভাগ (যেকোনো'));
d.querySelectorAll('.tile')[idx].click();
d.querySelector('textarea').value = '0 0\n100 0\n100 100\n0 100';
d.querySelectorAll('input')[2].value = '1:1';
d.querySelector('.btn').click();
console.log('ভাগ ফল:', [...d.querySelectorAll('.res td')].map(x => x.textContent).slice(0, 4).join(' | '));
console.log('JS ত্রুটি:', errs.length ? errs : 'নেই');

/* ----- নতুন টুলের বাস্তব ইনপুট ----- */
d.querySelector('.back').click();
function openTool(label) { const i = [...d.querySelectorAll('.tile')].findIndex(t => t.textContent.includes(label)); if (i < 0) throw new Error('টুল নেই: ' + label); d.querySelectorAll('.tile')[i].click(); }
function back() { d.querySelector('.back').click(); }
function setVals(vals) { const ins = [...d.querySelectorAll('main input, main textarea')].filter(x => x.type !== 'file' && x.type !== 'range' && x.type !== 'checkbox'); Object.keys(vals).forEach(k => { ins[k].value = vals[k]; }); }
// কোয়াড মাস্টার: ১০০ ফুট × ৫০ ফুট আয়ত
openTool('কোয়াড মাস্টার'); setVals({ 0: '100', 1: '50', 2: '100', 3: '50' });
d.querySelector('.btn').click();
console.log('QUAD:', [...d.querySelectorAll('.res .big')].map(x => x.textContent).join(), '| ত্রুটি:', (d.querySelector('.err') || {}).textContent || 'নেই');
// ভাগ ১:১
const btns = [...d.querySelectorAll('.btn')]; btns[1].click();
console.log('QUAD ভাগ:', [...d.querySelectorAll('.res td')].map(x => x.textContent).filter(x => /শতক/.test(x)).slice(-2).join(' | '));
back();
openTool('উত্তরাধিকার (মুসলিম)'); // স্ত্রী ১, পুত্র ১, কন্যা ১
const fin = [...d.querySelectorAll('main input')].filter(x => x.type !== 'checkbox'); fin[1].value = '1'; fin[2].value = '1'; fin[3].value = '1';
d.querySelector('.btn').click(); console.log('ফারায়েজ:', [...d.querySelectorAll('.res td')].map(x => x.textContent).join(' | ').slice(0, 220)); back();
openTool('উত্তরাধিকার (হিন্দু)'); const hi = [...d.querySelectorAll('main input')]; hi[0].value = '1'; hi[1].value = '2'; d.querySelector('.btn').click(); console.log('হিন্দু:', [...d.querySelectorAll('.res td')].map(x => x.textContent).join(' | ').slice(0, 160)); back();
openTool('খতিয়ান বিশ্লেষণ'); // একজন মালিক ১/২ এবং একটি দাগ
{ const ins = [...d.querySelectorAll('main input, main select')]; const ev = n => n.dispatchEvent(new w.Event('input', { bubbles: true }));
  const named = [...d.querySelectorAll('.card input')]; named[0].value = 'ক'; ev(named[0]); named[1].value = '1/2'; ev(named[1]); named[2].value = '১০'; ev(named[2]); named[3].value = 'ভিটা'; ev(named[3]); named[4].value = '30'; ev(named[4]); named[5].value = '20'; ev(named[5]); }
[...d.querySelectorAll('.btn')].find(b => b.textContent === 'বিশ্লেষণ করুন').click(); console.log('খতিয়ান:', [...d.querySelectorAll('.res td')].map(x => x.textContent).join(' | ').slice(0, 220), '|', (d.querySelector('.err') || {}).textContent || ''); back();
openTool('সার্ভেয়ার মেমো'); { const t = d.querySelector('main input[placeholder^="মামলা"]'); t.value = 'পরীক্ষা কাজ'; d.querySelector('.btn').click(); } console.log('মেমো কার্ড:', d.querySelectorAll('.card').length); back();
['ম্যাপের স্কেল', 'KML তৈরি', 'ম্যাপ ছবিতে মাপ', 'ম্যাপ ক্লিনার', 'রিপোর্টের হেডার', 'জমির সকল সূত্র'].forEach(l => { openTool(l); console.log('খোলা:', l); back(); });
console.log('নতুন টাইল মোট:', d.querySelectorAll('.tile').length, '| JS ত্রুটি:', errs.length ? errs : 'নেই');
