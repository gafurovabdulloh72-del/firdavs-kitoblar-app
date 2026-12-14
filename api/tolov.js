/* Firdavs kitoblari — TO'LOV (buyurtma va qo'lda tasdiqlash).
   REJA.md 1-bo'limdagi "to'lov tasdig'i serverda" sharti: mahsulotni
   hisobga faqat SERVER yozadi — yo Payme/Click webhooki (api/payme.js,
   api/click.js), yo admin qo'li bilan. Telefon hech narsa hal qilmaydi.

   POST {amal: ...} (Bearer token bilan):
     buyurtma {mahsulot, usul?}  → {ok, buyurtma, tolov:{payme?, click?, qolda}}
         To'lov havolalari faqat tegishli env sozlangan bo'lsa chiqadi:
         PAYME_MERCHANT_ID; CLICK_SERVICE_ID + CLICK_MERCHANT_ID.
         Hech biri yo'q — {qolda:true}: o'quvchi ustozga to'laydi,
         admin panelidan ochiladi.
     holat {buyurtma}            → {ok, holat, men}  (to'laganini tekshirish)
     bergin {email, mahsulot}    → admin: qo'lda ochish (naqd/karta o'tkazma)
     olib   {email, mahsulot}    → admin: olib tashlash
     buyurtmalar                 → admin: oxirgi 100 ta buyurtma */

"use strict";

const crypto = require("crypto");
const Y = require("./_lib/yordam");
const { mahsulot, egaDir, TOPLAM } = require("./_lib/mahsulot");
const kv = Y.kv;

const KUN7 = 7 * 86400;

function paymeHavola(buyurtmaId, narxSom) {
  const m = process.env.PAYME_MERCHANT_ID || "";
  if (!m) return null;
  const s = "m=" + m + ";ac.buyurtma=" + buyurtmaId + ";a=" + Math.round(narxSom * 100);
  return "https://checkout.paycom.uz/" + Buffer.from(s, "utf8").toString("base64");
}
function clickHavola(buyurtmaId, narxSom) {
  const sid = process.env.CLICK_SERVICE_ID || "", mid = process.env.CLICK_MERCHANT_ID || "";
  if (!sid || !mid) return null;
  return "https://my.click.uz/services/pay?service_id=" + encodeURIComponent(sid) +
    "&merchant_id=" + encodeURIComponent(mid) +
    "&amount=" + encodeURIComponent(String(narxSom)) +
    "&transaction_param=" + encodeURIComponent(buyurtmaId);
}

/* Ustoz naqd pulga ochib berganda, o'quvchining shu mahsulot uchun OCHIQ
   buyurtmasi qolmasligi kerak: aks holda u Payme sahifasini ochib qo'ygan
   bo'lsa, keyin to'lovni yakunlab pulni ikkinchi marta berib yuborardi.
   Buyurtma "bekor" bo'lgach Payme ham, Click ham uni rad etadi. */
async function kutayotganlarniYop(email, mahsulotId) {
  const ids = (await kv.cmd("LRANGE", "bx:index", 0, 199)) || [];
  let soni = 0;
  for (const id of ids) {
    const buy = await kv.jget("b:" + id, null);
    if (!buy || buy.holat !== "kutish") continue;
    if (buy.email !== email || buy.mahsulot !== mahsulotId) continue;
    buy.holat = "bekor";
    buy.sabab = "admin ochib berdi";
    await kv.jset("b:" + id, buy, KUN7);
    soni++;
  }
  return soni;
}

module.exports = async function (req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return Y.javob(res, 405, { xato: "Faqat POST" });
  if (!kv.faol()) return Y.javob(res, 503, { xato: "Server ombori sozlanmagan.", kod: "sozlanmagan" });

  const b = req.body && typeof req.body === "object" ? req.body : {};
  const amal = String(b.amal || "");

  try {
    if (!(await kv.chegara("cx:t:" + Y.ip(req), 30, 60)))
      return Y.javob(res, 429, { xato: "Juda tez-tez so'rov." });

    const kim = await Y.kimSorayapti(req);
    if (!kim) return Y.javob(res, 401, { xato: "Avval hisobga kiring.", kod: "kirish" });

    if (amal === "buyurtma") {
      const m = mahsulot(String(b.mahsulot || ""));
      if (!m) return Y.javob(res, 400, { xato: "Bunday mahsulot yo'q." });
      if (m.holat !== "tayyor") return Y.javob(res, 400, { xato: "Bu darsliklar hali tayyor emas." });
      if (!(Number(m.narx) > 0)) return Y.javob(res, 400, { xato: "Narx noto'g'ri." });
      if (egaDir(kim.f.sotib, m.id)) {
        const s = kim.f.sotib || {};
        const xato = s[m.id] ? "Bu allaqachon sizda bor."
          : m.id === TOPLAM ? "Uchala kitob ham sizda bor — to'plamni olishning hojati yo'q."
          : "Bu darslik to'plam ichida sizda bor — alohida sotib olish shart emas.";
        return Y.javob(res, 400, { xato });
      }

      const id = crypto.randomBytes(8).toString("hex");
      const buy = { email: kim.email, mahsulot: m.id, narx: Number(m.narx),
                    holat: "kutish", at: new Date().toISOString() };
      await kv.jset("b:" + id, buy, KUN7);
      await kv.pipe([["LPUSH", "bx:index", id], ["LTRIM", "bx:index", 0, 199]]);
      const payme = paymeHavola(id, buy.narx), click = clickHavola(id, buy.narx);
      return Y.javob(res, 200, {
        ok: true, buyurtma: id, narx: buy.narx, nom: m.nom,
        tolov: { payme, click, qolda: !payme && !click },
      });
    }

    if (amal === "holat") {
      const id = String(b.buyurtma || "").slice(0, 32);
      const buy = await kv.jget("b:" + id, null);
      if (!buy || buy.email !== kim.email) return Y.javob(res, 404, { xato: "Buyurtma topilmadi." });
      const f = await Y.foydOl(kim.email);
      return Y.javob(res, 200, { ok: true, holat: buy.holat, men: Y.menKorinish(kim.email, f || kim.f) });
    }

    /* ---- admin amallari: naqd / karta o'tkazma bilan to'laganlarga ---- */
    if (amal === "bergin" || amal === "olib") {
      if (!kim.admin) return Y.javob(res, 403, { xato: "Faqat administrator." });
      const email = Y.kalit(b.email);
      const m = mahsulot(String(b.mahsulot || ""));
      if (!m) return Y.javob(res, 400, { xato: "Bunday mahsulot yo'q." });
      const f = amal === "bergin"
        ? await Y.mahsulotBer(email, m.id, { narx: m.narx, usul: "admin", kim: kim.email })
        : await Y.mahsulotOl(email, m.id);
      if (!f) return Y.javob(res, 404, { xato: amal === "bergin" ? "Bunday hisob yo'q — o'quvchi avval ro'yxatdan o'tsin." : "Bu hisobda bu mahsulot yo'q." });
      const yopildi = amal === "bergin" ? await kutayotganlarniYop(email, m.id) : 0;
      return Y.javob(res, 200, { ok: true, email, mahsulot: m.id, sotib: f.sotib || {}, yopilganBuyurtma: yopildi });
    }

    if (amal === "buyurtmalar") {
      if (!kim.admin) return Y.javob(res, 403, { xato: "Faqat administrator." });
      const ids = ((await kv.cmd("LRANGE", "bx:index", 0, 99)) || []);
      const royxat = [];
      for (const id of ids) {
        const buy = await kv.jget("b:" + id, null);
        if (buy) royxat.push({ id, email: buy.email, mahsulot: buy.mahsulot, narx: buy.narx, holat: buy.holat, at: buy.at, usul: buy.usul || null });
      }
      return Y.javob(res, 200, { ok: true, buyurtmalar: royxat });
    }

    return Y.javob(res, 400, { xato: "Noma'lum amal." });
  } catch (e) {
    return Y.kvYoq(res);
  }
};
