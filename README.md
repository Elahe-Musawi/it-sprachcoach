# IT SprachCoach 🇩🇪 🇬🇧 🇮🇷

**German & English for IT professionals, explained in Persian.**
یک مربی شخصی زبان برای فارسی‌زبان‌هایی که در شرکت‌های IT آلمان کار می‌کنند.

یک وب‌اپ قابل نصب (PWA) است: روی آیفون از Safari به صفحهٔ اصلی اضافه می‌شود، مثل یک اپ معمولی باز می‌شود و **بدون اینترنت** کار می‌کند. کل پروژه بدون Mac، روی Linux، ساخته می‌شود.

## ویژگی‌ها

- ۲۰۶ لغت و عبارت دست‌چین‌شده در ۱۴ حوزهٔ کاری IT: آلمانی، انگلیسی، فارسی، توضیح فارسی، مثال واقعی از محیط کار، گرامر، سطح CEFR و واژه‌های مرتبط
- **حوزهٔ کاری من:** در تنظیمات حوزه‌هایتان را انتخاب کنید (مثلاً دواپس و کلاد) تا لغت‌های همان حوزه زودتر بیایند
- **۴۸ جملهٔ کامل محیط کار** در ۸ موقعیت (Daily، سؤال پرسیدن، گزارش باگ، Code Review، جلسه، ایمیل، دیپلوی، زندگی روزمرهٔ دفتر)، با ترجمه، کاربرد، کلمه‌های مهم، گرامر به فارسی ساده و تلفظ
- **شبیه‌ساز مکالمه:** ۱۰ موقعیت واقعی (Daily، Code Review، گزارش مشکل، گفت‌وگو با مدیر تیم و …). جواب را انتخاب می‌کنی یا خودت می‌نویسی، و توضیح فارسی و جواب بهتر را می‌بینی. جملهٔ نوشته‌شده آفلاین کلمه‌به‌کلمه بررسی می‌شود (املا، حرف بزرگ، کلمهٔ جاافتاده)
- **جلسهٔ روزانه:** مرور ← لغت جدید ← جمله‌ها ← مکالمه ← آزمون کوتاه ← خلاصه. وسط کار می‌شود اپ را بست و بعداً ادامه داد
- **آزمون:** چندگزینه‌ای، تایپ لغت آلمانی و انتخاب جملهٔ درست. لغت‌های سخت بیشتر پرسیده می‌شوند و جواب غلط کارت را برای مرور زودتر برمی‌گرداند
- **✨ لغت تازه با هوش مصنوعی (Gemini):** برای هر حوزه لغت تازه می‌سازد؛ اول در صف تأیید، بعد در کارت‌ها. راه‌اندازی: [`docs/SETUP-AI.md`](docs/SETUP-AI.md)
- **🤖 گفتگوی آزاد با هوش مصنوعی:** ۸ موقعیت کاری (جلسهٔ روزانه، گزارش باگ، بازبینی کد، پرسش و پاسخ بعد از ارائه، پشتیبانی تلفنی …). هر جملهٔ تو با توضیح فارسی، فهرست اشتباه‌ها و جملهٔ طبیعی‌تر تصحیح می‌شود
- **☁️ همگام‌سازی ابری:** آیفون و لپ‌تاپ با هم یکی می‌شوند و با گم شدن گوشی چیزی از دست نمی‌رود (Cloudflare KV، راهنما در همان فایل)
- فلش‌کارت دوطرفه با انیمیشن و چهار دکمهٔ Again / Hard / Good / Easy
- الگوریتم تکرار فاصله‌دار **SM-2** با وضعیت‌های New / Learning / Review / Known / Difficult
- لغت‌های جدید بر اساس لغت‌هایی که قبلاً یاد گرفته‌اید انتخاب می‌شوند
- داشبورد با آمار واقعی: هدف روزانه، streak، فعالیت هفتگی، پیشرفت هر دسته
- تلفظ آلمانی و انگلیسی با صداهای خود گوشی، با سرعت قابل تنظیم
- ذخیره در IndexedDB روی خود دستگاه، با پشتیبان‌گیری و بازیابی از فایل JSON
- حالت روشن و تاریک، فارسی راست‌به‌چپ و آلمانی/انگلیسی چپ‌به‌راست

## اجرا روی Arch Linux

هیچ پکیجی لازم نیست. فقط `python` (برای سرور محلی) و `nodejs` (برای تست‌ها):

```bash
sudo pacman -S --needed git nodejs python
git clone https://github.com/<USERNAME>/it-sprachcoach.git
cd it-sprachcoach
npm start          # → http://localhost:8080
npm test           # 123 Unit-Tests
```

## انتشار روی GitHub Pages (رایگان)

1. ریپو را روی GitHub بسازید و کد را push کنید (پایین‌تر توضیح داده شده).
2. در GitHub: **Settings › Pages › Build and deployment › Source = GitHub Actions**
3. بعد از هر push به `main`، تست‌ها اجرا می‌شوند و اگر سبز بودند اپ روی این آدرس منتشر می‌شود:
   `https://<USERNAME>.github.io/it-sprachcoach/`

## نصب روی آیفون

1. آدرس بالا را در **Safari** باز کنید (نه Chrome).
2. دکمهٔ Share (مربع با فلش) › **Add to Home Screen**
3. از این به بعد اپ را از صفحهٔ اصلی باز کنید. بعد از اولین بار، بدون اینترنت هم کار می‌کند.

> ⚠️ بدون همگام‌سازی ابری، پیشرفت فقط روی همان دستگاه است. یا همگام‌سازی را فعال کنید (docs/SETUP-AI.md) یا هر چند وقت یک بار از **تنظیمات › دانلود فایل پشتیبان** استفاده کنید.

> 💡 برای صدای آلمانی بهتر: iPhone Settings › Accessibility › Spoken Content › Voices › German › یک صدای *Enhanced* دانلود کنید.

## آپلود روی GitHub از Arch

```bash
sudo pacman -S github-cli
gh auth login
cd it-sprachcoach
gh repo create it-sprachcoach --public --source=. --push
./scripts/create-github-issues.sh     # همهٔ تیکت‌ها را به GitHub Issues تبدیل می‌کند
```

## تیکت‌ها و نقشهٔ راه

همهٔ کارها به شکل تیکت در [`docs/ROADMAP.md`](docs/ROADMAP.md) و [`docs/tickets/`](docs/tickets/) آمده‌اند:

| فاز | موضوع | وضعیت |
|---|---|---|
| 1 | MVP: فلش‌کارت، SM-2، ذخیره‌سازی، داشبورد، تلفظ، آفلاین، حوزه‌های کاری IT | ✅ T-01 تا T-12، T-23 |
| 2 | جمله‌ها، مسیر یادگیری مرتبط، جلسهٔ روزانه، آزمون | ✅ T-13 تا T-16 |
| 3 | شبیه‌ساز مکالمه، تصحیح جملهٔ نوشته‌شده | ✅ T-17، T-18 |
| 4 | Gemini (لغت تازه، گفتگوی آزاد با تصحیح)، همگام‌سازی ابری | ✅ T-19، T-20، T-21، T-22 |

## Architecture

Zero dependencies, no build step, plain ES modules.

```
index.html, styles.css, sw.js, manifest.webmanifest   PWA shell, offline cache
src/
  srs.js          SM-2 scheduler (pure functions)
  queue.js        what to study next, related-word graph, new-word ordering
  stats.js        dashboard statistics from real history
  store.js        IndexedDBStore (app) + MemoryStore (tests), backup format
  coach.js        service layer used by the UI (one Coach per deck: words, sentences)
  tts.js          Web Speech API (German / English voices)
  quiz.js         quiz questions, typed-answer checking, recording results
  session.js      daily session plan (computed from stored data)
  conversation.js conversation simulator: scoring, today's dialogue, saving results
  correction.js   offline correction of written sentences (typos, case, missing/extra words)
  ai.js           AI words: worker calls, review queue (approve / edit / reject)
  sync.js         merging two devices' data (used by app and worker)
  cloud.js        cloud sync client
  data/schema.js  vocabulary model, categories, validation (also for future AI words)
  data/vocab.js   curated core vocabulary
  data/vocab-fields.js  field vocabulary: cloud, networking, security, databases, web, agile, support
  data/sentences.js     workplace sentences by situation, linked to vocabulary via wordIds
  data/dialogues.js     10 workplace dialogues (best / ok / wrong replies + Persian feedback)
  views/          home, session, flashcards, sentences, conversations, quiz, ai, progress, settings
                  (study.js = shared flip-card screen, render.js = pure HTML helpers)
worker/           Cloudflare Worker: private proxy to Gemini (key stays a Cloudflare secret)
tests/            node:test – SRS, persistence, vocabulary, sentences, conversations, correction, quiz, session, AI + worker, sync (two devices), RTL, offline cache
docs/             roadmap and tickets
```

**Adding words:** append an object to `src/data/vocab.js` or `src/data/vocab-fields.js` with the same fields. `npm test` checks that every field is filled and that `related` ids exist. AI-generated words (Phase 4) will use the same shape with `source: 'ai'`.

**After changing files:** increase `CACHE_VERSION` in `sw.js`, so installed phones load the new version.

## License

MIT
