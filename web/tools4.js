/* BD Land Solution — কোয়াড মাস্টার (ধাপে ধাপে, লাইভ ক্যানভাস) */
(function () {
  'use strict';
  const U = window.BhumiUI, C = window.Core, E = window.E2, D = window.Divide, SH = window.BhumiShared;
  const { h, panel, tool, table, areaRows, bn, prefs, savePrefs } = U;
  const bd = n => C.toBnDigits(String(n)), SHOTOK = 435.6, KEY = 'bhumi_quad2_v1';
  const sq = a => bn(a, 2) + ' বর্গফুট · ' + bn(a / SHOTOK, 4) + ' শতক';
  const STEPS = ['বাহু', 'পদ্ধতি', 'ক্ষেত্রফল', 'বণ্টন', 'রিপোর্ট'];
  const SIDES = [['N', 'উত্তর বাহু (N)', 'AB'], ['E', 'পূর্ব বাহু (E)', 'BC'], ['S', 'দক্ষিণ বাহু (S)', 'CD'], ['W', 'পশ্চিম বাহু (W)', 'DA']];
  const METHODS = [['cyclic', 'ব্রহ্মগুপ্ত', 'শুধু চার বাহু দিয়েই হয়। কোণা চারটি বৃত্তের ওপর ধরা হয়।'], ['AC', 'কর্ণ AC (X)', 'উত্তর-পশ্চিম থেকে দক্ষিণ-পূর্ব কর্ণ মেপেছেন। নির্ভুল।'], ['BD', 'কর্ণ BD (Y)', 'উত্তর-পূর্ব থেকে দক্ষিণ-পশ্চিম কর্ণ মেপেছেন। নির্ভুল।'], ['angleA', 'A কোণ', 'উত্তর-পশ্চিম কোণা (ডিগ্রি) জানা আছে।'], ['avg', 'গড় পদ্ধতি', 'আনুমানিক; আকৃতি আয়ত না হলে ভুল হয়।']];

  tool('quad', '◻️', 'কোয়াড মাস্টার', 'চতুর্ভুজ পরিমাপ ও ভাগবন্টন', 'জরিপ ও ম্যাপ', () => {
    let st = { mode: prefs.lenMode || 'ftin', N: '', E: '', S: '', W: '', method: 'cyclic', extra: '', parts: [{ name: '', w: '1' }, { name: '', w: '1' }], dir: '0', step: 1 };
    try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
    const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
    const show = { x: false, y: false, ang: false, name: true };
    let cuts = [], labelBoxes = [], res = null;
    const W = 640, H = 440, cv = h('canvas', { width: W, height: H, class: 'qcv' }), badge = h('span', { class: 'qbadge' }, '০.০০০ শতক'), msg = h('div', { class: 'qmsg' }), body = h('div'), tabs = h('div', { class: 'qtabs' });
    const L = k => { const v = E.parseLen(st[k], st.mode); return isFinite(v) && v > 0 ? v : null; };
    function sides() { const s = {}; for (const [k] of SIDES) { let v = null; try { v = L(k); } catch (e) {} if (!v) return null; s[k] = v; } return s; }
    function compute(strict) {
      const s = sides(); if (!s) { if (strict) throw new Error('চার বাহুর মাপ ঠিকমতো দিন'); return null; }
      let m = st.method, ex; const need = m === 'AC' || m === 'BD' || m === 'angleA';
      if (need) { ex = m === 'angleA' ? C.parseNum(st.extra) : E.parseLen(st.extra, st.mode); if (!isFinite(ex) || ex <= 0 || (m === 'angleA' && ex >= 180)) { if (strict) throw new Error(m === 'angleA' ? 'A কোণ (ডিগ্রি) দিন' : 'কর্ণের মাপ দিন'); m = 'cyclic'; } }
      let q; try { q = E.quadAnalyze(s, m, ex); } catch (e) { if (strict) throw e; return null; }
      const avg = E.quadAnalyze(s, 'avg'); let angles = null, check = null;
      if (q.coords) { const P = q.coords; angles = P.map((p, i) => { const a = P[(i + 3) % 4], b = P[(i + 1) % 4], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) * 180 / Math.PI; }); const d = q.diag, ha = q.diagKind === 'AC' ? C.heron(s.N, s.E, d) + C.heron(s.S, s.W, d) : C.heron(s.N, s.W, d) + C.heron(s.E, s.S, d); check = Math.abs(ha - q.area) < 0.05;
        const mm = P.map(p => [p[0], -p[1]]), th = Math.atan2(mm[1][1] - mm[0][1], mm[1][0] - mm[0][0]), c = Math.cos(-th), sn = Math.sin(-th); SH.poly = mm.map(p => [p[0] * c - p[1] * sn, p[0] * sn + p[1] * c]); SH.polyName = 'কোয়াড মাস্টার প্লট'; }
      return { s, q, avg, angles, check, usedMethod: m, fallback: m !== st.method };
    }
    /* ----- ক্যানভাস ----- */
    function draw() {
      const g = cv.getContext('2d'), dark = document.body.classList.contains('dark'); g.clearRect(0, 0, W, H); labelBoxes = [];
      res = compute(false); const s = sides() || {}, has = res && res.q.coords;
      let P = has ? res.q.coords : [[0, 0], [1, 0], [1, 1], [0, 1]].map(p => [p[0], p[1]]);
      const xs = P.map(p => p[0]), ys = P.map(p => p[1]), mnx = Math.min(...xs), mxx = Math.max(...xs), mny = Math.min(...ys), mxy = Math.max(...ys);
      const sc = Math.min(380 / ((mxx - mnx) || 1), 250 / ((mxy - mny) || 1)), ox = (W - (mxx - mnx) * sc) / 2, oy = (H - (mxy - mny) * sc) / 2, X = x => ox + (x - mnx) * sc, Y = y => oy + (y - mny) * sc;
      const cx = P.reduce((a, p) => a + X(p[0]), 0) / 4, cy = P.reduce((a, p) => a + Y(p[1]), 0) / 4;
      g.fillStyle = has ? 'rgba(15,92,77,.14)' : 'rgba(110,100,220,.07)'; g.strokeStyle = has ? '#0f5c4d' : '#8b8ba8'; g.lineWidth = 3; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.closePath(); g.fill(); g.stroke();
      if (has) {
        g.setLineDash([7, 5]); g.lineWidth = 1.8;
        if (show.x || res.q.diagKind === 'AC' && st.method !== 'cyclic') { g.strokeStyle = '#d98a1c'; g.beginPath(); g.moveTo(X(P[0][0]), Y(P[0][1])); g.lineTo(X(P[2][0]), Y(P[2][1])); g.stroke(); }
        if (show.y) { g.strokeStyle = '#7b3fe4'; g.beginPath(); g.moveTo(X(P[1][0]), Y(P[1][1])); g.lineTo(X(P[3][0]), Y(P[3][1])); g.stroke(); }
        g.setLineDash([]);
        cuts.forEach(ct => { g.strokeStyle = '#b3261e'; g.lineWidth = 2.6; ct.line.forEach(sg => { g.beginPath(); g.moveTo(X(sg[0][0]), Y(sg[0][1])); g.lineTo(X(sg[1][0]), Y(sg[1][1])); g.stroke(); }); });
      }
      g.textAlign = 'center'; g.fillStyle = dark ? '#dfe8e4' : '#33333f'; g.font = 'bold 15px sans-serif';
      ['A', 'B', 'C', 'D'].forEach((n, i) => { const px = X(P[i][0]), py = Y(P[i][1]), dx = px - cx, dy = py - cy, dl = Math.hypot(dx, dy) || 1; g.fillText(n, px + dx / dl * 16, py + dy / dl * 16 + 5); });
      SIDES.forEach(([k, lab], i) => {
        const a = P[i], b = P[(i + 1) % 4], mx = (X(a[0]) + X(b[0])) / 2, my = (Y(a[1]) + Y(b[1])) / 2, dx = mx - cx, dy = my - cy, dl = Math.hypot(dx, dy) || 1, lx = mx + dx / dl * 44, ly = my + dy / dl * 22;
        const txt = s[k] ? E.fmtFtIn(s[k]) : lab.split(' ')[0]; g.font = 'bold 14px sans-serif'; const tw = g.measureText(txt).width + 14;
        g.fillStyle = s[k] ? (dark ? '#143d35' : '#e3f3ee') : (dark ? '#3a2326' : '#fdeceb'); g.strokeStyle = s[k] ? '#0f5c4d' : '#c0463e'; g.lineWidth = 1; g.beginPath(); g.roundRect ? g.roundRect(lx - tw / 2, ly - 12, tw, 24, 8) : g.rect(lx - tw / 2, ly - 12, tw, 24); g.fill(); g.stroke();
        g.fillStyle = s[k] ? (dark ? '#bfeadf' : '#0f5c4d') : '#c0463e'; g.fillText(txt, lx, ly + 5); labelBoxes.push({ k, x: lx - tw / 2, y: ly - 12, w: tw, h: 24 });
      });
      if (has && show.ang) { g.font = '12px sans-serif'; g.fillStyle = '#7b3fe4'; res.angles.forEach((a, i) => { const px = X(P[i][0]), py = Y(P[i][1]), dx = cx - px, dy = cy - py, dl = Math.hypot(dx, dy) || 1; g.fillText(bn(a, 1) + '°', px + dx / dl * 34, py + dy / dl * 34 + 4); }); }
      if (has && show.name) { g.font = 'bold 17px sans-serif'; g.fillStyle = dark ? '#8fe0cc' : '#0f5c4d'; g.fillText(bn(res.q.area / SHOTOK, 3) + ' শতক', cx, cy + 6); }
      if (!has) { g.font = '13px sans-serif'; g.fillStyle = '#8b8ba8'; g.fillText('চার বাহুর মাপ দিলে আকৃতি এখানে আঁকা হবে', W / 2, H - 14); }
      g.textAlign = 'start';
      const filled = SIDES.filter(([k]) => s[k]).length; badge.textContent = res ? bn(res.q.area / SHOTOK, 3) + ' শতক' + (res.fallback || (res.q.method === 'avg') ? ' (আনুমানিক)' : '') : '০.০০০ শতক';
      msg.textContent = filled < 4 ? 'আরও ' + bd(4 - filled) + 'টি বাহুর মাপ দিন' : res ? (res.fallback ? 'কর্ণ/কোণ না দেওয়া পর্যন্ত ব্রহ্মগুপ্তে দেখাচ্ছি' : 'হিসাব তৈরি') : 'এই মাপে চতুর্ভুজ হয় না — মাপ দেখুন';
    }
    cv.addEventListener('click', e => { const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width, y = (e.clientY - b.top) * H / b.height, hit = labelBoxes.find(o => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h); if (hit) { go(1); setTimeout(() => { const i = body.querySelector('[data-k="' + hit.k + '"]'); if (i) { i.focus(); i.scrollIntoView({ block: 'center' }); } }, 50); } });
    const chip = (label, key) => { const b = h('button', { class: 'chip' + (show[key] ? ' on' : ''), onclick() { show[key] = !show[key]; b.classList.toggle('on', show[key]); draw(); } }, label); return b; };
    /* ----- ধাপ ----- */
    const nav = (back, next, nextLabel) => h('div', { class: 'row', style: 'margin-top:14px' }, back ? h('button', { class: 'btn sec2', style: 'margin-top:0', onclick: () => go(st.step - 1) }, '← আগে') : h('span'), next ? h('button', { class: 'btn', style: 'margin-top:0', onclick: next }, nextLabel || 'পরের ধাপ →') : h('span'));
    function go(n) { st.step = Math.max(1, Math.min(5, n)); persist(); render(); }
    function s1() {
      const modeSel = h('select', { onchange(e) { st.mode = e.target.value; prefs.lenMode = st.mode; savePrefs(); persist(); draw(); } }, h('option', { value: 'ftin' }, 'ফুট.ইঞ্চি'), h('option', { value: 'ft' }, 'দশমিক ফুট'), h('option', { value: 'm' }, 'মিটার')); modeSel.value = st.mode;
      const bar = h('div', { class: 'qbar' }, h('i')), cnt = h('span', {}); const upd = () => { const n = SIDES.filter(([k]) => { try { return !!L(k); } catch (e) { return false; } }).length; bar.firstChild.style.width = n * 25 + '%'; cnt.textContent = 'বাহু সম্পন্ন ' + bd(n) + '/৪ · ' + bd(n * 25) + '%'; };
      const fields = SIDES.map(([k, lab, ed]) => h('div', {}, h('label', {}, lab), h('input', { 'data-k': k, value: st[k], inputmode: 'decimal', placeholder: st.mode === 'ftin' ? '১২০.১১' : '০.০', oninput(e) { st[k] = e.target.value; cuts = []; persist(); upd(); draw(); } })));
      upd(); return [h('div', { class: 'qhint' }, '💡 ', h('b', {}, st.mode === 'ftin' ? 'ফুট ও ইঞ্চিতে দশমিক ফরম্যাটে মান দিন। যেমন: ১২০.১১ মানে ১২০ ফুট ১১ ইঞ্চি।' : st.mode === 'ft' ? 'দশমিক ফুটে দিন। যেমন ১২০.৯২।' : 'মিটারে দিন।')), h('label', {}, 'লেখার নিয়ম'), modeSel, h('div', { class: 'qprog' }, cnt, bar), h('div', { class: 'dyn' }, fields), nav(false, () => { try { if (!sides()) throw new Error('চার বাহুর মাপ ঠিকমতো দিন'); go(2); } catch (e) { alert(e.message); } })];
    }
    function s2() {
      const ex = h('input', { value: st.extra, inputmode: 'decimal', oninput(e) { st.extra = e.target.value; cuts = []; persist(); draw(); } }), exW = h('div', { style: 'display:none' }, h('label', {}, ''), ex);
      const lab = exW.firstChild, sync = () => { const m = st.method; exW.style.display = (m === 'AC' || m === 'BD' || m === 'angleA') ? '' : 'none'; lab.textContent = m === 'angleA' ? 'A কোণ (ডিগ্রি)' : m === 'AC' ? 'কর্ণ AC (X)' : 'কর্ণ BD (Y)'; show.x = m === 'AC'; show.y = m === 'BD'; };
      const cards = METHODS.map(([k, name, d]) => { const c = h('button', { class: 'qm' + (st.method === k ? ' on' : ''), onclick() { st.method = k; cuts = []; persist(); [...cards].forEach(x => x.classList.remove('on')); c.classList.add('on'); sync(); draw(); } }, h('b', {}, name), h('small', {}, d)); return c; });
      sync(); draw(); return [h('p', { class: 'note' }, 'কীভাবে ক্ষেত্রফল বের করবেন?'), ...cards, exW, nav(true, () => { try { compute(true); go(3); } catch (e) { alert(e.message); } })];
    }
    function s3() {
      let r; try { r = compute(true); } catch (e) { return [h('div', { class: 'err' }, e.message), nav(true, null)]; }
      const rows = [['পরিসীমা', E.fmtFtIn(r.q.perimeter)]]; if (r.q.diag) rows.push(['কর্ণ ' + r.q.diagKind, E.fmtFtIn(r.q.diag) + ' (' + bn(r.q.diag, 3) + ' ফুট)']);
      if (r.angles) rows.push(['কোণ A / B / C / D', r.angles.map(a => bn(a, 1) + '°').join(' · ')]);
      if (r.q.method !== 'avg') rows.push(['গড় পদ্ধতির ক্ষেত্রফল', sq(r.avg.area)], ['গড়ের সাথে পার্থক্য', bn(r.q.area - r.avg.area, 2) + ' বর্গফুট (' + bn((r.q.area - r.avg.area) / r.avg.area * 100, 2) + '%)']);
      const out = [h('div', { class: 'big' }, bn(r.q.area / SHOTOK, 4) + ' শতক'), areaRows(r.q.area), table(rows)];
      if (r.check === false) out.push(h('div', { class: 'err' }, 'সতর্কতা: ত্রিভুজ-যোগে যাচাই মিলছে না, মাপ আবার দেখুন'));
      if (r.check) out.push(h('p', { class: 'note' }, '✓ হেরনের সূত্রে দুই ত্রিভুজ যোগ করে যাচাই মিলেছে'));
      if (r.q.method === 'cyclic') out.push(h('p', { class: 'note' }, 'ব্রহ্মগুপ্ত ধরে নেয় কোণা চারটি একটি বৃত্তের ওপর। বাস্তব জমি এমন না হলে কর্ণ মেপে "কর্ণ" পদ্ধতি নিন।'));
      if (r.q.method === 'avg') out.push(h('p', { class: 'note' }, 'গড় পদ্ধতি আনুমানিক। বণ্টন ও রিপোর্টের জন্য কর্ণসহ পদ্ধতি নিন।'));
      out.push(nav(true, () => go(4))); draw(); return out;
    }
    function s4() {
      const r = compute(false); if (!r || !r.q.coords) return [h('div', { class: 'err' }, 'ভাগের জন্য আকৃতি লাগে: "গড়" ছাড়া অন্য পদ্ধতি নিন (ধাপ ২)'), nav(true, null)];
      const rowsBox = h('div'), outBox = h('div');
      const dirSel = h('select', { onchange(e) { st.dir = e.target.value; persist(); } }, SIDES.map(([k, lab], i) => h('option', { value: i }, lab.split(' ')[0] + ' ' + lab.split(' ')[1] + ' এর সমান্তরাল রেখা'))); dirSel.value = st.dir;
      const drawRows = () => rowsBox.replaceChildren(...st.parts.map((p, i) => h('div', { class: 'row', style: 'margin-bottom:8px' }, h('input', { placeholder: 'অংশ ' + bd(i + 1) + ' এর নাম', value: p.name, oninput(e) { p.name = e.target.value; persist(); } }), h('input', { placeholder: 'অনুপাত', value: p.w, inputmode: 'decimal', style: 'max-width:90px', oninput(e) { p.w = e.target.value; persist(); } }), st.parts.length > 2 ? h('button', { class: 'chip', onclick() { st.parts.splice(i, 1); persist(); drawRows(); } }, '✕') : h('span', { style: 'max-width:0' }))));
      drawRows();
      const run = () => { outBox.replaceChildren(); try {
        const w = st.parts.map(p => C.parseNum(p.w)); if (w.some(v => !isFinite(v) || v <= 0)) throw new Error('প্রতিটি অংশের অনুপাত দিন (শূন্যের বেশি)');
        const P = r.q.coords, sp = D.splitByWeights(P, D.normalFromEdge(P, +st.dir), w); cuts = sp.cuts; draw(); const vn = ['A', 'B', 'C', 'D'], en = ['AB (উত্তর)', 'BC (পূর্ব)', 'CD (দক্ষিণ)', 'DA (পশ্চিম)'];
        outBox.append(h('div', { class: 'big' }, 'মোট ' + sq(sp.total)), table(sp.areas.map((a, i) => [(st.parts[i].name || 'অংশ ' + bd(i + 1)), sq(a)])));
        sp.cuts.forEach(ct => { const rr = [['রেখার দৈর্ঘ্য', E.fmtFtIn(ct.length)]]; ct.line.forEach(sg => sg.forEach(pt => { let best = null; P.forEach((a, i) => { const b = P[(i + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; let t = ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / L2; t = Math.max(0, Math.min(1, t)); const d = Math.hypot(a[0] + t * dx - pt[0], a[1] + t * dy - pt[1]); if (!best || d < best.d) best = { d, i, al: t * Math.sqrt(L2) }; }); rr.push(['বাহু ' + en[best.i] + ' এ, ' + vn[best.i] + ' কোণা থেকে', E.fmtFtIn(best.al)]); })); outBox.append(h('div', { class: 'sec' }, 'কাটা রেখা ' + bd(ct.index)), table(rr)); });
        st.lastSplit = outBox.innerHTML; persist();
      } catch (e) { outBox.append(h('div', { class: 'err' }, e.message)); } };
      return [h('p', { class: 'note' }, 'কয়জনের মধ্যে কত অনুপাতে ভাগ হবে দিন (নাম ঐচ্ছিক)।'), rowsBox, h('button', { class: 'btn sec2 small', onclick() { st.parts.push({ name: '', w: '1' }); persist(); drawRows(); } }, '+ অংশ যোগ'), h('label', {}, 'ভাগের রেখার দিক'), dirSel, h('button', { class: 'btn', onclick: run }, 'ভাগ করুন'), outBox, nav(true, () => go(5))];
    }
    function reportNode() {
      const r = compute(true), box = h('div', { class: 'res' }), img = h('img', { src: cv.toDataURL('image/png'), style: 'max-width:100%' });
      box.append(img, table(SIDES.map(([k, lab, ed]) => [lab, E.fmtFtIn(r.s[k]) + ' (' + bn(r.s[k], 3) + ' ফুট)'])), table([['ক্ষেত্রফলের পদ্ধতি', METHODS.find(m => m[0] === r.usedMethod)[1]], ['ক্ষেত্রফল', sq(r.q.area)], ['পরিসীমা', E.fmtFtIn(r.q.perimeter)]]), areaRows(r.q.area));
      if (r.angles) box.append(table([['কোণ A/B/C/D', r.angles.map(a => bn(a, 1) + '°').join(' · ')]]));
      if (st.lastSplit && cuts.length) { const d = h('div'); d.innerHTML = st.lastSplit; box.append(h('h3', {}, 'জমি বণ্টন'), d); }
      return box;
    }
    function s5() {
      let ok = true; try { compute(true); } catch (e) { ok = false; }
      if (!ok) return [h('div', { class: 'err' }, 'আগে বাহুর মাপ ও পদ্ধতি ঠিক করুন'), nav(true, null)];
      const a = (l, f, c) => h('button', { class: 'btn small ' + (c || 'sec2'), onclick: f }, l);
      return [h('p', { class: 'note' }, 'রিপোর্টে ক্যানভাসের ছবি, বাহু, ক্ষেত্রফল ও (করা থাকলে) বণ্টন যাবে। হেডারের নাম-ঠিকানা "রিপোর্টের হেডার" টুলে দিন।'),
        a('প্রিন্ট / PDF', () => { try { SH.printReport('চতুর্ভুজ জমির পরিমাপ', reportNode()); } catch (e) { alert(e.message); } }, 'btn'),
        h('div', { class: 'row', style: 'margin-top:10px' }, a('প্রিন্ট স্টুডিওতে যোগ', () => { try { const n = reportNode(); let arr = []; try { arr = JSON.parse(localStorage.getItem('bhumi_report_v1') || '[]'); } catch (e) {} arr.push({ id: Date.now() + '', title: 'চতুর্ভুজ জমির পরিমাপ', html: n.innerHTML }); localStorage.setItem('bhumi_report_v1', JSON.stringify(arr)); alert('যোগ হয়েছে'); } catch (e) { alert(e.message); } }), a('KML বানান', () => U.open('kml'))),
        h('div', { class: 'row', style: 'margin-top:10px' }, a('এনিশেপে খুলুন', () => U.open('anyshape')), a('নতুন হিসাব', () => { if (confirm('সব মাপ মুছে নতুন করে শুরু করবেন?')) reset(); })), nav(true, null)];
    }
    function reset() { st = { mode: st.mode, N: '', E: '', S: '', W: '', method: 'cyclic', extra: '', parts: [{ name: '', w: '1' }, { name: '', w: '1' }], dir: '0', step: 1 }; cuts = []; persist(); render(); }
    function render() {
      tabs.replaceChildren(...STEPS.map((n, i) => h('button', { class: 'qtab' + (st.step === i + 1 ? ' on' : '') + (st.step > i + 1 ? ' done' : ''), onclick() { if (i + 1 <= 2 || sides()) go(i + 1); else alert('আগে চার বাহুর মাপ দিন'); } }, h('i', {}, st.step > i + 1 ? '✓' : bd(i + 1)), n)));
      const f = [s1, s2, s3, s4, s5][st.step - 1]; body.replaceChildren(h('div', { class: 'qstep' }, h('div', { class: 'qh' }, h('b', {}, '✏️ ' + ['চার বাহুর পরিমাপ', 'হিসাব পদ্ধতি', 'ক্ষেত্রফল', 'জমি বণ্টন', 'রিপোর্ট'][st.step - 1]), h('span', { class: 'qn' }, 'ধাপ ' + bd(st.step))), ...f())); draw();
    }
    render();
    return [tabs, msg, h('div', { class: 'panel' }, h('div', { class: 'qtop' }, h('b', {}, '🗺️ ইন্টারেক্টিভ ক্যানভাস'), badge), h('div', { class: 'chips' }, chip('X-কর্ণ', 'x'), chip('Y-কর্ণ', 'y'), chip('কোণ', 'ang'), chip('ক্ষেত্রফল', 'name'), h('button', { class: 'chip', onclick() { if (confirm('সব মুছে নতুন করে শুরু?')) reset(); } }, '↺ রিসেট')), cv, h('p', { class: 'note', style: 'margin:6px 0 0' }, 'মাপের লেবেলে ছুঁলে সেই বাহুর ঘরে যাবে')), h('div', { class: 'panel' }, body)];
  });
})();
