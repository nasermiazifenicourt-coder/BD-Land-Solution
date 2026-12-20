/* shared helpers for the tool pages (loaded in <head>, so the theme applies before first paint) */
(function () {
  try { var t = localStorage.getItem('hub.theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (e) {}
  var B = '০১২৩৪৫৬৭৮৯';
  var T = window.T = {
    $: function (id) { return document.getElementById(id); },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    /* Bangla digits -> ASCII, so people can type either */
    en: function (s) { return String(s == null ? '' : s).replace(/[০-৯]/g, function (d) { return B.indexOf(d); }); },
    /* number from a text box (Bangla or English digits); NaN if empty/invalid */
    num: function (s) { s = T.en(s).replace(/,/g, '').replace(/[^0-9.\-]/g, ''); return s === '' ? NaN : parseFloat(s); },
    /* ASCII digits -> Bangla digits */
    bn: function (s) { return String(s).replace(/[0-9]/g, function (d) { return B[+d]; }); },
    /* number formatted with up to d decimals, Bangla digits */
    f: function (n, d) { if (!isFinite(n)) return '—'; d = d == null ? 2 : d; var s = (Math.round(n * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d); if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, ''); return T.bn(s); },
    /* money with Indian-style grouping: ১,২৩,৪৫৬ */
    tk: function (n) { n = Math.round(n); var s = String(Math.abs(n)), last = s.slice(-3), rest = s.slice(0, -3); if (rest) last = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last; return T.bn((n < 0 ? '-' : '') + last); },
    back: function () { if (window.parent !== window) { parent.postMessage('adv-back', '*'); return; } if (history.length > 1) history.back(); else location.href = '../hub/index.html'; },
    top: function (title) {
      var en = window.I18N && I18N.lang === 'en';
      var h = document.createElement('header'); h.className = 'top'; if (window.parent !== window) h.style.display = 'none';
      h.innerHTML = '<button class="bk" aria-label="Back" onclick="T.back()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>'
        + '<div class="tt"><h1>' + T.esc(title) + '</h1><p class="nolang">' + (en ? 'Advocate Assistant' : 'অ্যাডভোকেট অ্যাসিস্ট্যান্ট · Advocate Assistant') + '</p></div>'
        + '<button class="lg nolang" aria-label="Language" onclick="I18N.toggle()">' + (en ? 'বাংলা' : 'EN') + '</button>'
        + '<div class="av nolang" aria-hidden="true">' + (en ? 'A' : 'অ') + '</div>';
      document.body.insertBefore(h, document.body.firstChild);
    },
    /* simple tab switcher: buttons[data-tab] show panels #tab-<name> */
    tabs: function (root) {
      var bs = root.querySelectorAll('[data-tab]');
      function show(n) { bs.forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === n); }); document.querySelectorAll('.panel').forEach(function (p) { p.hidden = p.id !== 'tab-' + n; }); }
      bs.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.tab); }); });
      show(bs[0].dataset.tab);
    }
  };
})();
/* language layer (English dictionary + engine) — loaded while the <head> is still being parsed */
document.write('<script src="../i18n/en.js"><\/script><script src="../i18n/i18n.js"><\/script>');
