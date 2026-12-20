(function () {
  'use strict';
  const C = window.Core, $app = document.getElementById('app'), $title = document.getElementById('title'), $user = document.getElementById('userBtn');
  const PREF_KEY = 'bhumi_prefs_v1';
  let prefs = Object.assign({ lenMode: 'ftin', reporter: {} }, C.DEFAULT_PREFS);
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) {}
  const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {} };

  /* ---------- ছোট সহায়ক ---------- */
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) {
      if (k === 'class') e.className = attrs[k];
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    kids.flat().forEach(k => e.append(k && k.nodeType ? k : document.createTextNode(k == null ? '' : k)));
    return e;
  }
  const num = (el) => C.parseNum((el && el.el ? el.el : el).value);
  const bn = (n, dp = 4) => C.fmt(n, dp, true);
  function field(label, attrs) { const i = h('input', Object.assign({ inputmode: 'decimal', autocomplete: 'off' }, attrs)); return { el: i, wrap: h('div', {}, h('label', {}, label), i) }; }
  function unitSelect(def) {
    const s = h('select', {}); Object.keys(C.UNIT_LABEL).forEach(k => s.append(h('option', { value: k, selected: k === def }, C.UNIT_LABEL[k]))); return s;
  }
  function table(rows) { return h('div', { class: 'res' }, h('table', {}, rows.map(r => h('tr', {}, h('td', {}, r[0]), h('td', {}, r[1]))))); }
  function areaRows(sqft) {
    const r = C.convertUnits(sqft, 'sqft', prefs);
    return table(['shotok', 'katha', 'bigha', 'acre', 'sqft', 'sqm', 'sqyd', 'hectare'].map(k => [C.UNIT_LABEL[k], bn(r[k], 4)]));
  }
  function runner(btnText, outEl, fn) {
    return h('button', { class: 'btn', onclick() { outEl.replaceChildren(); try { const r = fn(); if (r) outEl.append(r); } catch (e) { outEl.append(h('div', { class: 'err' }, e.message)); } } }, btnText);
  }
  function need(...vals) { if (vals.some(v => !isFinite(v))) throw new Error('সবগুলো ঘরে সঠিক সংখ্যা দিন'); }
  const panel = (...k) => h('div', { class: 'panel' }, ...k);

  /* ---------- টুলগুলো ---------- */
  const TOOLS = [];
  function tool(id, icon, name, sub, group, build) { const i = TOOLS.findIndex(t => t.id === id); const o = { id, icon, name, sub, group, build }; if (i >= 0) TOOLS[i] = o; else TOOLS.push(o); }

  tool('unit', '🔁', 'একক রূপান্তর', 'শতক · কাঠা · বিঘা · একর', 'ক্যালকুলেটর', () => {
    const v = field('পরিমাণ (১/২, ২ ১/২ও চলবে)', { placeholder: '5' }), u = unitSelect('shotok'), out = h('div');
    const kS = h('input', { inputmode: 'decimal', value: prefs.kathaSqft }), kB = h('input', { inputmode: 'decimal', value: prefs.kathaPerBigha });
    const run = runner('রূপান্তর করুন', out, () => {
      const x = num(v.el); need(x);
      const ks = C.parseNum(kS.value), kb = C.parseNum(kB.value); need(ks, kb);
      prefs.kathaSqft = ks; prefs.kathaPerBigha = kb; savePrefs();
      const r = C.convertUnits(x, u.value, prefs);
      return table(Object.keys(C.UNIT_LABEL).map(k => [C.UNIT_LABEL[k], bn(r[k], 4)]));
    });
    return [panel(v.wrap, h('label', {}, 'একক'), u, run, out),
      panel(h('b', {}, 'আপনার এলাকার মাপ'), h('p', { class: 'note' }, 'কাঠা-বিঘার মাপ এলাকাভেদে আলাদা। নিজের মাপ দিলে সেটা মনে থাকবে।'),
        h('div', { class: 'row' }, h('div', {}, h('label', {}, '১ কাঠা = বর্গফুট'), kS), h('div', {}, h('label', {}, '১ বিঘা = কাঠা'), kB)),
        h('p', { class: 'note' }, '১ শতক = ৪৩৫.৬ বর্গফুট, ১ একর = ১০০ শতক। সব হিসাব বর্গফুটে নিয়ে শেষে রূপান্তর হয়, মাঝপথে রাউন্ড হয় না।'))];
  });

  tool('anagonda', '🧮', 'আনা-গন্ডা', 'ভগ্নাংশ ⇄ আনা-গন্ডা', 'ক্যালকুলেটর', () => {
    const n = field('লব', { placeholder: '1' }), d = field('হর', { placeholder: '3' }), o1 = h('div');
    const A = panel(h('b', {}, 'ভগ্নাংশ থেকে আনা-গন্ডা'), h('div', { class: 'row' }, n.wrap, d.wrap), runner('হিসাব করুন', o1, () => {
      const a = num(n.el), b = num(d.el); need(a, b); if (!b) throw new Error('হর শূন্য হতে পারে না');
      const f = a / b, r = C.fractionToAnaGonda(f);
      return h('div', { class: 'res' }, h('div', { class: 'big' }, C.toBnDigits(C.anaGondaText(r))), h('p', { class: 'note' }, 'দশমিক: ' + bn(f, 6) + '  |  শতাংশ: ' + bn(f * 100, 4) + '%'));
    }), o1);
    const fs = C.AG.map(x => field(x.name, { placeholder: '0' })), tk = field('টাকা', { placeholder: '0' }), tot = field('মোট জমি (ঐচ্ছিক)', { placeholder: '' }), tu = unitSelect('shotok'), o2 = h('div');
    const B = panel(h('b', {}, 'আনা-গন্ডা থেকে ভগ্নাংশ ও জমি'), h('div', { class: 'dyn' }, tk.wrap, ...fs.map(f => f.wrap)), h('div', { class: 'row' }, tot.wrap, h('div', {}, h('label', {}, 'একক'), tu)),
      runner('হিসাব করুন', o2, () => {
        const val = x => (x.el.value.trim() === '' ? 0 : num(x.el));
        const o = { taka: val(tk), ana: val(fs[0]), gonda: val(fs[1]), kora: val(fs[2]), kranti: val(fs[3]), til: val(fs[4]) }; need(...Object.values(o));
        const f = C.anaGondaToFraction(o), box = h('div', { class: 'res' }, h('div', { class: 'big' }, bn(f, 6)), h('p', { class: 'note' }, 'শতাংশ: ' + bn(f * 100, 4) + '%'));
        if (tot.el.value.trim()) { const T = num(tot.el); need(T); box.append(table([[C.UNIT_LABEL[tu.value] + ' এ অংশ', bn(T * f, 4)]])); }
        return box;
      }), o2);
    return [A, B];
  });

  tool('area', '📐', 'জমির ক্ষেত্রফল', 'ত্রিভুজ · চতুর্ভুজ · বহুভুজ', 'ক্যালকুলেটর', () => {
    const modes = [['tri', 'ত্রিভুজ'], ['quad', 'চতুর্ভুজ (কর্ণসহ)'], ['avg', 'গড় পদ্ধতি'], ['chain', 'ত্রিভুজ-শৃঙ্খল'], ['xy', 'স্থানাঙ্ক']];
    let mode = 'tri'; const box = h('div'), chips = h('div', { class: 'chips' }), unitSel = h('select', {}, h('option', { value: '1' }, 'ফুট'), h('option', { value: '3' }, 'গজ'), h('option', { value: '3.280839895' }, 'মিটার'));
    function draw() {
      chips.replaceChildren(...modes.map(m => h('button', { class: 'chip' + (m[0] === mode ? ' on' : ''), onclick() { mode = m[0]; draw(); } }, m[1])));
      box.replaceChildren(); const out = h('div');
      const f = (l, p) => field(l, { placeholder: p || '' });
      const k = unitSel; const mul = () => parseFloat(k.value);
      if (mode === 'tri') {
        const a = f('বাহু ক'), b = f('বাহু খ'), c = f('বাহু গ');
        box.append(h('div', { class: 'dyn' }, a.wrap, b.wrap, c.wrap), runner('ক্ষেত্রফল বের করুন', out, () => { const x = [a, b, c].map(num); need(...x); return areaRows(C.heron(...x.map(v => v * mul())) ); }), out);
      } else if (mode === 'quad') {
        const a = f('বাহু ১'), b = f('বাহু ২'), c = f('বাহু ৩'), d = f('বাহু ৪'), g = f('কর্ণ (১-২ এর সংযোগ বিন্দু ↔ ৩-৪ এর সংযোগ বিন্দু)');
        box.append(h('div', { class: 'dyn' }, a.wrap, b.wrap, c.wrap, d.wrap), g.wrap, runner('ক্ষেত্রফল বের করুন', out, () => { const x = [a, b, c, d, g].map(num); need(...x); return areaRows(C.quadByDiagonal(...x.map(v => v * mul()))); }), out,
          h('p', { class: 'note' }, 'কর্ণ দিয়ে চতুর্ভুজকে দুই ত্রিভুজে ভেঙে হিরনের সূত্রে যোগ করা হয়।'));
      } else if (mode === 'avg') {
        const a = f('উত্তর বাহু'), c = f('দক্ষিণ বাহু'), b = f('পূর্ব বাহু'), d = f('পশ্চিম বাহু');
        box.append(h('div', { class: 'dyn' }, a.wrap, c.wrap, b.wrap, d.wrap), runner('ক্ষেত্রফল বের করুন', out, () => { const x = [a, c, b, d].map(num); need(...x); return areaRows(C.quadAverage(...x.map(v => v * mul()))); }), out,
          h('p', { class: 'note' }, 'গড় পদ্ধতি: বিপরীত দুই বাহুর গড়ের গুণফল। আনুমানিক হিসাবের জন্য; নিখুঁত মাপে কর্ণসহ পদ্ধতি নিন।'));
      } else if (mode === 'chain') {
        const ta = h('textarea', { rows: 6, placeholder: 'প্রতি লাইনে এক ত্রিভুজ, তিন বাহু স্পেস/কমা দিয়ে\n30 40 50\n30 40 50' });
        box.append(ta, runner('ক্ষেত্রফল বের করুন', out, () => {
          const rows = ta.value.split('\n').map(s => s.trim()).filter(Boolean).map(s => s.split(/[\s,]+/).map(C.parseNum));
          if (!rows.length) throw new Error('অন্তত একটি ত্রিভুজ দিন'); rows.forEach((r, i) => { if (r.length !== 3 || r.some(v => !isFinite(v))) throw new Error('লাইন ' + (i + 1) + ': ঠিক তিনটি সংখ্যা দিন'); });
          return areaRows(C.triangleChain(rows.map(r => r.map(v => v * mul())))); }), out);
      } else {
        const ta = h('textarea', { rows: 6, placeholder: 'প্রতি লাইনে এক বিন্দু: x y\n0 0\n40 0\n40 30\n0 30' });
        box.append(ta, runner('ক্ষেত্রফল বের করুন', out, () => {
          const pts = ta.value.split('\n').map(s => s.trim()).filter(Boolean).map(s => s.split(/[\s,]+/).map(C.parseNum));
          pts.forEach((p, i) => { if (p.length !== 2 || p.some(v => !isFinite(v))) throw new Error('লাইন ' + (i + 1) + ': x ও y দিন'); });
          const m = mul(), P = pts.map(p => [p[0] * m, p[1] * m]);
          const w = h('div'); w.append(areaRows(C.polygonArea(P)), h('p', { class: 'note' }, 'পরিসীমা: ' + bn(C.polygonPerimeter(P) / m, 3) + ' (নির্বাচিত এককে)')); return w; }), out);
      }
    }
    draw();
    return [panel(h('label', {}, 'মাপের একক'), unitSel, chips, box)];
  });

  tool('unknown', '❓', 'অজানা বাহু', 'ক্ষেত্রফল ও দুই বাহু দেওয়া', 'ক্যালকুলেটর', () => {
    const A = field('ক্ষেত্রফল (বর্গফুট)'), a = field('বাহু ক (ফুট)'), b = field('বাহু খ (ফুট)'), out = h('div');
    return [panel(A.wrap, a.wrap, b.wrap, runner('বের করুন', out, () => {
      const x = [A, a, b].map(num); need(...x); const t = C.triangleFromAreaTwoSides(...x);
      return table([['মধ্যবর্তী কোণ (সূক্ষ্ম) / তৃতীয় বাহু', bn(t.acute.angleDeg, 2) + '° / ' + bn(t.acute.third, 3)], ['মধ্যবর্তী কোণ (স্থূল) / তৃতীয় বাহু', bn(t.obtuse.angleDeg, 2) + '° / ' + bn(t.obtuse.third, 3)]]);
    }), out), h('p', { class: 'note' }, 'সূত্র: ক্ষেত্রফল = ½ × ক × খ × sin θ। দুই রকম ত্রিভুজ সম্ভব, তাই দুটো ফলই দেখানো হয়।')];
  });

  tool('hissa', '％', 'হিস্যা ক্যালকুলেটর', 'মোট জমির অংশ', 'ভাগ-বন্টন', () => {
    const T = field('মোট জমি'), u = unitSelect('shotok'), n = field('লব'), d = field('হর'), out = h('div');
    return [panel(h('div', { class: 'row' }, T.wrap, h('div', {}, h('label', {}, 'একক'), u)), h('div', { class: 'row' }, n.wrap, d.wrap), runner('হিসাব করুন', out, () => {
      const t = num(T.el), a = num(n.el), b = num(d.el); need(t, a, b); const r = C.hissaOfTotal(t, a, b), [sn, sd] = C.simplify(Math.round(a), Math.round(b));
      return h('div', { class: 'res' }, h('div', { class: 'big' }, bn(r, 4) + ' ' + C.UNIT_LABEL[u.value]), h('p', { class: 'note' }, 'অংশ: ' + C.toBnDigits(sn + '/' + sd) + ' = ' + C.toBnDigits(C.anaGondaText(C.fractionToAnaGonda(a / b)))));
    }), out)];
  });

  tool('ratio', '⚖️', 'অনুপাত ক্যালকুলেটর', 'অনুপাতে ভাগ', 'ভাগ-বন্টন', () => {
    const T = field('মোট (জমি বা টাকা)'), R = field('অনুপাত (যেমন 3:2:1)'), out = h('div');
    return [panel(T.wrap, R.wrap, runner('ভাগ করুন', out, () => {
      const t = num(T.el); const parts = R.el.value.split(/[:\s,]+/).filter(Boolean).map(C.parseNum); need(t, ...parts); if (parts.length < 2) throw new Error('কমপক্ষে দুটি অনুপাত দিন');
      return table(C.splitByRatio(t, parts).map((v, i) => ['অংশ ' + C.toBnDigits(i + 1) + ' (' + C.toBnDigits(parts[i]) + ')', bn(v, 4)]));
    }), out)];
  });

  tool('tofasil', '📜', 'তফসিল বন্টন', 'দাগ ও মালিকওয়ারি অংশ', 'ভাগ-বন্টন', () => {
    const D = h('textarea', { rows: 4, placeholder: 'দাগ নম্বর, জমি (শতক)\n123, 20\n124, 10.5' }), O = h('textarea', { rows: 4, placeholder: 'মালিক, অংশ\nকরিম, 1/2\nরহিম, 1/4\nসালমা, 1/4' }), out = h('div');
    return [panel(h('label', {}, 'দাগ ও জমি'), D, h('label', {}, 'মালিক ও অংশ (ভগ্নাংশ)'), O, runner('বন্টন করুন', out, () => {
      const dags = D.value.split('\n').filter(s => s.trim()).map(s => { const p = s.split(','); const a = C.parseNum(p[1]); if (p.length < 2 || !isFinite(a)) throw new Error('দাগের লাইন ঠিক করুন: ' + s); return { name: p[0].trim(), area: a }; });
      const owners = O.value.split('\n').filter(s => s.trim()).map(s => { const p = s.split(','); const f = C.parseNum(p[1]); if (p.length < 2 || !isFinite(f)) throw new Error('মালিকের লাইন ঠিক করুন: ' + s); return { name: p[0].trim(), num: f, den: 1 }; });
      if (!dags.length || !owners.length) throw new Error('দাগ ও মালিক দুটোই দিন');
      const r = C.tofasil(dags, owners), w = h('div', { class: 'res' });
      r.owners.forEach(o => w.append(h('div', { class: 'panel' }, h('b', {}, o.name + ' — মোট ' + bn(o.total, 4)), table(o.rows.map(x => ['দাগ ' + x.dag, bn(x.area, 4)])))));
      w.append(h('p', { class: r.balanced ? 'note' : 'err' }, r.balanced ? 'অংশের যোগফল ১ — মিলেছে ✓' : 'সতর্কতা: অংশের যোগফল ' + bn(r.sumShares, 6) + ' (১ হওয়ার কথা)')); return w;
    }), out)];
  });

  tool('dag', '📍', 'দাগের মধ্যে তার অংশ', 'দাগের কত অংশ মালিকের', 'ভাগ-বন্টন', () => {
    const T = field('দাগের মোট জমি'), L = field('মালিকের জমি'), out = h('div');
    return [panel(T.wrap, L.wrap, runner('হিসাব করুন', out, () => {
      const a = num(T.el), b = num(L.el); need(a, b); const r = C.portionInDag(a, b);
      return h('div', { class: 'res' }, h('div', { class: 'big' }, bn(r.percent, 4) + '%'), h('p', { class: 'note' }, 'ভগ্নাংশ: ' + bn(r.fraction, 6) + '  |  ' + C.toBnDigits(C.anaGondaText(r.anaGonda))));
    }), out)];
  });

  tool('cut', '✂️', 'সমান্তরাল রেখায় ভাগ', 'ট্র্যাপিজিয়াম/আয়ত প্লট', 'ভাগ-বন্টন', () => {
    const p1 = field('উপরের বাহু (ফুট)'), p2 = field('নিচের বাহু (ফুট)'), hh = field('দুই বাহুর দূরত্ব (ফুট)'), tg = field('নিচের অংশের ক্ষেত্রফল (বর্গফুট)'), out = h('div');
    return [panel(h('div', { class: 'dyn' }, p1.wrap, p2.wrap, hh.wrap, tg.wrap), runner('রেখা কোথায় টানবেন', out, () => {
      const x = [p1, p2, hh, tg].map(num); need(...x); const r = C.trapezoidCut(...x);
      return table([['নিচ থেকে দূরত্ব (ফুট)', bn(r.x, 3)], ['কাটা রেখার দৈর্ঘ্য (ফুট)', bn(r.lineLength, 3)], ['নিচের অংশ (বর্গফুট)', bn(r.bottomArea, 2)], ['উপরের অংশ (বর্গফুট)', bn(r.topArea, 2)]]);
    }), out), h('p', { class: 'note' }, 'দুই সমান্তরাল বাহুর মাঝে, তাদের সমান্তরাল রেখা টেনে নির্দিষ্ট ক্ষেত্রফল আলাদা করার সূত্র।')];
  });

  tool('split', '🗺️', 'জমি ভাগ (যেকোনো আকৃতি)', 'সমান্তরাল রেখায় অনুপাতে ভাগ', 'ভাগ-বন্টন', () => {
    const D = window.Divide;
    const ta = h('textarea', { rows: 6, placeholder: 'প্রতি লাইনে এক কোণা: x y (ফুটে), ক্রমানুসারে\n0 0\n100 0\n100 80\n0 60' }),
      dirSel = h('select', {}, h('option', { value: 'edge' }, 'একটি বাহুর সমান্তরাল'), h('option', { value: 'angle' }, 'নিজে কোণ দেব')),
      edge = field('কোন বাহু (১ = প্রথম কোণা থেকে দ্বিতীয় কোণা)', { value: '1' }), ang = field('রেখার কোণ (ডিগ্রি, পূর্ব দিক = ০)', { value: '0' }),
      wts = field('অংশের অনুপাত (যেমন 1:1:2)', { placeholder: '1:1' }), out = h('div'), cv = h('canvas', { width: 640, height: 420, style: 'width:100%;border:1px solid var(--line);border-radius:12px;background:#fff;margin-top:12px;display:none' });
    function draw(P, cuts) {
      cv.style.display = 'block'; const g = cv.getContext('2d'); g.clearRect(0, 0, 640, 420);
      const xs = P.map(p => p[0]), ys = P.map(p => p[1]), mnx = Math.min(...xs), mxx = Math.max(...xs), mny = Math.min(...ys), mxy = Math.max(...ys);
      const sc = Math.min(580 / ((mxx - mnx) || 1), 360 / ((mxy - mny) || 1)), X = x => 30 + (x - mnx) * sc, Y = y => 390 - (y - mny) * sc;
      g.fillStyle = '#e7f1ee'; g.strokeStyle = '#0f5c4d'; g.lineWidth = 2; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#d98a1c'; g.lineWidth = 2.5; g.setLineDash([8, 5]);
      cuts.forEach(ct => ct.line.forEach(s => { g.beginPath(); g.moveTo(X(s[0][0]), Y(s[0][1])); g.lineTo(X(s[1][0]), Y(s[1][1])); g.stroke(); })); g.setLineDash([]);
      g.fillStyle = '#1d2b27'; g.font = '14px sans-serif'; P.forEach((p, i) => g.fillText(String(i + 1), X(p[0]) + 6, Y(p[1]) - 6));
    }
    const run = runner('ভাগ করুন', out, () => {
      const P = ta.value.split('\n').map(s => s.trim()).filter(Boolean).map(s => s.split(/[\s,]+/).map(C.parseNum));
      if (P.length < 3) throw new Error('কমপক্ষে ৩টি কোণা দিন'); P.forEach((p, i) => { if (p.length !== 2 || p.some(v => !isFinite(v))) throw new Error('লাইন ' + (i + 1) + ': x ও y দিন'); });
      const w = wts.el.value.split(/[:\s,]+/).filter(Boolean).map(C.parseNum); need(...w); if (w.length < 2) throw new Error('কমপক্ষে দুটি অংশের অনুপাত দিন');
      let n; if (dirSel.value === 'edge') { const e = Math.round(num(edge.el)); if (!(e >= 1 && e <= P.length)) throw new Error('বাহুর নম্বর ১ থেকে ' + P.length + ' এর মধ্যে দিন'); n = D.normalFromEdge(P, e - 1); } else { const a = num(ang.el); need(a); n = D.normalFromAngle(a); }
      const r = D.splitByWeights(P, n, w), box = h('div', { class: 'res' });
      box.append(h('div', { class: 'big' }, 'মোট ' + bn(r.total, 3) + ' বর্গফুট (' + bn(r.total / 435.6, 4) + ' শতক)'),
        table(r.areas.map((a, i) => ['অংশ ' + C.toBnDigits(i + 1), bn(a, 3) + ' বর্গফুট · ' + bn(a / 435.6, 4) + ' শতক'])));
      if (r.cuts.length) box.append(h('div', { class: 'sec' }, 'কাটা রেখার দৈর্ঘ্য'), table(r.cuts.map(ct => ['রেখা ' + C.toBnDigits(ct.index), bn(ct.length, 3) + ' ফুট'])));
      draw(P, r.cuts); return box;
    });
    return [panel(ta, h('label', {}, 'রেখার দিক'), dirSel, edge.wrap, ang.wrap, wts.wrap, run, out, cv),
      h('p', { class: 'note' }, 'যেকোনো সরল বহুভুজ চলবে (অবতল আকৃতিও)। আগে মাঠের মাপ থেকে কোণার স্থানাঙ্ক বের করে নিন; স্থানাঙ্ক না থাকলে চতুর্ভুজের জন্য "সমান্তরাল রেখায় ভাগ" টুল নিন।')];
  });

  /* ---------- নেভিগেশন ---------- */
  const GCOL = { 'জরিপ ও ম্যাপ': '#0f5c4d', 'দলিল ও উত্তরাধিকার': '#7b3fe4', 'অফিস ও সূত্র': '#d98a1c', 'ক্যালকুলেটর': '#2a7fd4', 'ভাগ-বন্টন': '#c0463e', 'অ্যাডভোকেট অ্যাসিস্ট্যান্টের ক্যালকুলেটর': '#2563eb' };
  function recent() { try { return JSON.parse(localStorage.getItem('bhumi_recent_v1') || '[]'); } catch (e) { return []; } }
  function home() {
    $title.textContent = 'BD Land Solution'; $app.replaceChildren();
    const groups = {}; [...TOOLS].sort((x, y) => (y.group.indexOf('অ্যাডভোকেট') === 0) - (x.group.indexOf('অ্যাডভোকেট') === 0)).forEach(t => (groups[t.group] = groups[t.group] || []).push(t));
    if (homeHook) homeHook();
    const tile = t => h('button', { class: 'tile', 'data-q': (t.name + ' ' + t.sub + ' ' + t.group).toLowerCase(), onclick() { open(t.id); } }, h('span', { class: 'ic', style: 'background:' + (GCOL[t.group] || '#0f5c4d') + '22' }, t.icon), h('b', {}, t.name), h('small', {}, t.sub));
    const list = h('div'), q = h('input', { class: 'hsearch', placeholder: '🔍 টুল খুঁজুন (যেমন: কোয়াড, শতক, উত্তরাধিকার)', oninput() { draw(); } });
    let cat = '';
    const chips = h('div', { class: 'chips hchips' });
    function draw() {
      const k = q.value.trim().toLowerCase(); chips.replaceChildren(...['', ...Object.keys(groups)].map(g => h('button', { class: 'chip' + (cat === g ? ' on' : ''), onclick() { cat = g; draw(); } }, g || 'সব')));
      list.replaceChildren();
      const rec = recent().map(id => TOOLS.find(t => t.id === id)).filter(Boolean).slice(0, 4);
      if (!k && !cat && rec.length) list.append(h('div', { class: 'sec' }, '🕘 সম্প্রতি ব্যবহৃত'), h('div', { class: 'grid' }, rec.map(tile)));
      let n = 0;
      Object.keys(groups).forEach(g => { if (cat && cat !== g) return; const ts = groups[g].filter(t => !k || (t.name + ' ' + t.sub + ' ' + g).toLowerCase().includes(k)); if (!ts.length) return; n += ts.length; list.append(h('div', { class: 'sec' }, g + ' · ' + C.toBnDigits(ts.length)), h('div', { class: 'grid' }, ts.map(tile))); });
      if (!n) list.append(h('p', { class: 'note' }, 'কোনো টুল পাওয়া যায়নি'));
    }
    $app.append(q, chips, list); draw();
  }
  let homeHook = null;
  function open(id) {
    const t = TOOLS.find(x => x.id === id); try { const r = recent().filter(x => x !== id); r.unshift(id); localStorage.setItem('bhumi_recent_v1', JSON.stringify(r.slice(0, 8))); } catch (e) {} $title.textContent = t.name; $app.replaceChildren(h('button', { class: 'back', onclick: home }, '← সব টুল'), ...t.build()); window.scrollTo(0, 0);
  }

  /* ---------- লগইন ---------- */
  function loginView(msg) {
    $user.hidden = true; $title.textContent = 'BD Land Solution';
    const u = h('input', { type: 'text', autocomplete: 'username', placeholder: 'ইমেইল বা ইউজারনেম' }), p = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'পাসওয়ার্ড' }), err = h('div', { class: 'err' }, msg || '');
    const btn = h('button', { class: 'btn', onclick: go }, 'লগইন'), guest = h('button', { class: 'btn sec2', onclick() { try { localStorage.setItem('bhumi_guest_v1', '1'); } catch (e) {} start(); } }, 'লগইন ছাড়াই ব্যবহার করুন');
    async function go() {
      err.textContent = ''; if (!u.value.trim() || !p.value) { err.textContent = 'ইমেইল ও পাসওয়ার্ড দিন'; return; }
      btn.disabled = true; btn.textContent = 'অপেক্ষা করুন…';
      try { await Auth.login(u.value.trim(), p.value); p.value = ''; start(); } catch (e) { err.textContent = e.message === 'Failed to fetch' ? 'ইন্টারনেট সংযোগ নেই। প্রথমবার লগইনে নেট লাগে।' : e.message; btn.disabled = false; btn.textContent = 'লগইন'; }
    }
    p.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    $app.replaceChildren(h('div', { class: 'lockbox' }, panel(h('h2', {}, 'স্বাগতম'), h('p', { class: 'note' }, 'Law Academy BD (lawacademybd.com) অ্যাকাউন্ট দিয়ে লগইন করুন। অ্যাপটি সম্পূর্ণ ফ্রি।'), h('label', {}, 'ইমেইল / ইউজারনেম'), u, h('label', {}, 'পাসওয়ার্ড'), p, btn, err, guest, h('p', { class: 'note' }, 'লগইন ছাড়াও সব টুল চলে। আপনার কাজ এই ফোনেই থাকে, অ্যাপ আনইনস্টল না করা পর্যন্ত।'),
      h('p', { class: 'note' }, h('a', { href: Auth.registerUrl, target: '_blank', rel: 'noopener' }, 'নতুন অ্যাকাউন্ট খুলুন'), '  ·  ', h('a', { href: Auth.resetUrl, target: '_blank', rel: 'noopener' }, 'পাসওয়ার্ড ভুলে গেছেন?')))));
  }
  function start() {
    const s = Auth.current(); let guest = false; try { guest = localStorage.getItem('bhumi_guest_v1') === '1'; } catch (e) {}
    if (!s && !guest) return loginView();
    $user.hidden = false;
    if (!s) { $user.textContent = 'লগইন'; $user.onclick = () => { try { localStorage.removeItem('bhumi_guest_v1'); } catch (e) {} loginView(); }; home(); return; }
    $user.textContent = (s.name || 'আমি') + ' ⎋'; $user.onclick = () => { if (confirm('লগআউট করবেন? আপনার সেভ করা কাজ ফোনে থাকবে।')) { Auth.logout(); try { localStorage.setItem('bhumi_guest_v1', '1'); } catch (e) {} start(); } };
    home();
    Auth.revalidate().then(r => { if (!r) { try { localStorage.setItem('bhumi_guest_v1', '1'); } catch (e) {} start(); } });
  }
  window.BhumiUI = { TOOLS, setHomeHook(f) { homeHook = f; }, h, field, unitSelect, table, areaRows, runner, need, num, bn, panel, tool, prefs, savePrefs, home, open };
  window.addEventListener('load', start);
})();
