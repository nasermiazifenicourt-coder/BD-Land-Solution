const H = require('../web/hindu2.js'), assert = require('assert');
const f = r => r.filter(x => x.isHeir).map(x => x.num + '/' + x.den).join(',');
assert.strictEqual(f(H.calc({ son: 2, widow: 1 }, [])), '1/3,1/3,1/3');
assert.strictEqual(f(H.calc({ son: 1, predeceased_son_widow: 1, grandson: 2 }, [{ widow: 1, grandson: 2 }])), '1/2,1/6,1/6,1/6');
assert.strictEqual(f(H.calc({ father: 1, mother: 1 }, [])), '1/1');
assert.strictEqual(f(H.calc({ unmarried_daughter: 2, daughter_with_son: 1 }, [])), '1/2,1/2');
console.log('hindu ok');
