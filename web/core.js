/* ভূমি টুলকিট — হিসাব ইঞ্জিন (নিজস্ব কোড; সাধারণ জ্যামিতি ও প্রচলিত ভূমি-এককের সূত্র)
   ব্রাউজার ও Node দুই জায়গাতেই চলে। */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Core = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- সংখ্যা পার্সিং ও ফরম্যাট ---------- */
  const BN = '০১২৩৪৫৬৭৮৯';
  function toEnDigits(s) {
    return String(s).replace(/[০-৯]/g, d => String(BN.indexOf(d)));
  }
  function toBnDigits(s) {
    return String(s).replace(/[0-9]/g, d => BN[+d]);
  }
  // "2.5", "১/২", "2 1/2" সব বোঝে
  function parseNum(input) {
    if (typeof input === 'number') return input;
    let s = toEnDigits(input).trim().replace(/,/g, '');
    if (!s) return NaN;
    let m = s.match(/^(-?\d+(?:\.\d+)?)\s+(\d+)\s*\/\s*(\d+)$/);
    if (m) return Math.sign(+m[1] || 1) * (Math.abs(+m[1]) + (+m[2]) / (+m[3]));
    m = s.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
    if (m) return (+m[1]) / (+m[2]);
    return /^-?\d*\.?\d+(e-?\d+)?$/i.test(s) ? parseFloat(s) : NaN;
  }
  function fmt(n, dp = 4, bn = false) {
    if (!isFinite(n)) return '—';
    let t = (+n.toFixed(dp)).toString();
    if (t === '-0') t = '0';
    return bn ? toBnDigits(t) : t;
  }

  /* ---------- ভূমি একক রূপান্তর ----------
     সব মান বর্গফুটে নিয়ে তারপর লক্ষ্য এককে — মাঝপথে রাউন্ড হয় না */
  const FIXED = {            // বর্গফুট
    shotok: 435.6,           // ১ শতক = ৪৩৫.৬ বর্গফুট
    acre: 43560,             // ১ একর = ১০০ শতক
    sqft: 1,
    sqm: 10.763910416709722,
    sqyd: 9,
    hectare: 107639.10416709722
  };
  const DEFAULT_PREFS = { kathaSqft: 720, kathaPerBigha: 20 };
  function unitTable(prefs) {
    const p = Object.assign({}, DEFAULT_PREFS, prefs || {});
    return Object.assign({}, FIXED, {
      katha: p.kathaSqft,
      bigha: p.kathaSqft * p.kathaPerBigha
    });
  }
  const UNIT_LABEL = {
    shotok: 'শতক (শতাংশ)', katha: 'কাঠা', bigha: 'বিঘা', acre: 'একর',
    sqft: 'বর্গফুট', sqm: 'বর্গমিটার', sqyd: 'বর্গগজ', hectare: 'হেক্টর'
  };
  function convertUnits(value, unit, prefs) {
    const t = unitTable(prefs);
    if (!(unit in t)) throw new Error('অজানা একক: ' + unit);
    const sqft = value * t[unit];
    const out = {};
    for (const k of Object.keys(t)) out[k] = sqft / t[k];
    return out;
  }

  /* ---------- আনা-গন্ডা ---------- */
  // ১ টাকা = ১৬ আনা, ১ আনা = ২০ গন্ডা, ১ গন্ডা = ৪ কড়া, ১ কড়া = ৩ ক্রান্তি, ১ ক্রান্তি = ২০ তিল
  const AG = [
    { key: 'ana', name: 'আনা', per: 16 },
    { key: 'gonda', name: 'গন্ডা', per: 20 },
    { key: 'kora', name: 'কড়া', per: 4 },
    { key: 'kranti', name: 'ক্রান্তি', per: 3 },
    { key: 'til', name: 'তিল', per: 20 }
  ];
  const TIL_PER_TAKA = 16 * 20 * 4 * 3 * 20; // ৭৬৮০০
  function fractionToAnaGonda(f) {
    let total = Math.round(f * TIL_PER_TAKA * 1000) / 1000; // তিলের হাজারতম অংশ পর্যন্ত
    const res = { taka: 0 };
    res.taka = Math.floor(total / TIL_PER_TAKA + 1e-9);
    let rem = total - res.taka * TIL_PER_TAKA;
    // তিল প্রতি: আনা=৪৮০০, গন্ডা=২৪০, কড়া=৬০, ক্রান্তি=২০
    res.ana = Math.floor(rem / 4800 + 1e-9); rem -= res.ana * 4800;
    res.gonda = Math.floor(rem / 240 + 1e-9); rem -= res.gonda * 240;
    res.kora = Math.floor(rem / 60 + 1e-9); rem -= res.kora * 60;
    res.kranti = Math.floor(rem / 20 + 1e-9); rem -= res.kranti * 20;
    res.til = +rem.toFixed(3);
    return res;
  }
  function anaGondaToFraction(o) {
    const til = (o.taka || 0) * TIL_PER_TAKA + (o.ana || 0) * 4800 + (o.gonda || 0) * 240 +
      (o.kora || 0) * 60 + (o.kranti || 0) * 20 + (o.til || 0);
    return til / TIL_PER_TAKA;
  }
  function anaGondaText(r) {
    const parts = [];
    if (r.taka) parts.push(r.taka + ' টাকা');
    if (r.ana) parts.push(r.ana + ' আনা');
    if (r.gonda) parts.push(r.gonda + ' গন্ডা');
    if (r.kora) parts.push(r.kora + ' কড়া');
    if (r.kranti) parts.push(r.kranti + ' ক্রান্তি');
    if (r.til) parts.push(fmt(r.til, 2) + ' তিল');
    return parts.length ? parts.join(' ') : '০';
  }

  /* ---------- ক্ষেত্রফল (সব ফল বর্গফুটে, ইনপুট ফুটে) ---------- */
  function heron(a, b, c) {
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('বাহু শূন্যের বেশি হতে হবে');
    if (a + b <= c || a + c <= b || b + c <= a) throw new Error('এই তিন বাহু দিয়ে ত্রিভুজ হয় না');
    const s = (a + b + c) / 2;
    return Math.sqrt(s * (s - a) * (s - b) * (s - c));
  }
  // চতুর্ভুজ: চার বাহু (ক্রমানুসারে a,b,c,d) + একটি কর্ণ (a-b এর সংযোগ বিন্দু থেকে c-d এর সংযোগ বিন্দুতে)
  function quadByDiagonal(a, b, c, d, diag) {
    return heron(a, b, diag) + heron(c, d, diag);
  }
  // গড় পদ্ধতি: বিপরীত বাহুর গড়ের গুণফল
  function quadAverage(a, c, b, d) {
    return ((a + c) / 2) * ((b + d) / 2);
  }
  // বহুভুজ: ত্রিভুজের তালিকা [[a,b,c],...]
  function triangleChain(list) {
    return list.reduce((s, t) => s + heron(t[0], t[1], t[2]), 0);
  }
  // বহুভুজ: স্থানাঙ্ক (shoelace)
  function polygonArea(pts) {
    if (pts.length < 3) throw new Error('কমপক্ষে ৩টি বিন্দু লাগবে');
    let s = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      s += x1 * y2 - x2 * y1;
    }
    return Math.abs(s) / 2;
  }
  function polygonPerimeter(pts) {
    let p = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      p += Math.hypot(x2 - x1, y2 - y1);
    }
    return p;
  }
  // অজানা বাহু: ক্ষেত্রফল A, দুই বাহু a,b জানা → মধ্যবর্তী কোণ ও তৃতীয় বাহু
  function triangleFromAreaTwoSides(A, a, b) {
    const sinT = (2 * A) / (a * b);
    if (sinT > 1 + 1e-12) throw new Error('এই ক্ষেত্রফলে ত্রিভুজ সম্ভব নয় (বাহু খুব ছোট)');
    const t = Math.asin(Math.min(1, sinT));
    const c1 = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(t));
    const c2 = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(Math.PI - t));
    return {
      acute: { angleDeg: t * 180 / Math.PI, third: c1 },
      obtuse: { angleDeg: 180 - t * 180 / Math.PI, third: c2 }
    };
  }
  // ট্র্যাপিজিয়াম
  function trapezoidArea(p1, p2, h) { return (p1 + p2) / 2 * h; }

  /* ---------- হিস্যা / অনুপাত / তফসিল ---------- */
  // মোট জমি × (লব/হর)
  function hissaOfTotal(total, num, den) {
    if (!den) throw new Error('হর শূন্য হতে পারে না');
    return total * num / den;
  }
  // অনুপাতে ভাগ: parts = [3,2,1]
  function splitByRatio(total, parts) {
    const sum = parts.reduce((a, b) => a + b, 0);
    if (!(sum > 0)) throw new Error('অনুপাতের যোগফল শূন্য');
    return parts.map(p => total * p / sum);
  }
  // তফসিল: প্রতিটি দাগের মোট জমি আছে, মালিকের অংশ ভগ্নাংশে → প্রতি দাগে ও মোট
  function tofasil(dags, owners) {
    // dags: [{name, area}], owners: [{name, num, den}]
    const out = owners.map(o => {
      const rows = dags.map(d => ({ dag: d.name, area: d.area * o.num / o.den }));
      return { name: o.name, share: o.num / o.den, rows, total: rows.reduce((s, r) => s + r.area, 0) };
    });
    const sumShares = out.reduce((s, o) => s + o.share, 0);
    return { owners: out, sumShares, balanced: Math.abs(sumShares - 1) < 1e-9 };
  }
  // দাগের মধ্যে তার অংশ: দাগের মোট, মালিকের মোট জমি → ভগ্নাংশ ও আনা-গন্ডা
  function portionInDag(dagTotal, ownerLand) {
    if (!(dagTotal > 0)) throw new Error('দাগের জমি শূন্যের বেশি হতে হবে');
    const f = ownerLand / dagTotal;
    return { fraction: f, percent: f * 100, anaGonda: fractionToAnaGonda(f) };
  }
  // ভগ্নাংশ সরলীকরণ
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; }
  function simplify(n, d) { const g = gcd(n, d) || 1; return [n / g, d / g]; }

  /* ---------- জমি ভাগ: প্লটকে সমান্তরাল রেখায় ভাগ (ট্র্যাপিজিয়াম প্লট) ----------
     দুই সমান্তরাল বাহু p1 (উপরে), p2 (নিচে), উচ্চতা h।
     নিচ থেকে x দূরত্বে সমান্তরাল রেখার দৈর্ঘ্য = p2 + (p1-p2)*x/h
     নিচের অংশের ক্ষেত্রফল = x*(p2 + pX)/2 = target হলে x বের করি। */
  function trapezoidCut(p1, p2, h, targetFromBottom) {
    const total = (p1 + p2) / 2 * h;
    if (targetFromBottom <= 0 || targetFromBottom >= total) throw new Error('অংশ শূন্য ও মোটের মাঝে হতে হবে');
    const k = (p1 - p2) / h; // প্রতি একক উচ্চতায় বাহুর পরিবর্তন
    let x;
    if (Math.abs(k) < 1e-12) x = targetFromBottom / p2;
    else {
      // p2*x + k x^2/2 = T  →  (k/2)x^2 + p2 x - T = 0
      const A = k / 2, B = p2, C = -targetFromBottom;
      const disc = B * B - 4 * A * C;
      x = (-B + Math.sqrt(disc)) / (2 * A);
      if (!(x > 0 && x < h)) x = (-B - Math.sqrt(disc)) / (2 * A);
    }
    return { x, lineLength: p2 + k * x, bottomArea: targetFromBottom, topArea: total - targetFromBottom, total };
  }

  return {
    parseNum, fmt, toBnDigits, toEnDigits,
    FIXED, DEFAULT_PREFS, UNIT_LABEL, unitTable, convertUnits,
    AG, fractionToAnaGonda, anaGondaToFraction, anaGondaText,
    heron, quadByDiagonal, quadAverage, triangleChain, polygonArea, polygonPerimeter,
    triangleFromAreaTwoSides, trapezoidArea, trapezoidCut,
    hissaOfTotal, splitByRatio, tofasil, portionInDag, gcd, simplify
  };
});
