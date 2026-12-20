# BD Land Solution

ভূমি জরিপ ও জমি হিসাবের ফ্রি Android অ্যাপ। টুলগুলো Advocate Assistant অ্যাপের ভূমি জরিপ অংশের হুবহু কপি।

- `web/tools/land.html` — ১৬টি জরিপ টুল (গড় পদ্ধতি ১-২, হেরন, কোণ-বাহু, ভাগবণ্টন ১-২, আয়তক্ষেত্র, ত্রিভুজ, চতুর্ভুজ, ট্রাপিজিয়াম, বৃত্ত, উপবৃত্ত, কো-অর্ডিনেট, অফসেট, এককের রূপান্তর, দুই হিসাবের ব্যবধান)
- `web/tools/khatian.html` — খতিয়ান হিস্যা ক্যালকুলেটর
- `app/` — Android WebView র‍্যাপার (Kotlin); পেজ আসে `web/` থেকে, ইন্টারনেট লাগে না

`main` ব্রাঞ্চে পুশ করলেই GitHub Actions debug APK বানায় (Actions → Artifacts, অথবা Releases)।
