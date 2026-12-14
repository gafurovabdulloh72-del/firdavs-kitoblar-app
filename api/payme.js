/* Firdavs kitoblari — PAYME webhooki (Merchant API, JSON-RPC).
   Payme kassasi sozlanganda Endpoint sifatida shu manzil yoziladi:
   https://<sayt>/api/payme . Hisob maydoni (account): "buyurtma".

   Env: PAYME_KALIT (kassaning maxfiy kaliti — Payme kabinetidan),
        ixtiyoriy PAYME_TEST_KALIT (sinov kaliti ham qabul qilinsin).

   OQIM: o'quvchi ilovada "Sotib olish" bosadi → api/tolov buyurtma yaratadi
   → Payme sahifasida to'laydi → Payme shu manzilga CreateTransaction va
   PerformTransaction yuboradi → PERFORM bo'lgandagina mahsulot HISOBGA
   yoziladi. Telefon hech narsa hal qilmaydi.

   HALOL CHEGARA: protokol rasmiy hujjat bo'yicha yozilgan va testda soxta
   so'rovlar bilan tekshirilgan, lekin HAQIQIY Payme bilan hali sinalmagan —
   shartnoma va kassa ochilgach Payme'ning o'z sandbox-tekshiruvi
   (test.paycom.uz) yugurtirilishi shart. */

"use strict";

const Y = require("./_lib/yordam");
const { mahsulot } = require("./_lib/mahsulot");
const kv = Y.kv;

/* Payme xato kodlari */
const XATO = {
  auth: -32504, metod: -32601, soroq: -32600,
  buyurtmaYoq: -31050,       /* account xatolari: -31050..-31099 */
  summa: -31001, txYoq: -31003, holat: -31008,
};
function uch(uz) { return { uz, ru: uz, en: uz }; }

function kalitTogri(req) {
  const m = /^Basic\s+(.+)$/.exec(String(req.headers.authorization || ""));
  if (!m) return false;
  let parol = "";
  try { parol = Buffer.from(m[1], "base64").toString("utf8").split(":").slice(1).join(":"); }
  catch (e) { return false; }
  const k1 = process.env.PAYME_KALIT || "", k2 = process.env.PAYME_TEST_KALIT || "";
  return !!((k1 && parol === k1) || (k2 && parol === k2));
}

module.exports = async function (req, res) {
  res.setHeader("Cache-Control", "no-store");
  const b = req.body && typeof req.body === "object" ? req.body : {};
  const id = "id" in b ? b.id : null;
  const ok = (result) => res.status(200).json({ id, result });
  const xato = (code, msg, data) =>
    res.status(200).json({ id, error: { code, message: uch(msg), data } });

  if (req.method !== "POST") return res.status(405).json({ xato: "Faqat POST" });
  if (!kv.faol()) return xato(XATO.holat, "Server ombori sozlanmagan.");
  if (!process.env.PAYME_KALIT && !process.env.PAYME_TEST_KALIT)
    return xato(XATO.auth, "Payme hali ulanmagan (PAYME_KALIT yo'q).");
  if (!kalitTogri(req)) return xato(XATO.auth, "Ruxsat yo'q.");

  const metod = String(b.method || "");
  const p = b.params && typeof b.params === "object" ? b.params : {};

  try {
    /* buyurtmani account dan olish va tekshirish */
    async function buyurtmaOl(account, amount) {
      const bid = String((account && account.buyurtma) || "").slice(0, 32);
      if (!bid) return { xk: XATO.buyurtmaYoq, xm: "Buyurtma ko'rsatilmagan.", data: "buyurtma" };
      const buy = await kv.jget("b:" + bid, null);
      if (!buy) return { xk: XATO.buyurtmaYoq, xm: "Buyurtma topilmadi.", data: "buyurtma" };
      if (buy.holat === "tolandi") return { xk: XATO.buyurtmaYoq, xm: "Bu buyurtma allaqachon to'langan.", data: "buyurtma" };
      if (buy.holat === "bekor") return { xk: XATO.buyurtmaYoq, xm: "Bu buyurtma bekor qilingan.", data: "buyurtma" };
      if (amount !== undefined && Number(amount) !== Math.round(buy.narx * 100))
        return { xk: XATO.summa, xm: "Summa noto'g'ri." };
      return { bid, buy };
    }

    if (metod === "CheckPerformTransaction") {
      const r = await buyurtmaOl(p.account, p.amount);
      if (r.xk) return xato(r.xk, r.xm, r.data);
      const m = mahsulot(r.buy.mahsulot);
      return ok({ allow: true, detail: { receipt_type: 0, items: [{
        title: (m && m.nom) || r.buy.mahsulot, price: Math.round(r.buy.narx * 100), count: 1,
        code: "10899002001000000", vat_percent: 0, package_code: "1" }] } });
    }

    if (metod === "CreateTransaction") {
      const txId = String(p.id || "");
      const mavjud = await kv.jget("p:" + txId, null);
      if (mavjud) {
        if (mavjud.state !== 1) return xato(XATO.holat, "Tranzaksiya holati yaroqsiz.");
        return ok({ create_time: mavjud.create_time, transaction: txId, state: 1 });
      }
      const r = await buyurtmaOl(p.account, p.amount);
      if (r.xk) return xato(r.xk, r.xm, r.data);
      /* bitta buyurtmaga bir vaqtda bitta faol tranzaksiya */
      if (r.buy.payme && r.buy.payme !== txId) {
        const eski = await kv.jget("p:" + r.buy.payme, null);
        if (eski && eski.state === 1) return xato(XATO.holat, "Bu buyurtma bo'yicha boshqa to'lov ketmoqda.");
      }
      const tx = { buyurtma: r.bid, state: 1, amount: Number(p.amount),
                   create_time: Number(p.time) || Date.now(),
                   perform_time: 0, cancel_time: 0, reason: null };
      await kv.jset("p:" + txId, tx, 30 * 86400);
      await kv.cmd("SADD", "p:index", txId);
      r.buy.payme = txId;
      await kv.jset("b:" + r.bid, r.buy, 30 * 86400);
      return ok({ create_time: tx.create_time, transaction: txId, state: 1 });
    }

    if (metod === "PerformTransaction") {
      const txId = String(p.id || "");
      const tx = await kv.jget("p:" + txId, null);
      if (!tx) return xato(XATO.txYoq, "Tranzaksiya topilmadi.");
      if (tx.state === 2) return ok({ transaction: txId, perform_time: tx.perform_time, state: 2 });
      if (tx.state !== 1) return xato(XATO.holat, "Tranzaksiya holati yaroqsiz.");
      const buy = await kv.jget("b:" + tx.buyurtma, null);
      if (!buy) return xato(XATO.holat, "Buyurtma topilmadi.");
      /* Buyurtma shu orada BOSHQA yo'l bilan yopilgan bo'lishi mumkin:
         o'quvchi Payme sahifasini ochib qo'yib, Click bilan to'lagan yoki
         admin naqd pulga ochib bergan. Tekshirmasak, Payme keyin Perform
         yuborganda pul IKKINCHI marta yechilardi. Faqat shu tranzaksiyaning
         o'zi to'lagan holat o'tkaziladi — Payme javobni olmay qolib qayta
         yuborsa, mahsulot yana beriladi va state 2 qaytadi (xavfsiz takror). */
      if (buy.holat === "bekor")
        return xato(XATO.holat, "Bu buyurtma bekor qilingan.");
      if (buy.holat === "tolandi" &&
          (buy.usul !== "payme" || (buy.payme && buy.payme !== txId)))
        return xato(XATO.holat, "Bu buyurtma boshqa to'lov bilan yopilgan.");
      const m = mahsulot(buy.mahsulot);
      /* Hisobga narx.json dagi BUGUNGI narx emas, o'quvchidan HAQIQATDA
         yechilgan summa yoziladi: ustoz narxni o'zgartirgan bo'lsa,
         sotuv hisoboti yolg'on ko'rsatmasin. */
      await Y.mahsulotBer(buy.email, buy.mahsulot,
        { narx: buy.narx, nom: m ? m.nom : null, usul: "payme", tx: txId });
      tx.state = 2; tx.perform_time = Date.now();
      buy.holat = "tolandi"; buy.usul = "payme";
      await kv.jset("p:" + txId, tx, 180 * 86400);
      await kv.jset("b:" + tx.buyurtma, buy, 180 * 86400);
      return ok({ transaction: txId, perform_time: tx.perform_time, state: 2 });
    }

    if (metod === "CancelTransaction") {
      const txId = String(p.id || "");
      const tx = await kv.jget("p:" + txId, null);
      if (!tx) return xato(XATO.txYoq, "Tranzaksiya topilmadi.");
      if (tx.state === 1) {
        tx.state = -1;
      } else if (tx.state === 2) {
        /* to'langandan keyin qaytarish: mahsulot hisobdan olinadi */
        const buy = await kv.jget("b:" + tx.buyurtma, null);
        if (buy) {
          await Y.mahsulotOl(buy.email, buy.mahsulot);
          buy.holat = "bekor";
          await kv.jset("b:" + tx.buyurtma, buy, 180 * 86400);
        }
        tx.state = -2;
      } else {
        return ok({ transaction: txId, cancel_time: tx.cancel_time, state: tx.state });
      }
      tx.cancel_time = Date.now(); tx.reason = Number(p.reason) || null;
      await kv.jset("p:" + txId, tx, 180 * 86400);
      if (tx.state === -1) {
        const buy = await kv.jget("b:" + tx.buyurtma, null);
        if (buy && buy.holat === "kutish") { delete buy.payme; await kv.jset("b:" + tx.buyurtma, buy, KUNLAR(7)); }
      }
      return ok({ transaction: txId, cancel_time: tx.cancel_time, state: tx.state });
    }

    if (metod === "CheckTransaction") {
      const txId = String(p.id || "");
      const tx = await kv.jget("p:" + txId, null);
      if (!tx) return xato(XATO.txYoq, "Tranzaksiya topilmadi.");
      return ok({ create_time: tx.create_time, perform_time: tx.perform_time,
                  cancel_time: tx.cancel_time, transaction: txId,
                  state: tx.state, reason: tx.reason });
    }

    if (metod === "GetStatement") {
      const dan = Number(p.from) || 0, gacha = Number(p.to) || Date.now();
      const ids = ((await kv.cmd("SMEMBERS", "p:index")) || []).slice(0, 500);
      const transactions = [];
      for (const t of ids) {
        const tx = await kv.jget("p:" + t, null);
        if (!tx || tx.create_time < dan || tx.create_time > gacha) continue;
        const buy = await kv.jget("b:" + tx.buyurtma, null);
        transactions.push({
          id: t, time: tx.create_time, amount: tx.amount,
          account: { buyurtma: tx.buyurtma },
          create_time: tx.create_time, perform_time: tx.perform_time,
          cancel_time: tx.cancel_time, transaction: t, state: tx.state,
          reason: tx.reason, receivers: null,
        });
      }
      return ok({ transactions });
    }

    return xato(XATO.metod, "Bunday metod yo'q.");
  } catch (e) {
    return xato(XATO.holat, "Server ombori javob bermayapti.");
  }
};

function KUNLAR(n) { return n * 86400; }
