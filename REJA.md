# Firdavs kitoblari — ish rejasi

Oxirgi yangilanish: 2026-12-06

---

## 0. Hozir nima bor

| | Holat |
|---|---|
| 88 ta dars, 4 jild → 3 kitob | tayyor |
| Madina / Qoida / Daftar kitoblari (12 fayl) | tayyor |
| Audio kitob ichida, uzluksiz tinglash | tayyor |
| Oflayn ishlash (PWA, service worker) | tayyor |
| Yangi dizayn — ilova yuzi va uchala kitob | tayyor |
| Hisob, kirish, bepul/pullik tarif | **demo** (serversiz) |
| Video darslar | yo'q |
| Play Market / App Store | yo'q |
| To'lov (Payme / Click) | yo'q |

---

## 1. Eng muhimi: server kerak

Hozirgi pullik tarif **ko'rinishdagi cheklov**. Sayt statik — hamma
tekshiruv brauzerda bajariladi. Kompyuterni biladigan odam
`kitob/madina-2.html` manzilini to'g'ridan-to'g'ri yozib ocha oladi.

Pul olishdan **oldin** quyidagilar bo'lishi shart:

1. **Hisob serverda.** Parol va tarif serverda saqlanadi, telefonda emas.
2. **Kitob va audio himoyalangan manzilda.** Hozirgidek ochiq papkada
   emas. Har so'rovga qisqa muddatli token (masalan 10 daqiqalik).
3. **To'lov tasdig'i serverda tekshiriladi.** Payme/Click webhook
   yuboradi, server tarifni ochadi. Telefon hech narsa hal qilmaydi.

`app/hisob.js` shu o'tishga tayyorlab yozilgan — ichida `SERVER:`
izohi qo'yilgan joylar bor, o'shalar API chaqiruviga almashadi.
Qolgan kod (ekranlar, qulflar, tarif jadvali) o'zgarmaydi.

**Taxminiy vaqt:** 2–3 hafta (backend + to'lov + sinov).

**Nima tanlash kerak:**
- Server: eng arzoni — Supabase yoki Firebase (o'z serveringizni
  boshqarish shart emas). Yoki oddiy VPS + Node.
- To'lov: O'zbekistonda Payme va Click. Ikkalasi ham shartnoma talab
  qiladi, yuridik shaxs yoki YTT kerak.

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

Ilovada joy tayyor: dars ichida 5-qadam ("Video dars"), pullik
tarifga bog'langan. Hozir bo'sh.

Hal qilinadigan savollar:
1. **Qayerda turadi?** O'z serveringizda video saqlash qimmat.
   Arzoni — YouTube (yashirin ro'yxat) yoki Vimeo. Lekin YouTube'da
   "yashirin" degani himoyalangan degani emas.
2. **Necha dars?** 88 ta dars × 10–15 daqiqa = 15–20 soat video.
3. **Oflayn yuklab olish?** Audio kabi — lekin video 10–20 barobar
   katta. 88 ta video ≈ 10–15 GB. Telefonga sig'maydi.
   Yechim: faqat ko'rilayotgan darsni yuklash.

**Tavsiya:** avval 5 ta dars uchun video qilib ko'ring, odamlar
qanday qabul qilishini ko'ring, keyin qolganiga vaqt ajrating.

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

## 7. Hal qilinmagan savollar

- [ ] Pullik tarif Play Market ichida sotiladimi yoki saytda?
- [ ] YTT / MChJ ochilganmi? To'lov tizimi buni so'raydi.
- [ ] Video kim yozadi va qayerda?
- [ ] Bepul qism qanchalik katta bo'lsin? Hozir 1-kitob (23 dars).
- [ ] Narxlar to'g'rimi?
