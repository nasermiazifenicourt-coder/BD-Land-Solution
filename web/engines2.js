/* BD Land Solution — দ্বিতীয় ইঞ্জিন সেট (নিজস্ব কোড)
   দৈর্ঘ্য পার্সার, QuadMaster, খতিয়ান বিশ্লেষণ, মুসলিম ফারায়েজ (হানাফী), প্যান্টোগ্রাফ স্কেল, KML */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
  else root.E2 = factory(root.Core);
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';

  /* ---------- দৈর্ঘ্য (ফুটে ফেরত) ---------- */
  // mode: 'ftin' (১২০.১১ = ১২০ ফুট ১১ ইঞ্চি) | 'ft' (দশমিক ফুট) | 'm' (মিটার)
  function parseLen(input, mode) {
    const s = C.toEnDigits(String(input)).trim();
    if (!s) return NaN;
    // স্পষ্ট লেখা সবসময় চলে: 120ft 11in, 120' 11", ১২০ ফুট ১১ ইঞ্চি
    let m = s.match(/^(\d+(?:\.\d+)?)\s*(?:ft|'|ফুট)\s*(?:(\d+(?:\.\d+)?)\s*(?:in|"|ইঞ্চি)?)?$/i);
    if (m) return +m[1] + (m[2] ? +m[2] / 12 : 0);
    m = s.match(/^(\d+(?:\.\d+)?)\s*(?:m|মি|মিটার)$/i);
    if (m) return +m[1] * 3.280839895013123;
    const v = C.parseNum(s);
    if (!isFinite(v)) return NaN;
    if (mode === 'm') return v * 3.280839895013123;
    if (mode === 'ftin') {
      const mm = s.match(/^(\d+)(?:\.(\d{1,2}))?$/);
      if (!mm) return v;
      const inch = mm[2] ? parseInt(mm[2], 10) : 0;
      if (inch > 11) throw new Error('ইঞ্চি ১১ এর বেশি হতে পারে না: ' + s);
      return parseInt(mm[1], 10) + inch / 12;
    }
    return v;
  }
  function fmtFtIn(ft) {
    let f = Math.floor(ft + 1e-9), i = Math.round((ft - f) * 12);
    if (i === 12) { f += 1; i = 0; }
    return f + ' ফুট ' + i + ' ইঞ্চি';
  }

  /* ---------- QuadMaster ---------- */
  // শীর্ষ: A=উত্তর-পশ্চিম, B=উত্তর-পূর্ব, C=দক্ষিণ-পূর্ব, D=দক্ষিণ-পশ্চিম
  // বাহু: AB=N, BC=E, CD=S, DA=W
  const hy = Math.hypot;
  function circleThird(p, q, rp, rq, sign) { // p,q বিন্দু থেকে rp,rq দূরত্বের বিন্দু; sign = ± দিক
    const dx = q[0] - p[0], dy = q[1] - p[1], d = hy(dx, dy);
    const a = (rp * rp - rq * rq + d * d) / (2 * d), h2 = rp * rp - a * a;
    if (h2 < -1e-9) throw new Error('এই মাপে চতুর্ভুজ হয় না (কর্ণ বা বাহু মিলছে না)');
    const h = Math.sqrt(Math.max(0, h2)), ux = dx / d, uy = dy / d;
    return [p[0] + a * ux - sign * h * uy, p[1] + a * uy + sign * h * ux];
  }
  function quadCoords(s, kind, d) {
    const { N, E, S, W } = s;
    if (kind === 'AC') {
      const A = [0, 0], Cc = [d, 0];
      const B = circleThird(A, Cc, N, E, -1), D = circleThird(A, Cc, W, S, 1);
      return [A, B, Cc, D];
    }
    const B = [0, 0], Dd = [d, 0]; // BD
    const A = circleThird(B, Dd, N, W, -1), Cc = circleThird(B, Dd, E, S, 1);
    return [A, B, Cc, Dd];
  }
  const cyclicAC = ({ N, E, S, W }) => Math.sqrt(((N * S + E * W) * (N * W + E * S)) / (N * E + S * W));
  function quadAnalyze(s, method, extra) {
    const { N, E, S, W } = s;
    if (![N, E, S, W].every(v => v > 0)) throw new Error('চার বাহুর মাপ দিন');
    const out = { method };
    if (method === 'avg') {
      out.area = ((N + S) / 2) * ((E + W) / 2); out.coords = null;
      out.note = 'গড় পদ্ধতি: আকৃতি নির্ধারিত নয়, তাই বণ্টনের জন্য কর্ণ/ব্রহ্মগুপ্ত নিন।';
    } else {
      let kind, d;
      if (method === 'cyclic') { kind = 'AC'; d = cyclicAC(s); }
      else if (method === 'AC') { kind = 'AC'; d = extra; }
      else if (method === 'BD') { kind = 'BD'; d = extra; }
      else if (method === 'angleA') { kind = 'BD'; d = Math.sqrt(N * N + W * W - 2 * N * W * Math.cos(extra * Math.PI / 180)); }
      else throw new Error('অজানা পদ্ধতি');
      if (!(d > 0)) throw new Error('কর্ণ/কোণ সঠিক দিন');
      out.diag = d; out.diagKind = kind;
      out.coords = quadCoords(s, kind, d);
      out.area = C.polygonArea(out.coords);
    }
    out.perimeter = N + E + S + W;
    return out;
  }

  /* ---------- খতিয়ান বিশ্লেষণ ---------- */
  // share: {mode:'dec'|'ana'|'frac', value|ana:{ana,gonda,kora,kranti,til}|num,den}
  function shareValue(sh) {
    if (sh.mode === 'dec') return sh.value;
    if (sh.mode === 'ana') return C.anaGondaToFraction(Object.assign({ taka: 0 }, sh.ana));
    if (sh.mode === 'frac') { if (!sh.den) throw new Error('হর শূন্য'); return sh.num / sh.den; }
    throw new Error('অংশ পদ্ধতি অজানা');
  }
  // owners: [{name, share(মান)}], dags: [{no, cls, total, kLand}] (শতকে), pick: বিশ্লেষণযোগ্য মালিকদের সূচক
  function khatian(owners, dags, pick) {
    const sumShares = owners.reduce((s, o) => s + o.share, 0);
    const rows = (pick && pick.length ? pick.map(i => owners[i]) : owners).map(o => {
      const per = dags.map(d => ({ dag: d.no, cls: d.cls, land: d.kLand * o.share }));
      return { name: o.name, share: o.share, per, total: per.reduce((s, r) => s + r.land, 0) };
    });
    const dagTotals = dags.map(d => ({ dag: d.no, cls: d.cls, kLand: d.kLand, total: d.total || null }));
    const totalK = dags.reduce((s, d) => s + d.kLand, 0);
    return { sumShares, balanced: Math.abs(sumShares - 1) < 1e-6, rows, dagTotals, totalK };
  }

  /* ---------- ভগ্নাংশ ---------- */
  const g = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const Fr = (n, d = 1) => { const k = g(n, d) * (d < 0 ? -1 : 1); return { n: n / k, d: d / k }; };
  const add = (a, b) => Fr(a.n * b.d + b.n * a.d, a.d * b.d);
  const sub = (a, b) => Fr(a.n * b.d - b.n * a.d, a.d * b.d);
  const mul = (a, b) => Fr(a.n * b.n, a.d * b.d);
  const div = (a, b) => Fr(a.n * b.d, a.d * b.n);
  const num = f => f.n / f.d;
  const ZERO = Fr(0), ONE = Fr(1);
  const fstr = f => (f.d === 1 ? String(f.n) : f.n + '/' + f.d);

  /* ---------- মুসলিম ফারায়েজ (হানাফী) ----------
     h: {husband, wives, father, mother, sons, daughters, gsons, gdaughters,
         fbrothers, fsisters, orphans(MFLO ১৯৬১ ধারা ৪: মৃত পুত্রের সন্তান পিতার অংশ পায়)} */
  function faraid(h) {
    const k = Object.assign({ husband: 0, wives: 0, father: 0, mother: 0, sons: 0, daughters: 0, gsons: 0, gdaughters: 0, fbrothers: 0, fsisters: 0, orphans: true }, h);
    if (k.husband && k.wives) throw new Error('স্বামী ও স্ত্রী একসাথে হতে পারে না');
    const S = k.sons, D = k.daughters, GS = k.gsons, GD = k.gdaughters, FB = k.fbrothers, FS = k.fsisters;
    const hasDesc = S + D + GS + GD > 0;
    const orphan = k.orphans && (GS + GD > 0);
    const sonLike = S > 0 || orphan;
    const maleDesc = sonLike || GS > 0;
    const femaleDescOnly = !maleDesc && (D > 0 || GD > 0);
    const spouseOn = k.husband > 0 || k.wives > 0;
    const sibCount = FB + FS;
    const fixed = {}; // key -> Fraction (মোট গ্রুপ)
    const notes = [];

    if (k.husband) fixed.husband = hasDesc ? Fr(1, 4) : Fr(1, 2);
    if (k.wives) fixed.wives = hasDesc ? Fr(1, 8) : Fr(1, 4);
    const spouseShare = fixed.husband || fixed.wives || ZERO;

    if (k.mother) {
      if (!hasDesc && sibCount < 2 && k.father && spouseOn) { fixed.mother = div(sub(ONE, spouseShare), Fr(3)); notes.push('মায়ের অংশ: স্বামী/স্ত্রীর অংশ বাদে অবশিষ্টের ১/৩ (উমরিয়্যাতাইন)'); }
      else fixed.mother = (hasDesc || sibCount >= 2) ? Fr(1, 6) : Fr(1, 3);
    }
    if (k.father && (maleDesc || femaleDescOnly)) fixed.father = Fr(1, 6);

    // কন্যা / পুত্রের কন্যা
    if (!sonLike) {
      if (D > 0) fixed.daughters = D === 1 ? Fr(1, 2) : Fr(2, 3);
      if (GS === 0 && GD > 0) {
        if (D === 0) fixed.gdaughters = GD === 1 ? Fr(1, 2) : Fr(2, 3);
        else if (D === 1) fixed.gdaughters = Fr(1, 6);
        // D>=2 হলে বঞ্চিত
      }
    }
    // ভাই-বোন
    const sibBlocked = sonLike || GS > 0 || k.father > 0;
    let sibAsaba = false;
    if (!sibBlocked && sibCount > 0) {
      if (FB > 0) sibAsaba = true;
      else if (D > 0 || GD > 0) sibAsaba = true; // আসাবা মাআল গাইর
      else fixed.fsisters = FS === 1 ? Fr(1, 2) : Fr(2, 3);
    }

    let sumFixed = ZERO;
    Object.keys(fixed).forEach(x => (sumFixed = add(sumFixed, fixed[x])));
    let scale = ONE, awl = false;
    if (num(sumFixed) > 1 + 1e-12) { awl = true; scale = div(ONE, sumFixed); notes.push('আউল (অংশের যোগফল ১ এর বেশি): সব অংশ আনুপাতিক হারে কমানো হয়েছে'); }
    const shares = {};
    Object.keys(fixed).forEach(x => (shares[x] = mul(fixed[x], scale)));
    let residue = awl ? ZERO : sub(ONE, sumFixed);

    // অবশিষ্টাংশ (আসাবা)
    const res = {};
    if (num(residue) > 1e-12) {
      if (sonLike || GS > 0) {
        // সন্তানদের মধ্যে ২:১
        let units = 0; const parts = {};
        if (S > 0) { parts.sons = 2 * S; units += 2 * S; }
        if (D > 0 && (sonLike || false)) { parts.daughters = D; units += D; }
        if (orphan) { parts.orphans = 2; units += 2; }
        if (!orphan && !sonLike && GS > 0) { parts.gsons = 2 * GS; parts.gdaughters = GD; units += 2 * GS + GD; }
        Object.keys(parts).forEach(x => (res[x] = mul(residue, Fr(parts[x], units))));
        if (orphan) {
          const u = 2 * GS + GD; // মৃত পুত্রের সন্তানদের মধ্যে ২:১
          res.gsons = mul(res.orphans, Fr(2 * GS, u)); res.gdaughters = mul(res.orphans, Fr(GD, u)); delete res.orphans;
          notes.push('মৃত পুত্রের সন্তানরা মৃত পিতার অংশ পায় (মুসলিম পারিবারিক আইন অধ্যাদেশ ১৯৬১, ধারা ৪)');
        }
        residue = ZERO;
      } else if (k.father) {
        res.father = residue; residue = ZERO;
      } else if (sibAsaba) {
        const u = 2 * FB + FS;
        if (FB > 0) res.fbrothers = mul(residue, Fr(2 * FB, u));
        if (FS > 0) res.fsisters = mul(residue, Fr(FS, u));
        residue = ZERO;
      }
    }
    // রদ: আসাবা নেই, কিন্তু অবশিষ্ট আছে → স্বামী/স্ত্রী ছাড়া নির্ধারিত ওয়ারিশদের মধ্যে আনুপাতিক
    if (num(residue) > 1e-12) {
      const keys = Object.keys(shares).filter(x => x !== 'husband' && x !== 'wives');
      let base = ZERO; keys.forEach(x => (base = add(base, shares[x])));
      if (keys.length && num(base) > 0) {
        keys.forEach(x => (shares[x] = add(shares[x], mul(residue, div(shares[x], base)))));
        notes.push('রদ: অবশিষ্টাংশ স্বামী/স্ত্রী বাদে নির্ধারিত ওয়ারিশদের মধ্যে আনুপাতিক হারে ফেরত');
        residue = ZERO;
      }
    }
    const total = {};
    Object.keys(shares).forEach(x => (total[x] = shares[x]));
    Object.keys(res).forEach(x => (total[x] = total[x] ? add(total[x], res[x]) : res[x]));

    const label = { husband: 'স্বামী', wives: 'স্ত্রী', father: 'পিতা', mother: 'মাতা', sons: 'পুত্র', daughters: 'কন্যা', gsons: 'পুত্রের পুত্র/মৃত পুত্রের পুত্র', gdaughters: 'পুত্রের কন্যা/মৃত পুত্রের কন্যা', fbrothers: 'সহোদর ভাই', fsisters: 'সহোদরা বোন' };
    const cnt = { husband: k.husband, wives: k.wives, father: k.father, mother: k.mother, sons: S, daughters: D, gsons: GS, gdaughters: GD, fbrothers: FB, fsisters: FS };
    const list = Object.keys(total).filter(x => num(total[x]) > 1e-12).map(x => ({ key: x, label: label[x], count: cnt[x], total: total[x], each: div(total[x], Fr(cnt[x])), totalNum: num(total[x]) }));
    // বঞ্চিত
    const blocked = [];
    Object.keys(cnt).forEach(x => { if (cnt[x] > 0 && !total[x]) blocked.push(label[x]); });
    if (num(residue) > 1e-12) notes.push('অবশিষ্ট ' + fstr(residue) + ' অংশের কোনো নির্ধারিত বা আসাবা ওয়ারিশ এই তালিকায় নেই; অন্য ওয়ারিশ (যেমন দাদা, চাচা প্রমুখ) থাকলে আলাদা বিচার করতে হবে');
    return { list, blocked, notes, leftover: residue, awl };
  }

  /* ---------- হিন্দু উত্তরাধিকার (দায়ভাগ) — প্রাথমিক সংস্করণ ----------
     শুধু পুরুষ মৃত ব্যক্তির সাধারণ ক্ষেত্র; ডেটা/নিয়ম যাচাই বাকি।
     h: {widows, sons, deadSonLines:[প্রতিটি মৃত পুত্রের পুত্রসংখ্যা,...], qualifiedDaughters}
     ১. পুরুষ-ধারার সন্তান থাকলে: প্রতি জীবিত পুত্র ১ ভাগ, প্রতি মৃত পুত্রের ধারা ১ ভাগ (ধারার পুত্রদের মধ্যে সমান),
        বিধবা(রা) মিলে ১ ভাগ (হিন্দু নারীর সম্পত্তির অধিকার আইন ১৯৩৭ — সীমিত স্বত্ব)
     ২. পুরুষ-ধারার সন্তান না থাকলে: বিধবা(রা) সবটুকু (সীমিত স্বত্ব)
     ৩. পুত্র/বিধবা কেউ না থাকলে: যোগ্য কন্যারা সমান */
  function hinduDaya(h) {
    const k = Object.assign({ widows: 0, sons: 0, deadSonLines: [], qualifiedDaughters: 0 }, h);
    const lines = (k.deadSonLines || []).filter(n => n > 0);
    const maleIssue = k.sons + lines.length > 0;
    const notes = ['প্রাথমিক সংস্করণ: সাধারণ ক্ষেত্র মাত্র। বিস্তারিত নিয়ম যাচাইয়ের আগে চূড়ান্ত বলে ধরবেন না।'];
    const list = [];
    if (maleIssue) {
      const units = k.sons + lines.length + (k.widows > 0 ? 1 : 0), each = Fr(1, units);
      if (k.sons) list.push({ key: 'sons', label: 'পুত্র', count: k.sons, total: mul(each, Fr(k.sons)), each });
      lines.forEach((n, i) => list.push({ key: 'line' + i, label: 'মৃত পুত্রের পুত্র (ধারা ' + (i + 1) + ')', count: n, total: each, each: div(each, Fr(n)) }));
      if (k.widows > 0) { list.push({ key: 'widows', label: 'বিধবা (সীমিত স্বত্ব)', count: k.widows, total: each, each: div(each, Fr(k.widows)) }); notes.push('বিধবার অংশ আজীবন সীমিত স্বত্ব (১৯৩৭ সালের আইন অনুযায়ী পুত্রের সমান অংশ)'); }
    } else if (k.widows > 0) {
      list.push({ key: 'widows', label: 'বিধবা (সীমিত স্বত্ব)', count: k.widows, total: ONE, each: div(ONE, Fr(k.widows)) });
      notes.push('পুরুষ-ধারার সন্তান না থাকলে বিধবা পুরো সম্পত্তি পান (সীমিত স্বত্ব)');
    } else if (k.qualifiedDaughters > 0) {
      list.push({ key: 'daughters', label: 'যোগ্য কন্যা', count: k.qualifiedDaughters, total: ONE, each: Fr(1, k.qualifiedDaughters) });
      notes.push('কন্যা তখনই যোগ্য যখন তিনি অবিবাহিতা, অথবা বিবাহিতা হলে পুত্রসন্তান আছে/হওয়ার সম্ভাবনা আছে — আপনি যোগ্য কন্যার সংখ্যা দিন');
    } else notes.push('এই তালিকায় কোনো ওয়ারিশ নেই; অন্য ওয়ারিশ (নাতি, নাতনির সন্তান, ভ্রাতা ইত্যাদি) আলাদা বিচার করতে হবে');
    list.forEach(i => (i.totalNum = num(i.total)));
    return { list, notes };
  }

  /* ---------- প্যান্টোগ্রাফ / স্কেল ---------- */
  // scale: {type:'ratio', n} (১:n) | {type:'inchPerMile', v} (v ইঞ্চি = ১ মাইল)
  function feetPerMapInch(sc) {
    if (sc.type === 'ratio') return sc.n / 12;
    if (sc.type === 'inchPerMile') return 5280 / sc.v;
    throw new Error('স্কেল অজানা');
  }
  const toInch = (v, unit) => (unit === 'cm' ? v / 2.54 : v);
  function groundLength(mapLen, unit, sc) { return toInch(mapLen, unit) * feetPerMapInch(sc); }
  function groundArea(mapArea, unit, sc) { const f = unit === 'cm' ? 1 / (2.54 * 2.54) : 1; return mapArea * f * Math.pow(feetPerMapInch(sc), 2); }
  // এক ম্যাপের মাপ অন্য স্কেলের ম্যাপে কত হবে
  function convertScale(mapLen, scFrom, scTo) { return mapLen * feetPerMapInch(scFrom) / feetPerMapInch(scTo); }
  const SCALE_PRESETS = [
    { label: '১৬ ইঞ্চি = ১ মাইল (১:১০৫৬০)', sc: { type: 'inchPerMile', v: 16 } },
    { label: '৩২ ইঞ্চি = ১ মাইল (১:১৯৮০)', sc: { type: 'inchPerMile', v: 32 } },
    { label: '৬৪ ইঞ্চি = ১ মাইল', sc: { type: 'inchPerMile', v: 64 } },
    { label: '১:১০০০', sc: { type: 'ratio', n: 1000 } },
    { label: '১:২০০০', sc: { type: 'ratio', n: 2000 } },
    { label: '১:৩৯৬০', sc: { type: 'ratio', n: 3960 } },
    { label: '১:৪০০০', sc: { type: 'ratio', n: 4000 } }
  ];

  /* ---------- KML ---------- */
  const xmlEsc = s => String(s).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
  // স্থানীয় x(পূর্ব), y(উত্তর) ফুট → lat/lon; bearing: স্থানীয় y-অক্ষ সত্য উত্তর থেকে ঘড়ির কাঁটার দিকে কত ডিগ্রি
  function localToLatLon(pts, o) {
    const th = (o.bearing || 0) * Math.PI / 180, M = 0.3048, R = 111320;
    return pts.map(([x, y]) => {
      const e = (x * Math.cos(th) + y * Math.sin(th)) * M, n = (-x * Math.sin(th) + y * Math.cos(th)) * M;
      return [o.lat + n / R, o.lon + e / (R * Math.cos(o.lat * Math.PI / 180))];
    });
  }
  function kml(name, ll, desc) {
    const ring = ll.concat([ll[0]]).map(p => p[1].toFixed(8) + ',' + p[0].toFixed(8) + ',0').join(' ');
    return '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>' + xmlEsc(name) + '</name>' +
      '<Style id="p"><LineStyle><color>ff1c8ad9</color><width>3</width></LineStyle><PolyStyle><color>553c8a0f</color></PolyStyle></Style>' +
      '<Placemark><name>' + xmlEsc(name) + '</name>' + (desc ? '<description>' + xmlEsc(desc) + '</description>' : '') + '<styleUrl>#p</styleUrl>' +
      '<Polygon><tessellate>1</tessellate><outerBoundaryIs><LinearRing><coordinates>' + ring + '</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>';
  }

  return { parseLen, fmtFtIn, quadCoords, cyclicAC, quadAnalyze, shareValue, khatian, faraid, hinduDaya, fstr, Fr, num,
    feetPerMapInch, groundLength, groundArea, convertScale, SCALE_PRESETS, localToLatLon, kml, xmlEsc };
});
