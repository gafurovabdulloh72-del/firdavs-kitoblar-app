# Firdavs kitoblari — ish rejasi

Oxirgi yangilanish: 2026-12-14

---

## 0. Hozir nima bor

| | Holat |
|---|---|
| 88 ta dars, 4 jild → 3 kitob | tayyor |
| Madina / Qoida / Daftar kitoblari (12 fayl) | tayyor |
| Audio kitob ichida, uzluksiz tinglash | tayyor |
| Oflayn ishlash (PWA, service worker) | tayyor |
| Yangi dizayn — ilova yuzi va uchala kitob | tayyor |
| Hisob, kirish, video sotuvi | **server yozildi** — Vercel'da sozlash qoldi (SOZLASH.md) |
| Daftarda yoziladigan maydonchalar | tayyor |
| Video bo'limi, pleyer, admin paneli | tayyor |
| Sozlamalar, o'sish, xatcho'p, so'z kartochkalari, o'zini sinash | tayyor |
| Oflayn markazi, zaxira olish va tiklash | tayyor |
| Videoning o'zi (suratga olish) | yo'q |
| Video ostida izoh va like, mp4 pleyerda tezlik/sifat/PiP | tayyor (server kerak) |
| Play Market / App Store | yo'q — yo'riqnoma va `?dokon=1` rejimi tayyor (DOKON.md) |
| To'lov (Payme / Click) | webhook kodi + 78 avtotest + brauzerda uchdan-uchiga sinov; shartnoma va jonli sinov yo'q |

---

## 0b. 2026-12-06 da qo'shilganlar

Brauzerning o'z `confirm()` oynasi o'rniga ilovaning o'z oynasi
(`app/ui.js` → `FUI.tasdiq / ogoh / sora / varaq / xabar`). Endi hech
qayerda "firdavs-kitoblar-app.vercel.app says" chiqmaydi.

Yangi ekranlar — `#sozlama`, `#osish`, `#xat`, `#soz`, `#atama`,
`#oflayn`, `#sinov-<juz>-<dars>`. O'quv ma'lumotlari bitta joyda:
`app/oquv.js` (`window.Oquv`).

Kitoblardan avtomatik ajratib olinadigan uchta ro'yxat
(`tools/lugat.js`, `build.js` har safar chaqiradi):

| Fayl | Nima | Soni |
|---|---|---|
| `app/lugat.json` | daftarlardagi so'zlar | 2982 |
| `app/savol.json` | daftarlardagi tekshiruv savollari | 1183 |
| `app/atama.json` | qoida kitoblaridagi fe'l shakllari | 266 |

`src/*.html` ga **tegilmaydi** — faqat o'qiladi. Bu qoida o'zgarmaydi.

### Hal qilingan xavfsizlik kamchiliklari

16 ta (hammasi brauzerda sinab tasdiqlangan): admin mahsulot nomi va
`narx` orqali saqlanadigan XSS, `books.json` orqali `onerror` ichiga JS
qo'yish, sessiya tokeni tekshirilmasligi (admin bo'lib olish mumkin
edi), ikkita joyda va hash yo'nalishida prototip ifloslanishi, audio
keshini zaharlash, service worker'ning boshqa keshga yozishi /
boshqa saytga yo'naltirishi / `message` ni tekshirmasligi / Range
javobi, zaif hash'ga qaytish, buzilgan `firdavs:hisoblar` ilovani
butunlay to'xtatishi. `vercel.json` da CSP va boshqa sarlavhalar.

**Hal qilinmagan, ataylab:** pullik tarif hali ham faqat brauzerda
tekshiriladi (1-bo'limga qarang). Kirish urinishlari chegarasini
localStorage ni tozalab aylanib o'tish mumkin.

### Tezlik (o'lchangan: 400 kbps + CPU 4x)

Birinchi tashrifda service worker 3,8 MB yuklardi — sekin tarmoqda
**81 sekund**. Endi precache ikki bosqich: darhol 1,2 MB qobiq
(~15 s), keyin fonda 9,4 MB (12 kitob, kitob shriftlari, lug'at).
Ilova to'ldirish tugaguncha "kitoblar fonda saqlanmoqda" deb turadi —
yolg'on "tayyor" demaydi. Yangilanganda kitoblar qayta yuklanmaydi.

CLS: `#kitoblar` 0,2031 → ~0,02; tab paneli 0,0078 → 0.

**2026-12-06, keyinroq qilinganlari:** muqova rasmlari 219 KB → 67 KB
(248 px balandlikka qayta kodlandi). Kitob sahifalariga
`content-visibility: auto` qo'yildi (`app/kitob.css` 27.12): 4× sekin
protsessorda `qoida-4` ochilishi 5,0 s → 2,0 s, aylantirishda qotish
0 ms. Taxminiy balandliklar renderda siljigani uchun `app/reader.js`
ga joy-ushlagich qo'shildi: anker va o'qilgan-joyni 1,5 s davomida
to'g'rilab turadi, foydalanuvchi aylantira boshlasa to'xtaydi
(tekshirildi: anker, sahifa ichi mundarija, joy tiklash, oxirgi
darsdagi maydonchalar — 6/6).

**Hali qilinmagan tezlik ishlari** (o'lchangan, ta'siri bilan):

- ~~`fonts/inter-var.woff` 203 KB, eski WOFF1~~ — 2026-12-14: WOFF2 ga
  o'tkazildi (159 KB, har sahifada ~45 KB tejaladi). Subset qo'shimcha
  deyarli bermadi (variable font) — qolgani shu.
- ~~Kitob ichidagi imlo pleyeri `cache = {}` ni hech bo'shatmaydi~~ —
  2026-12-14: `tools/build.js` qurish paytida LRU qo'yadi (oxirgi 12 ta
  saqlanadi, qolgani `src=""` bilan bo'shatiladi; hozir ijro etilayotganiga
  tegilmaydi). Brauzerda o'lchandi: 40 marta bosilganda 19 ta `Audio`
  yasaldi, 7 tasi bo'shatildi, 12 tasi tirik qoldi.
- Ikkita arabcha shrift birga yuklanadi. 2026-12-14 da o'lchandi:
  `madina-*` va `daftar-3` da Scheherazade 191 KB + Amiri 125 KB = 316 KB;
  `qoida-*` va `daftar-1,2,4` da faqat Scheherazade (191 KB). Sababi —
  kitob matni Scheherazade bilan, o'quvchi paneli (`app/reader.css`,
  dars sarlavhalari va lug'at) Amiri bilan yoziladi. Birini tanlasa
  har bir kitob sahifasida 125 KB tejaladi, lekin bu dizayn qarori:
  arabcha matnning ko'rinishi butun ilovada o'zgaradi. Egasi hal qiladi.
- Literata (kitob paneli sarlavhalari) faqat panel ochilganda yuklanadi —
  tekshirildi, bu to'g'ri xatti-harakat.

### Qulaylik (a11y)

Har ekranda haqiqiy `<h1>`, kitoblar ro'yxatida `<h2>`; o'tkazib
yuborish havolasi; ekran o'zgarganda jonli e'lon (`#elon`); tablarda
`aria-current`; arabcha matnlarda `lang="ar" dir="rtl"`; qulf
belgisiga izoh. Kontrast 320px / 414px, kunduz va tungi, oddiy va
"juda katta" harfda tekshirildi — WCAG AA bo'yicha kamchilik qolmadi.

2026-12-14 (kitob sahifalari): `madina-*` va `qoida-*` muqovasi asl
kitob logotipi — butunlay SVG chiziq, ya'ni sahifada kitob nomi MATN
ko'rinishida yo'q edi va `<h1>` ham yo'q edi. Qurish paytida ko'rinmas
`<h1>` qo'yiladi (daftarlarda allaqachon bor). O'sha yerda `<title>`
`<head>` ga ko'chirildi (artifactda `<body>` ichida qolib ketgan edi),
yoniga tavsif va brauzer paneli rangi qo'shildi. 12 ta kitobning
hammasi tekshirildi: ID takrori, nomsiz input/tugma, `alt`, sarlavha
tartibi, gorizontal scroll va JS xatosi — toza.

2026-12-14 (qolgan sahifalar va tungi tema): `maxfiylik.html` va
`normativ.html` shu paytgacha shu mezonlar bilan tekshirilmagan edi.
Ikki kamchilik topildi va tuzatildi: maxfiylikdagi havola rangi
(`#E85600` oq qog'ozda 3.41) matn uchun to'qroq `--havola: #C44500`
ga o'tdi (4.68) — `--accent` fon va ramkalarda o'zgarishsiz qoldi;
normativdagi 10px lik yorliq `--faint` (3.10) o'rniga `--muted`
(yorug'da 5.71, tungida 6.01) bo'ldi. Kitob sahifalarida esa TUNGI
temada ikki joy past edi: «▶ Imlo» asosiy tugmasi (oq matn yorqin
yashil fonda — 2.11) va muhadasa yorlig'i (4.28). Ikkalasi ham
`tools/build.js` dagi `A11Y_RANG` orqali tuzatildi — 7.29 va 6.46;
yorug' temada ikkalasi joyida edi (5.85 va 5.24), tegilmadi.
Kitob muqovasining aynan nusxasidagi past kontrastli joylar ataylab
tegilmasdan qoldirildi — ular asl kitobning o'zi qanday bo'lsa,
shundayligicha ko'chirilgan.

---

## 0c-1. 2026-12-07: «O'zini sinash» endi haqiqiy test

Avval daftar savollari ko'rsatilib, «bildim / takrorlashim kerak»
deb o'zini baholash edi (u savollarning yozma javobi yo'q edi).
Endi 4 variantli (a-d) test: material — shu darsning lug'ati,
ar→uz va uz→ar savollar aralash, 3 ta chalg'ituvchi avval o'sha
guruhdagi so'zlardan (ot savoliga qoida atamasi aralashmaydi),
bir so'zning boshqa tarjimasi chalg'ituvchi bo'lolmaydi (ikkita
to'g'ri javob chiqmasin). 15 tagacha savol, vaqt **darajali:
1-5-savolga 25 soniya, 6-10-ga 20, qolganlariga 15** — chiziq va
sanoq ko'rinib turadi, vaqt tugasa savol noto'g'ri hisoblanib
keyingisiga o'tadi. Arabcha so'z savol kartasida katta va aniq
Scheherazade New shriftida (Amiri mayda harakatlarda o'qish qiyin
edi). Javob bosilganda darhol
yashil/qizil belgilanadi, noto'g'risida to'g'ri javob aytiladi.
Oxirida natija: foiz, X/10, baho, sarflangan vaqt, «yana sinash».
Natija (vaqt bilan) saqlanadi va dars sahifasida ko'rinadi.
Klaviaturada 1-4 bilan ham javob berish mumkin. Sinov: 21/21
avtomatik tekshiruv + t50 49/49.

2026-12-08 da qo'shilganlari (integratsiya tekshiruvidan keyin):

- Natijada xato qilingan savollar ro'yxati: savol, to'g'ri javob
  va sizning (noto'g'ri) javobingiz yoki «vaqt tugagan edi».
- **Pauza**: test ekranidan chiqilsa (boshqa bo'lim, qo'ng'iroq,
  boshqa ilova) soat to'xtaydi, qaytilganda qolgan vaqtdan davom
  etadi. Avval chetda turgan vaqt ham sanalib, savol kuyib ketardi.
- **Davom etish**: yarmida qolgan test qurilmada saqlanadi
  (`firdavs:sinov:yarim`, 6 soat amal qiladi). Sahifa yangilansa
  ham kirish ekranida «Davom etish / Yangidan boshlash» chiqadi.
- **Xato so'zlar → kartochkalar**: natijadagi tugma xato so'zlarni
  takrorlash ro'yxatiga qo'shadi (manba: «N-dars testi»).
- **Kichik lug'atli darslar** (9 ta dars, 1-3 so'z): oldingi
  darslardan takror so'zlar bilan 10 savolgacha to'ldiriladi,
  kirish ekranida buning izohi va to'g'ri vaqt matni chiqadi.
- **«Mening o'sishim»da test statistikasi**: nechta dars testi
  ishlangani va o'rtacha natija foizi.

Tekshiruvlar: fix-t 19/19, sinov 26/26, t50 49/49.

Shu kuni topilgan boshqa tuzatishlar: kitob ichida darsga sakrab
borilganda xatcho'p (va o'qish statistikasi) oldingi darsga yozilardi
(90px vs 112px scroll-margin — endi o'lchab olinadi); kitob eng
boshida xatcho'p bosilsa jim qolardi (endi birinchi bo'limga yoziladi);
kartochka testida bir so'zning boshqa tarjimasi chalg'ituvchi bo'lib
chiqishi mumkin edi (117 ta ko'p tarjimali so'z bor — endi taqiqlanadi);
so'z ro'yxati 3000 ga to'lsa yangi so'z indamay tushmay qolardi (endi
eng eskisi chiqariladi); kart testi tugaganda «Yana takrorlash» navbat
bo'sh bo'lsa ko'rinmaydi. Tekshiruv: reader-t 6/6.

## 0c. 2026-12-07: AI ustoz (Gemini)

Pullik o'quvchilar uchun AI bilan o'rganish tizimi qo'shildi.

**Qanday ishlaydi.** Ilovada yangi «AI ustoz» ekrani (#ai): suhbat
ko'rinishida arab tili bo'yicha savol-javob. Dars sahifasidan kirilsa,
suhbat o'sha dars kontekstida boradi — darsning lug'ati (40 tagacha
so'z) so'rov bilan birga Gemini'ga yuboriladi, AI aynan shu darsga mos
javob beradi. Kimga ochiq: video darslik sotib olganlar va adminlar;
qolganlarga tushuntirish + tarif havolasi ko'rsatiladi. Har o'quvchiga
kuniga 40 savol; suhbat tarixi faqat telefonda (localStorage)
saqlanadi, serverda qolmaydi.

**Kalit qayerda (muhim!).** Gemini API kaliti brauzerga TUSHMAYDI.
So'rovlar o'z saytimizning `/api/ai` manziliga boradi — bu Vercel
serverless funksiyasi (`api/ai.js`), kalit esa Vercel'ning muhit
o'zgaruvchisida turadi. «Kalitni admin paneliga yozib qo'yish»
varianti ataylab QILINMADI: statik saytda admin panelidagi kalit (a)
faqat adminning o'z telefonida qolardi, boshqa foydalanuvchilarga
yetib bormasdi, (b) tarqatilsa — istalgan o'quvchi DevTools'dan
ko'chirib olardi. CSP (`connect-src 'self'`) ham brauzerdan to'g'ri
Google'ga chiqishni bloklaydi.

**Admin sozlashi (bir marta):**
1. aistudio.google.com/apikey dan kalit olish.
2. Vercel -> loyiha -> Settings -> Environment Variables:
   `GEMINI_API_KEY` = kalit. Ixtiyoriy: `GEMINI_MODEL`
   (gemini-2.5-flash / flash-lite / pro), `AI_FAOL=0` (o'chirish).
3. Redeploy. Holatni ilovadagi Admin paneli «AI ustoz» bo'limi
   ko'rsatadi (ishlayapti / kalit sozlanmagan), sinov savoli ham bor.

**Server himoyalari** (`api/ai.js`): model oq ro'yxati; har IP uchun
daqiqasiga 10, kuniga 400 so'rov; 24 tagacha xabar, har biri <=1500
belgi; javob <=1024 token; Google xatolari o'quvchiga matnsiz
(turkumlab) qaytadi, kalit izi chiqmaydi; tizim ko'rsatmasi faqat
arab tili mavzusi bilan cheklaydi, fatvo bermaydi.

**Halol cheklov:** «pullikmi» tekshiruvi hozircha mijoz tomonida
(1-bo'limdagi umumiy muammo) — texnik bilimli odam uni aylanib o'tib
AI'ga ham kira oladi. Server tomonidagi IP-chegaralar suiiste'molni
arzonlashtiradi, lekin to'liq yopmaydi; to'liq yechim — 1-bo'limdagi
haqiqiy server/hisob tizimi. Kunlik 40 talik hisoblagich ham
localStorage'da — tozalasa qayta ochiladi.

**Sinovdan o'tgani:** haqiqiy Gemini bilan 17/17 UI-test (anonim/
videosiz/pullik yo'llari, suhbat, kontekst, lug'at yuborilishi,
tarix, admin bo'limi, cheklovlar) + server funksiyasining o'zi
(holat, bo'sh xabar, tezlik chegarasi, kalitsiz rejim) + t50 48/48.

## 1. Server — 2026-12-14 da yozildi

Uch shartning hammasi bajarildi (ombor: Upstash Redis, kod: `api/`):

1. **Hisob serverda** — `api/hisob.js`: parol izi scrypt bilan serverda,
   sessiya Bearer token (30 kun), kirish qulfi serverda (localStorage
   tozalash bilan aylanib o'tib bo'lmaydi), parol tiklash kodi bir
   martalik. Telefon faqat token va hisob nusxasini saqlaydi.
2. **Sotiladigan narsa himoyada.** Biznes qarori: kitob va audio —
   ataylab bepul va ochiq; sotiladigani faqat VIDEO. Video havolalari
   endi omborda (`api/video.js`) va faqat sotib olganga/adminga
   qaytadi; bepul namuna hammaga. `video.json` dagi eski ochiq
   havolalar faqat serversiz nusxada ishlaydi.
3. **To'lov tasdig'i serverda** — `api/payme.js` va `api/click.js`
   webhook'lari mahsulotni o'zi ochadi; `api/tolov.js` buyurtma yaratadi,
   admin «qo'lda to'lov»ni tasdiqlashi ham mumkin. Narx HAR DOIM
   serverdagi `narx.json` dan olinadi, mijoz yuborgani ishlatilmaydi.

Qo'shimcha: AI ustoz endi serverda tekshiradi (`api/ai.js` — kirgan va
video olgan odamga, kuniga 40 ta); video ostida izoh va like; mp4
pleyerda tezlik (0.5–2×), sifat tanlash (`480=url 720=url`), ±10 s, PiP.

78 ta avtotest: `node tools/test/server.test.js`.

2026-12-14 (to'lov oqimi sinovi): brauzer haqiqiy `api/` funksiyalariga
ulanib, boshidan oxirigacha o'tildi — ro'yxat → buyurtma → Payme/Click
havolalari → webhook → darslik ochilishi. To'rtta haqiqiy kamchilik
topildi va tuzatildi, hammasiga doimiy test yozildi:

1. **Pul ikki marta yechilardi.** O'quvchi Payme sahifasini ochib qo'yib,
   fikridan qaytib Click bilan to'lasa, Payme keyin `PerformTransaction`
   yuborganda server uni QABUL qilardi. Endi buyurtma boshqa yo'l bilan
   yopilgan bo'lsa `-31008` qaytadi (`api/payme.js`).
2. **Ustoz naqd pulga ochib berganda** o'quvchining ochiq buyurtmasi
   qolib ketardi — Payme sahifasini yakunlasa ikkinchi marta to'lardi.
   Endi `bergin` kutayotgan buyurtmalarni yopadi (`api/tolov.js`).
3. **To'plam va alohida kitob ustma-ust sotilardi:** to'plam olgan odam
   yana 1-kitobni, uchala kitobni alohida olgan odam yana to'plamni
   sotib olishi mumkin edi. Egalik qoidasi bitta joyga yig'ildi
   (`api/_lib/mahsulot.js` → `egaDir`), mijozda ham aynan shu qoida.
4. **Hisobga bugungi narx yozilardi** — ustoz narxni o'zgartirsa, sotuv
   hisoboti yolg'on ko'rsatardi. Endi haqiqatda yechilgan summa yoziladi.

Shu bilan birga tarif ekranida tartib to'g'rilandi: to'plam olgan odamga
hali yozilmagan kitob «Sizda bor» emas, «Tayyorlanmoqda» deb ko'rinadi.

2026-12-14 (admin paneli sinovi): brauzerda, haqiqiy `api/` bilan 38 ta
tekshiruv — narx tahriri va asl narxga qaytish, qo'lda ochish va
qaytarib olish, yo'q hisobga ochganda xato, so'ngi buyurtmalar ro'yxati,
videoni serverga joriy qilish (manba, nom va davomiylik to'g'ri
saqlanishi), hisoblarni serverdan yangilash, oddiy o'quvchi panelni
ko'rmasligi va to'g'ridan-to'g'ri so'rov ham rad etilishi. Ishlashda
kamchilik topilmadi. Ikkita muhim narsa tasdiqlandi: telefonda
o'zgartirilgan narx SERVER narxiga ta'sir qilmaydi (buyurtma eski
narxda ochildi), va mehmonga video havolasi berilmaydi.

2026-12-14 (AI ustoz sinovi): uch qatlamda sinaldi.

**Haqiqiy Gemini bilan** (`generativelanguage.googleapis.com` shu
muhitda ochiq) `api/ai.js` dagi AYNAN O'SHA tizim ko'rsatmasi bilan 8 ta
savol berildi. Tizim ko'rsatmasi ishlaydi: javoblar faqat o'zbekcha
lotin alifbosida (rus tilida so'raganda ham), arabcha misollar to'liq
harakat bilan, 2-6 jumla. Siyosat, dasturlash va fatvo so'rovlari
«Men faqat arab tili bo'yicha yordam bera olaman» deb rad etildi.
Xato jumla mehribonlik bilan tuzatildi, sababi tushuntirildi.
DIQQAT: bu yerda kalit muhit proksisi orqali qo'yildi, ya'ni PROMPT
sinaldi, ustozning o'z kaliti bilan ulanish emas — u deploydan keyin
tekshiriladi.

**Serverda** 31 ta chekka holat: kirmagan 401, sotib olmagan 403 va bu
holda Gemini'ga so'rov umuman yuborilmaydi (pul sarflanmaydi); kunlik
40 ta chegara, admin chegarasiz, IP bo'yicha tezlik chegarasi; uzun
xabar 1500 belgiga kesiladi, 40 ta xabardan oxirgi 24 tasi yuboriladi;
Google'ning 429/500/bo'sh javob/uzilish holatlari o'quvchiga turkum
bo'lib ko'rsatiladi va HECH BIRIDA kalit sizmaydi; AI_FAOL=0, kalitsiz
va noto'g'ri GEMINI_MODEL holatlari.

**Brauzerda** 17 + 18 ta tekshiruv: mehmon va video olmagan o'quvchida
suhbat maydoni yo'q va nega yopiqligi tushuntirilgan; xaridorda suhbat
ishlaydi, Enter yuboradi, Shift+Enter yangi qator, bo'sh savol
yuborilmaydi; kunlik chegara, «band» va «sozlanmagan» xatolari alohida
pufakda ko'rsatiladi; tarmoq uzilsa ham osilib qolmaydi va tugma
qulflanmaydi.

2026-12-14 (video pleyer sinovi): pleyer haqiqiy mp4 bilan sinaldi —
ffmpeg bilan ikkita 40 soniyalik sinov darsi tayyorlandi (640x360 va
1280x720, ekranga soniya yozilgan), ular HTTPS serverdan Range
so'rovlari bilan berildi, ya'ni surish-orqaga olish brauzerda
haqiqatdan ishladi. Jami 32 ta tekshiruv.

Ishlaydigani: video o'ynaydi; ±10 soniya (boshida manfiyga tushmaydi,
oxirida duration dan oshmaydi); tezlik 0.5x-2x va u qurilmada eslanadi;
sifat almashtirishda joy ANIQ saqlanadi (18.00s → 18.00s), tezlik ham,
o'ynayotgan bo'lsa to'xtamaydi, tanlov eslanadi; sahifadan chiqib
qaytganda to'xtagan joydan davom etadi; 90 % ko'rilgach dars o'zi
«körilgan» bo'ladi, qo'lda ham belgilash va qaytarish ishlaydi; PiP
tugmasi faqat brauzer qo'llab-quvvatlasa ko'rinadi; har bir boshqaruvda
ekran o'quvchi uchun nom bor va barchasi 44 px.

Like va izoh: like bosiladi va qaytariladi, izoh yoziladi, o'chirishdan
oldin tasdiq so'raladi, o'chadi; HTML qochiriladi (izohga
`<img onerror>` yozib ko'rildi — ishlamadi); kunlik 20 ta izoh
chegarasi ishlaydi; izoh ostida boshqa o'quvchining POCHTASI
KO'RINMAYDI (faqat admin moderatsiya uchun ko'radi); mehmonga «hisobga
kiring», sotib olmaganga «izoh ko'ra oladiganlar uchun» deyiladi.

Sotib olmagan odam: pleyer umuman chizilmaydi, mp4 havolasi sahifa
HTML'ida ham yo'q (DevTools ochib ham topilmaydi), sabab tushuntirilib
bepul namunaga havola beriladi, namuna esa haqiqatan ochiq.

TOPILGAN KAMCHILIK (tuzatildi): sifat havolasi yuklanmasa — admin
havolani xato yozsa, fayl ko'chsa yoki tarmoq uzilsa — pleyer JIM QORA
QUTI bo'lib qolardi; o'quvchi nima bo'lganini bilmasdi va orqaga
qaytolmasdi. Endi `video` ning `error` hodisasi tinglanadi: sifat
almashtirishda ishlab turgan oldingi manbaga o'zi qaytadi va «Bu sifat
yuklanmadi — 480p ga qaytdik» deb aytadi, boshqa holatda esa
«Video yuklanmadi, internetni tekshiring» deb xabar beradi.

2026-12-14 (hisob va kirish sinovi): serverda 66 ta chekka holat,
brauzerda 57 ta tekshiruv — jami 123 ta.

Ishlaydigani: ro'yxatdan o'tishda pochta ham, telefon ham qabul
qilinadi va «+998 90…», «0 90…», «90…» ko'rinishlari bir xil hisobga
olib keladi; pochta katta harfda yozilsa ham ikkinchi hisob ochilmaydi;
zaif va keng tarqalgan parollar sababi bilan rad etiladi; 5 marta xato
paroldan keyin kirish 30 → 60 → 300 → 900 soniyaga qulflanadi va bu
SERVERDA, ya'ni telefon xotirasini tozalab aylanib o'tib bo'lmaydi;
yo'q hisob bilan xato parol bir xil javob beradi (kimda hisob borligi
sir qoladi); parol almashganda boshqa qurilmalardagi sessiyalar tushadi
(telefoni o'g'irlangan odam himoyalanadi); tiklash kodi bir marta
ishlaydi, kichik harf va chiziqchasiz ham qabul qilinadi, kodning o'zi
hech qachon serverdan qaytmaydi — faqat «kod bor» belgisi; chiqish
faqat shu qurilmani chiqaradi; parol izi, tuz va token hech bir javobda
yo'q; qurilmada parol saqlanmaydi.

TOPILGAN KAMCHILIKLAR (hammasi tuzatildi):

1. «Hisobni o'chirish» matni ALDAR edi: «faqat shu qurilmadan
   o'chiriladi» deb yozilgan edi — bu eski demo rejimdan qolgan gap.
   Server rejimida esa hisob butunlay ketadi, sotib olingan video
   darsliklar bilan birga. O'quvchi «boshqa telefonda kiraveraman» deb
   o'ylab, pulini yo'qotishi mumkin edi. Endi matn rejimga qarab
   o'zgaradi va serverdan o'chishini, pul qaytmasligini ochiq aytadi.

2. Internet uzilganda «Pochta yoki parol to'g'ri emas» deyilardi.
   Interneti yo'q odam parolini qayta-qayta yozib, oxiri haqiqatan
   qulflanib qolardi. Endi tarmoq, server va sel to'sig'i xatolari
   o'z matni bilan ko'rsatiladi.

3. Tarmoq uzilganda hisob telefondan o'chirilib «Hisob o'chirildi»
   deyilardi — serverda esa hisob turaverardi. Endi avval serverdan
   o'chiriladi; bo'lmasa sessiya joyida qoladi va sabab aytiladi.

4. Ism almashtirilganda ekran eski ismni ko'rsatib turardi (yangisi
   faqat boshqa ekranga o'tib qaytgandan keyin chiqardi) va server rad
   etsa ham «almashtirildi» deyilardi. Endi ekran darhol yangilanadi,
   xatoda esa eski ism qaytariladi — ekranda nima tursa, serverda ham
   shu bo'ladi.

5. Hisob o'chirilganda izohlar va like'lar qolib ketardi: pochta va ism
   omborda turaverardi, odam esa ularni endi o'chira olmasdi (maxfiylik
   sahifasida «o'z izohingizni istalgan payt o'chira olasiz» deyilgan).
   Endi o'chirish izohlar va like'larni ham olib tashlaydi — faqat
   o'zinikini, boshqalarniki joyida qoladi.

6. Like ko'rish huquqini tekshirmasdi: sotib olmagan odam ham pullik
   darsning like sanog'ini ko'tara olardi. Endi izoh kabi tekshiriladi.

7. Bitta IP dan kuniga 20 ta hisob ochilardi — bitta sinf shunga
   urilardi (madrasa yoki maktab Wi-Fi'sida 21-o'quvchi «ertaga keling»
   degan javob olardi). 50 ta qilindi va xabar nima qilish kerakligini
   aytadi.

2026-12-14 (sozlamalar, zaxira va oflayn sinovi): brauzerda 74 ta
tekshiruv. Oflayn audio HAQIQIY fayllar bilan sinaldi: daftar-3 ning
219 ta mp3 fayli (4.6 MB) saqlandi, keshda borligi tekshirildi,
tarmoq uzilgan holatda ham keshdan o'qildi, keyin o'chirildi.

Ishlaydigani: tema, harf kattaligi, qator oralig'i va audio tezligi
saqlanadi va sahifa yangilangach ham qoladi; belgilagichlar va kunlik
maqsad saqlanadi; zaxira fayli sana va yozuvlar soni bilan tushadi;
buzuq, bo'sh va begona fayllar sababi bilan rad etiladi; begona
kalitlar olinmaydi; «zaxira → tozalash → tiklash» aylanmasi to'liq
ishlaydi; tozalashda faqat belgilangani o'chadi; oflayn markazida
jarayon ko'rsatiladi, xato bo'lsa «Davom ettiriş» taklif qilinadi.

TOPILGAN KAMCHILIKLAR (hammasi tuzatildi):

1. Demo rejimida «ulashish xavfsiz» deb atalgan zaxira ichida PULLIK
   VIDEO HAVOLALARI va narxlar bor edi (firdavs:videolar, firdavs:narx).
   Ustoz o'z zaxirasini birovga bersa, havolalar ham ketardi. Endi ular
   hisob va parol izi bilan bir qatorda — faqat «to'liq» zaxirada.

2. Zaxira fayli orqali hisob almashtirib bo'lardi: faylga soxta admin
   hisobini yoki o'z sessiyasini solib qo'ysa, tiklaganda ular yozilardi.
   Eksportda bu maydonlar chiqarib tashlanardi-yu, importda tekshirilmasdi.
   Endi hisob maydonlari faqat «to'liq» zaxiradan tiklanadi va tasdiq
   oynasi faylda hisob borligini aytadi.

3. «Hammasini saqlash» internetsiz bosilsa JIM qolardi: qatorlar
   o'zgarmasdi, hech qanday xabar yo'q edi — odam «bosdim, hech narsa
   bo'lmadi» deb qolardi. Sabab: tugma saqla() ni chaqirib, natijasini
   tekshirmasdi. Endi bitta umumiy xabar beriladi (joy tugadi / internet
   uzildi / N kitobda fayl yuklanmadi / hammasi saqlandi) va qatorlar
   xatoni ko'rsatadi.

4. Kunlik maqsad: ekranda max=240 deb turardi, kod esa 600 ni qabul
   qilardi. Endi ikkisi bir xil — 5 dan 240 daqiqagacha.

5. «Yangilanishni tekshirish» tarmoq yo'q bo'lsa javobsiz qolishi
   mumkin edi (r.update() osilib turadi). Endi 12 soniyadan keyin
   «tekshirib bo'lmadi — internetni tekshiring» deyiladi.

6. Imlo: «Tölov» so'zi 10 joyda «Töv» deb yozilgan ekan — tarif
   kartochkasida, to'lov oynasida va maxfiylik sahifasida. Tuzatildi.

Bitta kamchilik topildi va tuzatildi: birinchi javobdan keyin
«Suhbatni tozalaş» tugmasi ekran qayta chizilmaguncha paydo
bo'lmasdi — ya'ni suhbatni boshlagan odam uni darhol tozalay olmasdi.

Bitta ko'rinish kamchiligi tuzatildi: qo'lda to'lov bo'limidagi
mahsulot tanlagich brauzerning xom ko'rinishida edi — bo'yi 19 px,
to'rt burchak, yonidagi maydon esa 37 px va dumaloq. Endi ikkovi bir
xil, ustma-ust, har biri 44 px va yorliqli (390 px da yonma-yon
siqilib qolardi).

**Halol chegara:** Payme/Click haqiqiy tizim bilan sinalmagan (shartnoma
yo'q) — sandbox sinovi shart; jonli Vercel bu konteynerdan ochilmadi,
shuning uchun deploydan keyin SOZLASH.md dagi tekshirish ro'yxati
yurgiziladi. Sozlash: **SOZLASH.md**, do'konlar: **DOKON.md**.

To'lov shartnomasi: O'zbekistonda Payme va Click, ikkalasiga yuridik
shaxs yoki YTT kerak — bu qog'oz ishi, kod emas.

---

## 2. Telefon ilovasi

### 2.1 Android — Play Market (birinchi qadam, eng oson)

Sayt allaqachon PWA, shuning uchun **TWA** usuli ishlaydi: sayt
Android ilovasi qobig'iga solinadi. Kodni qaytadan yozish shart emas.

Qadamlar:
1. `assetlinks.json` — sayt va ilovani bog'lash
2. Bubblewrap bilan `.aab` yig'ish
3. Google Play Console hisobi — **25 $ bir martalik**
4. Do'kon sahifasi: nom, tavsif, 8 ta skrinshot, 512×512 belgi,
   1024×500 banner
5. Maxfiylik siyosati sahifasi — majburiy (bizda bor: `#xavfsizlik`,
   lekin alohida ochiq URL kerak)
6. Yopiq sinov → ochiq sinov → chiqarish

**Vaqt:** 3–5 kun ish + Google tekshiruvi 3–7 kun.

> Diqqat: Play Market ichida pullik obuna sotilsa, Google **o'z to'lov
> tizimini** talab qiladi va 15 % oladi. Buning yo'li: ilovada faqat
> bepul qism, pullik tarif saytda sotiladi. Yoki Google Play Billing
> ulanadi. Buni oldindan hal qilish kerak.

### 2.2 iPhone — App Store

Apple oddiy sayt qobig'ini qabul qilmaydi. Kerak bo'ladi:
- Capacitor yoki React Native bilan qayta o'rash
- Apple Developer hisobi — **yiliga 99 $**
- Mac kompyuter (yoki bulutli xizmat)
- Tekshiruv qattiqroq, bir necha marta qaytarishi mumkin

**Vaqt:** 2–3 hafta. Androiddan keyin qilgan ma'qul.

---

## 3. Telefon uchun qolgan ish

Dizayn bo'yicha tuzatildi, lekin haqiqiy qurilmalarda sinalmagan.

| Ish | Nega |
|---|---|
| Haqiqiy telefonlarda sinash | Playwright — taxmin, haqiqiy telefon — haqiqat |
| iPhone Safari audio | iOS autoplay qoidalari qattiq, alohida sinov kerak |
| Qo'l imo-ishoralari | Chapga-o'ngga surib dars almashtirish |
| Kichik ekranlar (360px) | Hozir 414px ga qaralgan |
| Planshet / landshaft | Umuman qaralmagan |
| Ekran o'qigichlar | Ko'zi ojizlar uchun (VoiceOver / TalkBack) |
| Qoida va Daftar jadvallari | Bir nechtasi hali keng, surish kerak |

**Vaqt:** 1 hafta, lekin haqiqiy qurilmalar kerak —
kamida 1 ta arzon Android va 1 ta iPhone.

---

## 4. Video darslar

**Ilovadagi tizim tayyor** (2026-12-06). Qolgani — videoning o'zini
suratga olish.

### Nima ishlaydi

- **Video bo'limi** (pastdagi 4-tugma) — uchta kitob, har birida
  dars ro'yxati, qaysi biri ko'rilgani va necha foiz tugagani.
- **Dars sahifasidagi 4-qadam** to'g'ridan-to'g'ri o'sha darsning
  videosiga olib boradi.
- **Har kitobda bitta bepul namuna dars** — sotib olmasdan ko'rsa
  bo'ladi (hozir 1, 2, 3-kitobning 1-darsi).
- Sotib olinmagan dars — qulf va narx; hali suratga olinmagan dars —
  "tez kunda".
- Ko'rilgan darslar belgilanadi, mp4 bo'lsa qayerda to'xtagani
  eslanadi va 90% ko'rilsa o'zi "ko'rildi" bo'ladi.

### Video qo'shish (admin panel)

`#admin` → "Video darsliklar" bo'limi. Har dars uchun bitta maydon:

| Nima qo'yiladi | Misol |
|---|---|
| YouTube havolasi | `https://youtu.be/AbC123xyz` |
| YouTube havolasi (uzun) | `https://youtube.com/watch?v=AbC123xyz` |
| Vimeo havolasi | `https://vimeo.com/123456789` |
| To'g'ridan-to'g'ri fayl | `https://cdn.sayt.uz/1-dars.mp4` |

Yonidagi kichik maydon — necha daqiqa. **N** tugmasi — shu darsni
bepul namuna qiladi.

Ikki tugma:
- **"Shu qurilmada joriy qilish"** — faqat sizning brauzeringizda,
  sinab ko'rish uchun.
- **"video.json qilib yuklab olish"** — faylni olib, saytdagi
  `app/video.json` o'rniga qo'yasiz. Shunda hamma ko'radi.

Fayl `app/video.json` da. Yangi dars qo'shilsa `node tools/build.js`
uni o'zi ro'yxatga qo'shadi, eskilariga tegmaydi.

### Hal qilinmagan savollar

1. **Qayerda turadi?** Hozir YouTube (yashirin ro'yxat) eng arzoni va
   tizim shunga tayyor. Lekin "yashirin" degani himoyalangan degani
   emas — havolani bilgan odam ko'raveradi. Haqiqiy himoya uchun
   server kerak (1-bo'limga qarang): video qisqa muddatli imzolangan
   havola bilan beriladi. Bunga Bunny Stream / Cloudflare Stream
   kabi xizmatlar bor, oyiga ~$5 dan boshlanadi.
2. **Necha dars?** 88 ta dars x 10-15 daqiqa = 15-20 soat video.
3. **Oflayn yuklab olish?** Audio kabi — lekin video 10-20 barobar
   katta. 88 ta video ~ 10-15 GB, telefonga sig'maydi. YouTube'da
   umuman bo'lmaydi. mp4 ga o'tilsa — faqat ko'rilayotgan darsni
   yuklash mumkin.

**Tavsiya:** avval 1-kitobning 5 ta darsini suratga oling, namunasini
bepul qo'ying, odamlar qanday qabul qilishini ko'ring — keyin
qolganiga vaqt ajrating.

---

## 5. Tartib bo'yicha

| # | Ish | Vaqt | Nega shu tartibda |
|---|---|---|---|
| 1 | Haqiqiy telefonlarda sinash | 1 hafta | Chiqarishdan oldin bilish kerak |
| 2 | Play Market (bepul holida) | 1 hafta | Odam yig'ish, fikr olish |
| 3 | Server + hisob | 2 hafta | Pul olishdan oldin shart |
| 4 | To'lov (Payme/Click) | 1 hafta | Shartnoma vaqti alohida |
| 5 | Birinchi 5 ta video | 2 hafta | Sinov uchun |
| 6 | Qolgan videolar | uzoq | Asta-sekin |
| 7 | App Store | 3 hafta | Eng qimmat, eng oxirida |

Jami: **taxminan 2–3 oy**, video yozishdan tashqari.

---

## 6. Pul masalasi

Chiqimlar:

| Nima | Qancha |
|---|---|
| Google Play hisobi | 25 $ (bir marta) |
| Apple Developer | 99 $ / yil |
| Server (Supabase/VPS) | 0–25 $ / oy |
| Domen | ~15 $ / yil |
| Video saqlash | video soniga qarab |

Hozirgi narxlar (`app/hisob.js` → `NARX`):
1 oy 49 000, 6 oy 239 000, 1 yil 399 000 so'm.
Bular taxminiy — bozorga qarab o'zgartirasiz.

---

2026-12-14 (daftar va so'z sinovi): brauzerda 107 ta tekshiruv — so'z
kartochkalari 38 ta, daftar maydonchalari 29 ta, to'rt jildning zaxira
aylanmasi 34 ta, tozalash oynasi 6 ta.

Ishlaydigani: oraliqli takror jadvali aniq (1-3-7-16-35-75 kun, bitta
«bilmadim» darajani nolga tushirib 10 daqiqaga qaytaradi); kartochka
bosilganda tarjima ochiladi, «bildim/bilmadim» va jarayon chizig'i
to'g'ri ishlaydi; testda har safar 4 ta takrorlanmagan variant chiqadi,
javobdan keyin to'g'risi belgilanadi va qayta bosib bo'lmaydi; vaqt
niqobi o'ngdan to'ladi (3 → 0:03, 1230 → 12:30), harf na yozilganda na
yopishtirilganda o'tadi, soniya maydondan chiqqanda 59 ga tushadi; sana
niqobi 061226 → 06.12.26; Enter pastdagi shu ustun katagiga o'tadi;
jadval va vaqt natijalari saqlanib, sahifa yangilangach qaytadi.

TOPILGAN KAMCHILIKLAR (hammasi tuzatildi):

1. **Zaxirada faqat 1-jildning daftar vaqtlari bor edi.** Kitoblar o'z
   natijalarini `madina-nrm`, `madina2-nrm`, `madina3-nrm`,
   `madina4-nrm` kalitlarida saqlaydi, zaxira naqshi esa faqat
   `madina-nrm` ni tutardi. Ya'ni 8 ta kitobdan 6 tasining «mening
   vaqtim» yozuvlari yangi telefonga ko'chmasdi — o'quvchi oylab yozgan
   natijalari zaxirada bor deb o'ylab, yo'qotardi. Tiklash ham o'sha
   kalitlarni begona deb rad etardi, sozlamadagi «daftar yozuvlarini
   o'chirish» ham ularga tegmasdi. Endi naqsh `madina\d*-nrm` —
   to'rt jild ham zaxiraga tushadi, tiklanadi va tozalanadi.

2. **«Yodlandi» soni hamisha 0 ko'rinardi.** Kod `sh.bilgan` ni
   o'qirdi, `sozHisob()` esa `bilingan` qaytaradi. Ham so'z ekranida,
   ham «Mening o'sishim» da nechta so'z yodlanganini ko'rsatmasdi.

3. **Darsni ikkinchi marta bosish takrorlash tarixini jimgina
   o'chirardi.** ✓ belgisi bo'lgan darsni bosish — ro'yxatdan chiqarish
   degani, lekin buni hech narsa aytmasdi: o'quvchi tasodifan bosib,
   oylab yig'ilgan darajalarini yo'qotardi. Endi tarixi bor so'zlar
   bo'lsa so'raladi («noldan boshlanadi» deb ochiq aytiladi), yo'l
   ko'rsatmaga ham toggle ekani yozildi.

2026-12-14 (dars oqimi va sinov sinovi): brauzerda 90 ta tekshiruv — dars
ekrani 12 ta, o'zini sinash 15 + 6 + 6 ta, savol sifati 7 ta, chekka
holatlar 9 ta, sozlamalar 14 ta, kunlik faollik 16 ta, o'sish 5 ta.

Savol sifati haqiqiy UI orqali tekshirildi: 8 darsdan 112 ta savol
ko'zdan kechirilib, har biri lug'at bilan solishtirildi — hech bir
savolda ikkita to'g'ri javob chiqmadi, har savolda to'g'ri javob bor,
variantlar o'zaro takrorlanmaydi va bo'sh variant yo'q.

Ishlayotgani: yarmida qolgan test saqlanadi va sahifa yangilangach
«davom ettirish / yangidan» taklif qilinadi; ekrandan chiqilganda soat
to'xtaydi va qolgan vaqt saqlanadi (telefonga qo'ng'iroq kelsa savol
kuyib ketmaydi); vaqt tugasa «Vaqt tugadi» deyiladi, to'g'ri javob
ko'rsatiladi, lekin o'quvchi tanlamagani uchun «notog'ri» deb
qoralanmaydi; lug'atsiz darsda «bu darsga test yo'q» deb sababi
aytiladi; xato so'zlar bir bosishda takrorlashga qo'shiladi; ketma-ket
kunlar to'g'ri hisoblanadi (bugun o'qilmagan bo'lsa kechagi ketma-ketlik
saqlanadi, o'rtada uzilsa qayta boshlanadi) va 400 kundan eskisi
tashlanadi.

TOPILGAN KAMCHILIKLAR (hammasi tuzatildi):

1. **«Nimani bajardingiz?» hech narsaga ta'sir qilmasdi.** To'rt qadamni
   ham belgilagan o'quvchi ekranda «Bu dars to'lig'i bilan bajarildi»
   yozuvini ko'rardi, lekin darslar ro'yxatida dars tugagan deb
   belgilanmasdi va «Mening o'sishim» dagi «dars tugatildi» sanog'i ham
   o'zgarmasdi: u faqat matn 92% gacha skroll qilinganini qarardi.
   Kitobni qog'ozda o'qib, ilovada belgilab boradigan odam uchun sanoq
   hamisha 0 edi. Endi `darsTugadi()` uchchala yo'lni ham sanaydi.

2. **«Dars oxirida ‹o'zini sinash› taklif qilinsin» tugmasi hech narsani
   boshqarmasdi** — taklifning o'zi yo'q edi. Endi to'rt qadam
   belgilangach test taklifi chiqadi; tugma o'chirilsa chiqmaydi;
   lug'ati yo'q darsda esa taklif qilinmaydi (o'quvchi bo'sh ekranga
   bormasin).

3. **«So'z takrori eslatmasi» tugmasi ham bo'sh edi.** Endi navbatda
   so'z bo'lsa darslar ekranining boshida «N ta so'z takrorlashni
   kutyapti» qatori chiqadi va so'z ekraniga olib boradi; navbat bo'sh
   bo'lsa yoki tugma o'chirilgan bo'lsa — ko'rinmaydi.

4. Belgilangan qadamlar soni hisoblanardi-yu, hech qayerda
   ko'rsatilmasdi. «Mening o'sishim» ga «qadam belgilandi» ko'rsatkichi
   qo'shildi.

2026-12-15 (kitob o'quvchisi sinovi): brauzerda 95 ta tekshiruv — asosiy
oqim 19 ta, mundarija va audio 13 ta, pleyer boshqaruvi 10 ta, 12
kitobning sweep'i 10 ta, qoida/daftar audiosi 12 ta, ko'rinish
sozlamalari 11 ta, klaviatura va erishimlilik 7 ta, buzuq holatlar 8 ta,
o'quvchi-ilova bog'lanishi 9 ta, audio xabari 7 ta.

Ishlayotgani: 12 kitobda ham JS xatosi va 404 yo'q; o'qilgan joy
saqlanib, qayta ochilganda aynan o'sha bo'limning o'sha nuqtasiga
qaytadi (sahifa balandligi content-visibility tufayli boshqacha
bo'lsa ham); xatchop ilovaning «Xatçöplar» ekranida ko'rinib, bosilganda
aynan o'sha bo'limni ochadi; tungi rejim, harf kattaligi va qator
oralig'i saqlanadi va chegarasi bor; mundarijada o'qilgan foiz
ko'rinadi; audio haqiqiy mp3 bilan o'ynadi, ±5 soniya, tezlik, takror,
ketma-ket va keyingi/oldingi ishlaydi; varaqlarda fokus tuzog'i bor,
Escape yopadi va fokus ochgan tugmaga qaytadi; yo'q bo'limga ishora
qilgan, buzuq va xotirasi to'lgan holatlarda ham o'quvchi ishlayveradi.

Har kitob turi o'z audio tugmasini ishlatadi va uchchalasi ham sinaldi:
madina-* `.au[data-dur]` (reader.js pleyeri), qoida-3 `[data-src]` (201
ta), qoida-4 `.ins-au[data-au]` (11 ta), daftar-3 `.im-btn[data-act]`
(15 ta).

TOPILGAN KAMCHILIKLAR (hammasi tuzatildi):

1. **Internetsiz holatda audio jimgina «xato» deb qolardi.** Matndagi
   tugma faqat shu bir so'zni yozardi, pleyer esa 0:00 da turaverardi:
   o'quvchi interneti yo'qmi, bu kitob oflaynga saqlanmaganmi, fayl
   yo'qmi — bilmasdi. Endi pleyer ichida sabab aytiladi va «Oflayn
   markazi» dan oldindan saqlab qo'yish maslahat beriladi; audio
   ishlagach xabar o'zi yo'qoladi. Xabar `role=status` bilan ekran
   o'quvchiga ham yetadi.

2. **Tinglash tugmasi ekran o'quvchiga hamisha «Tinglaş» deb
   eshittirardi.** Belgi pauza/ijro bo'lib almashardi, lekin
   `aria-label` o'zgarmasdi — ko'zi ojiz o'quvchiga audio o'ynayotganda
   ham tugma «Tinglaş» deb aytilardi, aslida u «Töxtatiş» edi. Endi
   ikkisi birga o'zgaradi.

---

## 7. Hal qilinmagan savollar

- [ ] Pullik tarif Play Market ichida sotiladimi yoki saytda?
- [ ] YTT / MChJ ochilganmi? To'lov tizimi buni so'raydi.
- [ ] Video kim yozadi va qayerda?
- [ ] Bepul qism qanchalik katta bo'lsin? Hozir 1-kitob (23 dars).
- [ ] Narxlar to'g'rimi?
