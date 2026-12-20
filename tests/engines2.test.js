const assert = require('assert');
const C = require('../web/core.js');
const E = require('../web/engines2.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const share = (r, key) => { const x = r.list.find(i => i.key === key); return x ? x.total : null; };
const eq = (f, n, d) => assert.ok(f && f.n === n && f.d === d, `${f && f.n}/${f && f.d} != ${n}/${d}`);

/* ----- দৈর্ঘ্য ----- */
near(E.parseLen('120.11', 'ftin'), 120 + 11 / 12);
near(E.parseLen('১২০.১১', 'ftin'), 120 + 11 / 12);
near(E.parseLen('120', 'ftin'), 120);
near(E.parseLen('50.6', 'ftin'), 50.5);                 // .6 = ৬ ইঞ্চি
near(E.parseLen('50.06', 'ftin'), 50.5);
near(E.parseLen('120.11', 'ft'), 120.11);
near(E.parseLen('10', 'm'), 32.80839895);
near(E.parseLen("120' 11\"", 'ft'), 120 + 11 / 12);
near(E.parseLen('120 ফুট ৬ ইঞ্চি', 'ft'), 120.5);
assert.throws(() => E.parseLen('50.12', 'ftin'));       // ১২ ইঞ্চি নয়
assert.ok(isNaN(E.parseLen('abc', 'ft')));
assert.strictEqual(E.fmtFtIn(120 + 11 / 12), '120 ফুট 11 ইঞ্চি');

/* ----- QuadMaster ----- */
let q = E.quadAnalyze({ N: 100, E: 50, S: 100, W: 50 }, 'avg'); near(q.area, 5000);
q = E.quadAnalyze({ N: 100, E: 50, S: 100, W: 50 }, 'cyclic'); near(q.area, 5000, 1e-6); near(q.diag, Math.hypot(100, 50), 1e-6);
q = E.quadAnalyze({ N: 100, E: 50, S: 100, W: 50 }, 'AC', Math.hypot(100, 50)); near(q.area, 5000, 1e-6);
q = E.quadAnalyze({ N: 100, E: 50, S: 100, W: 50 }, 'BD', Math.hypot(100, 50)); near(q.area, 5000, 1e-6);
q = E.quadAnalyze({ N: 100, E: 50, S: 100, W: 50 }, 'angleA', 90); near(q.area, 5000, 1e-6);
// বাহুর দৈর্ঘ্য বজায় থাকে
const P = q.coords, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
near(dist(P[0], P[1]), 100); near(dist(P[1], P[2]), 50); near(dist(P[2], P[3]), 100); near(dist(P[3], P[0]), 50);
// অসম চতুর্ভুজ: ট্র্যাপিজিয়াম (উপরে ২০, নিচে ১০, উচ্চতা ১০, তির্যক বাহু)
const leg = Math.hypot(5, 10);
q = E.quadAnalyze({ N: 20, E: leg, S: 10, W: leg }, 'cyclic'); near(q.area, 150, 1e-6);   // সমদ্বিবাহু ট্র্যাপিজিয়াম = বৃত্তস্থ
const Q2 = q.coords; near(dist(Q2[0], Q2[1]), 20); near(dist(Q2[1], Q2[2]), leg); near(dist(Q2[2], Q2[3]), 10); near(dist(Q2[3], Q2[0]), leg);
assert.throws(() => E.quadAnalyze({ N: 10, E: 10, S: 10, W: 10 }, 'AC', 50));   // কর্ণ অসম্ভব
assert.throws(() => E.quadAnalyze({ N: 0, E: 10, S: 10, W: 10 }, 'avg'));

/* ----- খতিয়ান ----- */
near(E.shareValue({ mode: 'dec', value: 0.25 }), 0.25);
near(E.shareValue({ mode: 'ana', ana: { ana: 4 } }), 0.25);
near(E.shareValue({ mode: 'frac', num: 1, den: 8 }), 0.125);
const kh = E.khatian(
  [{ name: 'ক', share: 0.5 }, { name: 'খ', share: 0.25 }, { name: 'গ', share: 0.25 }],
  [{ no: '১০', kLand: 20 }, { no: '১১', kLand: 10 }], [0]);
assert.ok(kh.balanced); near(kh.rows[0].total, 15); near(kh.rows[0].per[0].land, 10); near(kh.totalK, 30);
assert.ok(!E.khatian([{ name: 'ক', share: 0.5 }], [{ no: '1', kLand: 1 }]).balanced);

/* ----- ফারায়েজ (হানাফী) — হাতে-জানা উত্তর ----- */
// স্ত্রী + পুত্র + কন্যা: স্ত্রী ১/৮; অবশিষ্ট ৭/৮ ২:১ → পুত্র ৭/১২, কন্যা ৭/২৪
let r = E.faraid({ wives: 1, sons: 1, daughters: 1 });
eq(share(r, 'wives'), 1, 8); eq(share(r, 'sons'), 7, 12); eq(share(r, 'daughters'), 7, 24);
// স্বামী + মাতা + পিতা (উমরিয়্যাতাইন): স্বামী ১/২, মাতা ১/৬, পিতা ১/৩
r = E.faraid({ husband: 1, mother: 1, father: 1 });
eq(share(r, 'husband'), 1, 2); eq(share(r, 'mother'), 1, 6); eq(share(r, 'father'), 1, 3);
// স্ত্রী + মাতা + পিতা: স্ত্রী ১/৪, মাতা ১/৪ (৩/৪ এর ১/৩), পিতা ১/২
r = E.faraid({ wives: 1, mother: 1, father: 1 });
eq(share(r, 'wives'), 1, 4); eq(share(r, 'mother'), 1, 4); eq(share(r, 'father'), 1, 2);
// স্বামী + ২ সহোদরা বোন: ১/২ + ২/৩ → আউল: ৩/৭, ৪/৭
r = E.faraid({ husband: 1, fsisters: 2 });
eq(share(r, 'husband'), 3, 7); eq(share(r, 'fsisters'), 4, 7); assert.ok(r.awl);
// একমাত্র কন্যা + পিতা + মাতা: কন্যা ১/২, পিতা ১/৬ + অবশিষ্ট, মাতা ১/৬ → পিতা ১/৬+১/৬=১/৩
r = E.faraid({ daughters: 1, father: 1, mother: 1 });
eq(share(r, 'daughters'), 1, 2); eq(share(r, 'mother'), 1, 6); eq(share(r, 'father'), 1, 3);
// ২ কন্যা + স্ত্রী: কন্যা ২/৩, স্ত্রী ১/৮ → অবশিষ্ট ৫/২৪ ফেরত (রদ) → স্ত্রী বাদে কন্যারা নেয়: কন্যা ২/৩+৫/২৪=৭/৮
r = E.faraid({ wives: 1, daughters: 2 });
eq(share(r, 'wives'), 1, 8); eq(share(r, 'daughters'), 7, 8);
// পুত্র থাকলে ভাই-বোন বঞ্চিত
r = E.faraid({ sons: 1, fbrothers: 2, fsisters: 1 });
assert.ok(r.blocked.includes('সহোদর ভাই') && r.blocked.includes('সহোদরা বোন'));
eq(share(r, 'sons'), 1, 1);
// কন্যা + সহোদরা বোন (আসাবা মাআল গাইর): কন্যা ১/২, বোন অবশিষ্ট ১/২
r = E.faraid({ daughters: 1, fsisters: 1 });
eq(share(r, 'daughters'), 1, 2); eq(share(r, 'fsisters'), 1, 2);
// পিতা না থাকলে সহোদর ভাই-বোন ২:১
r = E.faraid({ mother: 1, fbrothers: 1, fsisters: 1 });
eq(share(r, 'mother'), 1, 6); eq(share(r, 'fbrothers'), 5, 9); eq(share(r, 'fsisters'), 5, 18);
// মৃত পুত্রের সন্তান (MFLO ধারা ৪): জীবিত পুত্র ১ + মৃত পুত্রের ১ পুত্র + ১ কন্যা, স্ত্রী ১ → স্ত্রী ১/৮; ৭/৮ এর অর্ধেক-অর্ধেক
r = E.faraid({ wives: 1, sons: 1, gsons: 1, gdaughters: 1, orphans: true });
eq(share(r, 'sons'), 7, 16); near(share(r, 'gsons').n / share(r, 'gsons').d, 7 / 16 * 2 / 3); near(share(r, 'gdaughters').n / share(r, 'gdaughters').d, 7 / 16 / 3);
// MFLO বন্ধ থাকলে নাতি-নাতনি জীবিত পুত্রের কারণে বঞ্চিত
r = E.faraid({ sons: 1, gsons: 1, orphans: false });
assert.ok(r.blocked.includes('পুত্রের পুত্র/মৃত পুত্রের পুত্র'));
// সব অংশের যোগফল ১ (বিভিন্ন সমন্বয়ে)
[{ wives: 2, sons: 2, daughters: 3, father: 1, mother: 1 }, { husband: 1, mother: 1, fsisters: 3 }, { father: 1, mother: 1, daughters: 2, husband: 1 },
 { wives: 1, daughters: 1, gdaughters: 2 }, { mother: 1, fsisters: 1, daughters: 0, fbrothers: 2 }].forEach(c => {
  const x = E.faraid(c); const s = x.list.reduce((a, i) => a + i.totalNum, 0);
  near(s + E.num(x.leftover), 1, 1e-9);
});
assert.throws(() => E.faraid({ husband: 1, wives: 1 }));

/* ----- হিন্দু (প্রাথমিক) ----- */
let hd = E.hinduDaya({ widows: 1, sons: 2 });
eq(hd.list.find(i => i.key === 'sons').total, 2, 3); eq(hd.list.find(i => i.key === 'widows').total, 1, 3);
hd = E.hinduDaya({ widows: 1, sons: 1, deadSonLines: [2] });
eq(hd.list.find(i => i.key === 'line0').each, 1, 6); eq(hd.list.find(i => i.key === 'widows').total, 1, 3);
hd = E.hinduDaya({ widows: 2 }); eq(hd.list[0].total, 1, 1); eq(hd.list[0].each, 1, 2);
hd = E.hinduDaya({ qualifiedDaughters: 2 }); eq(hd.list[0].each, 1, 2);
hd = E.hinduDaya({}); assert.strictEqual(hd.list.length, 0);

/* ----- স্কেল ----- */
near(E.feetPerMapInch({ type: 'inchPerMile', v: 16 }), 330);
near(E.feetPerMapInch({ type: 'ratio', n: 3960 }), 330);
near(E.groundLength(2, 'in', { type: 'inchPerMile', v: 16 }), 660);
near(E.groundLength(2.54, 'cm', { type: 'ratio', n: 1200 }), 100);   // ১ ইঞ্চি = ১০০ ফুট
near(E.groundArea(1, 'in', { type: 'inchPerMile', v: 16 }), 330 * 330);
near(E.convertScale(10, { type: 'inchPerMile', v: 16 }, { type: 'inchPerMile', v: 32 }), 20);

/* ----- KML ----- */
const ll = E.localToLatLon([[0, 0], [328.0839895, 0], [328.0839895, 328.0839895]], { lat: 23, lon: 91, bearing: 0 });
near(ll[0][0], 23); near(ll[1][1] - 91, 100 / (111320 * Math.cos(23 * Math.PI / 180)), 1e-9); near(ll[2][0] - 23, 100 / 111320, 1e-9);
const rot = E.localToLatLon([[0, 328.0839895]], { lat: 23, lon: 91, bearing: 90 });   // y-অক্ষ পূর্বমুখী
near(rot[0][0], 23, 1e-9); assert.ok(rot[0][1] > 91);
const k = E.kml('টেস্ট & <প্লট>', ll, 'বিবরণ');
assert.ok(k.startsWith('<?xml') && k.includes('&amp;') && k.includes('&lt;') && k.includes('<coordinates>'));

console.log('engines2 টেস্ট পাস ✓');
