/* Firdavs kitoblari — HISOB SERVERI (Vercel funksiyasi).
   REJA.md 1-bo'limdagi "hisob serverda" sharti shu fayl bilan bajariladi:
   parol izi va tarif endi telefonda emas, omborda (Upstash Redis) turadi.

   GET  /api/hisob            → {ok, faol}  (faol=false — ombor sozlanmagan,
                                ilova eski demo rejimda ishlayveradi)
   GET  + Bearer token        → {ok, faol, men}  (yangilangan hisob)
   POST {amal: ...}:
     royxat   {ism, email, parol}        → {ok, token, exp, men}
     kirish   {email, parol}             → {ok, token, exp, men}
     chiqish                              → {ok}
     ochir                                → {ok}   (hisob butunlay o'chadi)
     parol    {eski, yangi}              → {ok, token, exp}  (eski sessiyalar tushadi)
     ism      {ism}                       → {ok, men}
     tiklashkod                           → {ok, kod}  (bir marta ko'rsatiladi)
     kodtikla {email, kod, yangiParol}    → {ok}
     royxatlar (faqat admin)              → {ok, foydalanuvchilar}

   Kirishni zo'rlab topishga qarshi qulf endi SERVERDA (localStorage
   tozalash bilan aylanib o'tib bo'lmaydi): 5 xato → 30s, keyin 60s,
   300s, 900s. Ro'yxatdan o'tish: bitta IP dan kuniga 20 ta. */

"use strict";

const Y = require("./_lib/yordam");
const kv = Y.kv;

function kodYasa() {
  const B = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const a = require("crypto").randomBytes(12);
  let s = "";
  for (let i = 0; i < 12; i++) { if (i && i % 4 === 0) s += "-"; s += B[a[i] % B.length]; }
  return s;
}
const kodNorm = (k) => String(k || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

/* qulf holati: soniya (0 = ochiq) */
async function qulf(email) {
  const t = await kv.cmd("TTL", "qk:" + email);
  return Number(t) > 0 ? Number(t) : 0;
}
async function xatoUrinish(email) {
  const n = Number(await kv.cmd("INCR", "ux:" + email));
  if (n === 1) await kv.cmd("EXPIRE", "ux:" + email, 900);
  if (n >= Y.SIYOSAT.urinishMax) {
    const b = Number(await kv.cmd("INCR", "ub:" + email));
    await kv.cmd("EXPIRE", "ub:" + email, 86400);
    const s = Y.SIYOSAT.qulfSoniya[Math.min(b - 1, Y.SIYOSAT.qulfSoniya.length - 1)];
    await kv.pipe([["SET", "qk:" + email, "1", "EX", s], ["DEL", "ux:" + email]]);
    return { qulf: s, qoldi: 0 };
  }
  return { qulf: 0, qoldi: Y.SIYOSAT.urinishMax - n };
}
async function urinishTozala(email) {
  await kv.pipe([["DEL", "ux:" + email], ["DEL", "ub:" + email], ["DEL", "qk:" + email]]);
}

module.exports = async function (req, res) {
  res.setHeader("Cache-Control", "no-store");
  const faol = kv.faol();

  if (req.method === "GET") {
    if (!faol) return Y.javob(res, 200, { ok: true, faol: false });
    try {
      const kim = await Y.kimSorayapti(req);
      return Y.javob(res, 200, {
        ok: true, faol: true,
        men: kim ? Y.menKorinish(kim.email, kim.f) : null,
      });
    } catch (e) { return Y.kvYoq(res); }
  }
  if (req.method !== "POST") return Y.javob(res, 405, { xato: "Faqat GET yoki POST" });
  if (!faol) return Y.javob(res, 503, { xato: "Server hisobi hali sozlanmagan.", kod: "sozlanmagan" });

  const b = req.body && typeof req.body === "object" ? req.body : {};
  const amal = String(b.amal || "");
  const ip = Y.ip(req);

  try {
    /* umumiy sel-to'sig'i: bitta IP dan daqiqasiga 30 ta hisob-so'rovi */
    if (!(await kv.chegara("cx:h:" + ip, 30, 60)))
      return Y.javob(res, 429, { xato: "Juda tez-tez so'rov. Bir daqiqadan so'ng urinib ko'ring." });

    if (amal === "royxat") {
      /* Bir xil tarmoqdan (madrasa, maktab, oila Wi-Fi'si) ko'p odam
         ro'yxatdan o'tishi mumkin — chegara 20 ta edi, bitta sinf shunga
         urilardi. 50 ta botlardan himoya uchun yetarli, sinf uchun bo'sh. */
      if (!(await kv.chegara("cx:r:" + ip, 50, 86400)))
        return Y.javob(res, 429, { xato: "Bugun shu tarmoqdan juda ko'p hisob ochildi. " +
          "Mobil internetdan urinib ko'ring yoki ertaga davom eting." });
      const eXato = Y.emailTekshir(b.email);
      if (eXato) return Y.javob(res, 400, { xato: eXato });
      const email = Y.kalit(b.email);
      const ism = String(b.ism || "").trim();
      if (ism.length < 2) return Y.javob(res, 400, { xato: "Ismingizni yozing." });
      if (ism.length > 80) return Y.javob(res, 400, { xato: "Ism juda uzun." });
      const pXato = Y.parolTekshir(b.parol);
      if (pXato) return Y.javob(res, 400, { xato: pXato });
      if (await Y.foydOl(email))
        return Y.javob(res, 400, { xato: (email[0] === "+" ? "Bu raqam" : "Bu pochta") + " bilan hisob allaqachon bor. Kiring." });
      const salt = Y.tuz();
      const f = { ism, salt, hash: Y.iz(b.parol, salt), rol: Y.adminmiEmail(email) ? "admin" : "oquvchi",
                  sotib: {}, yaratildi: new Date().toISOString() };
      await Y.foydYoz(email, f);
      const s = await Y.sessiyaYarat(email);
      return Y.javob(res, 200, { ok: true, token: s.token, exp: s.exp, men: Y.menKorinish(email, f) });
    }

    if (amal === "kirish") {
      const email = Y.kalit(b.email);
      if (!email) return Y.javob(res, 400, { xato: "Pochta yoki telefon raqamini yozing." });
      const q = await qulf(email);
      if (q) return Y.javob(res, 429, { xato: "qulf", kod: "qulf", soniya: q });
      const f = await Y.foydOl(email);
      /* hisob yo'q bo'lsa ham iz hisoblaymiz — vaqt farqidan hisob borligini bilib bo'lmasin */
      const hh = Y.iz(String(b.parol || ""), f ? f.salt : Y.tuz());
      if (!f || !Y.teng(hh, f.hash)) {
        const u = await xatoUrinish(email);
        return Y.javob(res, 401, { xato: "notogri", kod: "notogri", qoldi: u.qoldi, qulf: u.qulf });
      }
      await urinishTozala(email);
      const s = await Y.sessiyaYarat(email);
      return Y.javob(res, 200, { ok: true, token: s.token, exp: s.exp, men: Y.menKorinish(email, f) });
    }

    if (amal === "kodtikla") {
      const email = Y.kalit(b.email);
      const q = await qulf(email);
      if (q) return Y.javob(res, 429, { xato: "qulf", kod: "qulf", soniya: q });
      const pXato = Y.parolTekshir(b.yangiParol);
      if (pXato) return Y.javob(res, 400, { xato: pXato });
      const f = await Y.foydOl(email);
      if (!f || !f.kodHash) return Y.javob(res, 400, {
        xato: "Bu hisob uchun tiklash kodi olinmagan — kodsiz parolni almashtirib bo'lmaydi. " +
              "Parolingizni eslasangiz, kiring va «Hisobingiz» → «Parolni tiklash kodi» dan oling." });
      const k = kodNorm(b.kod);
      if (k.length !== 12) return Y.javob(res, 400, { xato: "Kod 12 belgidan iborat bo'lishi kerak." });
      if (!Y.teng(Y.iz(k, f.kodSalt), f.kodHash)) {
        await xatoUrinish(email);
        return Y.javob(res, 401, { xato: "Kod to'g'ri emas." });
      }
      const salt = Y.tuz();
      f.salt = salt; f.hash = Y.iz(b.yangiParol, salt);
      delete f.kodHash; delete f.kodSalt;      /* kod bir marta ishlaydi */
      await Y.foydYoz(email, f);
      await Y.sessiyalarniOchir(email);        /* hamma qurilmadan chiqariladi */
      await urinishTozala(email);
      return Y.javob(res, 200, { ok: true });
    }

    /* ---- shu yerdan pastda token shart ---- */
    const kim = await Y.kimSorayapti(req);
    if (!kim) return Y.javob(res, 401, { xato: "Avval hisobga kiring.", kod: "kirish" });

    if (amal === "chiqish") {
      await kv.pipe([["DEL", "s:" + kim.token], ["SREM", "st:" + kim.email, kim.token]]);
      return Y.javob(res, 200, { ok: true });
    }

    if (amal === "ochir") {
      /* Izohlar va like'lar ham ketadi — hisob o'chgach odam ularni
         o'zi o'chira olmaydi, pochtasi esa omborda qolib ketardi. */
      const izoh = await Y.izlariniTozala(kim.email);
      await Y.sessiyalarniOchir(kim.email);
      await kv.pipe([["DEL", "h:" + kim.email], ["SREM", "h:index", kim.email]]);
      return Y.javob(res, 200, { ok: true, ochirilganIzoh: izoh });
    }

    if (amal === "ism") {
      const ism = String(b.ism || "").trim();
      if (ism.length < 2) return Y.javob(res, 400, { xato: "Ismingizni yozing." });
      if (ism.length > 80) return Y.javob(res, 400, { xato: "Ism juda uzun." });
      kim.f.ism = ism;
      await Y.foydYoz(kim.email, kim.f);
      return Y.javob(res, 200, { ok: true, men: Y.menKorinish(kim.email, kim.f) });
    }

    if (amal === "parol") {
      const pXato = Y.parolTekshir(b.yangi);
      if (pXato) return Y.javob(res, 400, { xato: pXato });
      if (!Y.teng(Y.iz(String(b.eski || ""), kim.f.salt), kim.f.hash))
        return Y.javob(res, 401, { xato: "Eski parol to'g'ri emas." });
      const salt = Y.tuz();
      kim.f.salt = salt; kim.f.hash = Y.iz(b.yangi, salt);
      await Y.foydYoz(kim.email, kim.f);
      await Y.sessiyalarniOchir(kim.email);
      const s = await Y.sessiyaYarat(kim.email);
      return Y.javob(res, 200, { ok: true, token: s.token, exp: s.exp });
    }

    if (amal === "tiklashkod") {
      const kod = kodYasa(), salt = Y.tuz();
      kim.f.kodSalt = salt; kim.f.kodHash = Y.iz(kodNorm(kod), salt);
      kim.f.kodSana = new Date().toISOString();
      await Y.foydYoz(kim.email, kim.f);
      return Y.javob(res, 200, { ok: true, kod });
    }

    if (amal === "royxatlar") {
      if (!kim.admin) return Y.javob(res, 403, { xato: "Faqat administrator." });
      const emails = ((await kv.cmd("SMEMBERS", "h:index")) || []).slice(0, 500);
      const foydalanuvchilar = {};
      for (const e of emails) {
        const f = await Y.foydOl(e);
        if (f) foydalanuvchilar[e] = { ism: f.ism, rol: Y.rol(e, f), sotib: f.sotib || {}, yaratildi: f.yaratildi || null };
      }
      return Y.javob(res, 200, { ok: true, foydalanuvchilar });
    }

    return Y.javob(res, 400, { xato: "Noma'lum amal." });
  } catch (e) {
    return Y.kvYoq(res);
  }
};
