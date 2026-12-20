/* Hanafi law of inheritance as applied in Bangladesh (Sunni) — pure function, exact fractions.
 * input h: { sex:'m'|'f' (of the deceased), wives, husband, sons, daughters,
 *            predSons:[{sons,daughters}], predDaughters:[{sons,daughters}]   // children who died before the deceased (Muslim Family Laws Ordinance 1961, s.4)
 *            father, mother, grandfather (father's father), gmP (father's mother), gmM (mother's mother),
 *            fb, fs, cb, cs, ub, us (full / consanguine / uterine brothers & sisters),
 *            nephews (full brother's sons), uncles (father's full brothers) }
 * returns { rows:[{key,label,count,total,each,kind,note}], blocked:[{label,why}], notes:[...], unassigned }
 */
(function (g) {
  var Q = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./ratio.js') : g.Q;
  var R = Q.R, add = Q.add, sub = Q.sub, mul = Q.mul, div = Q.div;
  function calc(h) {
    var n = function (k) { return Math.max(0, parseInt(h[k], 10) || 0); };
    var male = h.sex !== 'f';
    var wives = male ? n('wives') : 0, husband = male ? 0 : Math.min(1, n('husband'));
    var sons = n('sons'), daus = n('daughters');
    var pS = (h.predSons || []).filter(function (l) { return (l.sons | 0) + (l.daughters | 0) > 0; });
    var pD = (h.predDaughters || []).filter(function (l) { return (l.sons | 0) + (l.daughters | 0) > 0; });
    var sonU = sons + pS.length, dauU = daus + pD.length;
    var hasChild = sonU + dauU > 0, hasMale = sonU > 0;
    var f = Math.min(1, n('father')), m = Math.min(1, n('mother')), gf = Math.min(1, n('grandfather'));
    var gmP = Math.min(1, n('gmP')), gmM = Math.min(1, n('gmM'));
    var fb = n('fb'), fs = n('fs'), cb = n('cb'), cs = n('cs'), ub = n('ub'), us = n('us'), nep = n('nephews'), unc = n('uncles');
    var sibAll = fb + fs + cb + cs + ub + us;
    var rows = [], blocked = [], notes = [];
    var fard = [], resid = null; // fard: {key,label,count,share(total R), grp}
    function F(key, label, count, share, note) { fard.push({ key: key, label: label, count: count, share: share, note: note || '' }); }
    function B(label, why) { blocked.push({ label: label, why: why }); }

    /* ---- spouse ---- */
    var spouseShare = Q.ZERO;
    if (husband) { spouseShare = hasChild ? R(1, 4) : R(1, 2); F('husband', 'স্বামী', 1, spouseShare); }
    if (wives) { spouseShare = hasChild ? R(1, 8) : R(1, 4); F('wives', wives > 1 ? 'স্ত্রী (সবাই মিলে)' : 'স্ত্রী', wives, spouseShare); }

    /* ---- mother ---- */
    if (m) {
      if (hasChild || sibAll >= 2) F('mother', 'মাতা', 1, R(1, 6), hasChild ? 'সন্তান আছে' : 'দুই বা ততোধিক ভাইবোন আছে');
      else if (f && (husband || wives) && !hasChild) { F('mother', 'মাতা', 1, mul(R(1, 3), sub(Q.ONE, spouseShare)), 'স্বামী/স্ত্রীর অংশ দিয়ে বাকির ১/৩ (মাতা-পিতা-স্বামী/স্ত্রী)'); }
      else F('mother', 'মাতা', 1, R(1, 3));
    }
    /* ---- father / grandfather ---- */
    var up = f ? 'father' : (gf ? 'grandfather' : null), upLabel = f ? 'পিতা' : 'পিতামহ (দাদা)';
    if (up) {
      if (hasMale) F(up, upLabel, 1, R(1, 6));
      else if (dauU > 0) F(up, upLabel, 1, R(1, 6), 'ছেলে নেই — ১/৬ ও অবশিষ্ট অংশ (আসাবা)');
      else { /* pure residuary */ }
    }
    if (gf && f) B('পিতামহ (দাদা)', 'পিতা জীবিত');
    /* ---- grandmothers ---- */
    var gms = [];
    if (gmM) { if (m) B('মাতামহী (নানি)', 'মাতা জীবিত'); else gms.push('মাতামহী (নানি)'); }
    if (gmP) { if (m) B('পিতামহী (দাদি)', 'মাতা জীবিত'); else if (f) B('পিতামহী (দাদি)', 'পিতা জীবিত'); else gms.push('পিতামহী (দাদি)'); }
    if (gms.length) F('gm', gms.join(' ও '), gms.length, R(1, 6), gms.length > 1 ? 'দুজনে সমান ভাগে' : '');
    /* ---- children ---- */
    if (!hasMale && dauU > 0) F('daus', dauU > 1 ? 'কন্যা (সবাই মিলে)' : 'কন্যা', dauU, dauU === 1 ? R(1, 2) : R(2, 3));
    /* ---- siblings ---- */
    var blockedTop = hasMale || f || gf;        // son/grandson, father, grandfather exclude brothers & sisters (Hanafi)
    if (blockedTop) {
      var why = hasMale ? 'পুত্র বা পুত্রস্থানীয় সন্তান আছে' : (f ? 'পিতা জীবিত' : 'পিতামহ জীবিত (হানাফি মত)');
      if (fb + fs) B('সহোদর ভাই/বোন', why); if (cb + cs) B('বৈমাত্রেয় (পিতার দিকের) ভাই/বোন', why);
    }
    var fsAsabaWithDau = !blockedTop && fb === 0 && fs > 0 && dauU > 0;
    if (!blockedTop && fs > 0 && fb === 0 && !fsAsabaWithDau) F('fs', fs > 1 ? 'সহোদরা বোন (সবাই মিলে)' : 'সহোদরা বোন', fs, fs === 1 ? R(1, 2) : R(2, 3));
    var cbBlocked = blockedTop || fb > 0 || fsAsabaWithDau;
    var csBlocked = cbBlocked || (cb === 0 && fs >= 2);
    if (!blockedTop) {
      if (cb + cs > 0 && cbBlocked) B('বৈমাত্রেয় ভাই/বোন', fb > 0 ? 'সহোদর ভাই আছে' : 'সহোদরা বোন কন্যার সাথে আসাবা');
      else if (cs > 0 && cb === 0 && csBlocked) B('বৈমাত্রেয় বোন', 'দুই বা ততোধিক সহোদরা বোন ২/৩ নিয়ে নিয়েছেন');
      else if (cb === 0 && cs > 0 && !csBlocked) {
        var csAsabaWithDau = dauU > 0 && fs === 0;
        if (!csAsabaWithDau) { if (fs === 1) F('cs', cs > 1 ? 'বৈমাত্রেয় বোন (সবাই মিলে)' : 'বৈমাত্রেয় বোন', cs, R(1, 6), '২/৩ পূর্ণ করতে'); else F('cs', cs > 1 ? 'বৈমাত্রেয় বোন (সবাই মিলে)' : 'বৈমাত্রেয় বোন', cs, cs === 1 ? R(1, 2) : R(2, 3)); }
      }
    }
    if (ub + us > 0) {
      if (hasChild || f || gf) B('বৈপিত্রেয় (মায়ের দিকের) ভাই/বোন', hasChild ? 'সন্তান আছে' : (f ? 'পিতা জীবিত' : 'পিতামহ জীবিত'));
      else F('ub', 'বৈপিত্রেয় ভাই-বোন (সবাই মিলে)', ub + us, ub + us === 1 ? R(1, 6) : R(1, 3), 'ভাই-বোন সমান ভাগ পায়');
    }

    /* ---- residuary (asaba) ---- */
    var rKey = null;
    if (hasMale) rKey = 'children';
    else if (f) rKey = 'father';
    else if (gf) rKey = 'grandfather';
    else if (fb > 0) rKey = 'fsiblings';
    else if (fsAsabaWithDau) rKey = 'fsDau';
    else if (cb > 0 && !cbBlocked) rKey = 'csiblings';
    else if (cs > 0 && !csBlocked && dauU > 0 && fs === 0) rKey = 'csDau';
    else if (nep > 0) rKey = 'nephews';
    else if (unc > 0) rKey = 'uncles';

    var total = fard.reduce(function (a, x) { return add(a, x.share); }, Q.ZERO);
    var over = Q.cmp(total, Q.ONE) > 0;
    var rest = over ? Q.ZERO : sub(Q.ONE, total);
    if (over) notes.push('আউল: মোট নির্ধারিত অংশ ১-এর বেশি হওয়ায় সব অংশ আনুপাতিক হারে কমানো হয়েছে।');

    var res = {};  // key -> total share
    fard.forEach(function (x) { res[x.key] = over ? div(x.share, total) : x.share; });
    var unassigned = Q.ZERO;
    if (rKey && !over) {
      if (rKey === 'father' || rKey === 'grandfather') res[rKey] = add(res[rKey] || Q.ZERO, rest);
      else res[rKey] = rest;
    } else if (!rKey && !over && Q.cmp(rest, Q.ZERO) > 0) {
      /* radd: return to fard holders except spouses (Hanafi) */
      var elig = fard.filter(function (x) { return x.key !== 'husband' && x.key !== 'wives'; });
      if (elig.length) {
        var et = elig.reduce(function (a, x) { return add(a, x.share); }, Q.ZERO);
        var leftover = sub(Q.ONE, spouseShare);       // what the non-spouse heirs share between them
        elig.forEach(function (x) { res[x.key] = mul(leftover, div(x.share, et)); });
        notes.push('রদ্দ: নির্ধারিত অংশের পর অবশিষ্ট অংশ স্বামী/স্ত্রী বাদে অন্য অংশীদারদের মধ্যে আনুপাতিক হারে ফেরত গেছে।');
      } else { unassigned = rest; notes.push('অবশিষ্ট ' + Q.str(rest) + ' অংশের কোনো নির্ধারিত বা আসাবা ওয়ারিশ নেই — দূরবর্তী আত্মীয় (যাউল আরহাম) বা সরকার (এসচিট) — আইনজীবীর সিদ্ধান্ত নিন।'); }
    }

    /* ---- build rows ---- */
    function row(key, label, count, kind, note) {
      var t = res[key]; if (!t || Q.isZero(t)) return;
      rows.push({ key: key, label: label, count: count, total: t, each: count > 1 ? div(t, R(count)) : t, kind: kind, note: note || '' });
    }
    ['husband', 'wives', 'mother', 'gm'].forEach(function (k) { var x = fard.filter(function (y) { return y.key === k; })[0]; if (x) row(k, x.label, x.count, 'ফরজ', x.note); });
    if (up) { var xx = fard.filter(function (y) { return y.key === up; })[0]; if (res[up]) row(up, upLabel, 1, rKey === up && !over ? (xx ? 'ফরজ + আসাবা' : 'আসাবা') : 'ফরজ', xx ? xx.note : ''); }
    /* children: units */
    function kids(totalShare, sonsK, dausK) { var u = sonsK * 2 + dausK; return { s: mul(totalShare, R(2, u)), d: mul(totalShare, R(1, u)) }; }
    var cTotal = res['children'] || Q.ZERO, dTotal = res['daus'] || Q.ZERO;
    var unitCount = hasMale ? sonU * 2 + dauU : dauU;
    var perUnitSon = hasMale ? mul(cTotal, R(2, unitCount)) : Q.ZERO, perUnitDau = hasMale ? mul(cTotal, R(1, unitCount)) : (dauU ? div(dTotal, R(dauU)) : Q.ZERO);
    function sub2(line, share, label) { // MFLO s.4: the predeceased child's share goes to his/her children, a son getting twice a daughter
      var s = line.sons | 0, d = line.daughters | 0, u = s * 2 + d;
      if (s) rows.push({ key: 'x', label: label + ' — পুত্র', count: s, total: mul(share, R(2 * s, u)), each: mul(share, R(2, u)), kind: 'মৃত সন্তানের স্থলাভিষিক্ত', note: '' });
      if (d) rows.push({ key: 'x', label: label + ' — কন্যা', count: d, total: mul(share, R(d, u)), each: mul(share, R(1, u)), kind: 'মৃত সন্তানের স্থলাভিষিক্ত', note: '' });
    }
    if (sons) rows.push({ key: 'sons', label: 'পুত্র', count: sons, total: mul(perUnitSon, R(sons)), each: perUnitSon, kind: 'আসাবা', note: '' });
    if (daus) rows.push({ key: 'dau', label: 'কন্যা', count: daus, total: mul(perUnitDau, R(daus)), each: perUnitDau, kind: hasMale ? 'আসাবা (পুত্রের অর্ধেক)' : 'ফরজ', note: '' });
    pS.forEach(function (l, i) { sub2(l, perUnitSon, (pS.length > 1 ? 'মৃত পুত্র ' + (i + 1) + '-এর সন্তান' : 'মৃত পুত্রের সন্তান')); });
    pD.forEach(function (l, i) { sub2(l, hasMale ? perUnitDau : perUnitDau, (pD.length > 1 ? 'মৃত কন্যা ' + (i + 1) + '-এর সন্তান' : 'মৃত কন্যার সন্তান')); });
    if (pS.length || pD.length) notes.push('মুসলিম পারিবারিক আইন অধ্যাদেশ ১৯৬১ (ধারা ৪): পিতা/মাতার জীবদ্দশায় মৃত সন্তানের সন্তানেরা ওই সন্তানের প্রাপ্য অংশ পায়।');
    /* siblings & far agnates */
    if (rKey === 'fsiblings') { var u1 = fb * 2 + fs; if (fb) rows.push({ key: 'fb', label: 'সহোদর ভাই', count: fb, total: mul(res.fsiblings, R(2 * fb, u1)), each: mul(res.fsiblings, R(2, u1)), kind: 'আসাবা', note: '' }); if (fs) rows.push({ key: 'fs', label: 'সহোদরা বোন', count: fs, total: mul(res.fsiblings, R(fs, u1)), each: mul(res.fsiblings, R(1, u1)), kind: 'আসাবা (ভাইয়ের অর্ধেক)', note: '' }); }
    else { if (res.fs && !blockedTop) row('fs', fs > 1 ? 'সহোদরা বোন (সবাই মিলে)' : 'সহোদরা বোন', fs, 'ফরজ'); if (rKey === 'fsDau') rows.push({ key: 'fs', label: 'সহোদরা বোন', count: fs, total: res.fsDau, each: div(res.fsDau, R(fs)), kind: 'আসাবা (কন্যার সাথে)', note: 'কন্যা থাকলে বোন অবশিষ্ট অংশ পায়' }); }
    if (rKey === 'csiblings') { var u2 = cb * 2 + cs; if (cb) rows.push({ key: 'cb', label: 'বৈমাত্রেয় ভাই', count: cb, total: mul(res.csiblings, R(2 * cb, u2)), each: mul(res.csiblings, R(2, u2)), kind: 'আসাবা', note: '' }); if (cs) rows.push({ key: 'cs', label: 'বৈমাত্রেয় বোন', count: cs, total: mul(res.csiblings, R(cs, u2)), each: mul(res.csiblings, R(1, u2)), kind: 'আসাবা', note: '' }); }
    else { if (res.cs) row('cs', cs > 1 ? 'বৈমাত্রেয় বোন (সবাই মিলে)' : 'বৈমাত্রেয় বোন', cs, 'ফরজ'); if (rKey === 'csDau') rows.push({ key: 'cs', label: 'বৈমাত্রেয় বোন', count: cs, total: res.csDau, each: div(res.csDau, R(cs)), kind: 'আসাবা (কন্যার সাথে)', note: '' }); }
    if (res.ub) row('ub', 'বৈপিত্রেয় ভাই-বোন (সবাই মিলে)', ub + us, 'ফরজ', 'সবাই সমান');
    if (rKey === 'nephews') rows.push({ key: 'nep', label: 'সহোদর ভাইয়ের পুত্র', count: nep, total: res.nephews, each: div(res.nephews, R(nep)), kind: 'আসাবা', note: '' });
    if (rKey === 'uncles') rows.push({ key: 'unc', label: 'চাচা (পিতার সহোদর ভাই)', count: unc, total: res.uncles, each: div(res.uncles, R(unc)), kind: 'আসাবা', note: '' });
    if (!rKey && !hasChild && !f && !gf) { /* nothing */ }
    if (nep && rKey !== 'nephews') B('সহোদর ভাইয়ের পুত্র', 'নিকটতর আসাবা আছে');
    if (unc && rKey !== 'uncles') B('চাচা', 'নিকটতর আসাবা আছে');
    /* a heir who gets nothing after the fixed shares is listed as excluded, not as a zero row */
    rows = rows.filter(function (r) { if (Q.isZero(r.total)) { blocked.push({ label: r.label, why: 'নির্ধারিত অংশের পর কিছু অবশিষ্ট থাকেনি' }); return false; } return true; });
    return { rows: rows, blocked: blocked, notes: notes, unassigned: unassigned, over: over, rKey: rKey };
  }
  if (typeof module !== 'undefined') module.exports = calc; else g.muslimCalc = calc;
})(typeof window !== 'undefined' ? window : globalThis);
