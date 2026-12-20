/* A notice that pops up a while after a page opens (Hindu / Muslim inheritance calculators). */
(function () {
  var CSS = '.ntc-s{position:fixed;inset:0;background:rgba(2,6,23,.55);z-index:90;display:grid;place-items:center;padding:18px;opacity:0;transition:opacity .2s}.ntc-s.show{opacity:1}'
    + '.ntc{width:min(420px,100%);background:var(--panel);border-radius:24px;overflow:hidden;box-shadow:0 30px 60px -20px rgba(0,0,0,.6);transform:translateY(16px) scale(.97);transition:transform .22s}.ntc-s.show .ntc{transform:none}'
    + '.ntc .hd{padding:18px 18px 14px;color:#fff;display:flex;gap:12px;align-items:center}.ntc .hd i{width:48px;height:48px;border-radius:15px;background:rgba(255,255,255,.2);display:grid;place-items:center;font-size:25px;font-style:normal;flex:none}'
    + '.ntc .hd b{font-size:16.5px;line-height:1.3}.ntc .bd{padding:14px 18px 6px;font-size:14px;line-height:1.75;color:var(--ink);text-align:justify}.ntc .bd small{display:block;color:var(--sub);font-size:12.5px;margin-top:6px}'
    + '.ntc .ft{display:flex;flex-direction:column;gap:8px;padding:10px 18px 18px}.ntc .ft a,.ntc .ft button{display:flex;align-items:center;justify-content:center;gap:8px;height:46px;border-radius:14px;font-weight:800;font-size:14.5px;text-decoration:none;border:0}'
    + '.ntc .ft .p{color:#fff}.ntc .ft .g{background:var(--panel2);color:var(--sub);border:1px solid var(--line)}';
  window.Notice = function (o) {
    setTimeout(function () {
      var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      var s = document.createElement('div'); s.className = 'ntc-s'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true');
      s.innerHTML = '<div class="ntc"><div class="hd" style="background:linear-gradient(135deg,' + o.colors[0] + ',' + o.colors[1] + ')"><i>' + o.icon + '</i><b>' + o.title + '</b></div><div class="bd">' + o.body + '</div><div class="ft">'
        + (o.action ? '<a class="p" style="background:linear-gradient(135deg,' + o.colors[0] + ',' + o.colors[1] + ')" href="' + o.action.href + '" data-alt="' + (o.action.alt || '') + '">' + o.action.label + '</a>' : '')
        + '<button type="button" class="' + (o.action ? 'g' : 'p') + '"' + (o.action ? '' : ' style="background:linear-gradient(135deg,' + o.colors[0] + ',' + o.colors[1] + ')"') + '>' + (o.close || 'ঠিক আছে') + '</button></div></div>';
      document.body.appendChild(s); requestAnimationFrame(function () { s.classList.add('show'); });
      var close = function () { s.classList.remove('show'); setTimeout(function () { s.remove(); }, 220); };
      s.querySelector('button').addEventListener('click', close);
      s.addEventListener('click', function (e) { if (e.target === s) close(); });
      var a = s.querySelector('a');
      if (a) a.addEventListener('click', function (e) {
        /* outside the app (a browser) market:// does nothing — use the Play Store web page */
        if (!/; wv\)/.test(navigator.userAgent) && a.dataset.alt) { e.preventDefault(); window.open(a.dataset.alt, '_blank', 'noopener'); }
        setTimeout(close, 300);
      });
    }, o.delay || 10000);
  };
})();
