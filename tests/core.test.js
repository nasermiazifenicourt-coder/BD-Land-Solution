const assert = require('assert');
const C = require('../web/core.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);

// পার্সিং
assert.strictEqual(C.parseNum('২.৫'), 2.5);
assert.strictEqual(C.parseNum('1/2'), 0.5);
near(C.parseNum('2 1/2'), 2.5);
assert.ok(isNaN(C.parseNum('abc')));

// একক
let r = C.convertUnits(1, 'shotok');
near(r.sqft, 435.6); near(r.acre, 0.01);
r = C.convertUnits(1, 'acre'); near(r.shotok, 100); near(r.sqft, 43560);
r = C.convertUnits(5, 'katha'); near(r.sqft, 3600); near(r.shotok, 3600 / 435.6);
r = C.convertUnits(1, 'bigha'); near(r.katha, 20); near(r.sqft, 14400);
r = C.convertUnits(1, 'bigha', { kathaSqft: 720, kathaPerBigha: 16 }); near(r.sqft, 11520);
near(C.convertUnits(1, 'hectare').sqm, 10000, 1e-6);

// আনা-গন্ডা
let ag = C.fractionToAnaGonda(0.5); assert.strictEqual(ag.ana, 8); assert.strictEqual(ag.gonda, 0);
ag = C.fractionToAnaGonda(1 / 16); assert.strictEqual(ag.ana, 1);
ag = C.fractionToAnaGonda(1 / 320); assert.strictEqual(ag.gonda, 1); assert.strictEqual(ag.ana, 0);
near(C.anaGondaToFraction({ ana: 8 }), 0.5);
near(C.anaGondaToFraction(C.fractionToAnaGonda(0.3719)), 0.3719, 1e-5);
assert.strictEqual(C.fractionToAnaGonda(1).taka, 1);

// ক্ষেত্রফল
near(C.heron(3, 4, 5), 6);
assert.throws(() => C.heron(1, 2, 10));
near(C.quadByDiagonal(3, 4, 3, 4, 5), 12);           // 3x4 আয়ত
near(C.quadAverage(10, 10, 20, 20), 200);
near(C.polygonArea([[0, 0], [4, 0], [4, 3], [0, 3]]), 12);
near(C.polygonPerimeter([[0, 0], [4, 0], [4, 3], [0, 3]]), 14);
near(C.triangleChain([[3, 4, 5], [3, 4, 5]]), 12);
let t = C.triangleFromAreaTwoSides(6, 3, 4);          // সমকোণী 3-4-5
near(t.acute.angleDeg, 90, 1e-6); near(t.acute.third, 5, 1e-6);
assert.throws(() => C.triangleFromAreaTwoSides(100, 3, 4));
near(C.trapezoidArea(10, 20, 6), 90);

// ভাগ
near(C.hissaOfTotal(10, 1, 4), 2.5);
const sp = C.splitByRatio(60, [3, 2, 1]); near(sp[0], 30); near(sp[2], 10);
const tf = C.tofasil([{ name: 'ক', area: 20 }, { name: 'খ', area: 10 }],
  [{ name: 'অ', num: 1, den: 2 }, { name: 'আ', num: 1, den: 2 }]);
assert.ok(tf.balanced); near(tf.owners[0].total, 15);
const pd = C.portionInDag(50, 12.5); near(pd.fraction, 0.25); assert.strictEqual(pd.anaGonda.ana, 4);
assert.deepStrictEqual(C.simplify(6, 8), [3, 4]);

// সমান্তরাল কাট: আয়ত 10x20 (p1=p2=10, h=20), নিচের ৫০ বর্গ → x=5
let cut = C.trapezoidCut(10, 10, 20, 50); near(cut.x, 5); near(cut.lineLength, 10);
// ট্র্যাপিজিয়াম p1=20(উপরে) p2=10(নিচে) h=10, মোট ১৫০; নিচের ৭৫ বর্গ
cut = C.trapezoidCut(20, 10, 10, 75);
near((cut.x * (10 + cut.lineLength)) / 2, 75, 1e-6); assert.ok(cut.x > 0 && cut.x < 10);

console.log('সব টেস্ট পাস ✓');
