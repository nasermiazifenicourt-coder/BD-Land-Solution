# BD Land Solution — ভূমি টুলকিট

জমি মাপা, ভাগ-বন্টন ও হিসাবের ফ্রি Android অ্যাপ। লগইন Law Academy BD (lawacademybd.com) ইউজারদের সাথে যুক্ত।

## ফোল্ডার
- `web/` — অ্যাপের পেজ ও হিসাব (HTML/JS, অফলাইনে চলে)। অ্যাপ এখান থেকেই পেজ নেয়।
- `app/` — Android WebView র‍্যাপার (Kotlin)
- `wp-plugin/miazi-land-auth/` — lawacademybd.com সাইটে বসানোর লগইন প্লাগিন
- `tests/` — হিসাবের টেস্ট (`node tests/core.test.js`, `node tests/divide.test.js`)

## APK বানানো
`main` ব্রাঞ্চে পুশ করলেই GitHub Actions APK বানায়। Actions ট্যাব → সর্বশেষ রান → Artifacts, অথবা Releases পেজ থেকে নামান।

এটা debug APK (ফোনে সরাসরি ইনস্টল করা যায়)। Google Play-র জন্য signed release বিল্ড আলাদা করে সেট করতে হবে।

## লগইন সেটআপ
1. `wp-plugin/miazi-land-auth` ফোল্ডার zip করে lawacademybd.com-এর প্লাগিনে আপলোড ও চালু করুন।
2. অ্যাপে ইমেইল/ইউজারনেম ও পাসওয়ার্ড দিয়ে লগইন হবে।
