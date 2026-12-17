# Ilovani doʻkonlarga chiqarish — yoʻriqnoma

## 0. Android ilova — TAYYOR (Flutter, `ilova/`)

Android ilovasi yigʻilgan: **Flutter** loyihasi `ilova/` papkasida.
Ichida WebView bor, sayt esa ilovaning oʻzida — Flutter ichida kichik
HTTP server koʻtariladi (`127.0.0.1:44318`) va bundagi fayllarni beradi.

Nega shunday:
- `file://` da `fetch()`, `localStorage` va xizmatchi (service worker)
  ishlamaydi; `127.0.0.1` esa brauzer uchun «xavfsiz manba» — hammasi
  oddiy saytdagidek ishlaydi;
- port **qatʼiy** (44318): manba oʻzgarsa `localStorage` yoʻqoladi, yaʼni
  oʻqilgan joy, daftar va soʻzlar ketib qolardi;
- ilova ichida **yoʻq** fayl (audio, `api/...`) saytdan olib beriladi.
  Shuning uchun apk ~50 MB: kitob, dars, lugʻat va shriftlar ichida,
  181 MB audio esa kerak boʻlganda yuklanadi yoki «Oflayn markazi»
  orqali saqlanadi.

### Yigʻish

```bash
./tools/ilova.sh
```

```bash
cd ilova && flutter build apk --release
```

Natija: `ilova/build/app/outputs/flutter-apk/app-release.apk`.
Play Console uchun `flutter build appbundle --release` (`.aab`).
Kichikroq apk kerak boʻlsa: `flutter build apk --release --split-per-abi`
(har biri ~20 MB, lekin qaysi telefonga qaysi biri kerakligini bilish shart).

### Imzo kaliti — ENG MUHIMI

Kalit `ilova/android/key.properties` da koʻrsatiladi, omborga **tushmaydi**.
Kalit faylining oʻzi (`firdavs.jks`) ham omborda emas.

**Kalit yoʻqolsa, doʻkondagi ilovani boshqa hech qachon yangilab
boʻlmaydi** — yangi kalit = yangi ilova. Shuning uchun `.jks` faylini va
parolini ikki joyda saqlang (parol menejeri + tashqi disk).

Hozirgi kalitning barmoq izi (SHA-256):

```
8A:04:3D:13:74:82:13:2B:A5:90:CB:F6:7C:2A:30:A3:A1:47:7B:E7:85:A5:EE:62:9C:C2:14:48:7D:9B:BD:85
```

### Sinovdan oʻtkazilgani

Ilova ichidagi server mantigʻi aynan oʻsha koʻrinishda ishga tushirilib,
haqiqiy brauzerda tekshirildi: 12 ta ekran ochildi, kitob oʻquvchisi va
62 ta audio tugmasi joyida, `localStorage` qayta ochilgandan keyin ham
saqlanib qoldi, hisobga kirish `api/` orqali ishladi, audio esa haqiqiy
saytdan (`firdavs-kitoblar-app.vercel.app`) Range soʻrovi bilan chalindi.
JS xatosi va 4xx/5xx javob boʻlmadi.

**Halol chegara:** apk haqiqiy Android telefonda hali ishga tushirilmagan —
bu konteynerda emulyator yoʻq (KVM yoʻq). Telefonda birinchi marta
oʻzingiz ochib koʻring.

---

Sayt PWA (oʻrnatiladigan veb-ilova) boʻlib tayyor: manifest, xizmatchi (sw.js),
ikonkalar, skrinshotlar, oflayn rejim bor. Doʻkonga chiqishning ikki yoʻli bor,
ikkalasi ham shu saytni oʻziga oʻraydi — kod ikki marta yozilmaydi.

**Avval server sozlangan boʻlishi shart** (SOZLASH.md): doʻkondagi ilovada demo
hisob boʻlmaydi, toʻlov va video server orqali ishlaydi.

---

## 1. Google Play — TWA (eng oson yoʻl)

TWA (Trusted Web Activity) saytni Chrome'siz ramkada ochadigan haqiqiy
Android-ilova. Bubblewrap vositasi hammasini oʻzi yigʻadi:

```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://firdavs-kitoblar-app.vercel.app/manifest.webmanifest
```

Soʻralganda: `packageId` = `uz.firdavs.kitoblar` (`.well-known/assetlinks.json`
bilan bir xil boʻlsin). Keyin:

```bash
bubblewrap build
```

`bubblewrap build` imzo kaliti (keystore) yaratadi va oxirida **SHA256
fingerprint** koʻrsatadi. Oʻsha qatorni `.well-known/assetlinks.json` dagi
`HALI_IMZO_KALITI_YOQ...` oʻrniga qoʻying va saytga push qiling — aks holda
ilova tepasida brauzer paneli koʻrinib turadi. Tekshirish:
`https://firdavs-kitoblar-app.vercel.app/.well-known/assetlinks.json` ochilishi
va fingerprint mos kelishi kerak.

Play Console'da (bir martalik 25 $):
- `app-release-bundle.aab` ni yuklang;
- Maxfiylik siyosati: `https://firdavs-kitoblar-app.vercel.app/maxfiylik.html`;
- Data safety anketasi: 2–4-boʻlimlar `maxfiylik.html` da yozilgani boʻyicha
  (hisob ixtiyoriy; pochta/telefon, ism, xaridlar; reklama yoʻq, tracker yoʻq);
- **Toʻlov haqida**: Google raqamli kontent ilova ichida sotilsa oʻz toʻlov
  tizimini talab qiladi (xizmat haqi ~15%), Payme/Click havolasi bunga kirmaydi.
  Xavfsiz yoʻl: doʻkon nusxasida sotib olish tugmasi oʻrniga «saytda xarid
  qilganlar shu yerda kiradi» matni qoldiriladi, toʻlov saytda boʻladi.
  (Spotify/Netflix ishlatadigan «reader» yoʻli.)

## 2. App Store (iOS) — Capacitor qobigʻi

Apple TWA'ni qabul qilmaydi; sayt Capacitor bilan oʻraladi:

```bash
npm i @capacitor/core @capacitor/cli
npx cap init "Firdavs kitoblari" uz.firdavs.kitoblar
npx cap add ios
```

`capacitor.config.json` da `server.url` ni saytga qoʻying (remote rejim) yoki
butun statikani ilova ichiga koʻchiring (offline rejim — tavsiya etiladi,
chunki PWA allaqachon oflayn ishlaydi).

**Halol chegara — Apple qoidalari (3.1.1):**
- Raqamli kontent (video darslik) ilova IChIDA sotilsa, faqat Apple'ning oʻz
  In-App Purchase tizimi orqali boʻlishi shart (Apple 15–30% oladi).
  Payme/Click havolasini iOS-ilova ichida koʻrsatish — rad etilish sababi.
- Ruxsat etilgan yoʻl («reader app», Spotify kabi): iOS-ilovada sotib olish
  tugmasi UMUMAN koʻrinmaydi; foydalanuvchi saytda sotib oladi, ilovada
  hisobiga kirib koʻradi. Server buni alloqachon qoʻllaydi (hisob
  serverda, qurilma farqi yoʻq).
- Keyinroq xohlansa Apple IAP qoʻshiladi: StoreKit mahsuloti yaratilib,
  toʻlov tasdigʻi serverga yuboriladi va server `mahsulotBer` qiladi —
  bu alohida ish, hozircha qilinmagan.
- Apple Developer hisobi: yiliga 99 $.

## 3. Doʻkon nusxasida sotish tugmasini yashirish — TAYYOR

TWA/Capacitor'da `start_url` ni `/?dokon=1` qilib qoʻying. Ilova bu belgini
koʻrsa (va eslab qoladi): narxlar, «Sotib oliş» tugmalari va toʻlov oynasi
koʻrinmaydi; oʻrniga «hisobingizda boʻlsa kirganingizda ochiladi» matni chiqadi.
Saytning oddiy (brauzer) nusxasi oʻzgarmaydi. Sinash: saytni `?dokon=1` bilan
oching; qaytarish: brauzer xotirasidan `firdavs:dokon` ni oʻchiring.

## 4. Nima tayyor, nima yoʻq (halol roʻyxat)

Tayyor:
- PWA: manifest (ikonka, maskable, skrinshot, shortcuts), sw.js, oflayn;
- maxfiylik.html — doʻkonlar talab qiladigan ochiq siyosat sahifasi;
- `.well-known/assetlinks.json` — joyida, lekin fingerprint PLACEHOLDER;
- server: hisob, toʻlov (Payme/Click webhook), himoyalangan video, izoh/like.

Tayyor (davomi): `?dokon=1` rejimi — doʻkon qobigʻida sotish tugmalari va
narxlar yashirinadi (3-boʻlim).

Qilinmagan (doʻkonga yuborishdan oldin):
- [ ] assetlinks.json ga haqiqiy SHA256 (bubblewrap build dan keyin);
- [ ] Payme/Click shartnoma va sandbox sinovi (SOZLASH.md);
- [ ] haqiqiy qurilmalarda sinov (REJA.md dagi roʻyxat);
- [ ] Play Console / App Store hisoblarini ochish, skrinshotlar tayyorlash.

Bu fayl yoʻriqnoma: bubblewrap/Capacitor buyruqlari shu konteynerda emas,
egasining kompyuterida bajariladi (Android Studio / Xcode kerak).
