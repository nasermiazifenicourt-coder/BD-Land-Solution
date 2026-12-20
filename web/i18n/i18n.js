/* Language layer for the tool pages.
 * Bangla mode (default): headings, tabs, buttons, labels and table heads also show the English name next to the Bangla.
 * English mode (localStorage hub.lang = 'en'): the whole page is shown in English with ordinary digits.
 * Strings with no entry in EN_DICT stay as they are. Mark a block with class "nolang" to leave it alone. */
(function () {
  var lang = 'bn'; try { if (localStorage.getItem('hub.lang') === 'en') lang = 'en'; } catch (e) {}
  var EN = window.EN_DICT || {}, keys = Object.keys(EN).filter(function (k) { return k.length >= 2; }).sort(function (a, b) { return b.length - a.length; });
  var BN = /[ঀ-৿]/, B = '০১২৩৪৫৬৭৮৯', RX = null;
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }
  function rx() { if (!RX) RX = new RegExp('(?<![\\u0980-\\u09FF])(' + keys.map(esc).join('|') + ')(?![\\u0980-\\u09FF])', 'g'); return RX; }
  function digits(s) { return s.replace(/[০-৯]/g, function (d) { return B.indexOf(d); }); }
  function toEn(s) { if (!BN.test(s)) return s; var t = s.trim(); if (EN[t]) return s.replace(t, EN[t]); return digits(s.replace(rx(), function (m) { return EN[m] || m; })); }
  var BI = 'h1,h2,.tabs button,.btn,label.f>span,th,.tag,.sec';
  var busy = false;
  function skip(n) { for (var e = n.parentNode; e; e = e.parentNode) { if (e.nodeType === 1 && (e.classList.contains('nolang') || e.dataset.done === '1' || e.tagName === 'SCRIPT' || e.tagName === 'STYLE' || e.tagName === 'TEXTAREA')) return true; } return false; }
  function run(root) {
    if (!root || busy) return; busy = true;
    try {
      if (lang === 'en') {
        Array.prototype.forEach.call((root.nodeType === 1 ? root : document).querySelectorAll('[data-en]'), function (e) { if (e.dataset.done !== '1') { e.innerHTML = e.getAttribute('data-en'); e.dataset.done = '1'; } });
        var w = document.createTreeWalker(root.nodeType === 3 ? root.parentNode : root, NodeFilter.SHOW_TEXT, null), n, list = [];
        while ((n = w.nextNode())) list.push(n);
        list.forEach(function (t) { if ((BN.test(t.data)) && !skip(t)) { var v = toEn(t.data); if (v !== t.data) t.data = v; } });
        var q = (root.nodeType === 1 ? root : document).querySelectorAll('[placeholder],[title],[aria-label]');
        Array.prototype.forEach.call(q, function (e) { ['placeholder', 'title', 'aria-label'].forEach(function (a) { var v = e.getAttribute(a); if (v && BN.test(v)) e.setAttribute(a, toEn(v)); }); });
        if (document.title && BN.test(document.title)) document.title = toEn(document.title);
      } else {
        var els = (root.nodeType === 1 ? root : document).querySelectorAll(BI);
        Array.prototype.forEach.call(els, function (e) {
          if (e.childNodes.length !== 1 || e.firstChild.nodeType !== 3 || skip(e)) return;
          var t = e.firstChild.data.trim(), en = EN[t];
          if (en) e.firstChild.data = e.firstChild.data.replace(t, t + ' · ' + en);
        });
      }
    } finally { busy = false; }
  }
  window.I18N = { lang: lang, t: function (s) { return lang === 'en' ? toEn(s) : s; }, toggle: function () { try { localStorage.setItem('hub.lang', lang === 'en' ? 'bn' : 'en'); } catch (e) {} location.reload(); } };
  document.documentElement.lang = lang;
  function start() {
    run(document.body);
    new MutationObserver(function (ms) { if (busy) return; ms.forEach(function (m) { if (m.type === 'characterData') run(m.target); else Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1 || n.nodeType === 3) run(n); }); }); })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 0); }); else start();
})();
