/* BD Land Solution — তৃতীয় টুল সেট: এনিশেপ ডিভাইডার, ম্যাপ জয়েন্ট, প্রিন্ট স্টুডিও, ডার্ক মোড */
(function () {
  'use strict';
  const U = window.BhumiUI, C = window.Core, E = window.E2, D = window.Divide, SH = window.BhumiShared;
  const { h, panel, tool, table, runner, need, bn, prefs, savePrefs } = U;
  const bd = n => C.toBnDigits(String(n)), SHOTOK = 435.6;
  const act = (label, fn, cls) => h('button', { class: 'btn small ' + (cls || 'sec2'), onclick: fn }, label);
  const sqftBoth = a => bn(a, 2) + ' বর্গফুট · ' + bn(a / SHOTOK, 4) + ' শতক';
  const G1 = 'জরিপ ও ম্যাপ', G3 = 'অফিস ও সূত্র';

  /* ================= AnyShape Divider ================= */
  tool('anyshape', '✏️', 'এনিশেপ ডিভাইডার', 'এঁকে জমি ভাগ · আনডু · প্রজেক্ট সেভ', G1, () => {
    const W = 640, H = 460, cv = h('canvas', { width: W, height: H, class: 'cv', style: 'touch-action:none' });
    let pts = [], undo = [], redo = [], cuts = [], drag = -1, ftPerPx = null;
    const snap = () => JSON.stringify(pts), push = () => { undo.push(snap()); if (undo.length > 100) undo.shift(); redo = []; };
    const edgeSel = h('input', { value: '1', inputmode: 'numeric' }), wts = h('input', { value: '1:1' }), known = h('input', { placeholder: 'বাহু ১ (১→২ বিন্দু) এর আসল দৈর্ঘ্য, ফুট.ইঞ্চি', inputmode: 'decimal' });
    const lm = h('select', {}, h('option', { value: 'ftin' }, 'ফুট.ইঞ্চি'), h('option', { value: 'ft' }, 'দশমিক ফুট'), h('option', { value: 'm' }, 'মিটার'));
    const info = h('div', { class: 'note' }), out = h('div'), pname = h('input', { placeholder: 'প্রজেক্টের নাম' });
    function draw() {
      const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
      g.strokeStyle = '#eee'; g.lineWidth = 1; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      if (pts.length) {
        g.fillStyle = 'rgba(15,92,77,.12)'; g.strokeStyle = '#0f5c4d'; g.lineWidth = 2.5; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (pts.length > 2) g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = '#7b3fe4'; g.lineWidth = 2.5; g.setLineDash([8, 5]); cuts.forEach(ct => ct.line.forEach(s => { g.beginPath(); g.moveTo(s[0][0], s[0][1]); g.lineTo(s[1][0], s[1][1]); g.stroke(); })); g.setLineDash([]);
        pts.forEach((p, i) => { g.fillStyle = i === 0 ? '#d98a1c' : '#0f5c4d'; g.beginPath(); g.arc(p[0], p[1], 7, 0, 7); g.fill(); g.fillStyle = '#1d2b27'; g.font = 'bold 14px sans-serif'; g.fillText(String(i + 1), p[0] + 9, p[1] - 9); });
      }
      const k = ftPerPx; info.textContent = bd(pts.length) + 'টি বিন্দু' + (pts.length > 2 ? ' · ক্ষেত্রফল ' + (k ? sqftBoth(Math.abs(D.area(pts)) * k * k) : '(স্কেল ঠিক করুন)') : '') + (k ? '' : ' · আগে বাহু ১ এর আসল দৈর্ঘ্য দিয়ে "স্কেল ঠিক করুন" চাপুন');
    }
    const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
    cv.addEventListener('pointerdown', e => { const p = pos(e); drag = pts.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 16); if (drag >= 0) { push(); cv.setPointerCapture(e.pointerId); } else { push(); pts.push(p); cuts = []; draw(); } });
    cv.addEventListener('pointermove', e => { if (drag >= 0) { pts[drag] = pos(e); cuts = []; draw(); } });
    cv.addEventListener('pointerup', () => { drag = -1; });
    function setScale() {
      if (pts.length < 2) throw new Error('কমপক্ষে ২টি বিন্দু আঁকুন'); const v = E.parseLen(known.value, lm.value); if (!(v > 0)) throw new Error('বাহু ১ এর আসল দৈর্ঘ্য দিন');
      ftPerPx = v / Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]); draw();
    }
    const divide = runner('ভাগ করুন', out, () => {
      if (pts.length < 3) throw new Error('কমপক্ষে ৩টি বিন্দু আঁকুন'); if (!ftPerPx) setScale();
      const w = wts.value.split(/[:\s,]+/).filter(Boolean).map(C.parseNum); need(...w); if (w.length < 2) throw new Error('কমপক্ষে দুটি অংশ দিন');
      const e = Math.round(C.parseNum(edgeSel.value)); if (!(e >= 1 && e <= pts.length)) throw new Error('বাহু নম্বর ১ থেকে ' + pts.length);
      const sp = D.splitByWeights(pts, D.normalFromEdge(pts, e - 1), w); cuts = sp.cuts; draw(); const k = ftPerPx, box = h('div', { class: 'res' });
      box.append(h('div', { class: 'big' }, 'মোট ' + sqftBoth(sp.total * k * k)), table(sp.areas.map((a, i) => ['অংশ ' + bd(i + 1), sqftBoth(a * k * k)])));
      sp.cuts.forEach(ct => { const rows = [['রেখার দৈর্ঘ্য', E.fmtFtIn(ct.length * k)]]; ct.line.forEach(s => s.forEach(pt => { let best = null; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; let t = ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / L2; t = Math.max(0, Math.min(1, t)); const d = Math.hypot(a[0] + t * dx - pt[0], a[1] + t * dy - pt[1]); if (!best || d < best.d) best = { d, i, al: t * Math.sqrt(L2) }; }); rows.push(['বাহু ' + bd(best.i + 1) + ' এ, বিন্দু ' + bd(best.i + 1) + ' থেকে', E.fmtFtIn(best.al * k)]); })); box.append(h('div', { class: 'sec' }, 'কাটা রেখা ' + bd(ct.index)), table(rows)); });
      return box;
    });
    const PK = 'bhumi_anyshape_v1'; const store = () => { try { return JSON.parse(localStorage.getItem(PK) || '{}'); } catch (e) { return {}; } };
    const plist = h('select', {}); const refreshList = () => { plist.replaceChildren(h('option', { value: '' }, '— সেভ করা প্রজেক্ট —'), ...Object.keys(store()).map(k => h('option', { value: k }, k))); };
    const proj = () => ({ pts, ftPerPx, edge: edgeSel.value, wts: wts.value });
    const load = o => { pts = o.pts || []; ftPerPx = o.ftPerPx || null; edgeSel.value = o.edge || '1'; wts.value = o.wts || '1:1'; undo = []; redo = []; cuts = []; draw(); };
    refreshList(); draw();
    const imp = h('textarea', { rows: 3, placeholder: 'প্রজেক্ট JSON পেস্ট করুন' });
    return [panel(info, cv, h('div', { class: 'row' }, act('↶ আনডু', () => { if (undo.length) { redo.push(snap()); pts = JSON.parse(undo.pop()); cuts = []; draw(); } }), act('↷ রিডু', () => { if (redo.length) { undo.push(snap()); pts = JSON.parse(redo.pop()); cuts = []; draw(); } }), act('সব মুছুন', () => { push(); pts = []; cuts = []; ftPerPx = null; draw(); }, 'sec2')),
      h('p', { class: 'note' }, 'ফাঁকা জায়গায় ছুঁয়ে বিন্দু বসান (ক্রমানুসারে ঘুরে)। বিন্দুতে আঙুল রেখে টেনে সরানো যায়।'), act('কোয়াড মাস্টারের আকৃতি আনুন', () => { if (!SH.poly) { alert('আগে কোয়াড মাস্টারে হিসাব করুন'); return; } push(); const P = SH.poly, xs = P.map(p => p[0]), ys = P.map(p => p[1]), mx = Math.min(...xs), Mx = Math.max(...xs), my = Math.min(...ys), My = Math.max(...ys), k = Math.min(560 / (Mx - mx || 1), 380 / (My - my || 1)); pts = P.map(p => [40 + (p[0] - mx) * k, 420 - (p[1] - my) * k]); ftPerPx = 1 / k; cuts = []; draw(); })),
      panel(h('b', {}, 'স্কেল'), known, lm, act('স্কেল ঠিক করুন', () => { try { setScale(); } catch (e) { alert(e.message); } })),
      panel(h('b', {}, 'ভাগ'), h('label', {}, 'অংশের অনুপাত'), wts, h('label', {}, 'যে বাহুর সমান্তরাল রেখা (বাহু নম্বর)'), edgeSel, divide, out, h('div', { class: 'row noprint', style: 'margin-top:10px' }, act('প্রিন্ট / PDF', () => SH.printReport('এনিশেপ জমি ভাগ', out))))
      , panel(h('b', {}, 'প্রজেক্ট'), pname, h('div', { class: 'row' }, act('সেভ', () => { const n = pname.value.trim(); if (!n) { alert('নাম দিন'); return; } const s = store(); s[n] = proj(); try { localStorage.setItem(PK, JSON.stringify(s)); } catch (e) {} refreshList(); }), act('ফাইলে সেভ', () => SH.saveFile((pname.value.trim() || 'anyshape') + '.json', 'application/json', JSON.stringify(proj())))), plist, h('div', { class: 'row' }, act('খুলুন', () => { const o = store()[plist.value]; if (o) { load(o); pname.value = plist.value; } }), act('মুছুন', () => { const s = store(); delete s[plist.value]; try { localStorage.setItem(PK, JSON.stringify(s)); } catch (e) {} refreshList(); })), imp, act('JSON থেকে খুলুন', () => { try { load(JSON.parse(imp.value)); } catch (e) { alert('JSON ঠিক নয়'); } }))];
  });

  /* ================= ম্যাপ জয়েন্ট ================= */
  tool('mapjoint', '🧩', 'ম্যাপ জয়েন্ট', 'দুই ম্যাপ মিল-বিন্দু ধরে জোড়া', G1, () => {
    const mk = lab => { const st = { img: null, pts: [], cv: h('canvas', { class: 'cv' }), file: h('input', { type: 'file', accept: 'image/*' }) };
      const redraw = () => { if (!st.img) return; const g = st.cv.getContext('2d'); g.drawImage(st.img, 0, 0); const r = Math.max(5, st.img.width / 120); st.pts.forEach((p, i) => { g.fillStyle = '#b3261e'; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); g.fillStyle = '#000'; g.font = 'bold ' + (r * 3) + 'px sans-serif'; g.fillText(String(i + 1), p[0] + r * 1.4, p[1] - r); }); };
      st.redraw = redraw;
      st.cv.addEventListener('click', e => { if (!st.img) return; const b = st.cv.getBoundingClientRect(); st.pts.push([(e.clientX - b.left) * st.cv.width / b.width, (e.clientY - b.top) * st.cv.height / b.height]); redraw(); });
      st.file.onchange = () => { const f = st.file.files[0]; if (!f) return; const im = new Image(); im.onload = () => { const k = Math.min(1, 2400 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); st.img = c; st.cv.width = c.width; st.cv.height = c.height; st.pts = []; redraw(); }; im.src = URL.createObjectURL(f); };
      st.wrap = h('div', {}, h('label', {}, lab), st.file, st.cv, act('শেষ বিন্দু বাতিল', () => { st.pts.pop(); redraw(); }));
      return st; };
    const A = mk('প্রথম (মূল) ম্যাপ'), B = mk('দ্বিতীয় ম্যাপ (এটা প্রথমের সাথে জোড়া লাগবে)'), res = h('canvas', { class: 'cv' }), op = h('input', { type: 'range', min: 10, max: 100, value: 60 }), out = h('div'); let T = null;
    function solve() {
      const n = Math.min(A.pts.length, B.pts.length); if (n < 2) throw new Error('দুই ম্যাপেই কমপক্ষে ২টি করে একই জায়গার বিন্দু দিন (একই ক্রমে)');
      if (A.pts.length !== B.pts.length) throw new Error('দুই ম্যাপে বিন্দুর সংখ্যা সমান হতে হবে (এখন ' + A.pts.length + ' ও ' + B.pts.length + ')');
      const za = A.pts, zb = B.pts, ma = [0, 0], mb = [0, 0]; za.forEach(p => { ma[0] += p[0] / n; ma[1] += p[1] / n; }); zb.forEach(p => { mb[0] += p[0] / n; mb[1] += p[1] / n; });
      let nr = 0, ni = 0, dn = 0; for (let i = 0; i < n; i++) { const br = zb[i][0] - mb[0], bi = zb[i][1] - mb[1], ar = za[i][0] - ma[0], ai = za[i][1] - ma[1]; nr += br * ar + bi * ai; ni += br * ai - bi * ar; dn += br * br + bi * bi; }
      if (!dn) throw new Error('বিন্দুগুলো আলাদা জায়গায় দিন'); const a = [nr / dn, ni / dn], tx = ma[0] - (a[0] * mb[0] - a[1] * mb[1]), ty = ma[1] - (a[0] * mb[1] + a[1] * mb[0]);
      let se = 0; for (let i = 0; i < n; i++) { const x = a[0] * zb[i][0] - a[1] * zb[i][1] + tx, y = a[0] * zb[i][1] + a[1] * zb[i][0] + ty; se += (x - za[i][0]) ** 2 + (y - za[i][1]) ** 2; }
      T = { a, tx, ty, rms: Math.sqrt(se / n) }; return T;
    }
    function render() {
      if (!A.img || !B.img || !T) return; const corners = [[0, 0], [B.img.width, 0], [B.img.width, B.img.height], [0, B.img.height]].map(p => [T.a[0] * p[0] - T.a[1] * p[1] + T.tx, T.a[0] * p[1] + T.a[1] * p[0] + T.ty]);
      const xs = corners.map(p => p[0]).concat([0, A.img.width]), ys = corners.map(p => p[1]).concat([0, A.img.height]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, hh = Math.max(...ys) - y0, k = Math.min(1, 3000 / Math.max(w, hh));
      res.width = Math.round(w * k); res.height = Math.round(hh * k); const g = res.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, res.width, res.height);
      g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); g.drawImage(A.img, 0, 0); g.globalAlpha = op.value / 100; g.transform(T.a[0], T.a[1], -T.a[1], T.a[0], T.tx, T.ty); g.drawImage(B.img, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    }
    op.oninput = render;
    const run = runner('জোড়া লাগান', out, () => { const t = solve(); render(); const sc = Math.hypot(t.a[0], t.a[1]), rot = Math.atan2(t.a[1], t.a[0]) * 180 / Math.PI; return table([['দ্বিতীয় ম্যাপের স্কেল (প্রথমের তুলনায়)', bn(sc, 4) + ' গুণ'], ['ঘূর্ণন', bn(rot, 2) + '°'], ['মিল-বিন্দুর গড় ভুল', bn(t.rms, 1) + ' পিক্সেল' + (t.rms > Math.max(A.img.width, A.img.height) / 100 ? ' — বেশি, বিন্দু আবার দেখুন' : '')]]); });
    return [panel(A.wrap), panel(B.wrap), panel(h('p', { class: 'note' }, 'দুই ম্যাপেই একই ক্রমে একই জায়গা (যেমন দাগের কোণা, রাস্তার মোড়) ছুঁয়ে চিহ্নিত করুন। যত বেশি বিন্দু, তত নির্ভুল।'), run, out, h('label', {}, 'দ্বিতীয় ম্যাপের স্বচ্ছতা'), op, res, act('PNG সেভ', () => { if (!T) { alert('আগে জোড়া লাগান'); return; } SH.saveFile('map-joint.png', 'image/png', res.toDataURL('image/png').split(',')[1], true); })),
      h('p', { class: 'note' }, 'এটা সরল মাপ-ঘূর্ণন-সরণ পদ্ধতি (বিকৃতি ধরে না)। পুরনো কাগুজে ম্যাপে বিকৃতি থাকলে আলাদা অংশ আলাদা করে মেলান।')];
  });

  /* ================= প্রিন্ট স্টুডিও ================= */
  tool('printstudio', '🖨️', 'প্রিন্ট স্টুডিও', 'অনেক হিসাব একসাথে রিপোর্ট', G3, () => {
    const KEY = 'bhumi_report_v1', box = h('div'), title = h('input', { placeholder: 'রিপোর্টের শিরোনাম', value: prefs.reportTitle || 'জরিপ প্রতিবেদন', oninput() { prefs.reportTitle = title.value; savePrefs(); } });
    const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter(x => x && x.title); } catch (e) { return []; } }, set = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
    function draw() {
      const a = get(); box.replaceChildren(a.length ? '' : h('p', { class: 'note' }, 'এখনো কিছু যোগ হয়নি। কোয়াড মাস্টার, খতিয়ান বা উত্তরাধিকারে হিসাব করে "রিপোর্টে যোগ" চাপুন।'),
        ...a.map((s, i) => h('div', { class: 'card' }, h('b', {}, bd(i + 1) + '. ' + s.title), h('div', { class: 'row' }, act('↑', () => { if (i) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; set(a); draw(); } }), act('↓', () => { if (i < a.length - 1) { [a[i + 1], a[i]] = [a[i], a[i + 1]]; set(a); draw(); } }), act('মুছুন', () => { a.splice(i, 1); set(a); draw(); })))));
    }
    draw();
    return [panel(h('label', {}, 'শিরোনাম'), title, box, act('সব একসাথে প্রিন্ট / PDF', () => { const a = get(); if (!a.length) { alert('রিপোর্ট ফাঁকা'); return; } const wrap = h('div', {}); a.forEach(s => { const d = h('div', { class: 'psec' }, h('h3', {}, s.title)); d.insertAdjacentHTML('beforeend', s.html); wrap.append(d); }); SH.printReport(title.value || 'জরিপ প্রতিবেদন', wrap); }), act('সব মুছুন', () => { if (confirm('রিপোর্ট ফাঁকা করবেন?')) { set([]); draw(); } }, 'sec2')),
      h('p', { class: 'note' }, 'হেডারের নাম-ঠিকানা "রিপোর্টের হেডার" টুল থেকে বসে।')];
  });


  /* ================= ব্যাকআপ ও রিস্টোর ================= */
  const BK = k => k.indexOf('bhumi_') === 0 && k !== 'bhumi_session_v1' && k !== 'bhumi_guest_v1';
  function collect() { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (BK(k)) o[k] = localStorage.getItem(k); } return o; }
  const hasData = () => Object.keys(collect()).filter(k => k !== 'bhumi_prefs_v1').some(k => { const v = collect()[k]; return v && v !== '[]' && v !== '{}'; });
  tool('backup', '💾', 'ব্যাকআপ ও রিস্টোর', 'সব প্রজেক্ট ও ডাটা সংরক্ষণ', G3, () => {
    const out = h('div'), imp = h('textarea', { rows: 3, placeholder: 'ব্যাকআপ JSON এখানে পেস্ট করুন' }), fin = h('input', { type: 'file', accept: '.json,application/json', onchange(e) { const f = e.target.files[0]; if (f) f.text().then(t => (imp.value = t)); } });
    const last = prefs.lastBackup ? new Date(prefs.lastBackup).toLocaleString('bn-BD') : 'এখনো নেওয়া হয়নি';
    return [panel(h('b', {}, 'আপনার ডাটা এই ফোনে আছে'), h('p', { class: 'note' }, 'লগইন ছাড়া কাজ করলেও সব প্রজেক্ট ও হিসাব এই ফোনে থেকে যায়, অ্যাপ আনইনস্টল না করা পর্যন্ত। আনইনস্টল করলে মুছে যায়।'), h('p', { class: 'note' }, 'শেষ ব্যাকআপ: ' + last),
      act('ব্যাকআপ ফাইল সেভ করুন', () => { SH.saveFile('bd-land-solution-backup.json', 'application/json', JSON.stringify({ app: 'BD Land Solution', v: 1, date: new Date().toISOString(), data: collect() })); prefs.lastBackup = Date.now(); savePrefs(); }, 'sec2')),
      panel(h('b', {}, 'ব্যাকআপ ফেরত আনুন'), fin, imp, act('রিস্টোর (বর্তমান ডাটা বদলে যাবে)', () => { try { const o = JSON.parse(imp.value); if (!o.data || o.app !== 'BD Land Solution') throw 0; if (!confirm('বর্তমান সব প্রজেক্ট ও ডাটা এই ব্যাকআপ দিয়ে বদলে যাবে। চালিয়ে যাবেন?')) return; Object.keys(o.data).filter(BK).forEach(k => localStorage.setItem(k, o.data[k])); alert('রিস্টোর হয়েছে। অ্যাপ নতুন করে খুলছি।'); location.reload(); } catch (e) { alert('ব্যাকআপ ফাইলটি ঠিক নয়'); } }), out),
      h('div', { class: 'panel warn' }, h('b', {}, 'আনইনস্টলের আগে'), h('p', { class: 'note' }, 'অ্যান্ড্রয়েড আনইনস্টলের মুহূর্তে অ্যাপকে প্রশ্ন করতে দেয় না। তাই আনইনস্টলের আগে এখান থেকে ব্যাকআপ ফাইল সেভ করে রাখুন (Drive বা ফাইলে)। নতুন করে ইনস্টল করে এখান থেকে ফেরত আনুন। এছাড়া ফোনের গুগল ব্যাকআপ চালু থাকলে ইনস্টলের পর অনেক সময় ডাটা নিজেই ফিরে আসে, তবে এর ওপর পুরো ভরসা করবেন না।'))];
  });
  // হোমে ব্যাকআপ স্মরণ
  const remind = () => { if (!hasData()) return; const last = prefs.lastBackup || 0; if (Date.now() - last < 7 * 864e5) return; const app = document.getElementById('app'); app.prepend(h('div', { class: 'panel warn' }, h('b', {}, 'ব্যাকআপ নেবেন?'), h('p', { class: 'note' }, 'আপনার প্রজেক্ট ও হিসাব এই ফোনেই আছে। আনইনস্টল করলে মুছে যায়। ভবিষ্যতে ব্যবহারের জন্য এখনই সংরক্ষণ করে রাখুন।'), h('div', { class: 'row' }, act('এখনই ব্যাকআপ', () => U.open('backup')), act('পরে', () => { prefs.lastBackup = Date.now() - 6 * 864e5; savePrefs(); app.firstChild.remove(); }, 'sec2')))); };
  U.setHomeHook(remind);

  /* ================= ডার্ক মোড ================= */
  const hd = document.querySelector('header'), db = h('button', { id: 'darkBtn', title: 'ডার্ক মোড' }, '🌙');
  const applyDark = () => { document.body.classList.toggle('dark', !!prefs.dark); db.textContent = prefs.dark ? '☀️' : '🌙'; };
  db.onclick = () => { prefs.dark = !prefs.dark; savePrefs(); applyDark(); };
  if (hd) hd.append(db); applyDark();
})();
