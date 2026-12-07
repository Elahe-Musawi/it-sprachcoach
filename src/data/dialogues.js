// Workplace conversation simulator (T-17).
// Each dialogue: a colleague says something, the user picks a reply.
// Every turn has three replies:
//   best  – natural and professional
//   ok    – understandable, but too short / too informal / unclear
//   wrong – wrong grammar, wrong meaning or impolite
// After each choice the user sees a Persian explanation and, if needed, the
// better reply. Names are fictional.

const t = (speaker, de, fa, best, ok, wrong) => ({ speaker, de, fa, options: [
  { quality: 'best', de: best[0], fa: best[1], feedbackFa: best[2] },
  { quality: 'ok', de: ok[0], fa: ok[1], feedbackFa: ok[2] },
  { quality: 'wrong', de: wrong[0], fa: wrong[1], feedbackFa: wrong[2] },
] });

export const DIALOGUES = [
  {
    id: 'd-morning', icon: '☀️', level: 'A2',
    titleFa: 'سلام و احوال‌پرسی صبح در دفتر', titleDe: 'Begrüßung im Büro',
    contextFa: 'صبح به دفتر رسیده‌ای و همکارت لنا را در آشپزخانه می‌بینی.',
    wordIds: ['kollege', 'daily'],
    turns: [
      t('Lena', 'Guten Morgen! Na, wie geht\'s?', 'صبح بخیر! خب، چطوری؟',
        ['Morgen! Gut, danke – und dir?', 'صبح بخیر! خوبم، ممنون – تو چطوری؟', 'طبیعی و دوستانه. «Morgen!» شکل کوتاه و رایج «Guten Morgen» بین همکاران است و پرسیدن «und dir?» مؤدبانه است.'],
        ['Guten Morgen. Mir geht es gut.', 'صبح بخیر. حالم خوب است.', 'درست است ولی کمی خشک. معمولاً حال طرف مقابل را هم می‌پرسند: «… und dir?»'],
        ['Guten Abend! Gut.', 'عصر بخیر! خوب.', '«Guten Abend» برای عصر و شب است، نه صبح.']),
      t('Lena', 'Warst du am Wochenende unterwegs?', 'آخر هفته جایی رفتی؟',
        ['Ja, ich war in Hamburg. Es war super!', 'آره، هامبورگ بودم. عالی بود!', 'جواب کامل با گذشتهٔ «war». صحبت کوتاه و مثبت دربارهٔ آخر هفته در آلمان خیلی رایج است.'],
        ['Ja.', 'آره.', 'درست است ولی خیلی کوتاه؛ ممکن است سرد به نظر برسد. یک جملهٔ کوتاه اضافه کن.'],
        ['Ja, ich bin in Hamburg gewesen gehen.', 'آره، هامبورگ رفته بودم رفتن.', 'گرامر غلط است: دو فعل اضافه. درست: «Ich war in Hamburg.» یا «Ich bin in Hamburg gewesen.»']),
      t('Lena', 'Kommst du nachher mit zum Kaffee?', 'بعداً با ما برای قهوه می‌آیی؟',
        ['Gern! Ich habe um zehn das Daily, danach komme ich.', 'با کمال میل! ساعت ده دیلی دارم، بعدش می‌آیم.', 'عالی: دعوت را قبول کردی و زمانش را هم مشخص کردی.'],
        ['Vielleicht.', 'شاید.', 'اشکالی ندارد، ولی بهتر است زمان یا دلیل را بگویی: «Gern, aber erst nach dem Daily.»'],
        ['Nein, ich trinke nicht mit dir.', 'نه، با تو نمی‌نوشم.', 'خیلی بی‌ادبانه به نظر می‌رسد. اگر وقت نداری: «Heute leider nicht, ich habe viel zu tun.»']),
    ],
  },
  {
    id: 'd-daily', icon: '🧍', level: 'A2',
    titleFa: 'جلسهٔ دیلی', titleDe: 'Daily Stand-up',
    contextFa: 'جلسهٔ دیلی شروع شده و نوبت توست. نکته: هنوز به محیط تست دسترسی نداری.',
    wordIds: ['daily', 'gestern-gearbeitet', 'heute-kuemmere', 'blockiert', 'zugriff', 'testumgebung', 'unit-test', 'pull-request'],
    turns: [
      t('Jonas (Scrum Master)', 'Guten Morgen zusammen! Was hast du gestern gemacht?', 'صبح بخیر همگی! دیروز چه کار کردی؟',
        ['Gestern habe ich am Login-Formular gearbeitet und die Validierung eingebaut.', 'دیروز روی فرم ورود کار کردم و اعتبارسنجی را اضافه کردم.', 'دقیق و کوتاه؛ دقیقاً همان چیزی که در دیلی لازم است.'],
        ['Ich habe viel gearbeitet.', 'خیلی کار کردم.', 'خیلی کلی است. بگو روی چه چیزی کار کردی.'],
        ['Gestern ich arbeite an dem Formular.', 'دیروز من روی فرم کار می‌کنم.', 'دو اشتباه: بعد از «Gestern» فعل باید جایگاه دوم باشد، و برای گذشته Perfekt لازم است: «Gestern habe ich an dem Formular gearbeitet.»']),
      t('Jonas (Scrum Master)', 'Und was steht heute an?', 'امروز چه کاری در برنامه است؟',
        ['Heute schreibe ich die Unit-Tests dafür und erstelle danach einen Pull Request.', 'امروز تست‌های واحدش را می‌نویسم و بعد یک پول ریکوئست می‌سازم.', 'برنامهٔ روشن و قدم‌به‌قدم. «Was steht an?» یعنی «چه کاری در برنامه است؟»'],
        ['Weiß ich noch nicht.', 'هنوز نمی‌دانم.', 'در دیلی بهتر است یک برنامه بگویی. اگر مطمئن نیستی: «Das kläre ich nach dem Daily.»'],
        ['Heute ich mache Tests schreiben.', 'امروز من تست نوشتن انجام می‌دهم.', 'دو فعل پشت هم و ترتیب غلط. درست: «Heute schreibe ich Tests.»']),
      t('Jonas (Scrum Master)', 'Gibt es irgendwelche Blocker?', 'مانعی وجود دارد؟',
        ['Ja, ich habe noch keinen Zugriff auf die Testumgebung. Kann mir jemand helfen?', 'بله، هنوز به محیط تست دسترسی ندارم. کسی می‌تواند کمکم کند؟', 'عالی: مانع را واضح گفتی و کمک خواستی. گفتن مانع در دیلی خیلی مهم است.'],
        ['Nein, alles gut.', 'نه، همه‌چیز خوب است.', 'تو هنوز دسترسی نداری! پنهان کردن مانع کار را عقب می‌اندازد. همین‌جا بگو.'],
        ['Ich bin blockiert, weil ich habe keinen Zugriff.', 'گیر کرده‌ام، چون من دارم دسترسی ندارم.', 'بعد از «weil» فعل به آخر جمله می‌رود: «… weil ich keinen Zugriff habe.»']),
    ],
  },
  {
    id: 'd-yesterday', icon: '🔎', level: 'B1',
    titleFa: 'توضیح کار دیروز', titleDe: 'Was hast du gestern gemacht?',
    contextFa: 'سارا (برنامه‌نویس ارشد) می‌پرسد کار دیروزت روی باگ سبد خرید به کجا رسید. خطا را پیدا کرده‌ای ولی هنوز تستی ننوشته‌ای.',
    wordIds: ['bug', 'fehler', 'auftreten', 'beheben', 'sich-anschauen', 'branch'],
    turns: [
      t('Sara', 'Hast du den Bug im Warenkorb gestern noch gefunden?', 'دیروز بالاخره باگ سبد خرید را پیدا کردی؟',
        ['Ja, zum Teil. Der Fehler tritt nur auf, wenn der Warenkorb leer ist.', 'آره، تا حدی. خطا فقط وقتی رخ می‌دهد که سبد خرید خالی باشد.', 'دقیق: شرایط بروز خطا را گفتی. «zum Teil» یعنی «تا حدی».'],
        ['Ja, ein bisschen.', 'آره، یک کم.', 'مبهم است. بگو دقیقاً چه چیزی پیدا کردی.'],
        ['Ja, der Bug ist gefunden worden von mir gestern.', 'آره، باگ دیروز توسط من پیدا شده شد.', 'ساختار مجهول اینجا خیلی غیرطبیعی است. ساده بگو: «Ja, ich habe ihn gestern gefunden.»']),
      t('Sara', 'Konntest du ihn schon beheben?', 'توانستی رفعش کنی؟',
        ['Noch nicht ganz. Ich habe einen Fix, aber mir fehlen noch die Tests.', 'هنوز کامل نه. یک راه‌حل دارم، ولی تست‌هایش مانده.', 'صادقانه و دقیق وضعیت را گفتی. «mir fehlen …» یعنی «… را ندارم / مانده».'],
        ['Fast.', 'تقریباً.', 'درست ولی خیلی کوتاه؛ بگو چه چیزی مانده.'],
        ['Ja, alles ist fertig.', 'آره، همه‌چیز تمام است.', 'درست نیست، چون هنوز تست ننوشته‌ای. گفتن «fertig» وقتی کار تمام نشده، بعداً سوءتفاهم می‌سازد.']),
      t('Sara', 'Okay. Soll ich mir den Fix mal anschauen?', 'باشه. می‌خواهی یک نگاهی به راه‌حلت بیندازم؟',
        ['Ja, gern! Ich schicke dir gleich den Link zum Branch.', 'آره، خیلی ممنون! همین الان لینک برنچ را برایت می‌فرستم.', 'پیشنهاد کمک را با خوشحالی قبول کردی و قدم بعدی را مشخص کردی.'],
        ['Wenn du willst.', 'اگر خودت می‌خواهی.', 'ممکن است بی‌علاقه به نظر برسد. بهتر: «Ja, gern!»'],
        ['Nein, ich brauche keine Hilfe von dir.', 'نه، به کمک تو نیازی ندارم.', 'خیلی تند است. حتی اگر کمک نمی‌خواهی: «Danke, ich versuche es erst mal selbst.»']),
    ],
  },
  {
    id: 'd-today', icon: '📋', level: 'B1',
    titleFa: 'کارهای امروز با مدیر تیم', titleDe: 'Aufgaben für heute',
    contextFa: 'مارکوس (مدیر تیم) می‌خواهد امروز روی یک باگ فوری کار کنی، ولی تو الان روی تیکت ۱۴۲ هستی.',
    wordIds: ['dringend', 'ticket', 'prioritaet', 'aufwand', 'schaetzen', 'sich-melden'],
    turns: [
      t('Markus (Teamleiter)', 'Hast du heute Kapazität für einen dringenden Bug?', 'امروز برای یک باگ فوری وقت داری؟',
        ['Grundsätzlich ja. Ich arbeite gerade an Ticket 142 – soll ich das pausieren?', 'اصولاً آره. الان روی تیکت ۱۴۲ کار می‌کنم؛ آن را متوقف کنم؟', 'حرفه‌ای: آمادگی نشان دادی و دربارهٔ اولویت پرسیدی. «Kapazität» اینجا یعنی «وقت آزاد برای کار».'],
        ['Ja.', 'آره.', 'قبول کردی، ولی مدیر نمی‌داند الان روی چه کاری هستی. اولویت را روشن کن.'],
        ['Nein, ich habe keine Lust.', 'نه، حوصله ندارم.', '«keine Lust» یعنی «حوصله‌اش را ندارم» و در محیط کار خیلی بد است!']),
      t('Markus (Teamleiter)', 'Ja, der Bug hat Vorrang. Wie lange brauchst du ungefähr?', 'آره، باگ اولویت دارد. حدوداً چقدر وقت لازم داری؟',
        ['Schwer zu sagen. Ich schaue ihn mir an und gebe dir in einer Stunde eine Einschätzung.', 'سخت است بگویم. نگاهش می‌کنم و تا یک ساعت دیگر یک تخمین به تو می‌دهم.', 'عالی: بدون قول نسنجیده، زمان مشخصی برای تخمین دادی. «die Einschätzung» = تخمین، ارزیابی.'],
        ['Vielleicht zwei Stunden.', 'شاید دو ساعت.', 'اشکالی ندارد، ولی قول دادن بدون دیدن باگ ریسکی است.'],
        ['Ich weiß nicht. Das ist nicht mein Problem.', 'نمی‌دانم. این مشکل من نیست.', 'غیرحرفه‌ای است. به‌جایش: «Das kann ich noch nicht sagen, ich schaue ihn mir zuerst an.»']),
      t('Markus (Teamleiter)', 'Super, danke. Melde dich, falls du Hilfe brauchst.', 'عالی، ممنون. اگر کمک لازم داشتی خبر بده.',
        ['Mache ich. Ich gebe dir Bescheid, sobald ich mehr weiß.', 'حتماً. به محض اینکه بیشتر بدانم خبرت می‌کنم.', '«Bescheid geben» یعنی «خبر دادن». پایان حرفه‌ای گفت‌وگو.'],
        ['Okay.', 'باشه.', 'کافی است ولی کمی سرد. «Mache ich, danke!» بهتر است.'],
        ['Ich melde dir.', 'من به تو خبر می‌کنم.', 'این فعل بازتابی است: «Ich melde mich (bei dir).»']),
    ],
  },
  {
    id: 'd-help', icon: '🙋', level: 'B1',
    titleFa: 'کمک خواستن از همکار', titleDe: 'Einen Kollegen um Hilfe bitten',
    contextFa: 'پایپ‌لاین تو شکست خورده و نمی‌فهمی چرا. همکارت تیم از کنارت رد می‌شود.',
    wordIds: ['kurz-zeit', 'pipeline', 'build', 'fehlschlagen', 'integrationstest', 'lokal', 'laufen'],
    turns: [
      t('Tim', 'Hey, alles klar bei dir? Du siehst gestresst aus.', 'سلام، همه‌چیز روبه‌راهه؟ به نظر استرسی می‌آیی.',
        ['Ehrlich gesagt nicht ganz. Hast du kurz Zeit? Ich komme bei der Pipeline nicht weiter.', 'راستش نه کاملاً. یک لحظه وقت داری؟ در پایپ‌لاین گیر کرده‌ام.', 'صادقانه و مؤدبانه کمک خواستی. «Ehrlich gesagt» یعنی «راستش».'],
        ['Pipeline kaputt. Hilfe!', 'پایپ‌لاین خراب. کمک!', 'منظور را می‌رساند ولی خیلی محاوره‌ای و ناقص است. یک جملهٔ کامل بگو.'],
        ['Du musst mir jetzt helfen.', 'تو باید الان به من کمک کنی.', '«musst» دستوری و بی‌ادبانه است. مؤدبانه: «Könntest du mir kurz helfen?»']),
      t('Tim', 'Klar. Was genau ist das Problem?', 'حتماً. دقیقاً مشکل چیست؟',
        ['Der Build schlägt bei den Integrationstests fehl, aber lokal laufen alle Tests durch.', 'بیلد در تست‌های یکپارچگی ناموفق است، ولی روی سیستم خودم همهٔ تست‌ها موفق‌اند.', 'عالی: مشکل و تفاوت لوکال با سرور را دقیق توضیح دادی.'],
        ['Es funktioniert nicht.', 'کار نمی‌کند.', 'خیلی کلی است. بگو چه چیزی، کجا و با چه خطایی.'],
        ['Der Build ist fehlgeschlagt.', 'بیلد ناموفق شد.', 'شکل Perfekt غلط است. درست: «Der Build ist fehlgeschlagen.»']),
      t('Tim', 'Schick mir mal den Link zur Pipeline, ich schaue es mir an.', 'لینک پایپ‌لاین را برایم بفرست، نگاهش می‌کنم.',
        ['Danke dir! Ich schicke ihn dir sofort im Chat.', 'ممنونم! همین الان در چت برایت می‌فرستم.', 'تشکر کردی و فوراً اقدام کردی.'],
        ['Okay, mache ich.', 'باشه، انجام می‌دهم.', 'درست است؛ تشکر هم بکنی بهتر است.'],
        ['Ich schicke dich den Link.', 'لینک را تو را می‌فرستم.', '«schicken» برای گیرنده حالت Dativ می‌خواهد: «Ich schicke dir den Link.»']),
    ],
  },
  {
    id: 'd-pr', icon: '🔀', level: 'B1',
    titleFa: 'صحبت دربارهٔ پول ریکوئست', titleDe: 'Über einen Pull Request sprechen',
    contextFa: 'قابلیت ورود را تمام کرده‌ای و می‌خواهی سارا پول ریکوئستت را بازبینی کند. در بخش مدیریت خطا کاملاً مطمئن نیستی.',
    wordIds: ['pull-request', 'erstellen', 'feature', 'code-review', 'fehler'],
    turns: [
      t('Sara', 'Hi! Du wolltest mit mir über deinen Pull Request sprechen?', 'سلام! می‌خواستی دربارهٔ پول ریکوئستت با من صحبت کنی؟',
        ['Genau. Das Login-Feature ist fertig und ich habe einen Pull Request erstellt. Könntest du ihn reviewen?', 'دقیقاً. قابلیت ورود آماده است و یک پول ریکوئست ساختم. می‌توانی بازبینی‌اش کنی؟', 'واضح و مؤدبانه. «Könntest du …?» برای درخواست از همکار عالی است.'],
        ['Ja. Mach Review bitte.', 'آره. بازبینی کن لطفاً.', 'منظور روشن است ولی جمله ناقص است: «Könntest du ihn reviewen?»'],
        ['Ja, du musst meinen Code heute noch prüfen.', 'آره، تو باید همین امروز کد من را بررسی کنی.', 'دستوری است. برای درخواست از همکار از «Könntest du …?» استفاده کن.']),
      t('Sara', 'Klar. Gibt es etwas, worauf ich besonders achten soll?', 'حتماً. چیزی هست که باید بیشتر به آن دقت کنم؟',
        ['Ja, bei der Fehlerbehandlung bin ich mir nicht ganz sicher. Schau da bitte genauer hin.', 'آره، در مدیریت خطا کاملاً مطمئن نیستم. لطفاً آنجا را دقیق‌تر ببین.', 'عالی: نقطهٔ ضعف را خودت گفتی. این در آلمان نشانهٔ حرفه‌ای بودن است، نه ضعف.'],
        ['Nein, alles ist perfekt.', 'نه، همه‌چیز عالی است.', 'تو در مدیریت خطا مطمئن نیستی؛ گفتنش به بازبینی بهتر کمک می‌کند.'],
        ['Auf nichts. Du musst nur auf Merge klicken.', 'به هیچ چیز. فقط باید روی Merge بزنی.', 'بازبینی کد را بی‌اهمیت جلوه می‌دهد و مناسب نیست.']),
      t('Sara', 'Okay, ich schaue es mir heute Nachmittag an.', 'باشه، امروز بعدازظهر نگاهش می‌کنم.',
        ['Super, danke dir! Sag Bescheid, wenn etwas unklar ist.', 'عالی، ممنون! اگر چیزی نامشخص بود خبرم کن.', 'تشکر و باز گذاشتن راه برای سؤال؛ پایان خوب.'],
        ['Okay.', 'باشه.', 'کافی است، ولی تشکر کردن بهتر است.'],
        ['Warum erst heute Nachmittag? Jetzt!', 'چرا تازه بعدازظهر؟ الان!', 'بی‌ادبانه است؛ به زمان همکار احترام بگذار.']),
    ],
  },
  {
    id: 'd-review', icon: '🔍', level: 'B2',
    titleFa: 'گرفتن بازخورد در بازبینی کد', titleDe: 'Feedback im Code Review',
    contextFa: 'سارا کد تو را بازبینی کرده و چند نکته دارد.',
    wordIds: ['code-review', 'anmerkung', 'funktion', 'anpassen', 'test', 'pushen', 'aenderung'],
    turns: [
      t('Sara', 'Ich habe mir deinen Code angeschaut. Insgesamt gut, aber ich habe ein paar Anmerkungen.', 'کدت را دیدم. در کل خوب است، ولی چند نکته دارم.',
        ['Danke für das Review! Was ist dir aufgefallen?', 'ممنون بابت بازبینی! به چه چیزی برخوردی؟', '«Was ist dir aufgefallen?» یعنی «چه چیزی به چشمت آمد؟»؛ نشان می‌دهد پذیرای نقد هستی.'],
        ['Okay, sag.', 'باشه، بگو.', 'کمی سرد است؛ اول تشکر کن.'],
        ['Mein Code ist richtig.', 'کد من درست است.', 'دفاعی و بسته است. اول نظر همکار را بشنو.']),
      t('Sara', 'Die Funktion ist ziemlich lang. Man könnte sie in zwei kleinere Funktionen aufteilen.', 'این تابع خیلی طولانی است. می‌شود آن را به دو تابع کوچک‌تر تقسیم کرد.',
        ['Guter Punkt, das passe ich an. Meinst du, die Validierung sollte eine eigene Funktion bekommen?', 'نکتهٔ خوبی است، اصلاحش می‌کنم. به نظرت اعتبارسنجی باید یک تابع جدا داشته باشد؟', 'نقد را پذیرفتی و یک سؤال دقیق پرسیدی.'],
        ['Okay, mache ich.', 'باشه، انجام می‌دهم.', 'خوب است؛ پرسیدن جزئیات بهتر نشان می‌دهد که منظور را فهمیده‌ای.'],
        ['Nein, das ist zu viel Arbeit.', 'نه، کارش زیاد است.', 'رد کردن نقد بدون دلیل فنی حرفه‌ای نیست. اگر مخالفی، دلیل بیاور: «Ich sehe das etwas anders, weil …»']),
      t('Sara', 'Ja, genau. Und bitte noch einen Test für den Fehlerfall.', 'دقیقاً. و لطفاً یک تست هم برای حالت خطا بنویس.',
        ['Mache ich. Ich pushe die Änderungen bis heute Abend.', 'انجام می‌دهم. تغییرات را تا امروز عصر پوش می‌کنم.', 'تعهد روشن با زمان مشخص.'],
        ['Muss das sein?', 'لازمه؟', 'ممکن است بی‌حوصله به نظر برسد. تست‌ها بخش مهمی از کیفیت کد هستند.'],
        ['Ich mache den Test morgen vielleicht oder nicht.', 'شاید فردا تست را بنویسم، شاید هم نه.', 'مبهم و بدون تعهد است. یک زمان مشخص بگو.']),
    ],
  },
  {
    id: 'd-problem', icon: '🚨', level: 'B1',
    titleFa: 'گزارش یک مشکل فنی', titleDe: 'Ein technisches Problem melden',
    contextFa: 'سرور تست از صبح در دسترس نیست. در لاگ‌ها یک تایم‌اوت در اتصال پایگاه داده دیده‌ای و حالا به مدیر تیم گزارش می‌دهی.',
    wordIds: ['server', 'erreichbar', 'log', 'timeout', 'verbindung', 'anlegen', 'ticket', 'prioritaet'],
    turns: [
      t('Markus (Teamleiter)', 'Hi, du hast mir geschrieben, dass es ein Problem gibt?', 'سلام، نوشتی که مشکلی پیش آمده؟',
        ['Ja, der Testserver ist seit heute Morgen nicht erreichbar.', 'بله، سرور تست از امروز صبح در دسترس نیست.', 'کوتاه و دقیق: چه چیزی و از کی.'],
        ['Ja, Server kaputt.', 'آره، سرور خراب.', 'خیلی محاوره‌ای و مبهم است. کدام سرور؟ از کی؟'],
        ['Ja, ich habe vielleicht den Server kaputt gemacht.', 'آره، شاید من سرور را خراب کرده‌ام.', 'وقتی علت را نمی‌دانی، لازم نیست خودت را مقصر بدانی. اول واقعیت‌ها را بگو.']),
      t('Markus (Teamleiter)', 'Hast du schon etwas ausprobiert?', 'چیزی را امتحان کرده‌ای؟',
        ['Ja, ich habe die Logs geprüft. Dort steht ein Timeout bei der Datenbankverbindung.', 'بله، لاگ‌ها را بررسی کردم. آنجا یک تایم‌اوت در اتصال پایگاه داده ثبت شده.', 'عالی: کاری که کردی و چیزی که پیدا کردی را گفتی.'],
        ['Nein, noch nicht.', 'نه، هنوز نه.', 'تو لاگ‌ها را دیده‌ای! این اطلاعات را بگو؛ به حل سریع‌تر کمک می‌کند.'],
        ['Ja, ich habe alles ausprobiert, aber ich sage nicht, was.', 'آره، همه‌چیز را امتحان کردم، ولی نمی‌گویم چه چیزی.', 'اطلاعات مهم را پنهان نکن؛ جزئیات به همه کمک می‌کند.']),
      t('Markus (Teamleiter)', 'Gut. Leg bitte ein Ticket an, ich kümmere mich um die Priorität.', 'خوب. لطفاً یک تیکت ایجاد کن، من به اولویتش رسیدگی می‌کنم.',
        ['Mache ich. Ich hänge die Logs direkt an das Ticket an.', 'انجام می‌دهم. لاگ‌ها را مستقیم به تیکت پیوست می‌کنم.', '«anhängen» یعنی پیوست کردن. با این کار بقیه هم سریع‌تر مشکل را می‌فهمند.'],
        ['Okay.', 'باشه.', 'کافی است؛ گفتن قدم بعدی (پیوست کردن لاگ‌ها) بهتر است.'],
        ['Ich lege kein Ticket. Das ist langweilig.', 'تیکت نمی‌گذارم. حوصله‌سربر است.', 'هم گرامر غلط است («ein Ticket anlegen» جداشدنی است) و هم لحن مناسب نیست.']),
    ],
  },
  {
    id: 'd-requirements', icon: '🧾', level: 'B2',
    titleFa: 'روشن کردن نیازمندی‌های تیکت', titleDe: 'Anforderungen klären',
    contextFa: 'تیکت جدیدی گرفته‌ای و معلوم نیست اگر کاربر رمز وارد نکند چه باید بشود. با آنا (Product Owner) صحبت می‌کنی.',
    wordIds: ['ticket', 'anforderung', 'benutzer', 'passwort', 'fehlermeldung', 'anzeigen', 'akzeptanzkriterien', 'schaetzen', 'product-owner'],
    turns: [
      t('Anna (Product Owner)', 'Du hast eine Frage zu dem neuen Ticket?', 'دربارهٔ تیکت جدید سؤال داری؟',
        ['Ja, genau. Mir ist nicht ganz klar, was passieren soll, wenn der Benutzer kein Passwort eingibt.', 'بله دقیقاً. برایم کاملاً روشن نیست که اگر کاربر رمز وارد نکند چه باید بشود.', 'سؤال دقیق دربارهٔ یک حالت خاص؛ همان چیزی که Product Owner لازم دارد.'],
        ['Ja, ich verstehe das Ticket nicht.', 'آره، تیکت را نمی‌فهمم.', 'صادقانه است ولی خیلی کلی. بگو کدام بخش نامشخص است.'],
        ['Das Ticket ist schlecht geschrieben.', 'تیکت بد نوشته شده.', 'انتقاد مستقیم بدون پیشنهاد، رابطه را خراب می‌کند. به‌جایش سؤال بپرس.']),
      t('Anna (Product Owner)', 'Dann soll eine Fehlermeldung unter dem Feld angezeigt werden.', 'در آن صورت باید یک پیغام خطا زیر فیلد نمایش داده شود.',
        ['Alles klar. Soll ich das als Akzeptanzkriterium ins Ticket schreiben?', 'روشن شد. این را به‌عنوان معیار پذیرش در تیکت بنویسم؟', 'عالی: می‌خواهی نتیجهٔ گفت‌وگو مستند شود تا بعداً سوءتفاهم پیش نیاید.'],
        ['Okay, verstanden.', 'باشه، فهمیدم.', 'خوب است؛ ولی نوشتن تصمیم در تیکت جلوی سوءتفاهم بعدی را می‌گیرد.'],
        ['Und wo soll die Fehlermeldung angezeigt werden?', 'و پیغام خطا کجا نمایش داده شود؟', 'آنا همین الان گفت: «unter dem Feld» (زیر فیلد). با دقت گوش کن!']),
      t('Anna (Product Owner)', 'Ja, gern. Bis wann denkst du, dass es fertig ist?', 'آره، حتماً. فکر می‌کنی تا کی آماده می‌شود؟',
        ['Ich schätze, bis Donnerstag – inklusive Tests.', 'تخمین می‌زنم تا پنجشنبه، همراه با تست‌ها.', 'تخمین روشن، همراه با اینکه تست‌ها هم جزو کار است.'],
        ['Bald.', 'به‌زودی.', 'خیلی مبهم است. یک تخمین مشخص بده.'],
        ['Ich schätze, dass es ist fertig am Donnerstag.', 'تخمین می‌زنم که آن است آماده پنجشنبه.', 'بعد از «dass» فعل به آخر می‌رود: «…, dass es am Donnerstag fertig ist.»']),
    ],
  },
  {
    id: 'd-lead', icon: '🤝', level: 'B2',
    titleFa: 'گفت‌وگوی بازخورد با مدیر تیم', titleDe: 'Feedbackgespräch mit dem Teamleiter',
    contextFa: 'جلسهٔ بازخورد ماهانه با مارکوس (مدیر تیم). در جلسه‌ها گاهی همه خیلی تند صحبت می‌کنند و برایت سخت است.',
    wordIds: ['besprechung', 'feedback', 'zusammenfassen', 'ticket', 'ci-cd', 'praktikantin'],
    turns: [
      t('Markus (Teamleiter)', 'Wie fühlst du dich nach dem ersten Monat im Team?', 'بعد از ماه اول در تیم چه احساسی داری؟',
        ['Sehr gut, danke! Ich habe viel gelernt, besonders über Git und Code Reviews.', 'خیلی خوب، ممنون! خیلی چیز یاد گرفتم، مخصوصاً دربارهٔ گیت و بازبینی کد.', 'مثبت و مشخص؛ نشان می‌دهد پیشرفتت را می‌بینی.'],
        ['Gut.', 'خوب.', 'کوتاه است؛ این جلسه فرصتی برای صحبت بیشتر است.'],
        ['Ich fühle mich gut, aber alle sind langsam.', 'حالم خوب است، ولی همه کُندند.', 'انتقاد کلی از همه مناسب نیست و چیزی را بهتر نمی‌کند.']),
      t('Markus (Teamleiter)', 'Gibt es etwas, wo du dir mehr Unterstützung wünschst?', 'جایی هست که دوست داشته باشی بیشتر حمایت شوی؟',
        ['Ja, bei den Meetings. Manchmal sprechen alle sehr schnell. Es würde mir helfen, wenn wir die wichtigsten Punkte im Chat zusammenfassen.', 'بله، در جلسه‌ها. گاهی همه خیلی تند صحبت می‌کنند. کمکم می‌کند اگر نکته‌های مهم را در چت خلاصه کنیم.', 'عالی: مشکل را گفتی و یک پیشنهاد عملی دادی. «Es würde mir helfen, wenn …» خیلی مؤدبانه است.'],
        ['Nein, alles ist okay.', 'نه، همه‌چیز خوب است.', 'گفتی که جلسه‌ها برایت سخت است؛ این بهترین زمان برای گفتنش است.'],
        ['Ja, ihr müsst alle langsamer sprechen.', 'آره، همه‌تان باید آرام‌تر حرف بزنید.', 'دستوری است. پیشنهاد مؤدبانه: «Es würde mir helfen, wenn …»']),
      t('Markus (Teamleiter)', 'Gute Idee, das machen wir. Was sind deine Ziele für den nächsten Monat?', 'ایدهٔ خوبی است، همین کار را می‌کنیم. هدف‌هایت برای ماه بعد چیست؟',
        ['Ich möchte selbstständiger an Tickets arbeiten und mehr über CI/CD lernen.', 'می‌خواهم مستقل‌تر روی تیکت‌ها کار کنم و دربارهٔ CI/CD بیشتر یاد بگیرم.', '«selbstständig» یعنی مستقل. هدف‌های روشن و قابل پیگیری.'],
        ['Mehr arbeiten.', 'بیشتر کار کنم.', 'خیلی کلی است. یک هدف مشخص بگو.'],
        ['Ich möchte mehr Geld.', 'پول بیشتری می‌خواهم.', 'این جلسه دربارهٔ یادگیری و رشد است؛ موضوع حقوق را در جلسهٔ جداگانه و با آمادگی مطرح کن.']),
    ],
  },
];

// almost / free: the user wrote their own reply (T-18)
export const QUALITY_POINTS = { best: 2, ok: 1, almost: 1, free: 1, wrong: 0 };

export function maxScore(d) {
  return d.turns.length * QUALITY_POINTS.best;
}

/** Returns a list of problems (empty = valid). */
export function validateDialogue(d, vocabIds = null) {
  const problems = [];
  const PERSIAN = /[؀-ۿ]/;
  for (const f of ['id', 'titleFa', 'titleDe', 'contextFa', 'level', 'icon']) {
    if (!d[f]) problems.push(`${d.id}: missing ${f}`);
  }
  if (!['A2', 'B1', 'B2', 'C1'].includes(d.level)) problems.push(`${d.id}: bad level`);
  if (!PERSIAN.test(d.titleFa) || !PERSIAN.test(d.contextFa)) problems.push(`${d.id}: title/context not Persian`);
  if (!Array.isArray(d.turns) || d.turns.length < 3) problems.push(`${d.id}: needs at least 3 turns`);
  for (const [i, turn] of (d.turns || []).entries()) {
    if (!turn.speaker || !turn.de || PERSIAN.test(turn.de) || !PERSIAN.test(turn.fa)) problems.push(`${d.id} turn ${i}: bad line`);
    const q = turn.options.map((o) => o.quality).sort().join(',');
    if (q !== 'best,ok,wrong') problems.push(`${d.id} turn ${i}: needs exactly one best, ok and wrong option`);
    for (const o of turn.options) {
      if (!o.de || PERSIAN.test(o.de)) problems.push(`${d.id} turn ${i}: option German missing or contains Persian`);
      if (!PERSIAN.test(o.fa || '') || !PERSIAN.test(o.feedbackFa || '')) problems.push(`${d.id} turn ${i}: option needs Persian translation and feedback`);
    }
  }
  if (!Array.isArray(d.wordIds)) problems.push(`${d.id}: wordIds must be an array`);
  else if (vocabIds) for (const w of d.wordIds) if (!vocabIds.has(w)) problems.push(`${d.id}: unknown word ${w}`);
  return problems;
}
