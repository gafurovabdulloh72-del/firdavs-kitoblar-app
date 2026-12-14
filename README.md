# Firdavs kitoblari

Madina kitobi (asl matn 1–4; 3-jild ikki kitob: Madina 3 = 1–15-darslar, Madina 4 = 16–34-darslar, ilovalar va umumiy mashqlar), Qoida sharhlari (1–3) va o‘quvchi daftarlari (1–3) — bitta
telefon ilovasi (PWA: «Bosh ekranga qo‘shish» bilan o‘rnatiladi, internetsiz ishlaydi).

## Papkalar

| Papka | Nima |
|---|---|
| `src/` | Artifactlardan olingan **asl nusxalar**. Qo‘lda tahrirlanmaydi — manba artifactning o‘zi. |
| `kitob/` | `src/` dan qurilgan kitoblar: shriftlar lokal, o‘quvchi paneli ulangan. Ilova shu fayllarni ochadi. |
| `app/` | `books.json` (kitoblar ro‘yxati), `reader.css/js` — **o‘quvchi qobig‘i** (pastki panel, mundarija, ko‘rinish sozlamalari, audio pleyer). Qarang: «O‘quvchi qobig‘i». |
| `fonts/` | Amiri, Literata, Scheherazade New (woff2, Google Fonts’dan ko‘chirilgan) + `fonts.css`. |
| `icons/` | Ilova ikonkasi (svg + png). |
| `audio/` | Ustoz o‘qigan normativ audiolari: `audio/<id>/N.mp3` (artifactdagi yo‘l bilan bir xil; kitobda `../audio/`) va `index.json` (build.js yasaydi: dars, mavzu, normativ vaqti, davomiyligi). Hozir `m1` = Madina 1 (62 ta, 32 MB), `m2` = Madina 2 (81 ta, 51 MB). |
| `tools/` | `build.js` — qurish; `sw.template.js` — oflayn xizmatchi shabloni; `test/server.test.js` — server avtotestlari (`node tools/test/server.test.js`). |
| `api/` | Vercel server funksiyalari: `hisob` (hisob/sessiya), `tolov` (buyurtma, admin tasdig‘i), `payme`/`click` (to‘lov webhook), `video` (himoyalangan havolalar, izoh, like), `ai` (AI ustoz). Ombor — Upstash Redis. Sozlash: **SOZLASH.md**; do‘konlarga chiqarish: **DOKON.md**; maxfiylik: `maxfiylik.html`. Server sozlanmagan bo‘lsa sayt eski (demo) rejimda ishlayveradi. |
| `index.html` | Kutubxona — **ikki bosqichli**: 1) «Davom etish» kartasi + 4 bo‘lim (Madina kitobi · Qoida — sharh · O‘quvchi daftari · Kitob audiolari); 2) bo‘lim bosilganda jildlar ro‘yxati (`#madina`, `#qoida`, `#daftar`, `#audio` — brauzer «ortga» tugmasi ishlaydi). Har kitobda muqova, arabcha nomi, o‘qilgan bo‘limlar va audio soni; «Kitob audiolari» dagi jild `normativ.html?kitob=<slug>` ga olib boradi. `normativ.html` — «Normativlar»: audiolar dars-ba-dars ro‘yxatda (▶, ±5 s, ketma-ket, ✓ tinglandi). `manifest.webmanifest`, `sw.js`, `version.json` — PWA qismi. |

## Yangilash tartibi (har kitob uchun)

Artifact → PDF → ilova. Ilovaga faqat artifact va PDF tasdiqlangandan keyin o‘tiladi.

1. Artifactning oxirgi nusxasi olinadi (Claude: `Artifact read`) va `src/<slug>.html` ga **nusxa** qilinadi
   (`madina-1…4`, `qoida-1…3`, `daftar-1…3` — ro‘yxat `app/books.json` da).
2. `node tools/build.js` (yoki `node tools/build.js qoida-1`) — `kitob/` va `sw.js` qayta quriladi,
   versiya (fayllar xeshi) o‘zgaradi.
3. Papka serverga yuklanadi (`git push` → GitHub Pages, 1–2 daqiqa). Telefonda ilova ochilganda yangi nusxa
   orqada yuklanadi (pastda «Yangi nusxa yuklanmoqda…»; faqat o‘zgargan fayllar — `sw.js` dagi fayl xeshlari
   bo‘yicha), tayyor bo‘lgach «Kitoblarning yangi nusxasi bor — Yangilash» chiqadi. Yuklanish tugamay ilova
   yopilsa ham, keyingi ochilishda tugma chiqadi (kutayotgan nusxa tekshiriladi). Pastdagi «Nusxa …» — hozir
   ishlayotgan nusxa.

## Sinash

`sahab/.claude/launch.json` dagi `firdavs` konfiguratsiyasi: `npx serve -l 4600 C:/Users/Asus/madina-kitob`,
so‘ng http://localhost:4600/ (telefon ko‘rinishi 375 px da tekshiriladi).

> Sinashda **oflayn xizmatchi** eski nusxani beradi — `app/` yoki `index.html` o‘zgarsa, brauzerda
> xizmatchini o‘chirib keshni tozalash kerak (DevTools → Application → Unregister, yoki
> `navigator.serviceWorker.getRegistrations()` → `unregister()` va `caches.delete(...)`).

## O‘quvchi qobig‘i (kitob ichida)

`app/reader.css` + `app/reader.js` har bir kitobga ulanadi (build.js qo‘shadi). Kitobning matniga, arabchasiga va
harakatlariga tegmaydi — faqat ustidan qobiq qo‘yadi; qobiqning hamma elementida `data-fk` bor (harf kattaligi
ularga ta’sir qilmaydi).

- **Pastki panel**: Kutubxona · Mundarija · Ko‘rinish (Aa) · Normativ (audiosi bor kitobda). Panel ustidagi
  ingichka chiziq — kitobning o‘qilgan ulushi.
- **Mundarija**: kitobning o‘z navigatsiyasidan olinadi (`.topnav`, `.bc-list`, `.cv-toc`). Har qatorda: raqam,
  o‘zbekcha nom, arabcha sarlavha (bo‘lim sarlavhasidan), shu bo‘limdagi audiolar soni va umumiy vaqti,
  o‘qilgani (✓ yoki foiz). Tepada «5/24 bo‘lim o‘qildi · 22%».
- **Ko‘rinish**: mavzu (Avto / Kunduz / Tungi), harf kattaligi (80–160%), **qator oralig‘i**
  (Ixcham / Oddiy / Keng — harakatlar bir-biriga tegmasligi uchun), arabcha namuna va «Standart holatga qaytarish».
  Qator oralig‘i har elementning O‘Z nisbatini (line-height ÷ font-size) ko‘paytiradi — kitobning uslubi buzilmaydi.
- **Audio pleyer**: kitobdagi ▶ bosilganda pastda chiqadi — ±5 s, vaqt chizig‘i, tezlik (0.75–1.5×), takror,
  ketma-ket. O‘qilayotgan band matnda belgilanadi, sarlavha bosilsa o‘sha bandga qaytaradi. Kitobning o‘z pleyeri
  almashtirilmaydi: qobiq `window.Audio` ustidan ulanadi.

Brauzerda saqlanadigan kalitlar: `firdavs:theme`, `firdavs:zoom`, `firdavs:lead`, `firdavs:rate`,
`firdavs:pos:<slug>` (qayerda qolgani), `firdavs:read:<slug>` (bo‘limlar bo‘yicha o‘qilgani),
`firdavs:heard:<audio-id>` (Normativlarda tinglangan audiolar).

## Joylash

Statik papka — nginx’da bitta `location` yoki GitHub Pages yetarli. Oflayn rejim va o‘rnatish
faqat **https** da ishlaydi. Play Market kerak bo‘lsa shu papka Capacitor bilan o‘raladi (kod o‘zgarmaydi).

## Audio va Normativlar sahifasi

- Kitobga audio artifactda qo‘shiladi (`span.aud`, `audio/<id>/N.mp3`); `books.json` da `"audio": "<id>"` bo‘lsa
  `build.js` kitobdagi yo‘lni `../audio/` ga o‘giradi va `audio/<id>/index.json` ro‘yxatini yasaydi.
- `normativ.html?kitob=<slug>` — shu ro‘yxatdan sahifa: har darsda audiolar soni va umumiy vaqti, «Ketma-ket»
  (darsni boshidan oxirigacha o‘zi tinglatadi) va tinglangan audioda «✓ tinglandi» (`firdavs:heard:<id>`).
  Bosma kitob muqovasidagi QR kod shu manzilga olib keladi
  (Madina 1: `normativ.html?kitob=madina-1`, Madina 2: `normativ.html?kitob=madina-2`).
- Oflayn — **kitob bo‘yicha** (2026-12-05): o‘rnatishda faqat ilova va kitoblar yuklanadi (~9 MB), audio emas.
  Kutubxonada va Normativlar sahifasida audiosi bor har kitob ostida «Oflayn saqlaş» qatori bor (`app/oflayn.js`):
  bosilsa faqat o‘sha kitobning audiolari `firdavs-audio` keshiga tushadi (yuklanish ko‘rinadi, to‘xtatish, davom
  ettirish, «Öçiriş»). Ro‘yxat `app/oflayn.json` — `build.js` yozadi: kitobning `audio`, `mp3` va `oflayn` papkalari
  (`oflayn`: Qoida 4 — `q4`, Daftar 3 — `d3i`), har fayl xeshi bilan; xesh o‘zgarsa qatorda «Yangilaş» chiqadi.
  `firdavs-audio` ilova yangilanganda o‘chmaydi; oldingi nusxalar o‘rnatishda yuklagan audio yangi nusxaga
  o‘tishda shu keshga ko‘chiriladi (o‘quvchi qayta yuklamaydi). `sw.js` saqlangan fayldan Range (206) javob yasaydi,
  shuning uchun pleyerda oldinga/orqaga o‘tkazish internetsiz ham ishlaydi; saqlanmagan audio tarmoqdan olinadi.
  `audio/d3` (bosma daftardagi QR uchun butun dars audiosi) hech bir kitobga kirmaydi.
