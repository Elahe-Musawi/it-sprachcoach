// Complete workplace sentences, grouped by situation.
// Fields:
//   de, en, fa          the sentence in three languages
//   contextFa           when / where you use it (Persian)
//   grammarFa           grammar in simple Persian
//   keyWords            [German, Persian] pairs: the important words explained
//   wordIds             vocabulary ids used in the sentence (links to vocab.js;
//                       sentences with already learned words are shown first)

export const SITUATIONS = [
  { id: 'daily', de: 'Daily Stand-up', fa: 'جلسهٔ دیلی', icon: '☀️' },
  { id: 'questions', de: 'Fragen & Hilfe', fa: 'سؤال و کمک گرفتن', icon: '🙋' },
  { id: 'bugs', de: 'Probleme melden', fa: 'گزارش مشکل و باگ', icon: '🐞' },
  { id: 'code-review', de: 'Code Review', fa: 'بازبینی کد', icon: '🔍' },
  { id: 'meetings', de: 'Meetings & Planung', fa: 'جلسه و برنامه‌ریزی', icon: '📅' },
  { id: 'email', de: 'E-Mail & Chat', fa: 'ایمیل و چت', icon: '✉️' },
  { id: 'deployment', de: 'Deployment & Betrieb', fa: 'دیپلوی و عملیات', icon: '🚀' },
  { id: 'smalltalk', de: 'Büroalltag & Small Talk', fa: 'زندگی روزمره در دفتر', icon: '☕' },
];

const s = (id, category, level, de, en, fa, contextFa, grammarFa, keyWords, wordIds) =>
  ({ id, category, level, de, en, fa, contextFa, grammarFa, keyWords, wordIds });

export const SENTENCES = [
  // ───────────── Daily Stand-up ─────────────
  s('s-daily-1', 'daily', 'A2',
    'Gestern habe ich an dem Login-Bug gearbeitet und ihn fast behoben.',
    'Yesterday I worked on the login bug and almost fixed it.',
    'دیروز روی باگ ورود کار کردم و تقریباً رفعش کردم.',
    'گزارش کار دیروز در شروع جلسهٔ دیلی.',
    'زمان گذشتهٔ Perfekt: «habe … gearbeitet» و «(habe) … behoben». وقتی جمله با «Gestern» شروع شود، فعل کمکی «habe» در جایگاه دوم می‌آید.',
    [['an etwas arbeiten', 'روی چیزی کار کردن'], ['fast', 'تقریباً'], ['beheben', 'رفع کردن']],
    ['gestern-gearbeitet', 'bug', 'beheben']),

  s('s-daily-2', 'daily', 'A2',
    'Heute kümmere ich mich um die Unit-Tests für das neue Feature.',
    "Today I'll take care of the unit tests for the new feature.",
    'امروز روی تست‌های واحد قابلیت جدید کار می‌کنم.',
    'گفتن برنامهٔ امروز در جلسهٔ دیلی.',
    '«sich kümmern um» + حالت مفعولی (Akkusativ). چون جمله با «Heute» شروع شده، فعل «kümmere» جایگاه دوم است و فاعل «ich» بعد از آن می‌آید.',
    [['sich kümmern um', 'رسیدگی کردن به'], ['das neue Feature', 'قابلیت جدید']],
    ['heute-kuemmere', 'unit-test', 'feature']),

  s('s-daily-3', 'daily', 'B1',
    'Ich bin gerade blockiert, weil mir noch der Zugriff auf die Datenbank fehlt.',
    "I'm currently blocked because I still don't have access to the database.",
    'الان کارم گیر کرده، چون هنوز به پایگاه داده دسترسی ندارم.',
    'گفتن مانع کار در دیلی؛ مهم است که حتماً بگویی تا کسی کمکت کند.',
    'بعد از «weil» فعل به آخر جمله می‌رود (fehlt). «mir fehlt etwas» یعنی «چیزی ندارم»: کسی که چیزی ندارد در حالت Dativ (mir) می‌آید.',
    [['gerade', 'الان، در حال حاضر'], ['mir fehlt …', '… را ندارم'], ['der Zugriff auf', 'دسترسی به']],
    ['blockiert', 'zugriff', 'datenbank']),

  s('s-daily-4', 'daily', 'A2',
    'Ich bin mit dem Ticket fertig und habe einen Pull Request erstellt.',
    "I'm done with the ticket and have created a pull request.",
    'تیکت را تمام کردم و یک پول ریکوئست ساختم.',
    'اعلام تمام شدن یک کار.',
    '«mit etwas fertig sein» یعنی کاری را تمام کردن؛ بعد از «mit» همیشه Dativ می‌آید: «mit dem Ticket».',
    [['mit etwas fertig sein', 'کاری را تمام کردن'], ['erstellen', 'ساختن']],
    ['fertig', 'ticket', 'pull-request', 'erstellen']),

  s('s-daily-5', 'daily', 'A2',
    'Von meiner Seite gibt es heute nichts Neues.',
    'Nothing new from my side today.',
    'از طرف من امروز چیز جدیدی نیست.',
    'وقتی در دیلی چیز خاصی برای گزارش نداری.',
    '«es gibt» یعنی «وجود دارد». در «nichts Neues» صفت به اسم تبدیل شده و برای همین با حرف بزرگ نوشته می‌شود.',
    [['von meiner Seite', 'از طرف من'], ['nichts Neues', 'چیز جدیدی نه']],
    ['daily']),

  s('s-daily-6', 'daily', 'B1',
    'Ich schätze, dass ich bis morgen Mittag damit fertig bin.',
    "I estimate that I'll be done with it by tomorrow noon.",
    'تخمین می‌زنم تا فردا ظهر کارش را تمام کنم.',
    'وقتی کسی می‌پرسد کارت کی تمام می‌شود.',
    'بعد از «dass» فعل به آخر می‌رود (bin). «damit» یعنی «با آن» (da + mit) و به کاری که درباره‌اش حرف می‌زنیم اشاره دارد.',
    [['schätzen', 'تخمین زدن'], ['bis morgen Mittag', 'تا فردا ظهر'], ['damit', 'با آن']],
    ['schaetzen', 'fertig']),

  // ───────────── Questions & help ─────────────
  s('s-q-1', 'questions', 'B1',
    'Hast du kurz Zeit? Ich komme bei einem Problem nicht weiter.',
    "Do you have a minute? I'm stuck on a problem.",
    'یک لحظه وقت داری؟ در یک مسئله گیر کرده‌ام و جلو نمی‌روم.',
    'شروع مؤدبانهٔ درخواست کمک از همکار.',
    '«weiterkommen» فعل جداشدنی است: «ich komme … nicht weiter». «nicht» قبل از بخش جداشده می‌آید.',
    [['nicht weiterkommen', 'گیر کردن، جلو نرفتن'], ['bei einem Problem', 'در یک مسئله']],
    ['kurz-zeit']),

  s('s-q-2', 'questions', 'B1',
    'Könntest du mir erklären, wie die Pipeline aufgebaut ist?',
    'Could you explain to me how the pipeline is set up?',
    'می‌توانی برایم توضیح بدهی پایپ‌لاین چطور ساخته شده است؟',
    'پرسیدن دربارهٔ ساختار یک سیستم از همکار باتجربه‌تر.',
    '«Könntest du …?» حالت Konjunktiv II است و خیلی مؤدبانه‌تر از «Kannst du …?». بعد از «wie» فعل به آخر جمله می‌رود.',
    [['Könntest du …?', 'ممکن است …؟ (مؤدبانه)'], ['aufgebaut sein', 'ساختار داشتن']],
    ['erklaeren', 'pipeline']),

  s('s-q-3', 'questions', 'A2',
    'Wo finde ich die Dokumentation für die Schnittstelle?',
    'Where can I find the documentation for the API?',
    'مستندات این API را کجا پیدا می‌کنم؟',
    'پیدا کردن اطلاعات قبل از اینکه سؤال فنی بپرسی.',
    'در سؤال با کلمهٔ پرسشی (Wo, Wie, Wann) فعل در جایگاه دوم و فاعل بعد از آن می‌آید: «Wo finde ich …?».',
    [['die Dokumentation', 'مستندات'], ['finden', 'پیدا کردن']],
    ['schnittstelle']),

  s('s-q-4', 'questions', 'B2',
    'Habe ich das richtig verstanden, dass wir das Feature erst im nächsten Sprint umsetzen?',
    'Did I understand correctly that we will only implement the feature in the next sprint?',
    'درست فهمیدم که این قابلیت را تازه در اسپرینت بعدی پیاده‌سازی می‌کنیم؟',
    'مطمئن شدن از برداشت خودت بعد از یک جلسه.',
    'بعد از «dass» فعل به آخر می‌رود و فعل جداشدنی دوباره به هم می‌چسبد: «umsetzen». «erst» اینجا یعنی «تازه، نه زودتر».',
    [['richtig verstehen', 'درست فهمیدن'], ['erst', 'تازه، نه زودتر'], ['umsetzen', 'پیاده‌سازی کردن']],
    ['nicht-verstanden', 'feature', 'sprint', 'umsetzen']),

  s('s-q-5', 'questions', 'B1',
    'Wer ist bei uns für das Deployment zuständig?',
    'Who is responsible for deployment here?',
    'اینجا چه کسی مسئول دیپلوی است؟',
    'پیدا کردن فرد درست برای یک موضوع.',
    '«zuständig für» + Akkusativ. «bei uns» یعنی «در شرکت یا تیم ما».',
    [['bei uns', 'در شرکت/تیم ما'], ['zuständig für', 'مسئولِ']],
    ['zustaendig', 'bereitstellung']),

  s('s-q-6', 'questions', 'A2',
    'Kannst du mir die Zugangsdaten für die Testumgebung schicken?',
    'Can you send me the login details for the test environment?',
    'می‌توانی اطلاعات ورود محیط تست را برایم بفرستی؟',
    'گرفتن دسترسی در روزهای اول کار.',
    '«mir» در حالت Dativ است (به چه کسی؟ به من) و «die Zugangsdaten» در حالت Akkusativ (چه چیزی؟). فعل وجهی «kannst» مصدر «schicken» را به آخر جمله می‌فرستد.',
    [['schicken', 'فرستادن'], ['die Zugangsdaten', 'اطلاعات ورود']],
    ['zugangsdaten', 'testumgebung']),

  // ───────────── Reporting problems ─────────────
  s('s-bug-1', 'bugs', 'B1',
    'Ich habe einen Bug gefunden: Beim Speichern erscheint eine Fehlermeldung.',
    'I found a bug: an error message appears when saving.',
    'یک باگ پیدا کردم: هنگام ذخیره یک پیغام خطا ظاهر می‌شود.',
    'گزارش یک باگ به تیم یا در تیکت.',
    '«beim» + مصدر با حرف بزرگ یعنی «هنگامِ انجام کاری»: «beim Speichern» = هنگام ذخیره کردن.',
    [['beim Speichern', 'هنگام ذخیره کردن'], ['erscheinen', 'ظاهر شدن']],
    ['bug', 'speichern', 'fehlermeldung']),

  s('s-bug-2', 'bugs', 'B2',
    'Der Fehler tritt nur in der Produktionsumgebung auf, lokal funktioniert alles.',
    'The error only occurs in production; locally everything works.',
    'این خطا فقط در محیط عملیاتی رخ می‌دهد؛ روی سیستم خودم همه‌چیز کار می‌کند.',
    'توضیح شرایط یک خطا به همکار.',
    '«auftreten» جداشدنی است: «tritt … auf». بخش «auf» به آخر جمله می‌رود.',
    [['auftreten', 'رخ دادن'], ['lokal', 'روی سیستم خود']],
    ['fehler', 'auftreten', 'produktionsumgebung', 'lokal', 'funktionieren']),

  s('s-bug-3', 'bugs', 'B1',
    'Ich kann den Fehler leider nicht reproduzieren. Kannst du mir die Schritte schicken?',
    "Unfortunately I can't reproduce the error. Can you send me the steps?",
    'متأسفانه نمی‌توانم خطا را بازتولید کنم. می‌توانی مراحلش را برایم بفرستی؟',
    'وقتی کسی خطایی گزارش داده و تو نمی‌توانی آن را ببینی.',
    'فعل وجهی «kann» در جایگاه دوم و مصدر «reproduzieren» در آخر جمله می‌آید.',
    [['leider', 'متأسفانه'], ['die Schritte', 'مراحل، قدم‌ها']],
    ['reproduzieren', 'fehler']),

  s('s-bug-4', 'bugs', 'B1',
    'Seit dem letzten Update stürzt die App beim Start ab.',
    'Since the last update the app crashes on startup.',
    'از آپدیت قبلی، اپ هنگام شروع کرش می‌کند.',
    'گزارش مشکلی که بعد از یک تغییر شروع شده است.',
    '«seit» همیشه Dativ می‌گیرد: «seit dem letzten Update». «abstürzen» جداشدنی است: «stürzt … ab».',
    [['seit', 'از (زمانی که)'], ['beim Start', 'هنگام شروع']],
    ['update', 'abstuerzen']),

  s('s-bug-5', 'bugs', 'B2',
    'In den Logs steht ein Timeout bei der Verbindung zur Datenbank.',
    'The logs show a timeout on the database connection.',
    'در لاگ‌ها یک تایم‌اوت در اتصال به پایگاه داده ثبت شده است.',
    'گزارش چیزی که در لاگ‌ها دیده‌ای.',
    '«In den Logs steht …» یعنی «در لاگ‌ها نوشته شده …». «zur» = «zu der» (Dativ).',
    [['in den Logs steht', 'در لاگ‌ها نوشته شده'], ['zur Datenbank', 'به پایگاه داده']],
    ['log', 'timeout', 'verbindung', 'datenbank']),

  s('s-bug-6', 'bugs', 'B1',
    'Ich lege dafür ein Ticket an und setze die Priorität auf hoch.',
    "I'll create a ticket for it and set the priority to high.",
    'برایش یک تیکت ایجاد می‌کنم و اولویت را روی «بالا» می‌گذارم.',
    'ثبت رسمی یک مشکل.',
    '«anlegen» جداشدنی است: «lege … an». «dafür» یعنی «برای آن» (da + für). زمان حال در آلمانی برای کار نزدیکِ آینده هم به کار می‌رود.',
    [['dafür', 'برای آن'], ['etwas auf hoch setzen', 'چیزی را روی «بالا» تنظیم کردن']],
    ['anlegen', 'ticket', 'prioritaet']),

  // ───────────── Code review ─────────────
  s('s-cr-1', 'code-review', 'B1',
    'Ich habe einen Pull Request erstellt. Könntest du ihn dir bei Gelegenheit anschauen?',
    "I've created a pull request. Could you have a look at it when you get a chance?",
    'یک پول ریکوئست ساختم. هر وقت فرصت کردی می‌توانی نگاهی به آن بیندازی؟',
    'درخواست مؤدبانه و غیرفوری برای بازبینی کد.',
    '«ihn» به «der Pull Request» (مذکر) برمی‌گردد. «sich etwas anschauen» با ضمیر Dativ می‌آید: «du schaust dir … an».',
    [['bei Gelegenheit', 'هر وقت فرصت شد'], ['sich etwas anschauen', 'نگاهی انداختن']],
    ['pull-request', 'erstellen', 'sich-anschauen']),

  s('s-cr-2', 'code-review', 'A2',
    'Danke für dein Feedback! Ich passe das gleich an.',
    "Thanks for your feedback! I'll adjust it right away.",
    'ممنون بابت بازخوردت! همین الان اصلاحش می‌کنم.',
    'جواب دادن به نظر همکار در بازبینی کد.',
    '«anpassen» جداشدنی است: «passe … an». «für» همیشه Akkusativ می‌گیرد: «für dein Feedback».',
    [['gleich', 'همین الان، به‌زودی'], ['anpassen', 'اصلاح کردن']],
    ['feedback', 'anpassen']),

  s('s-cr-3', 'code-review', 'B2',
    'Kleine Anmerkung: Diese Variable könnte einen aussagekräftigeren Namen haben.',
    'Small remark: this variable could have a more meaningful name.',
    'یک نکتهٔ کوچک: این متغیر می‌توانست اسم گویاتری داشته باشد.',
    'نظر دادن مؤدبانه در بازبینی کد همکار.',
    '«könnte» (Konjunktiv II) پیشنهاد را نرم و مؤدبانه می‌کند. «aussagekräftiger» صفت تفضیلی است (گویاتر).',
    [['die Anmerkung', 'نکته، نظر'], ['aussagekräftig', 'گویا، معنادار']],
    ['anmerkung', 'variable', 'code-review']),

  s('s-cr-4', 'code-review', 'B2',
    'Kannst du kurz erklären, warum du dich für diese Lösung entschieden hast?',
    'Can you briefly explain why you decided on this solution?',
    'می‌توانی کوتاه توضیح بدهی چرا این راه‌حل را انتخاب کردی؟',
    'پرسیدن دلیل یک تصمیم فنی، بدون حالت انتقادی.',
    '«sich entscheiden für» + Akkusativ یعنی «تصمیم گرفتن برای». بعد از «warum» فعل به آخر جمله می‌رود: «… entschieden hast».',
    [['die Lösung', 'راه‌حل'], ['sich entscheiden für', 'انتخاب کردن، تصمیم گرفتن']],
    ['erklaeren', 'code-review']),

  s('s-cr-5', 'code-review', 'A2',
    'Von meiner Seite sieht alles gut aus. Du kannst mergen.',
    'Looks good from my side. You can merge.',
    'از نظر من همه‌چیز خوب است. می‌توانی ادغام کنی.',
    'تأیید یک پول ریکوئست.',
    '«aussehen» جداشدنی است: «sieht … aus». فعل وجهی «kannst» مصدر «mergen» را به آخر می‌فرستد.',
    [['gut aussehen', 'خوب به نظر رسیدن']],
    ['mergen', 'code-review']),

  s('s-cr-6', 'code-review', 'B2',
    'Ich habe die Merge-Konflikte aufgelöst und die Tests laufen wieder durch.',
    "I've resolved the merge conflicts and the tests pass again.",
    'کانفلیکت‌های ادغام را حل کردم و تست‌ها دوباره کامل اجرا می‌شوند.',
    'گزارش بعد از حل کردن کانفلیکت‌ها.',
    '«auflösen» در Perfekt: «habe … aufgelöst» (ge بین دو بخش می‌آید). «durchlaufen» جداشدنی است: «laufen … durch».',
    [['durchlaufen', 'کامل و موفق اجرا شدن'], ['wieder', 'دوباره']],
    ['konflikt', 'aufloesen', 'test', 'laufen']),

  // ───────────── Meetings & planning ─────────────
  s('s-m-1', 'meetings', 'B2',
    'Können wir das Meeting auf morgen verschieben? Mir ist etwas dazwischengekommen.',
    'Can we move the meeting to tomorrow? Something came up.',
    'می‌توانیم جلسه را به فردا منتقل کنیم؟ برایم کاری پیش آمده.',
    'جابه‌جا کردن جلسه به خاطر یک کار غیرمنتظره.',
    '«verschieben auf» + Akkusativ. «dazwischenkommen» زمان گذشته را با «sein» می‌سازد: «ist … dazwischengekommen».',
    [['etwas ist dazwischengekommen', 'کاری پیش آمده'], ['verschieben auf', 'منتقل کردن به']],
    ['verschieben', 'besprechung', 'termin']),

  s('s-m-2', 'meetings', 'B1',
    'Kurz zusammengefasst: Wir deployen am Donnerstag, wenn alle Tests grün sind.',
    'To sum up: we deploy on Thursday if all tests are green.',
    'به‌طور خلاصه: پنجشنبه دیپلوی می‌کنیم، اگر همهٔ تست‌ها موفق باشند.',
    'جمع‌بندی در پایان جلسه.',
    'بعد از «wenn» فعل به آخر جمله می‌رود (sind). روزهای هفته با «am» می‌آیند: «am Donnerstag».',
    [['kurz zusammengefasst', 'به‌طور خلاصه'], ['grün sein', 'موفق بودن (تست)']],
    ['zusammenfassen', 'deployen', 'test']),

  s('s-m-3', 'meetings', 'B1',
    'Ich bin mir nicht sicher, ob ich das richtig verstanden habe.',
    "I'm not sure whether I understood that correctly.",
    'مطمئن نیستم که درست فهمیده باشم.',
    'وقتی در جلسه چیزی را کامل نفهمیدی. پرسیدن در آلمان نشانهٔ دقت است، نه ضعف.',
    '«ob» یعنی «آیا» در جملهٔ وابسته، و فعل به آخر می‌رود: «… verstanden habe». «sich sicher sein» با ضمیر Dativ: «ich bin mir sicher».',
    [['sich sicher sein', 'مطمئن بودن'], ['ob', 'آیا، که آیا']],
    ['nicht-verstanden']),

  s('s-m-4', 'meetings', 'B1',
    'Könntest du das bitte noch einmal langsamer erklären? Mein Deutsch ist noch nicht so gut.',
    "Could you please explain that again more slowly? My German isn't that good yet.",
    'می‌شود لطفاً دوباره آرام‌تر توضیح بدهی؟ آلمانی‌ام هنوز آن‌قدر خوب نیست.',
    'گفتنش کاملاً عادی است و همکاران معمولاً با کمال میل آرام‌تر حرف می‌زنند.',
    '«langsamer» صفت تفضیلی از «langsam» است. «noch einmal» یعنی «یک بار دیگر».',
    [['noch einmal', 'یک بار دیگر'], ['langsamer', 'آرام‌تر']],
    ['erklaeren', 'nicht-verstanden']),

  s('s-m-5', 'meetings', 'B1',
    'Wer übernimmt heute das Protokoll?',
    "Who's taking the minutes today?",
    'امروز چه کسی صورت‌جلسه می‌نویسد؟',
    'شروع یک جلسهٔ رسمی.',
    '«übernehmen» جداشدنی نیست: «übernimmt». در سوم‌شخص مفرد «e» به «i» تبدیل می‌شود.',
    [['das Protokoll', 'صورت‌جلسه'], ['übernehmen', 'بر عهده گرفتن']],
    ['besprechung']),

  s('s-m-6', 'meetings', 'B2',
    'Für das Ticket schätze ich den Aufwand auf etwa zwei Tage.',
    'For this ticket I estimate the effort at about two days.',
    'میزان کار این تیکت را حدود دو روز تخمین می‌زنم.',
    'تخمین زمان در جلسهٔ برنامه‌ریزی اسپرینت.',
    '«schätzen auf» + Akkusativ یعنی «تخمین زدن به اندازهٔ …». «etwa» یعنی «حدوداً».',
    [['den Aufwand schätzen', 'میزان کار را تخمین زدن'], ['etwa', 'حدوداً']],
    ['schaetzen', 'aufwand', 'ticket', 'planning']),

  // ───────────── E-mail & chat ─────────────
  s('s-e-1', 'email', 'B1',
    'Hallo Jonas, ich hätte eine kurze Frage zur Konfiguration der Testumgebung.',
    'Hi Jonas, I have a quick question about the configuration of the test environment.',
    'سلام یوناس، یک سؤال کوتاه دربارهٔ پیکربندی محیط تست داشتم.',
    'شروع پیام در چت یا ایمیل به همکار.',
    '«zur» = «zu der». «der Testumgebung» حالت Genitiv است یعنی «ِ محیط تست» (اضافهٔ ملکی).',
    [['eine Frage zu', 'سؤالی دربارهٔ'], ['ich hätte', 'داشتم (مؤدبانه)']],
    ['frage', 'konfiguration', 'testumgebung']),

  s('s-e-2', 'email', 'B1',
    'Ich melde mich, sobald ich mehr weiß.',
    "I'll get back to you as soon as I know more.",
    'به محض اینکه بیشتر بدانم خبرت می‌کنم.',
    'پایان پیام وقتی هنوز جواب کامل نداری.',
    'بعد از «sobald» (به محض اینکه) فعل به آخر می‌رود: «… mehr weiß».',
    [['sobald', 'به محض اینکه'], ['sich melden', 'خبر دادن']],
    ['sich-melden']),

  s('s-e-3', 'email', 'A2',
    'Vielen Dank im Voraus und viele Grüße',
    'Thanks in advance and best regards',
    'پیشاپیش ممنون، با احترام',
    'پایان ایمیل کاری وقتی چیزی خواسته‌ای.',
    'یک عبارت ثابت است. «Viele Grüße» کمی دوستانه‌تر از «Mit freundlichen Grüßen» است و بین همکاران رایج‌تر.',
    [['im Voraus', 'پیشاپیش'], ['Viele Grüße', 'با سلام و احترام (پایان ایمیل)']],
    ['kollege']),

  s('s-e-4', 'email', 'A2',
    'Morgen bin ich im Homeoffice, aber per Teams erreichbar.',
    "Tomorrow I'm working from home, but you can reach me on Teams.",
    'فردا از خانه کار می‌کنم، ولی از طریق Teams در دسترسم.',
    'خبر دادن به تیم دربارهٔ دورکاری.',
    '«per» یعنی «از طریقِ» و برای وسیلهٔ ارتباطی استفاده می‌شود: «per E-Mail», «per Teams».',
    [['per Teams', 'از طریق Teams'], ['erreichbar', 'در دسترس']],
    ['homeoffice', 'erreichbar']),

  s('s-e-5', 'email', 'A2',
    'Sorry für die späte Antwort, ich war den ganzen Tag in Meetings.',
    'Sorry for the late reply, I was in meetings all day.',
    'ببخشید که دیر جواب دادم، تمام روز جلسه داشتم.',
    'عذرخواهی کوتاه در چت برای تأخیر.',
    '«den ganzen Tag» برای مدت زمان در حالت Akkusativ می‌آید. «war» گذشتهٔ ساده (Präteritum) از «sein» است.',
    [['die späte Antwort', 'جواب دیرهنگام'], ['den ganzen Tag', 'تمام روز']],
    ['besprechung']),

  s('s-e-6', 'email', 'B1',
    'Anbei schicke ich dir die Logs von heute Nacht.',
    'Attached I am sending you the logs from last night.',
    'لاگ‌های دیشب را پیوست برایت می‌فرستم.',
    'فرستادن فایل در ایمیل یا چت.',
    'وقتی جمله با «Anbei» شروع شود، فعل «schicke» جایگاه دوم است. «heute Nacht» اینجا یعنی شبِ گذشته (دیشب).',
    [['anbei', 'پیوست، به ضمیمه'], ['heute Nacht', 'دیشب']],
    ['log']),

  // ───────────── Deployment & operations ─────────────
  s('s-dep-1', 'deployment', 'B2',
    'Die Pipeline ist rot, weil ein Integrationstest fehlschlägt.',
    'The pipeline is red because an integration test is failing.',
    'پایپ‌لاین قرمز است، چون یک تست یکپارچگی ناموفق است.',
    'گزارش وضعیت CI به تیم.',
    'بعد از «weil» فعل به آخر می‌رود و فعل جداشدنی به هم می‌چسبد: «fehlschlägt» (نه «schlägt fehl»).',
    [['rot sein', 'ناموفق بودن (پایپ‌لاین)'], ['fehlschlagen', 'ناموفق بودن']],
    ['pipeline', 'integrationstest', 'fehlschlagen']),

  s('s-dep-2', 'deployment', 'B1',
    'Das Release ist für Donnerstagabend geplant, nach Feierabend.',
    'The release is planned for Thursday evening, after working hours.',
    'انتشار برای پنجشنبه شب، بعد از ساعت کاری برنامه‌ریزی شده است.',
    'اعلام زمان انتشار.',
    '«ist geplant» حالت مجهولِ وضعیت (Zustandspassiv) است: «برنامه‌ریزی شده است».',
    [['geplant sein', 'برنامه‌ریزی شده بودن'], ['nach Feierabend', 'بعد از ساعت کاری']],
    ['release', 'feierabend']),

  s('s-dep-3', 'deployment', 'B2',
    'Nach dem Deployment ist die Seite nicht mehr erreichbar – wir machen ein Rollback.',
    "After the deployment the site isn't reachable anymore – we're doing a rollback.",
    'بعد از دیپلوی، سایت دیگر در دسترس نیست؛ رول‌بک می‌کنیم.',
    'واکنش سریع به مشکل بعد از انتشار.',
    '«nach» همیشه Dativ می‌گیرد: «nach dem Deployment». «nicht mehr» یعنی «دیگر نه».',
    [['nicht mehr', 'دیگر نه'], ['ein Rollback machen', 'به نسخهٔ قبل برگشتن']],
    ['deployen', 'erreichbar', 'rollback']),

  s('s-dep-4', 'deployment', 'B2',
    'Der Container startet nicht, weil eine Umgebungsvariable fehlt.',
    "The container doesn't start because an environment variable is missing.",
    'کانتینر اجرا نمی‌شود، چون یک متغیر محیطی وجود ندارد.',
    'توضیح علت یک خطای راه‌اندازی.',
    'بعد از «weil» فعل به آخر می‌رود: «… fehlt». «fehlen» یعنی «کم بودن، وجود نداشتن».',
    [['starten', 'اجرا شدن، راه افتادن'], ['fehlen', 'کم بودن، نبودن']],
    ['container', 'umgebungsvariable']),

  s('s-dep-5', 'deployment', 'C1',
    'Im Monitoring sehe ich, dass die Last seit dem Release deutlich gestiegen ist.',
    'In the monitoring I can see that the load has risen significantly since the release.',
    'در مانیتورینگ می‌بینم که بار از زمان انتشار به‌طور قابل‌توجهی بالا رفته است.',
    'گزارش یک مشاهده در سیستم‌های پایش.',
    '«steigen» زمان گذشته را با «sein» می‌سازد: «ist gestiegen». بعد از «dass» فعل کمکی «ist» در آخر می‌آید.',
    [['deutlich', 'به‌طور واضح، قابل‌توجه'], ['steigen', 'بالا رفتن']],
    ['monitoring', 'last', 'release']),

  s('s-dep-6', 'deployment', 'B1',
    'Bitte noch nicht mergen – ich muss vorher die Migration testen.',
    "Please don't merge yet – I need to test the migration first.",
    'لطفاً هنوز ادغام نکن؛ اول باید مایگریشن را تست کنم.',
    'درخواست کوتاه در چت برای صبر کردن.',
    '«Bitte nicht + مصدر» شکل کوتاه و رایج درخواست در چت است. «vorher» یعنی «قبلش».',
    [['noch nicht', 'هنوز نه'], ['vorher', 'قبلش']],
    ['mergen', 'migration', 'test']),

  // ───────────── Office life & small talk ─────────────
  s('s-st-1', 'smalltalk', 'A2',
    'Guten Morgen! Wie war dein Wochenende?',
    'Good morning! How was your weekend?',
    'صبح بخیر! آخر هفته‌ات چطور بود؟',
    'شروع رایج صحبت با همکار در صبح دوشنبه.',
    '«war» گذشتهٔ ساده از «sein» است. «dein» برای «du» است؛ با کسی که «Sie» صدا می‌زنی بگو «Ihr Wochenende».',
    [['das Wochenende', 'آخر هفته']],
    ['kollege']),

  s('s-st-2', 'smalltalk', 'A2',
    'Ich bin neu im Team und mache hier ein Praktikum.',
    "I'm new to the team and I'm doing an internship here.",
    'من در تیم تازه‌واردم و اینجا کارآموزی می‌کنم.',
    'معرفی خودت در روزهای اول.',
    '«im» = «in dem». «ein Praktikum machen» یعنی «کارآموزی کردن» (با فعل machen).',
    [['neu im Team', 'تازه‌وارد در تیم'], ['ein Praktikum machen', 'کارآموزی کردن']],
    ['praktikantin']),

  s('s-st-3', 'smalltalk', 'A2',
    'Gehst du mit in die Kantine?',
    'Are you coming along to the canteen?',
    'با ما به غذاخوری می‌آیی؟',
    'دعوت همکار به ناهار.',
    '«mitgehen» جداشدنی است: «Gehst du mit?». «in die Kantine» با Akkusativ چون جهت حرکت را نشان می‌دهد.',
    [['mitgehen', 'همراه آمدن'], ['die Kantine', 'غذاخوری شرکت']],
    ['kollege']),

  s('s-st-4', 'smalltalk', 'A2',
    'Ich mache jetzt Feierabend. Bis morgen!',
    "I'm calling it a day. See you tomorrow!",
    'من دیگر کارم را تمام می‌کنم. تا فردا!',
    'خداحافظی آخر روز کاری.',
    '«Feierabend machen» یک عبارت ثابت است یعنی «کار روز را تمام کردن».',
    [['Feierabend machen', 'کار روز را تمام کردن'], ['Bis morgen!', 'تا فردا!']],
    ['feierabend']),

  s('s-st-5', 'smalltalk', 'A2',
    'Danke für deine Hilfe, das hat mir sehr geholfen!',
    'Thanks for your help, that really helped me!',
    'ممنون بابت کمکت، خیلی کمکم کرد!',
    'تشکر از همکاری که کمکت کرده است.',
    '«helfen» همیشه Dativ می‌گیرد: «mir helfen» (نه «mich»).',
    [['die Hilfe', 'کمک'], ['jemandem helfen', 'به کسی کمک کردن']],
    ['kollege']),

  s('s-st-6', 'smalltalk', 'B1',
    'Kein Problem, das kann jedem mal passieren.',
    'No problem, that can happen to anyone.',
    'مشکلی نیست، برای هر کسی ممکن است پیش بیاید.',
    'دلداری دادن به همکاری که اشتباه کرده است.',
    '«passieren» با Dativ می‌آید: «jedem passieren» = برای هر کسی پیش آمدن. «mal» در محاوره لحن را نرم‌تر می‌کند.',
    [['jedem', 'برای هر کسی'], ['passieren', 'اتفاق افتادن']],
    ['fehler', 'kollege']),
];

/** Returns a list of problems (empty = valid). */
export function validateSentence(x, vocabIds = null) {
  const problems = [];
  const PERSIAN = /[؀-ۿ]/;
  for (const f of ['id', 'category', 'level', 'de', 'en', 'fa', 'contextFa', 'grammarFa']) {
    if (typeof x[f] !== 'string' || !x[f].trim()) problems.push(`${x.id}: missing ${f}`);
  }
  if (!SITUATIONS.some((c) => c.id === x.category)) problems.push(`${x.id}: bad situation ${x.category}`);
  if (!['A2', 'B1', 'B2', 'C1'].includes(x.level)) problems.push(`${x.id}: bad level`);
  for (const f of ['fa', 'contextFa', 'grammarFa']) {
    if (x[f] && !PERSIAN.test(x[f])) problems.push(`${x.id}: ${f} is not Persian`);
  }
  if (PERSIAN.test(x.de + x.en)) problems.push(`${x.id}: Persian in de/en`);
  if (!Array.isArray(x.keyWords) || !x.keyWords.length) problems.push(`${x.id}: no keyWords`);
  else {
    for (const [d, f] of x.keyWords) {
      if (!d || !f || PERSIAN.test(d) || !PERSIAN.test(f)) problems.push(`${x.id}: bad keyWord ${d}`);
    }
  }
  if (!Array.isArray(x.wordIds)) problems.push(`${x.id}: wordIds must be an array`);
  else if (vocabIds) {
    for (const w of x.wordIds) if (!vocabIds.has(w)) problems.push(`${x.id}: unknown word id ${w}`);
  }
  return problems;
}
