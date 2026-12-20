/* BD Land Solution — হিন্দু উত্তরাধিকার (দায়ভাগ) টুল */
(function () {
  'use strict';
  const U = window.BhumiUI, C = window.Core, HD = window.HinduDaya, SH = window.BhumiShared, { h, panel, table, bn, field, unitSelect } = U;
  const bd = n => C.toBnDigits(String(n));
  const GR = [['পুত্র, অধস্তন বংশধর ও স্ত্রী', 1, 4], ['কন্যা ও কন্যার পুত্র', 5, 6], ['পিতা-মাতা', 7, 8], ['ভাই ও তাদের বংশধর', 9, 12], ['অন্যান্য সপিণ্ড (উর্ধ্বতন ও মাতৃপক্ষ)', 13, 99]];
  U.tool('hindu', '🕉️', 'উত্তরাধিকার (হিন্দু)', 'দায়ভাগ · সপিণ্ড ক্রম', 'দলিল ও উত্তরাধিকার', () => {
    const sel = {}, ps = [], out = h('div'), box = h('div');
    const total = field('মোট জমি (ঐচ্ছিক)'), unit = unitSelect('shotok');
    const counter = hr => { const v = h('b', { class: 'cnt' }, '০'); const set = n => { n = Math.max(0, Math.min(20, n)); sel[hr.id] = n; v.textContent = bd(n); row.classList.toggle('on', n > 0); }; const row = h('div', { class: 'hrow' }, h('span', {}, hr.bn), h('div', { class: 'hc' }, h('button', { class: 'chip', onclick() { set((sel[hr.id] || 0) - 1); } }, '−'), v, h('button', { class: 'chip', onclick() { set((sel[hr.id] || 0) + 1); } }, '+'))); return row; };
    const groups = GR.map(([t, a, b], gi) => { const rows = HD.HEIRS.filter(x => x.p >= a && x.p <= b).map(counter); return h('details', gi < 3 ? { open: '' } : {}, h('summary', {}, t + ' (' + bd(rows.length) + ')'), ...rows); });
    const psBox = h('div'), drawPs = () => psBox.replaceChildren(...ps.map((q, i) => h('div', { class: 'row', style: 'margin-bottom:8px' }, h('span', { style: 'align-self:center;white-space:nowrap' }, bd(i + 1) + 'ম মৃত পুত্র'), h('input', { placeholder: 'বিধবা', inputmode: 'numeric', value: q.widow, style: 'max-width:80px', oninput(e) { q.widow = +C.toEnDigits(e.target.value) || 0; } }), h('input', { placeholder: 'পুত্র', inputmode: 'numeric', value: q.grandson, style: 'max-width:80px', oninput(e) { q.grandson = +C.toEnDigits(e.target.value) || 0; } }), h('button', { class: 'chip', onclick() { ps.splice(i, 1); drawPs(); } }, '✕'))));
    const run = () => {
      out.replaceChildren(); const s = {}; Object.keys(sel).forEach(k => { if (sel[k] > 0) s[k] = sel[k]; });
      if (!Object.keys(s).length && !ps.length) { out.append(h('div', { class: 'err' }, 'অন্তত একজন ওয়ারিশ বাছুন')); return; }
      const T = total.el.value.trim() ? C.parseNum(total.el.value) : null; const r = HD.calc(s, ps.length ? ps : []); if (!r.length) { out.append(h('div', { class: 'err' }, 'ওয়ারিশ পাওয়া যায়নি')); return; }
      const res = h('div', { class: 'res' }), win = r.filter(x => x.isHeir), lose = r.filter(x => !x.isHeir);
      res.append(table(win.map(x => [x.name, x.num + '/' + x.den + ' = ' + bn(x.num / x.den * 100, 3) + '%' + (T ? ' · ' + bn(T * x.num / x.den, 4) + ' ' + C.UNIT_LABEL[unit.value] : '')]).map(a => [a[0], C.toBnDigits(a[1])])));
      win.forEach(x => res.append(h('p', { class: 'note' }, bd('• ' + x.name + ': ' + x.reason))));
      if (lose.length) res.append(h('div', { class: 'sec' }, 'বঞ্চিত'), table(lose.map(x => [x.name, bd(x.reason)])));
      res.append(h('p', { class: 'note' }, 'নিয়ম: আপনার নিজের হিন্দু উত্তরাধিকার অ্যাপের (দায়ভাগ) ক্রম অনুযায়ী। জটিল মামলায় আইনজীবীর দেখে নিন।'), h('button', { class: 'btn small sec2', onclick() { try { SH.printReport('হিন্দু উত্তরাধিকার হিসাব', res.cloneNode(true)); } catch (e) { alert(e.message); } } }, 'প্রিন্ট / PDF'));
      out.append(res);
    };
    box.append(h('p', { class: 'note' }, 'যে ওয়ারিশ আছেন তাঁদের সংখ্যা বাছুন। প্রতিটি মৃত পুত্রের বিধবা ও সন্তান আলাদা দেখাতে নিচে "মৃত পুত্রের পরিবার" যোগ করুন।'), ...groups,
      h('div', { class: 'sec' }, 'মৃত পুত্রের পরিবার'), psBox, h('button', { class: 'btn sec2 small', onclick() { ps.push({ widow: 0, grandson: 0 }); drawPs(); } }, '+ মৃত পুত্র যোগ'),
      h('div', { class: 'row', style: 'margin-top:12px' }, total.wrap, h('div', {}, h('label', {}, 'একক'), unit)), h('button', { class: 'btn', onclick: run }, 'অংশ নির্ণয়'));
    return [panel(box), out];
  });
})();
