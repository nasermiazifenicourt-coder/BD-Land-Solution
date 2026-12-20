/* জমি ভাগ ইঞ্জিন — যেকোনো আকৃতির জমি (বহুভুজ) সমান্তরাল রেখায় ভাগ
   ইনপুট: বিন্দুর তালিকা [[x,y],...] (ফুটে), দিক (কোণ ডিগ্রি) বা একটি বাহুর সূচক
   রেখাগুলো নির্বাচিত দিকের সমান্তরাল হয়। */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Divide = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function area(poly) {
    let s = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return Math.abs(s) / 2;
  }
  // n·p <= c অংশটুকু রাখে (Sutherland–Hodgman, অর্ধ-সমতল)
  function clip(poly, n, c) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const da = n[0] * a[0] + n[1] * a[1] - c, db = n[0] * b[0] + n[1] * b[1] - c;
      if (da <= 0) out.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }
  const areaBelow = (poly, n, c) => { const q = clip(poly, n, c); return q.length < 3 ? 0 : area(q); };

  // রেখার দিক থেকে লম্ব ইউনিট ভেক্টর
  function normalFromAngle(deg) {
    const r = deg * Math.PI / 180; return [-Math.sin(r), Math.cos(r)];
  }
  function normalFromEdge(poly, i) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    if (!L) throw new Error('বাহুর দৈর্ঘ্য শূন্য');
    return [-dy / L, dx / L];
  }

  // n·p = c রেখা বহুভুজের ভেতরে যে অংশগুলো কাটে (সেগমেন্টের তালিকা)
  function chord(poly, n, c) {
    const pts = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const da = n[0] * a[0] + n[1] * a[1] - c, db = n[0] * b[0] + n[1] * b[1] - c;
      if ((da < 0 && db >= 0) || (da >= 0 && db < 0)) {
        const t = da / (da - db); pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    const d = [-n[1], n[0]];
    pts.sort((p, q) => (p[0] * d[0] + p[1] * d[1]) - (q[0] * d[0] + q[1] * d[1]));
    const segs = [];
    for (let i = 0; i + 1 < pts.length; i += 2) segs.push([pts[i], pts[i + 1]]);
    return segs;
  }

  // নিচের (n·p ছোট) দিক থেকে target ক্ষেত্রফলের জন্য c খুঁজে বের করে — বাইসেকশন
  function offsetForArea(poly, n, target) {
    const total = area(poly);
    if (!(target > 0 && target < total)) throw new Error('অংশ শূন্য ও মোট জমির মাঝে হতে হবে');
    let lo = Infinity, hi = -Infinity;
    poly.forEach(p => { const v = n[0] * p[0] + n[1] * p[1]; lo = Math.min(lo, v); hi = Math.max(hi, v); });
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      if (areaBelow(poly, n, mid) < target) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  // একটি রেখায় একটি নির্দিষ্ট ক্ষেত্রফল আলাদা
  function cutOne(poly, n, target) {
    const c = offsetForArea(poly, n, target);
    const segs = chord(poly, n, c);
    return { c, segments: segs, length: segs.reduce((s, g) => s + Math.hypot(g[1][0] - g[0][0], g[1][1] - g[0][1]), 0),
      lowerArea: areaBelow(poly, n, c), upperArea: area(poly) - areaBelow(poly, n, c) };
  }

  // অনুপাতে একাধিক ভাগ: weights = [1,2,1] → তিন অংশ, ক্ষেত্রফল ১:২:১
  function splitByWeights(poly, n, weights) {
    const total = area(poly), sum = weights.reduce((a, b) => a + b, 0);
    if (!(sum > 0) || weights.some(w => !(w > 0))) throw new Error('প্রতিটি অংশের মান শূন্যের বেশি হতে হবে');
    let cum = 0; const cuts = [];
    for (let i = 0; i < weights.length - 1; i++) {
      cum += weights[i];
      const target = total * cum / sum;
      const r = cutOne(poly, n, target);
      cuts.push({ index: i + 1, targetCumulative: target, line: r.segments, length: r.length, c: r.c });
    }
    // প্রতিটি অংশের ক্ষেত্রফল যাচাই
    const areas = []; let prev = 0;
    cuts.forEach(ct => { const a = areaBelow(poly, n, ct.c); areas.push(a - prev); prev = a; });
    areas.push(total - prev);
    return { total, areas, cuts };
  }

  return { area, clip, areaBelow, normalFromAngle, normalFromEdge, chord, offsetForArea, cutOne, splitByWeights };
});
