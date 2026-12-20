/* exact fractions with BigInt — shared by the inheritance calculators */
(function (g) {
  var gcd = function (a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { var t = a % b; a = b; b = t; } return a; };
  function R(n, d) { n = BigInt(n); d = BigInt(d == null ? 1 : d); if (d < 0n) { n = -n; d = -d; } var k = gcd(n, d) || 1n; return { n: n / k, d: d / k }; }
  var Q = {
    R: R, ZERO: R(0), ONE: R(1),
    add: function (a, b) { return R(a.n * b.d + b.n * a.d, a.d * b.d); },
    sub: function (a, b) { return R(a.n * b.d - b.n * a.d, a.d * b.d); },
    mul: function (a, b) { return R(a.n * b.n, a.d * b.d); },
    div: function (a, b) { return R(a.n * b.d, a.d * b.n); },
    cmp: function (a, b) { var x = a.n * b.d, y = b.n * a.d; return x < y ? -1 : x > y ? 1 : 0; },
    isZero: function (a) { return a.n === 0n; },
    num: function (a) { return Number(a.n) / Number(a.d); },
    str: function (a) { return a.d === 1n ? String(a.n) : a.n + '/' + a.d; }
  };
  if (typeof module !== 'undefined') module.exports = Q; else g.Q = Q;
})(typeof window !== 'undefined' ? window : globalThis);
