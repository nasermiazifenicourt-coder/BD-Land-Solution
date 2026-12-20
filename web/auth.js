/* লগইন — lawacademybd.com-এর ইউজারদের সাথে যুক্ত
   সার্ভার: wp-plugin/miazi-land-auth (REST: /wp-json/miazi-land/v1/...)
   ডিভাইসে শুধু টোকেন ও নাম থাকে; পাসওয়ার্ড কখনো সংরক্ষণ হয় না। */
(function () {
  const SITE = 'https://lawacademybd.com';
  const API = SITE + '/wp-json/miazi-land/v1';
  const KEY = 'bhumi_session_v1';
  // অফলাইনে আগের লগইন কতদিন চলবে (দিন)
  const OFFLINE_GRACE_DAYS = 30;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }

  async function post(path, body, token) {
    const res = await fetch(API + path, {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}),
      body: JSON.stringify(body || {})
    });
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error(data.message || 'সার্ভার ত্রুটি (' + res.status + ')');
    return data;
  }

  const Auth = {
    SITE,
    registerUrl: SITE + '/wp-login.php?action=register',
    resetUrl: SITE + '/wp-login.php?action=lostpassword',
    current() {
      const s = load();
      if (!s || !s.token) return null;
      const ageDays = (Date.now() - (s.verifiedAt || 0)) / 86400000;
      return ageDays <= OFFLINE_GRACE_DAYS ? s : null;
    },
    async login(user, pass) {
      const d = await post('/login', { username: user, password: pass });
      const s = { token: d.token, name: d.display_name, email: d.email, verifiedAt: Date.now() };
      save(s); return s;
    },
    // অনলাইন থাকলে টোকেন যাচাই; অফলাইনে সময়সীমার মধ্যে চলতে দেয়
    async revalidate() {
      const s = load(); if (!s) return null;
      try {
        const d = await post('/verify', {}, s.token);
        s.name = d.display_name; s.verifiedAt = Date.now(); save(s); return s;
      } catch (e) {
        if (/401|invalid|expired|মেয়াদ|অবৈধ/i.test(e.message)) { clear(); return null; }
        return Auth.current(); // নেটওয়ার্ক সমস্যা
      }
    },
    logout() {
      const s = load(); clear();
      if (s && s.token) post('/logout', {}, s.token).catch(() => {});
    }
  };
  window.Auth = Auth;
})();
