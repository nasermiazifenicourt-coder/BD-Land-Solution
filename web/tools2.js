/* BD Land Solution — দ্বিতীয় টুল সেট (নিজস্ব কোড) */
(function () {
  'use strict';
  const U = window.BhumiUI, C = window.Core, E = window.E2, D = window.Divide;
  const { h, field, table, areaRows, runner, need, num, bn, panel, tool, prefs, savePrefs } = U;
  const bd = n => C.toBnDigits(String(n));
  const SHARED = (window.BhumiShared = window.BhumiShared || {});
  const G1 = 'জরিপ ও ম্যাপ', G2 = 'দলিল ও উত্তরাধিকার', G3 = 'অফিস ও সূত্র';
  const SHOTOK = 435.6;

  /* ---------- ফাইল সেভ / প্রিন্ট (অ্যান্ড্রয়েড ব্রিজ থাকলে সেটা, নইলে ব্রাউজার) ---------- */
  function saveFile(name, mime, data, isB64) {
    if (window.AndroidBridge && window.AndroidBridge.save) { window.AndroidBridge.save(name, mime, data, !!isB64); return; }
    const blob = isB64 ? new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: mime }) : new Blob([data], { type: mime });
    const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove();
  }
  function printReport(title, node) {
    const pa = document.getElementById('printArea'), r = prefs.reporter || {};
    const head = h('div', { class: 'ph' }, h('h2', {}, title),
      h('div', { class: 'phs' }, [r.name, r.desig, r.addr, r.phone].filter(Boolean).join(' · ')),
      h('div', { class: 'phs' }, 'তারিখ: ' + new Date().toLocaleDateString('bn-BD')), h('hr'));
    pa.replaceChildren(head, node.cloneNode(true), h('p', { class: 'pf' }, 'BD Land Solution দিয়ে তৈরি। মাঠের মাপ ও কাগজ মিলিয়ে নিয়ে ব্যবহার করুন।'));
    if (window.AndroidBridge && window.AndroidBridge.print) window.AndroidBridge.print(title); else window.print();
  }
  SHARED.printReport = printReport; SHARED.saveFile = saveFile;
  const RKEY = 'bhumi_report_v1';
  function addToReport(title, node) {
    let a = []; try { a = JSON.parse(localStorage.getItem(RKEY) || '[]'); } catch (e) {}
    a.push({ id: Date.now() + '' + Math.floor(Math.random() * 999), title, html: node.innerHTML });
    try { localStorage.setItem(RKEY, JSON.stringify(a)); alert('রিপোর্টে যোগ হয়েছে (প্রিন্ট স্টুডিওতে দেখুন)'); } catch (e) { alert('জায়গা নেই, কিছু অংশ মুছুন'); }
  }
  const reportBtns = (title, getNode) => h('div', { class: 'row noprint' }, act('প্রিন্ট / PDF', () => { try { printReport(title, getNode()); } catch (e) { alert('আগে হিসাব করুন'); } }), act('রিপোর্টে যোগ', () => { try { addToReport(title, getNode()); } catch (e) { alert('আগে হিসাব করুন'); } }));
  const sqftBoth = a => bn(a, 2) + ' বর্গফুট · ' + bn(a / SHOTOK, 4) + ' শতক';
  const act = (label, fn, cls) => h('button', { class: 'btn small ' + (cls || 'sec2'), onclick: fn }, label);
  function onEdge(P, pt) {
    let best = null;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
      let t = ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / L2; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(a[0] + t * dx - pt[0], a[1] + t * dy - pt[1]);
      if (!best || d < best.d) best = { d, i, along: t * Math.sqrt(L2) };
    });
    return best;
  }

  /* ================= QuadMaster ================= */
  tool('quad', '◻️', 'কোয়াড মাস্টার', 'চার বাহু → ক্ষেত্রফল, ভাগ, রিপোর্ট', G1, () => {
    const mode = h('select', {}, h('option', { value: 'ftin' }, 'ফুট.ইঞ্চি (১২০.১১ = ১২০ ফুট ১১ ইঞ্চি)'), h('option', { value: 'ft' }, 'দশমিক ফুট'), h('option', { value: 'm' }, 'মিটার'));
    mode.value = prefs.lenMode || 'ftin'; mode.onchange = () => { prefs.lenMode = mode.value; savePrefs(); };
    const fN = field('উত্তর বাহু (AB)', { placeholder: '120.11' }), fE = field('পূর্ব বাহু (BC)'), fS = field('দক্ষিণ বাহু (CD)'), fW = field('পশ্চিম বাহু (DA)');
    const method = h('select', {}, h('option', { value: 'cyclic' }, 'ব্রহ্মগুপ্ত (বৃত্তস্থ ধরে)'), h('option', { value: 'AC' }, 'কর্ণ AC (উত্তর-পশ্চিম↔দক্ষিণ-পূর্ব) জানা আছে'), h('option', { value: 'BD' }, 'কর্ণ BD (উত্তর-পূর্ব↔দক্ষিণ-পশ্চিম) জানা আছে'), h('option', { value: 'angleA' }, 'A কোণ (ডিগ্রি) জানা আছে'), h('option', { value: 'avg' }, 'গড় পদ্ধতি (শুধু আনুমানিক)'));
    const extra = field('কর্ণ / কোণ'), out = h('div'), cv = h('canvas', { width: 640, height: 420, class: 'cv' });
    const wts = field('ভাগের অনুপাত (যেমন 1:1:2)', { value: '1:1' });
    const dirSel = h('select', {}, h('option', { value: '0' }, 'উত্তর বাহুর সমান্তরাল রেখা'), h('option', { value: '1' }, 'পূর্ব বাহুর সমান্তরাল রেখা'), h('option', { value: '2' }, 'দক্ষিণ বাহুর সমান্তরাল রেখা'), h('option', { value: '3' }, 'পশ্চিম বাহুর সমান্তরাল রেখা'));
    const divOut = h('div'); let last = null;
    const L = f => { const v = E.parseLen(f.el.value, mode.value); if (!isFinite(v) || v <= 0) throw new Error('"' + f.wrap.firstChild.textContent + '" সঠিকভাবে দিন'); return v; };
    function draw(q, s) {
      const g = cv.getContext('2d'); g.clearRect(0, 0, 640, 420);
      if (!q.coords) { g.fillStyle = '#66756f'; g.font = '16px sans-serif'; g.fillText('গড় পদ্ধতিতে আকৃতি নির্ধারিত হয় না', 150, 210); return; }
      const P = q.coords, xs = P.map(p => p[0]), ys = P.map(p => p[1]), mnx = Math.min(...xs), mxx = Math.max(...xs), mny = Math.min(...ys), mxy = Math.max(...ys);
      const sc = Math.min(520 / ((mxx - mnx) || 1), 300 / ((mxy - mny) || 1)), X = x => 60 + (x - mnx) * sc, Y = y => 60 + (y - mny) * sc;
      g.fillStyle = '#e7f1ee'; g.strokeStyle = '#0f5c4d'; g.lineWidth = 2.5; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.closePath(); g.fill(); g.stroke();
      g.setLineDash([6, 5]); g.strokeStyle = '#d98a1c'; g.lineWidth = 1.5; g.beginPath(); const k = q.diagKind === 'AC' ? [0, 2] : [1, 3]; g.moveTo(X(P[k[0]][0]), Y(P[k[0]][1])); g.lineTo(X(P[k[1]][0]), Y(P[k[1]][1])); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#1d2b27'; g.font = 'bold 15px sans-serif'; ['A', 'B', 'C', 'D'].forEach((n, i) => g.fillText(n, X(P[i][0]) + (i === 0 || i === 3 ? -18 : 8), Y(P[i][1]) + (i < 2 ? -8 : 18)));
      g.font = '13px sans-serif'; g.fillStyle = '#0f5c4d'; g.textAlign = 'center'; const lens = [s.N, s.E, s.S, s.W];
      const cx = P.reduce((a, p) => a + X(p[0]), 0) / 4, cy = P.reduce((a, p) => a + Y(p[1]), 0) / 4;
      P.forEach((p, i) => { const b = P[(i + 1) % 4], mx = (X(p[0]) + X(b[0])) / 2, my = (Y(p[1]) + Y(b[1])) / 2, dx = mx - cx, dy = my - cy, dl = Math.hypot(dx, dy) || 1; g.fillText(E.fmtFtIn(lens[i]), mx + dx / dl * 52, my + dy / dl * 16 + 4); });
      g.textAlign = 'start';
    }
    function calc() {
      const s = { N: L(fN), E: L(fE), S: L(fS), W: L(fW) }; let ex;
      if (method.value !== 'cyclic' && method.value !== 'avg') { ex = method.value === 'angleA' ? C.parseNum(extra.el.value) : E.parseLen(extra.el.value, mode.value); if (!isFinite(ex) || ex <= 0) throw new Error('কর্ণ বা কোণ দিন'); if (method.value === 'angleA' && ex >= 180) throw new Error('কোণ ১৮০° এর কম হতে হবে'); }
      const q = E.quadAnalyze(s, method.value, ex), avg = E.quadAnalyze(s, 'avg'); last = { s, q };
      let check = null;
      if (q.coords) { const d = q.diag, ha = q.diagKind === 'AC' ? C.heron(s.N, s.E, d) + C.heron(s.S, s.W, d) : C.heron(s.N, s.W, d) + C.heron(s.E, s.S, d); check = Math.abs(ha - q.area) < 0.05; }
      // KML ও অন্য টুলের জন্য: AB পূর্বমুখী, y উত্তর
      if (q.coords) { const m = q.coords.map(p => [p[0], -p[1]]), th = Math.atan2(m[1][1] - m[0][1], m[1][0] - m[0][0]), c = Math.cos(-th), sn = Math.sin(-th); SHARED.poly = m.map(p => [p[0] * c - p[1] * sn, p[0] * sn + p[1] * c]); SHARED.polyName = 'QuadMaster প্লট'; }
      return { s, q, avg, check };
    }
    const run = runner('হিসাব করুন', out, () => {
      const r = calc(), box = h('div', { class: 'res' }); draw(r.q, r.s);
      box.append(h('div', { class: 'big' }, bn(r.q.area / SHOTOK, 4) + ' শতক'), areaRows(r.q.area));
      const rows = [['পরিসীমা', E.fmtFtIn(r.q.perimeter)]];
      if (r.q.diag) rows.push(['কর্ণ (' + r.q.diagKind + ')', E.fmtFtIn(r.q.diag) + ' (' + bn(r.q.diag, 3) + ' ফুট)']);
      if (r.q.method !== 'avg') rows.push(['গড় পদ্ধতির ক্ষেত্রফল', sqftBoth(r.avg.area)], ['গড় পদ্ধতির সাথে পার্থক্য', bn(r.q.area - r.avg.area, 2) + ' বর্গফুট (' + bn((r.q.area - r.avg.area) / r.avg.area * 100, 2) + '%)']);
      box.append(table(rows));
      if (r.check === false) box.append(h('div', { class: 'err' }, 'সতর্কতা: দুই পদ্ধতির ফল মিলছে না, মাপ আবার দেখুন'));
      if (r.check) box.append(h('p', { class: 'note' }, '✓ ত্রিভুজ-যোগে (হেরন) যাচাই মিলেছে'));
      if (r.q.method === 'cyclic') box.append(h('p', { class: 'note' }, 'ব্রহ্মগুপ্ত পদ্ধতিতে ধরা হয় চারটি কোণা একটি বৃত্তের ওপর। বাস্তব জমি এমন না হলে কর্ণ মেপে "কর্ণ জানা আছে" পদ্ধতি নিন; সেটাই নির্ভুল।'));
      if (r.q.method === 'avg') box.append(h('p', { class: 'note' }, 'গড় পদ্ধতি আনুমানিক; আকৃতি আয়ত না হলে ভুল হতে পারে। রিপোর্টে কর্ণসহ পদ্ধতি পছন্দ করুন।'));
      return box;
    });
    const doDiv = runner('ভাগ করুন', divOut, () => {
      const r = calc(); if (!r.q.coords) throw new Error('ভাগের জন্য আকৃতি লাগে: গড় ছাড়া অন্য পদ্ধতি নিন'); draw(r.q, r.s);
      const w = wts.el.value.split(/[:\s,]+/).filter(Boolean).map(C.parseNum); need(...w); if (w.length < 2) throw new Error('কমপক্ষে দুটি অংশ দিন');
      const P = r.q.coords, sp = D.splitByWeights(P, D.normalFromEdge(P, +dirSel.value), w), box = h('div', { class: 'res' }), names = ['AB (উত্তর)', 'BC (পূর্ব)', 'CD (দক্ষিণ)', 'DA (পশ্চিম)'], vn = ['A', 'B', 'C', 'D'];
      box.append(table(sp.areas.map((a, i) => ['অংশ ' + bd(i + 1), sqftBoth(a)])));
      sp.cuts.forEach(ct => {
        const rows = [['রেখার দৈর্ঘ্য', E.fmtFtIn(ct.length)]];
        ct.line.forEach(sg => sg.forEach(pt => { const e = onEdge(P, pt); rows.push(['বাহু ' + names[e.i] + ' এ, ' + vn[e.i] + ' কোণা থেকে', E.fmtFtIn(e.along)]); }));
        box.append(h('div', { class: 'sec' }, 'কাটা রেখা ' + bd(ct.index)), table(rows));
      });
      box.append(h('p', { class: 'note' }, 'মাঠে খুঁটি বসাতে কোণা থেকে দেওয়া দূরত্ব ব্যবহার করুন। অসম আকৃতিতে রেখা ঠিক কোথায় পড়ল দাগ দিয়ে মিলিয়ে নিন।'));
      return box;
    });
    return [panel(h('label', {}, 'দৈর্ঘ্য লেখার নিয়ম'), mode, h('div', { class: 'dyn' }, fN.wrap, fE.wrap, fW.wrap, fS.wrap), h('label', {}, 'ক্ষেত্রফলের পদ্ধতি'), method, extra.wrap, run, out, cv),
      panel(h('b', {}, 'জমি ভাগ'), wts.wrap, h('label', {}, 'ভাগের রেখার দিক'), dirSel, doDiv, divOut),
      panel(reportBtns('চতুর্ভুজ জমির ক্ষেত্রফল', () => { if (!last) throw new Error(); return h('div', {}, out.cloneNode(true), divOut.cloneNode(true)); }))];
  });

  /* ================= খতিয়ান বিশ্লেষণ ================= */
  tool('khatian', '📑', 'খতিয়ান বিশ্লেষণ', 'মালিকের অংশ ও দাগওয়ারি জমি', G2, () => {
    const KEY = 'bhumi_khatian_v1';
    let st = { info: {}, owners: [{ name: '', mode: 'frac', val: '' }], dags: [{ no: '', cls: '', total: '', k: '' }] };
    try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) st = s; } catch (e) {}
    const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
    const out = h('div'), oBox = h('div'), dBox = h('div');
    const inp = (obj, key, ph, extra) => h('input', Object.assign({ value: obj[key] || '', placeholder: ph, oninput(e) { obj[key] = e.target.value; persist(); } }, extra || {}));
    function shareOf(o) {
      const v = (o.val || '').trim(); if (!v) throw new Error('"' + (o.name || 'মালিক') + '" এর অংশ দিন');
      if (o.mode === 'dec') { const x = C.parseNum(v); if (!isFinite(x) || x < 0) throw new Error('দশমিক অংশ ঠিক নয়: ' + v); return x; }
      if (o.mode === 'frac') { const m = C.toEnDigits(v).split('/'); const a = C.parseNum(m[0]), b = m.length > 1 ? C.parseNum(m[1]) : 1; if (!isFinite(a) || !isFinite(b) || !b) throw new Error('ভগ্নাংশ ঠিক নয়: ' + v); return a / b; }
      const p = v.split(/[\s,]+/).map(C.parseNum); if (p.some(x => !isFinite(x))) throw new Error('আনা-গন্ডা ঠিক নয়: ' + v);
      return E.shareValue({ mode: 'ana', ana: { ana: p[0] || 0, gonda: p[1] || 0, kora: p[2] || 0, kranti: p[3] || 0, til: p[4] || 0 } });
    }
    function drawOwners() {
      oBox.replaceChildren(...st.owners.map((o, i) => {
        const sel = h('select', { onchange(e) { o.mode = e.target.value; persist(); drawOwners(); } }, h('option', { value: 'frac' }, 'ভগ্নাংশ (১/৮)'), h('option', { value: 'dec' }, 'দশমিক (০.১২৫)'), h('option', { value: 'ana' }, 'আনা গন্ডা কড়া ক্রান্তি তিল')); sel.value = o.mode;
        return h('div', { class: 'card' }, inp(o, 'name', 'মালিকের নাম'), h('div', { class: 'row' }, sel, inp(o, 'val', o.mode === 'ana' ? '৮ ৫' : o.mode === 'dec' ? '0.125' : '1/8')), act('মুছুন', () => { st.owners.splice(i, 1); persist(); drawOwners(); }, 'sec2'));
      }));
    }
    function drawDags() {
      dBox.replaceChildren(...st.dags.map((d, i) => h('div', { class: 'card' }, h('div', { class: 'row' }, inp(d, 'no', 'দাগ নং'), inp(d, 'cls', 'শ্রেণি (ভিটা/ধান…)')), h('div', { class: 'row' }, inp(d, 'total', 'দাগের মোট জমি (শতক)', { inputmode: 'decimal' }), inp(d, 'k', 'এই খতিয়ানে জমি (শতক)', { inputmode: 'decimal' })), act('মুছুন', () => { st.dags.splice(i, 1); persist(); drawDags(); }, 'sec2'))));
    }
    const infoKeys = [['dist', 'জেলা'], ['upz', 'উপজেলা'], ['mouza', 'মৌজা'], ['jl', 'জেএল নং'], ['khno', 'খতিয়ান নং']];
    const typeSel = h('select', { onchange(e) { st.info.type = e.target.value; persist(); } }, ['সিএস', 'এসএ', 'আরএস', 'বিএস', 'পিএস', 'নামজারি', 'মেট্রোপলিটন'].map(t => h('option', { value: t }, t))); typeSel.value = st.info.type || 'সিএস';
    const run = runner('বিশ্লেষণ করুন', out, () => {
      const owners = st.owners.map(o => ({ name: o.name || '(নামহীন)', share: shareOf(o) }));
      const dags = st.dags.map((d, i) => { const t = C.parseNum(d.total), k = C.parseNum(d.k); if (!isFinite(k) || k < 0) throw new Error('দাগ ' + (d.no || i + 1) + ': খতিয়ানে জমি দিন'); if (isFinite(t) && k > t + 1e-9) throw new Error('দাগ ' + (d.no || i + 1) + ': খতিয়ানের জমি দাগের মোটের চেয়ে বেশি'); return { no: d.no || String(i + 1), cls: d.cls, total: isFinite(t) ? t : null, kLand: k }; });
      if (!owners.length || !dags.length) throw new Error('কমপক্ষে একজন মালিক ও একটি দাগ দিন');
      const r = E.khatian(owners, dags), box = h('div', { class: 'res' });
      const head = [st.info.type && 'খতিয়ান ধরন: ' + st.info.type, ...infoKeys.map(([k, l]) => st.info[k] && l + ': ' + st.info[k])].filter(Boolean).join(' · ');
      if (head) box.append(h('p', { class: 'note' }, head));
      box.append(table([['অংশের যোগফল', bn(r.sumShares, 6) + ' · ' + C.toBnDigits(C.anaGondaText(C.fractionToAnaGonda(r.sumShares)))], ['খতিয়ানের মোট জমি', bn(r.totalK, 4) + ' শতক']]));
      if (!r.balanced) box.append(h('div', { class: 'err' }, 'সতর্কতা: মালিকদের অংশের যোগফল ১ (১৬ আনা) নয়। দলিল/খতিয়ানের অংশ আবার দেখুন।'));
      r.rows.forEach(o => {
        const rows = o.per.map(p => ['দাগ ' + p.dag + (p.cls ? ' (' + p.cls + ')' : ''), bn(p.land, 4) + ' শতক']); rows.push(['মোট', bn(o.total, 4) + ' শতক · ' + bn(o.total * SHOTOK, 2) + ' বর্গফুট']);
        box.append(h('div', { class: 'sec' }, o.name + ' — অংশ ' + bn(o.share, 6) + ' (' + C.toBnDigits(C.anaGondaText(C.fractionToAnaGonda(o.share))) + ')'), table(rows));
      });
      return box;
    });
    drawOwners(); drawDags();
    return [panel(h('b', {}, 'খতিয়ানের তথ্য'), h('div', { class: 'dyn' }, infoKeys.map(([k, l]) => h('div', {}, h('label', {}, l), inp(st.info, k, l)))), h('label', {}, 'খতিয়ানের ধরন'), typeSel),
      panel(h('b', {}, 'মালিক ও অংশ'), oBox, act('+ মালিক যোগ', () => { st.owners.push({ name: '', mode: 'frac', val: '' }); persist(); drawOwners(); }, 'sec2')),
      panel(h('b', {}, 'দাগ'), dBox, act('+ দাগ যোগ', () => { st.dags.push({ no: '', cls: '', total: '', k: '' }); persist(); drawDags(); }, 'sec2')),
      panel(run, out, h('div', { class: 'row', style: 'margin-top:10px' }, act('প্রিন্ট / PDF', () => printReport('খতিয়ান বিশ্লেষণ', out)), act('রিপোর্টে যোগ', () => addToReport('খতিয়ান বিশ্লেষণ', out)), act('সব মুছুন', () => { if (confirm('সব তথ্য মুছবেন?')) { st = { info: {}, owners: [{ name: '', mode: 'frac', val: '' }], dags: [{ no: '', cls: '', total: '', k: '' }] }; persist(); U.open('khatian'); } })))];
  });

  /* ================= মুসলিম ফারায়েজ ================= */
  tool('faraid', '☪️', 'উত্তরাধিকার (মুসলিম)', 'হানাফী ফারায়েজ · আউল, রদ, এতিম নাতি', G2, () => {
    const keys = [['husband', 'স্বামী (০ বা ১)'], ['wives', 'স্ত্রী (সংখ্যা)'], ['sons', 'পুত্র'], ['daughters', 'কন্যা'], ['father', 'পিতা (০ বা ১)'], ['mother', 'মাতা (০ বা ১)'], ['gsons', 'মৃত পুত্রের পুত্র'], ['gdaughters', 'মৃত পুত্রের কন্যা'], ['fbrothers', 'সহোদর ভাই'], ['fsisters', 'সহোদরা বোন']];
    const fs = {}; keys.forEach(([k, l]) => (fs[k] = field(l, { value: '0' })));
    const orph = h('input', { type: 'checkbox', checked: 'checked', style: 'width:auto' }), land = field('মোট জমি (শতক) — ঐচ্ছিক'), out = h('div');
    const run = runner('অংশ নির্ণয়', out, () => {
      const hh = { orphans: orph.checked }; keys.forEach(([k, l]) => { const v = num(fs[k].el); if (!isFinite(v) || v < 0 || v !== Math.floor(v)) throw new Error('"' + l + '" পূর্ণসংখ্যা দিন'); hh[k] = v; });
      if (hh.husband > 1 || hh.father > 1 || hh.mother > 1) throw new Error('স্বামী, পিতা, মাতা সর্বোচ্চ ১ জন'); if (hh.wives > 4) throw new Error('স্ত্রী সর্বোচ্চ ৪ জন');
      const r = E.faraid(hh), L = land.el.value.trim() ? num(land.el) : null, box = h('div', { class: 'res' });
      if (!r.list.length) throw new Error('কোনো ওয়ারিশ দেননি');
      box.append(table(r.list.flatMap(x => { const rows = [[x.label + ' (' + bd(x.count) + ' জন) মোট', E.fstr(x.total) + ' = ' + bn(x.totalNum * 100, 3) + '%' + (L ? ' · ' + bn(L * x.totalNum, 4) + ' শতক' : '')]]; if (x.count > 1) rows.push(['  প্রত্যেকে', E.fstr(x.each) + (L ? ' · ' + bn(L * E.num(x.each), 4) + ' শতক' : '')]); return rows; })));
      if (r.blocked.length) box.append(h('p', { class: 'note' }, 'বঞ্চিত: ' + r.blocked.join(', ')));
      r.notes.forEach(n => box.append(h('p', { class: 'note' }, '• ' + n)));
      box.append(h('p', { class: 'note' }, 'এই হিসাবে মৃতের ঋণ, দাফন-খরচ ও এক-তৃতীয়াংশের মধ্যে ওসিয়ত আগে বাদ যাবে। সন্তান-পিতা-মাতা-স্বামী/স্ত্রীর বাইরে দাদা, দাদি, চাচা, বৈমাত্রেয় ইত্যাদি ওয়ারিশ থাকলে আলাদা বিচার লাগবে।'));
      return box;
    });
    return [panel(h('div', { class: 'dyn' }, keys.map(([k]) => fs[k].wrap)), h('label', {}, [orph, ' মৃত পুত্রের সন্তান পিতার অংশ পাবে (মুসলিম পারিবারিক আইন অধ্যাদেশ ১৯৬১, ধারা ৪)']), land.wrap, run, out),
      panel(reportBtns('মুসলিম উত্তরাধিকার হিসাব', () => out))];
  });

  /* ================= হিন্দু উত্তরাধিকার (প্রাথমিক) ================= */
  tool('hindu', '🕉️', 'উত্তরাধিকার (হিন্দু)', 'দায়ভাগ · প্রাথমিক সংস্করণ', G2, () => {
    const w = field('বিধবা স্ত্রী (সংখ্যা)', { value: '0' }), s = field('জীবিত পুত্র', { value: '0' }), dl = field('মৃত পুত্রদের প্রত্যেকের পুত্রসংখ্যা (কমা দিয়ে, যেমন 2,1)', { placeholder: '2,1' }), dq = field('যোগ্য কন্যা (সংখ্যা)', { value: '0' }), land = field('মোট জমি (শতক) — ঐচ্ছিক'), out = h('div');
    const run = runner('অংশ নির্ণয়', out, () => {
      const ints = [w, s, dq].map(f => num(f.el)); need(...ints); if (ints.some(v => v < 0 || v !== Math.floor(v))) throw new Error('পূর্ণসংখ্যা দিন');
      const lines = dl.el.value.split(/[,\s]+/).filter(Boolean).map(C.parseNum); if (lines.some(v => !isFinite(v) || v < 1 || v !== Math.floor(v))) throw new Error('মৃত পুত্রের পুত্রসংখ্যা ঠিক নয়');
      const r = E.hinduDaya({ widows: ints[0], sons: ints[1], deadSonLines: lines, qualifiedDaughters: ints[2] }), L = land.el.value.trim() ? num(land.el) : null, box = h('div', { class: 'res' });
      if (!r.list.length) box.append(h('div', { class: 'err' }, 'এই তালিকায় কোনো ওয়ারিশ নেই'));
      else box.append(table(r.list.flatMap(x => { const rows = [[x.label + ' মোট', E.fstr(x.total) + ' = ' + bn(x.totalNum * 100, 3) + '%' + (L ? ' · ' + bn(L * x.totalNum, 4) + ' শতক' : '')]]; if (x.count > 1) rows.push(['  প্রত্যেকে', E.fstr(x.each)]); return rows; })));
      r.notes.forEach(n => box.append(h('p', { class: 'note' }, '• ' + n))); return box;
    });
    return [h('div', { class: 'panel warn' }, h('b', {}, 'প্রাথমিক সংস্করণ'), h('p', { class: 'note' }, 'এখানে শুধু সাধারণ কয়েকটি ক্ষেত্র (পুত্র, মৃত পুত্রের ধারা, বিধবা, কন্যা) আছে। বাকি ওয়ারিশ (পিতা, মাতা, ভাই, নাতনি ইত্যাদি) ও পূর্ণ নিয়ম পরের আপডেটে আসবে। আদালতের কাজে এই ফল সরাসরি ব্যবহার করবেন না।')),
      panel(h('div', { class: 'dyn' }, w.wrap, s.wrap, dl.wrap, dq.wrap), land.wrap, run, out)];
  });

  /* ================= সার্ভেয়ার মেমো ================= */
  tool('memo', '🧾', 'সার্ভেয়ার মেমো', 'কাজ, ফি, জমা-বাকি', G3, () => {
    const KEY = 'bhumi_memo_v1'; let items = []; try { items = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) {}
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { alert('সেভ করা গেল না'); } };
    const ST = ['প্রস্তাবিত', 'নিযুক্ত', 'চলমান', 'সম্পন্ন', 'স্থগিত', 'বাতিল'];
    const f = { date: h('input', { type: 'date', value: new Date().toISOString().slice(0, 10) }), title: h('input', { placeholder: 'মামলা নং / কাজের বিবরণ' }), client: h('input', { placeholder: 'মক্কেল / পক্ষ' }), phone: h('input', { placeholder: 'ফোন', inputmode: 'tel' }), place: h('input', { placeholder: 'স্থান (মৌজা/দাগ)' }), fee: h('input', { placeholder: 'মোট ফি', inputmode: 'decimal' }), paid: h('input', { placeholder: 'জমা', inputmode: 'decimal' }), status: h('select', {}, ST.map(x => h('option', { value: x }, x))), note: h('textarea', { rows: 2, placeholder: 'নোট' }) };
    let editId = null; const list = h('div'), sum = h('div', { class: 'note' });
    const q = h('input', { placeholder: 'খুঁজুন…', oninput: draw }), fp = h('select', { onchange: draw }, ['সব পেমেন্ট', 'পরিশোধিত', 'আংশিক', 'বাকি'].map(x => h('option', { value: x }, x))), fs2 = h('select', { onchange: draw }, ['সব অবস্থা', ...ST].map(x => h('option', { value: x }, x)));
    const pay = m => { const fee = +m.fee || 0, p = +m.paid || 0; return p <= 0 && fee > 0 ? 'বাকি' : p >= fee ? 'পরিশোধিত' : 'আংশিক'; };
    function draw() {
      const qs = q.value.trim().toLowerCase(), rows = items.filter(m => (!qs || [m.title, m.client, m.place, m.phone].join(' ').toLowerCase().includes(qs)) && (fp.value === 'সব পেমেন্ট' || pay(m) === fp.value) && (fs2.value === 'সব অবস্থা' || m.status === fs2.value)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const tf = rows.reduce((a, m) => a + (+m.fee || 0), 0), tp = rows.reduce((a, m) => a + (+m.paid || 0), 0);
      sum.textContent = bd(rows.length) + 'টি কাজ · মোট ফি ' + bn(tf, 0) + ' · জমা ' + bn(tp, 0) + ' · বাকি ' + bn(tf - tp, 0);
      list.replaceChildren(...rows.map(m => h('div', { class: 'card' }, h('b', {}, m.title || '(বিবরণ নেই)'), h('div', { class: 'note' }, [m.date, m.client, m.place, m.phone].filter(Boolean).join(' · ')), h('div', { class: 'note' }, 'ফি ' + bn(+m.fee || 0, 0) + ' · জমা ' + bn(+m.paid || 0, 0) + ' · ' + pay(m) + ' · ' + m.status), m.note ? h('div', { class: 'note' }, m.note) : '', h('div', { class: 'row noprint' }, act('সম্পাদনা', () => { editId = m.id; Object.keys(f).forEach(k => (f[k].value = m[k] || '')); window.scrollTo(0, 0); }), act('মুছুন', () => { if (confirm('এই কাজ মুছবেন?')) { items = items.filter(x => x.id !== m.id); save(); draw(); } })))));
    }
    const saveBtn = h('button', { class: 'btn', onclick() { if (!f.title.value.trim()) { alert('কাজের বিবরণ দিন'); return; } const o = { id: editId || Date.now() + '' + Math.floor(Math.random() * 1000) }; Object.keys(f).forEach(k => (o[k] = f[k].value.trim ? f[k].value.trim() : f[k].value)); if (editId) items = items.map(x => (x.id === editId ? o : x)); else items.unshift(o); editId = null; save(); ['title', 'client', 'phone', 'place', 'fee', 'paid', 'note'].forEach(k => (f[k].value = '')); draw(); } }, 'সেভ করুন');
    const imp = h('textarea', { rows: 3, placeholder: 'ব্যাকআপ JSON এখানে পেস্ট করুন' }), fileIn = h('input', { type: 'file', accept: '.json,application/json', onchange(e) { const fl = e.target.files[0]; if (fl) fl.text().then(t => (imp.value = t)); } });
    draw();
    return [panel(h('div', { class: 'dyn' }, ...Object.keys(f).filter(k => k !== 'note').map(k => f[k])), f.note, saveBtn),
      panel(q, h('div', { class: 'row' }, fp, fs2), sum, list, h('div', { class: 'row noprint' }, act('প্রিন্ট / A4', () => printReport('সার্ভেয়ার মেমো', h('div', {}, sum.cloneNode(true), list.cloneNode(true)))), act('ব্যাকআপ সেভ', () => saveFile('memo-backup.json', 'application/json', JSON.stringify(items, null, 1))))),
      panel(h('b', {}, 'ব্যাকআপ ফেরত আনুন'), fileIn, imp, act('ইমপোর্ট (বর্তমানের সাথে যোগ)', () => { try { const a = JSON.parse(imp.value); if (!Array.isArray(a)) throw 0; const ids = new Set(items.map(x => x.id)); a.forEach(x => { if (x && x.id && !ids.has(x.id)) items.push(x); }); save(); draw(); imp.value = ''; alert('ইমপোর্ট হয়েছে'); } catch (e) { alert('JSON ঠিক নয়'); } }))];
  });

  /* ================= প্যান্টোগ্রাফ ================= */
  tool('panto', '📏', 'ম্যাপের স্কেল', 'ম্যাপের মাপ ⇄ মাঠের মাপ', G1, () => {
    const mk = () => { const s = h('select', {}, E.SCALE_PRESETS.map((p, i) => h('option', { value: i }, p.label)), h('option', { value: 'c' }, 'নিজের স্কেল (১ : n)')), n = h('input', { placeholder: 'n = ?', inputmode: 'decimal', style: 'margin-top:6px' }); return { s, n, get() { if (s.value === 'c') { const v = C.parseNum(n.value); if (!(v > 0)) throw new Error('স্কেলের n দিন'); return { type: 'ratio', n: v }; } return E.SCALE_PRESETS[+s.value].sc; }, wrap: h('div', {}, s, n) }; };
    const sc = mk(), len = field('ম্যাপে দৈর্ঘ্য'), lu = h('select', {}, h('option', { value: 'in' }, 'ইঞ্চি'), h('option', { value: 'cm' }, 'সেমি')), out = h('div');
    const A = panel(h('b', {}, 'ম্যাপ → মাঠ'), h('label', {}, 'স্কেল'), sc.wrap, len.wrap, lu, runner('মাঠের মাপ', out, () => { const v = num(len.el); need(v); const s = sc.get(); return table([['দৈর্ঘ্য', E.fmtFtIn(E.groundLength(v, lu.value, s)) + ' (' + bn(E.groundLength(v, lu.value, s), 3) + ' ফুট)'], ['এই দৈর্ঘ্যের বর্গ (বর্গ ম্যাপ-মাপ)', sqftBoth(E.groundArea(v * v, lu.value, s))]]); }), out);
    const sc2 = mk(), ar = field('ম্যাপে ক্ষেত্রফল (বর্গ ইঞ্চি/সেমি)'), au = h('select', {}, h('option', { value: 'in' }, 'বর্গ ইঞ্চি'), h('option', { value: 'cm' }, 'বর্গ সেমি')), out2 = h('div');
    const B = panel(h('b', {}, 'ম্যাপের ক্ষেত্রফল → মাঠ'), sc2.wrap, ar.wrap, au, runner('মাঠের ক্ষেত্রফল', out2, () => { const v = num(ar.el); need(v); return table([['ক্ষেত্রফল', sqftBoth(E.groundArea(v, au.value, sc2.get()))]]); }), out2);
    const f1 = mk(), f2 = mk(), cl = field('প্রথম ম্যাপে দৈর্ঘ্য (ইঞ্চি)'), out3 = h('div');
    const Cc = panel(h('b', {}, 'এক ম্যাপের স্কেল থেকে অন্য ম্যাপে'), h('label', {}, 'যে ম্যাপ থেকে'), f1.wrap, h('label', {}, 'যে ম্যাপে'), f2.wrap, cl.wrap, runner('রূপান্তর', out3, () => { const v = num(cl.el); need(v); const r = E.convertScale(v, f1.get(), f2.get()); return table([['দ্বিতীয় ম্যাপে দৈর্ঘ্য', bn(r, 4) + ' ইঞ্চি (' + bn(r * 2.54, 3) + ' সেমি)']]); }), out3);
    return [A, B, Cc, h('p', { class: 'note' }, 'পুরনো ম্যাপ কাগজ সংকুচিত হয়ে থাকতে পারে; সম্ভব হলে ম্যাপের একটি জানা দূরত্ব মেপে স্কেল মিলিয়ে নিন (ম্যাপে মাপ টুলে দুই-বিন্দু ক্যালিব্রেশন আছে)।')];
  });

  /* ================= KML ================= */
  tool('kml', '🌐', 'KML তৈরি', 'প্লট → গুগল আর্থ', G1, () => {
    const name = h('input', { value: 'প্লট', placeholder: 'নাম' }), ta = h('textarea', { rows: 5, placeholder: 'প্রতি লাইনে x y (ফুট, x = পূর্ব, y = উত্তর)' }), lat = field('একটি কোণার অক্ষাংশ (যেমন 23.0159)'), lon = field('ওই কোণার দ্রাঘিমা (যেমন 91.3976)'), brg = field('উত্তর থেকে ঘড়ির কাঁটার দিকে ঘোরানো (ডিগ্রি)', { value: '0' }), out = h('textarea', { rows: 8, readonly: 'readonly' });
    const useQ = act('কোয়াড মাস্টারের শেষ আকৃতি নিন', () => { if (!SHARED.poly) { alert('আগে কোয়াড মাস্টারে হিসাব করুন'); return; } ta.value = SHARED.poly.map(p => p[0].toFixed(3) + ' ' + p[1].toFixed(3)).join('\n'); name.value = SHARED.polyName || name.value; });
    let kmlText = '';
    const run = runner('KML বানান', h('div'), () => {
      const P = ta.value.split('\n').map(s => s.trim()).filter(Boolean).map(s => s.split(/[\s,]+/).map(C.parseNum)); if (P.length < 3) throw new Error('কমপক্ষে ৩টি কোণা'); P.forEach((p, i) => { if (p.length !== 2 || p.some(v => !isFinite(v))) throw new Error('লাইন ' + (i + 1) + ' ঠিক নয়'); });
      const la = num(lat.el), lo = num(lon.el), bg = num(brg.el); need(la, lo, bg); if (Math.abs(la) > 90 || Math.abs(lo) > 180) throw new Error('অক্ষাংশ/দ্রাঘিমা ঠিক নয়');
      const ll = E.localToLatLon(P, { lat: la, lon: lo, bearing: bg }); kmlText = E.kml(name.value || 'প্লট', ll, 'ক্ষেত্রফল ' + sqftBoth(D.area(P))); out.value = kmlText;
    });
    return [panel(h('label', {}, 'নাম'), name, ta, useQ, h('div', { class: 'dyn' }, lat.wrap, lon.wrap), brg.wrap, run, out, h('div', { class: 'row' }, act('KML সেভ', () => { if (!kmlText) { alert('আগে বানান'); return; } saveFile((name.value || 'plot') + '.kml', 'application/vnd.google-earth.kml+xml', kmlText); }), act('কপি', () => { out.select(); try { document.execCommand('copy'); } catch (e) {} }))),
      h('p', { class: 'note' }, 'অবস্থান ও দিক আপনার দেওয়া এক কোণার GPS আর ঘূর্ণন থেকে আসে; এটা নকশা দেখার জন্য, আইনগত সীমানা নির্ণয়ের জন্য নয়।')];
  });

  /* ================= ম্যাপ ছবিতে মাপ ================= */
  tool('mapmeasure', '🗺️', 'ম্যাপ ছবিতে মাপ', 'ছবি খুলে দূরত্ব ও ক্ষেত্রফল', G1, () => {
    const fileIn = h('input', { type: 'file', accept: 'image/*' }), cv = h('canvas', { class: 'cv', style: 'touch-action:manipulation' }), wrap = h('div', { class: 'cvwrap' }, cv), zoom = h('input', { type: 'range', min: 1, max: 5, step: 0.25, value: 1 });
    const modeSel = h('select', {}, h('option', { value: 'cal' }, '১. স্কেল ঠিক করুন (দুই বিন্দু)'), h('option', { value: 'len' }, '২. দূরত্ব মাপুন'), h('option', { value: 'area' }, '৩. ক্ষেত্রফল মাপুন'));
    const known = h('input', { placeholder: 'ওই দুই বিন্দুর আসল দূরত্ব (ফুট.ইঞ্চি)', inputmode: 'decimal' }), lm = h('select', {}, h('option', { value: 'ftin' }, 'ফুট.ইঞ্চি'), h('option', { value: 'ft' }, 'দশমিক ফুট'), h('option', { value: 'm' }, 'মিটার'));
    const out = h('div'), dOut = h('div'), dW = h('input', { value: '1:1', placeholder: 'অনুপাত 1:1:2' }), dE = h('input', { placeholder: 'কোন বাহুর সমান্তরাল (১ = প্রথম দুই বিন্দু)', value: '1', inputmode: 'numeric' }); let img = null, pts = { cal: [], len: [], area: [] }, ppf = null, cuts = [];
    function redraw() {
      if (!img) return; const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
      const cols = { cal: '#d98a1c', len: '#0f5c4d', area: '#b3261e' }, r = Math.max(4, img.width / 160);
      Object.keys(pts).forEach(k => { const a = pts[k]; if (!a.length) return; g.strokeStyle = g.fillStyle = cols[k]; g.lineWidth = r / 2; g.beginPath(); a.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (k === 'area' && a.length > 2) g.closePath(); g.stroke(); a.forEach(p => { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); }); });
      g.strokeStyle = '#7b3fe4'; g.lineWidth = r / 2; g.setLineDash([r * 2, r]); cuts.forEach(ct => ct.line.forEach(sg => { g.beginPath(); g.moveTo(sg[0][0] * ppf, sg[0][1] * ppf); g.lineTo(sg[1][0] * ppf, sg[1][1] * ppf); g.stroke(); })); g.setLineDash([]);
      const o = []; if (pts.cal.length === 2) { const px = Math.hypot(pts.cal[0][0] - pts.cal[1][0], pts.cal[0][1] - pts.cal[1][1]); o.push(['ক্যালিব্রেশন দূরত্ব', bn(px, 1) + ' পিক্সেল']); const kv = E.parseLen(known.value, lm.value); if (isFinite(kv) && kv > 0) { ppf = px / kv; o.push(['স্কেল', bn(ppf, 3) + ' পিক্সেল = ১ ফুট']); } }
      if (ppf && pts.len.length > 1) { let s = 0; for (let i = 1; i < pts.len.length; i++) s += Math.hypot(pts.len[i][0] - pts.len[i - 1][0], pts.len[i][1] - pts.len[i - 1][1]); o.push(['মাপা দূরত্ব', E.fmtFtIn(s / ppf) + ' (' + bn(s / ppf, 3) + ' ফুট)']); }
      if (ppf && pts.area.length > 2) { const a = Math.abs(D.area(pts.area)) / (ppf * ppf); o.push(['ক্ষেত্রফল', sqftBoth(a)]); }
      if (!ppf && (pts.len.length || pts.area.length)) o.push(['', 'আগে স্কেল ঠিক করুন']);
      out.replaceChildren(o.length ? table(o) : '');
    }
    cv.addEventListener('click', e => { if (!img) return; const b = cv.getBoundingClientRect(), p = [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height], m = modeSel.value; if (m === 'cal' && pts.cal.length >= 2) pts.cal = []; pts[m].push(p); redraw(); });
    fileIn.onchange = () => { const fl = fileIn.files[0]; if (!fl) return; const im = new Image(); im.onload = () => { const k = Math.min(1, 3000 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); img = c; cv.width = c.width; cv.height = c.height; pts = { cal: [], len: [], area: [] }; ppf = null; zoom.value = 1; cv.style.width = '100%'; redraw(); }; im.onerror = () => alert('ছবি খোলা গেল না'); im.src = URL.createObjectURL(fl); };
    zoom.oninput = () => { cv.style.width = (100 * zoom.value) + '%'; };
    known.oninput = lm.onchange = redraw;
    return [panel(h('b', {}, 'সরকারি ম্যাপ পোর্টাল'), h('p', { class: 'note' }, 'মৌজা ম্যাপ সরকারি পোর্টাল থেকে (ফি লাগতে পারে) নিন, ছবি/স্ক্রিনশট করে এখানে খুলুন।'), h('div', { class: 'row' }, h('a', { class: 'btn small sec2', href: 'https://map.land.gov.bd', target: '_blank', rel: 'noopener' }, 'map.land.gov.bd'), h('a', { class: 'btn small sec2', href: 'https://eporcha.gov.bd', target: '_blank', rel: 'noopener' }, 'eporcha.gov.bd'))),
      panel(h('label', {}, 'ম্যাপের ছবি খুলুন'), fileIn, h('label', {}, 'কাজ'), modeSel, known, lm, h('label', {}, 'জুম'), zoom, wrap, out, h('div', { class: 'row' }, act('শেষ বিন্দু বাতিল', () => { const a = pts[modeSel.value]; a.pop(); cuts = []; redraw(); }), act('এই কাজের সব বিন্দু মুছুন', () => { pts[modeSel.value] = []; cuts = []; if (modeSel.value === 'cal') ppf = null; redraw(); }))),
      panel(h('b', {}, 'মাপা জমি ভাগ করুন'), h('p', { class: 'note' }, '৩-এ ক্ষেত্রফলের বিন্দু দিয়ে জমি ঘিরে নিন, তারপর ভাগ করুন।'), h('label', {}, 'অংশের অনুপাত'), dW, h('label', {}, 'যে বাহুর সমান্তরাল রেখা (বাহু নম্বর)'), dE, runner('ম্যাপে ভাগ করুন', dOut, () => {
        if (!ppf) throw new Error('আগে স্কেল ঠিক করুন'); if (pts.area.length < 3) throw new Error('কমপক্ষে ৩টি বিন্দু দিয়ে জমি ঘিরুন (৩ নম্বর কাজ)');
        const P = pts.area.map(p => [p[0] / ppf, p[1] / ppf]), w = dW.value.split(/[:\s,]+/).filter(Boolean).map(C.parseNum); need(...w); if (w.length < 2) throw new Error('কমপক্ষে দুটি অংশ দিন');
        const e = Math.round(C.parseNum(dE.value)); if (!(e >= 1 && e <= P.length)) throw new Error('বাহু নম্বর ১ থেকে ' + P.length); const sp = D.splitByWeights(P, D.normalFromEdge(P, e - 1), w); cuts = sp.cuts; redraw();
        const box = h('div', { class: 'res' }); box.append(table(sp.areas.map((a, i) => ['অংশ ' + bd(i + 1), sqftBoth(a)]))); sp.cuts.forEach(ct => box.append(table([['রেখা ' + bd(ct.index) + ' এর দৈর্ঘ্য', E.fmtFtIn(ct.length)]]))); return box;
      }), dOut),
      h('p', { class: 'note' }, 'ছবির ভাঁজ, স্ক্যানের বিকৃতি ও ক্যালিব্রেশনের ভুলে মাপ বদলায়। বড় আসল দূরত্ব দিয়ে ক্যালিব্রেট করলে নির্ভুলতা বাড়ে।')];
  });

  /* ================= ম্যাপ ক্লিনার ================= */
  tool('mapclean', '🧹', 'ম্যাপ ক্লিনার', 'ছবির কনট্রাস্ট ও সাদা-কালো', G1, () => {
    const fileIn = h('input', { type: 'file', accept: 'image/*' }), cv = h('canvas', { class: 'cv' }), con = h('input', { type: 'range', min: 0, max: 100, value: 30 }), thr = h('input', { type: 'range', min: 20, max: 235, value: 150 }), bw = h('input', { type: 'checkbox', style: 'width:auto' }), inv = h('input', { type: 'checkbox', style: 'width:auto' });
    let base = null;
    function apply() {
      if (!base) return; const g = cv.getContext('2d'), d = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height), a = d.data, f = 1 + con.value / 25, t = +thr.value;
      for (let i = 0; i < a.length; i += 4) { let v = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]; v = (v - 128) * f + 128; if (bw.checked) v = v > t ? 255 : 0; if (inv.checked) v = 255 - v; v = Math.max(0, Math.min(255, v)); a[i] = a[i + 1] = a[i + 2] = v; }
      g.putImageData(d, 0, 0);
    }
    fileIn.onchange = () => { const fl = fileIn.files[0]; if (!fl) return; const im = new Image(); im.onload = () => { const k = Math.min(1, 2800 / Math.max(im.width, im.height)); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); const g = cv.getContext('2d'); g.drawImage(im, 0, 0, cv.width, cv.height); base = g.getImageData(0, 0, cv.width, cv.height); apply(); }; im.src = URL.createObjectURL(fl); };
    [con, thr, bw, inv].forEach(x => (x.oninput = x.onchange = apply));
    return [panel(h('label', {}, 'ম্যাপের ছবি'), fileIn, h('label', {}, 'কনট্রাস্ট'), con, h('label', {}, [bw, ' সাদা-কালো করুন']), thr, h('label', {}, [inv, ' উল্টে দিন']), cv, act('PNG সেভ', () => { if (!base) { alert('আগে ছবি খুলুন'); return; } saveFile('map-clean.png', 'image/png', cv.toDataURL('image/png').split(',')[1], true); })),
      h('p', { class: 'note' }, 'PDF ম্যাপ হলে আগে তার ছবি/স্ক্রিনশট নিয়ে এখানে খুলুন।')];
  });

  /* ================= প্রিন্ট সেটিং ================= */
  tool('printset', '🖨️', 'রিপোর্টের হেডার', 'নাম, পদবি, ঠিকানা (প্রিন্টে আসবে)', G3, () => {
    prefs.reporter = prefs.reporter || {}; const r = prefs.reporter, mk = (k, l) => { const i = h('input', { value: r[k] || '', placeholder: l, oninput() { r[k] = i.value; savePrefs(); } }); return h('div', {}, h('label', {}, l), i); };
    return [panel(mk('name', 'আপনার নাম'), mk('desig', 'পদবি (যেমন এডভোকেট কমিশনার)'), mk('addr', 'ঠিকানা'), mk('phone', 'ফোন')), h('p', { class: 'note' }, 'এই তথ্য কোয়াড মাস্টার, খতিয়ান, মেমো ও উত্তরাধিকারের প্রিন্ট/PDF রিপোর্টের মাথায় বসবে।')];
  });

  /* ================= সূত্র ================= */
  tool('formula', '📚', 'জমির সকল সূত্র', 'এক নজরে', G3, () => {
    const F = [['ত্রিভুজ (হেরন)', 's = (a+b+c)/2; ক্ষেত্রফল = √(s(s−a)(s−b)(s−c))'], ['ত্রিভুজ (ভূমি-উচ্চতা)', '½ × ভূমি × উচ্চতা'], ['আয়ত', 'দৈর্ঘ্য × প্রস্থ'], ['ট্র্যাপিজিয়াম', '½ × (সমান্তরাল বাহুদ্বয়ের যোগ) × উচ্চতা'], ['চতুর্ভুজ (কর্ণসহ)', 'কর্ণ দ্বারা দুই ত্রিভুজ করে হেরনে বের করে যোগ। সবচেয়ে নির্ভরযোগ্য।'], ['চতুর্ভুজ (ব্রহ্মগুপ্ত)', 's = (a+b+c+d)/2; ক্ষেত্রফল = √((s−a)(s−b)(s−c)(s−d)) — শুধু বৃত্তস্থ চতুর্ভুজে নির্ভুল, নইলে সর্বোচ্চ সীমা'], ['চতুর্ভুজ (গড়)', '(উত্তর+দক্ষিণ)/২ × (পূর্ব+পশ্চিম)/২ — আনুমানিক'], ['বহুভুজ (স্থানাঙ্ক)', '½ |Σ (xᵢ·yᵢ₊₁ − xᵢ₊₁·yᵢ)|'], ['১ শতক', '৪৩৫.৬ বর্গফুট'], ['১ একর', '১০০ শতক = ৪৩,৫৬০ বর্গফুট'], ['১ কাঠা / ১ বিঘা', 'এলাকাভেদে আলাদা (একক রূপান্তর টুলে নিজের মাপ দিন)'], ['১ হেক্টর', '২.৪৭১ একর = ১০,০০০ বর্গমিটার'], ['১ বর্গমিটার', '১০.৭৬৩৯ বর্গফুট'], ['১ ফুট / ১ মিটার', '১২ ইঞ্চি / ৩.২৮০৮৪ ফুট'], ['আনা-গন্ডা', '১ টাকা = ১৬ আনা; ১ আনা = ২০ গন্ডা; ১ গন্ডা = ৪ কড়া; ১ কড়া = ৩ ক্রান্তি; ১ ক্রান্তি = ২০ তিল'], ['স্কেল', '১৬ ইঞ্চি = ১ মাইল হলে ১ ইঞ্চি = ৩৩০ ফুট (১ মাইল = ৫,২৮০ ফুট)'], ['অংশ থেকে জমি', 'জমি = মোট জমি × (মালিকের অংশ ÷ মোট অংশ)']];
    return F.map(([a, b]) => panel(h('b', {}, a), h('p', { class: 'note' }, b)));
  });
})();
