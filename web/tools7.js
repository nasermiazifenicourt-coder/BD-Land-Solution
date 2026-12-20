/* BD Land Solution — অ্যাডভোকেট অ্যাসিস্ট্যান্ট অ্যাপের জরিপ ও উত্তরাধিকার ক্যালকুলেটর (ব্যবহারকারীর নিজের অ্যাপ থেকে হুবহু) */
(function () {
  'use strict';
  const U = window.BhumiUI, { h } = U, G = 'অ্যাডভোকেট অ্যাসিস্ট্যান্টের ক্যালকুলেটর';
  function frame(src) {
    const f = h('iframe', { src, class: 'advframe', title: 'ক্যালকুলেটর' });
    f.addEventListener('load', () => { try { const d = f.contentDocument, s = d.createElement('style'); s.textContent = 'header.top{display:none!important}.figc{top:6px!important}body{padding-top:0!important}'; d.head.appendChild(s); } catch (e) {} });
    return [f];
  }
  U.tool('adv_land', '📐', 'ভূমি জরিপ ক্যালকুলেটর', 'গড় পদ্ধতি, হেরন, কোণ-বাহু, ভাগবণ্টন ১ ও ২, চতুর্ভুজ, ট্রাপিজিয়াম, বৃত্ত, অফসেট', G, () => frame('adv/tools/land.html'));
  U.tool('adv_khatian', '📜', 'খতিয়ান হিস্যা ক্যালকুলেটর', 'দাগ ও খতিয়ানের অংশ', G, () => frame('adv/tools/khatian.html'));
  U.tool('adv_muslim', '☪️', 'মুসলিম উত্তরাধিকার (অ্যাডভোকেট অ্যাসিস্ট্যান্ট)', 'ফারায়েজ', G, () => frame('adv/tools/muslim.html'));
  U.tool('adv_hindu', '🕉️', 'হিন্দু উত্তরাধিকার (অ্যাডভোকেট অ্যাসিস্ট্যান্ট)', 'দায়ভাগ', G, () => frame('adv/tools/hindu.html'));
})();
