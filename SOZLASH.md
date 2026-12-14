# Serverni sozlash — Vercel yoʻriqnomasi

Sayt serversiz ham toʻliq ishlaydi (hamma dars bepul, hisob demo rejimda).
Server sozlangach: hisoblar, toʻlov, himoyalangan video havolalari, izoh/like
va AI ustoz cheklovi — hammasi serverda boʻladi. Sozlash ~15 daqiqa.

## 1. Upstash Redis (bepul tarif yetadi)

1. upstash.com da hisob oching → Create Database (region: eng yaqini).
2. Database sahifasida **REST API** boʻlimidan ikkita qiymatni oling.
3. Vercel'da: Project → Settings → Environment Variables:

| Nomi | Qiymati |
|---|---|
| `KV_REST_API_URL` | Upstash'dagi `UPSTASH_REDIS_REST_URL` |
| `KV_REST_API_TOKEN` | Upstash'dagi `UPSTASH_REDIS_REST_TOKEN` |

(`UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` nomlari ham ishlaydi —
Vercel'ning Upstash integratsiyasi oʻzi shu nomlar bilan qoʻshadi.)

## 2. Administrator

| Nomi | Qiymati |
|---|---|
| `ADMIN_EMAIL` | admin pochta(lar), vergul bilan: `siz@pochta.uz` |

Shu pochta bilan **saytda roʻyxatdan oʻting** — hisob avtomatik admin boʻladi
(hisob oldin ochilgan boʻlsa ham, keyingi kirishda rol serverdan keladi).

## 3. AI ustoz (allaqachon bor boʻlishi mumkin)

| Nomi | Qiymati |
|---|---|
| `GEMINI_API_KEY` | aistudio.google.com dan olingan kalit |

## 4. Payme (shartnomadan keyin)

merchant.payme.uz da shartnoma qilib kassa ochiladi, soʻng:

| Nomi | Qiymati |
|---|---|
| `PAYME_MERCHANT_ID` | kassa ID |
| `PAYME_KALIT` | ishlab chiqarish kaliti (production key) |
| `PAYME_TEST_KALIT` | sinov kaliti (test key) — sandbox uchun |

Payme kabinetida endpoint: `https://<sayt>/api/payme`.
**Halol eslatma:** webhook Payme hujjati boʻyicha yozilgan va avtotestlardan
oʻtgan, lekin haqiqiy Payme bilan hali sinalmagan — shartnomadan keyin
test.paycom.uz sandboxida albatta tekshiring.

## 5. Click (shartnomadan keyin)

merchant.click.uz dan:

| Nomi | Qiymati |
|---|---|
| `CLICK_SERVICE_ID` | xizmat ID |
| `CLICK_MERCHANT_ID` | merchant ID |
| `CLICK_SECRET_KEY` | maxfiy kalit |

Click kabinetida Prepare/Complete URL: `https://<sayt>/api/click`.
Xuddi shunday: kod spec boʻyicha, haqiqiy Click bilan hali sinalmagan.

## 6. Toʻlovsiz davr (shartnoma kutilayotganda)

Payme/Click sozlanmagan boʻlsa ham sotish ishlaydi: oʻquvchi «Sotib oliş»
bosganda buyurtma raqami chiqadi va «ustozga toʻlab ayting» deyiladi; admin
Hisob → Boshqaruv → «Qölda tölov» boʻlimida pochtasini yozib darslikni ochadi.

## 7. Tekshirish roʻyxati

- [ ] `https://<sayt>/api/hisob` → `{"ok":true,"faol":true}` qaytaradi;
- [ ] saytda yangi hisob ochiladi, chiqib-kirib boʻladi;
- [ ] `ADMIN_EMAIL` dagi hisobda Boshqaruv boʻlimi koʻrinadi;
- [ ] admin video roʻyxatini «Serverga joriy qiliş» qiladi — boshqa brauzerda
      (kirmagan holda) pullik dars havolasi KOʻRINMASLIGI kerak (bepul namuna
      koʻrinadi);
- [ ] izoh yozish/oʻchirish, like ishlaydi;
- [ ] AI ustoz: video olmagan oddiy hisobga «tarif» xatosi qaytadi.

Eslatma: bu konteynerdan `*.vercel.app` ga chiqib boʻlmadi, shuning uchun jonli
saytdagi holat bu yerdan tekshirilmagan — roʻyxatni oʻzingiz yurgizasiz.
