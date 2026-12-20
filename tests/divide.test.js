const assert = require('assert');
const D = require('../web/divide.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);

const sq = [[0, 0], [100, 0], [100, 100], [0, 100]];
near(D.area(sq), 10000);

// আয়ত: নিচে ২৫০০ → c=২৫ (y=25), রেখা ১০০ ফুট
let n = D.normalFromAngle(0); // রেখা x-অক্ষের সমান্তরাল, লম্ব = y
let r = D.cutOne(sq, n, 2500);
near(r.c, 25, 1e-6); near(r.length, 100, 1e-6); near(r.lowerArea, 2500, 1e-6);

// ট্র্যাপিজিয়াম: নিচে ১০, উপরে ২০, উচ্চতা ১০ → মোট ১৫০, নিচের ৭৫
const trap = [[0, 0], [10, 0], [15, 10], [-5, 10]];
near(D.area(trap), 150);
r = D.cutOne(trap, D.normalFromAngle(0), 75);
near(r.lowerArea, 75, 1e-6); near(r.upperArea, 75, 1e-6);

// বাহুর সমান্তরালে (প্রথম বাহু ধরে)
r = D.cutOne(trap, D.normalFromEdge(trap, 0), 75);
near(r.lowerArea, 75, 1e-6);

// ১:২:১ ভাগ
let s = D.splitByWeights(sq, n, [1, 2, 1]);
near(s.areas[0], 2500, 1e-4); near(s.areas[1], 5000, 1e-4); near(s.areas[2], 2500, 1e-4);

// অসম আকৃতি (L-আকার, অবতল) — মোট ক্ষেত্রফল ঠিক থাকে
const L = [[0, 0], [60, 0], [60, 40], [30, 40], [30, 100], [0, 100]];
const total = D.area(L); near(total, 60 * 40 + 30 * 60);
s = D.splitByWeights(L, D.normalFromAngle(0), [1, 1]);
near(s.areas[0], total / 2, 1e-4); near(s.areas[1], total / 2, 1e-4);

assert.throws(() => D.cutOne(sq, n, 0));
assert.throws(() => D.cutOne(sq, n, 10000));
console.log('ভাগ ইঞ্জিন টেস্ট পাস ✓');
