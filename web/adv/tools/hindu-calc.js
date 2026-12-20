/* Hindu law (Dayabhaga school, as in force in Bangladesh) — male intestate's separate property.
 * The Hindu Women's Right to Property Act 1937 lets the widow share like a son (limited estate).
 * h: { widows, sons, predSons:[sonsOfThatSon,...], unmarriedDaus, marriedDaus (with / likely to have sons), otherDaus (barren / widowed childless),
 *      dausSons, father, mother, brothers }
 * Only the common order of succession is modelled; see the notes returned.
 */
(function (g) {
  var Q = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./ratio.js') : g.Q;
  var R = Q.R;
  function calc(h) {
    var n = function (k) { return Math.max(0, parseInt(h[k], 10) || 0); };
    var widows = n('widows'), sons = n('sons'), pS = (h.predSons || []).map(function (x) { return Math.max(0, parseInt(x, 10) || 0); }).filter(function (x) { return x > 0; });
    var un = n('unmarriedDaus'), mar = n('marriedDaus'), oth = n('otherDaus'), ds = n('dausSons'), fa = Math.min(1, n('father')), mo = Math.min(1, n('mother')), br = n('brothers');
    var rows = [], blocked = [], notes = [];
    var B = function (label, why) { blocked.push({ label: label, why: why }); };
    var P = function (label, count, total, kind, note) { rows.push({ label: label, count: count, total: total, each: count > 1 ? Q.div(total, R(count)) : total, kind: kind, note: note || '' }); };
    var maleUnits = sons + pS.length;
    var daus = un + mar + oth;
    if (maleUnits > 0) {
      var units = maleUnits + (widows > 0 ? 1 : 0), one = R(1, units);
      if (sons) P('পুত্র', sons, Q.mul(one, R(sons)), 'সমান অংশ');
      pS.forEach(function (c, i) { P('মৃত পুত্রের পুত্র' + (pS.length > 1 ? ' (' + (i + 1) + ')' : ''), c, one, 'মৃত পিতার অংশ (পৌত্ররা সমান ভাগে)'); });
      if (widows) P(widows > 1 ? 'বিধবা স্ত্রীগণ' : 'বিধবা স্ত্রী', widows, one, 'পুত্রের সমান অংশ', 'হিন্দু নারীর সম্পত্তিতে অধিকার আইন ১৯৩৭: সীমিত (জীবনস্বত্ব) মালিকানা');
      if (daus) B('কন্যা', 'পুত্র/পৌত্র থাকায় এখন পাবেন না (দায়ভাগ)');
      if (ds) B('কন্যার পুত্র', 'পুত্র/পৌত্র থাকায় বঞ্চিত');
      if (fa) B('পিতা', 'পুত্র/পৌত্র থাকায় বঞ্চিত'); if (mo) B('মাতা', 'পুত্র/পৌত্র থাকায় বঞ্চিত'); if (br) B('ভাই', 'পুত্র/পৌত্র থাকায় বঞ্চিত');
    } else if (widows > 0) {
      P(widows > 1 ? 'বিধবা স্ত্রীগণ' : 'বিধবা স্ত্রী', widows, Q.ONE, 'পুরো সম্পত্তি (জীবনস্বত্ব)', 'বিধবার মৃত্যু/পুনর্বিবাহের পর পরবর্তী উত্তরাধিকারীদের (কন্যা প্রভৃতি) কাছে যায়');
      if (daus) B('কন্যা', 'বিধবা আগে; বিধবার পরে ফেরত পাবেন'); if (ds) B('কন্যার পুত্র', 'বিধবা আগে'); if (fa) B('পিতা', 'বিধবা আগে'); if (mo) B('মাতা', 'বিধবা আগে'); if (br) B('ভাই', 'বিধবা আগে');
    } else if (un > 0) {
      P('অবিবাহিতা কন্যা', un, Q.ONE, 'সমান অংশ', 'অবিবাহিতা কন্যা আগে'); if (mar + oth) B('বিবাহিতা কন্যা', 'অবিবাহিতা কন্যা থাকলে আগে সে'); if (ds) B('কন্যার পুত্র', 'কন্যা আগে'); if (fa) B('পিতা', 'কন্যা আগে'); if (mo) B('মাতা', 'কন্যা আগে'); if (br) B('ভাই', 'কন্যা আগে');
    } else if (mar > 0) {
      P('বিবাহিতা কন্যা (পুত্রসন্তান আছে/হওয়ার সম্ভাবনা)', mar, Q.ONE, 'সমান অংশ'); if (oth) B('বন্ধ্যা/বিধবা-নিঃসন্তান কন্যা', 'পুত্রসন্তান নেই বা হবার সম্ভাবনা নেই'); if (ds) B('কন্যার পুত্র', 'কন্যা আগে'); if (fa) B('পিতা', 'কন্যা আগে'); if (mo) B('মাতা', 'কন্যা আগে'); if (br) B('ভাই', 'কন্যা আগে');
    } else {
      if (oth) B('কন্যা', 'দায়ভাগ মতে পুত্রহীন/পুত্রের সম্ভাবনাহীন কন্যা উত্তরাধিকারী নন');
      if (ds > 0) { P('কন্যার পুত্র', ds, Q.ONE, 'সমান অংশ'); if (fa) B('পিতা', 'কন্যার পুত্র আগে'); if (mo) B('মাতা', 'কন্যার পুত্র আগে'); if (br) B('ভাই', 'কন্যার পুত্র আগে'); }
      else if (fa) { P('পিতা', 1, Q.ONE, 'পুরো সম্পত্তি'); if (mo) B('মাতা', 'পিতা আগে'); if (br) B('ভাই', 'পিতা আগে'); }
      else if (mo) { P('মাতা', 1, Q.ONE, 'পুরো সম্পত্তি'); if (br) B('ভাই', 'মাতা আগে'); }
      else if (br) { P('ভাই', br, Q.ONE, 'সমান অংশ'); }
      else notes.push('ছক-ভুক্ত কোনো ওয়ারিশ নেই — পরবর্তী সপিণ্ড/সমানোদক/বন্ধু ক্রম বা সরকার (এসচিট) বিবেচ্য; মূল আইন ও রায় দেখুন।');
    }
    notes.push('এটি পুরুষ হিন্দুর নিজস্ব অর্জিত/স্বতন্ত্র সম্পত্তির সাধারণ দায়ভাগ ক্রম। মিতাক্ষরা, নারীর স্ত্রীধন, যৌথ পরিবারের সম্পত্তি ও ধর্মান্তর ইত্যাদি এতে ধরা হয়নি।');
    return { rows: rows, blocked: blocked, notes: notes };
  }
  if (typeof module !== 'undefined') module.exports = calc; else g.hinduCalc = calc;
})(typeof window !== 'undefined' ? window : globalThis);
