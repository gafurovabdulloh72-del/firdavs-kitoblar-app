/* Firdavs kitoblari — CLICK webhooki (SHOP API: Prepare + Complete).
   Click kabinetida Prepare URL va Complete URL sifatida shu manzil yoziladi:
   https://<sayt>/api/click  (ikkalasiga bitta manzil — action farqlaydi).

   Env: CLICK_SERVICE_ID, CLICK_SECRET_KEY (imzo uchun),
        CLICK_MERCHANT_ID (to'lov havolasi uchun, api/tolov.js ishlatadi).

   Imzo (rasmiy hujjat bo'yicha):
     prepare : md5(click_trans_id + service_id + SECRET + merchant_trans_id + amount + action + sign_time)
     complete: md5(click_trans_id + service_id + SECRET + merchant_trans_id + merchant_prepare_id + amount + action + sign_time)

   HALOL CHEGARA: haqiqiy Click bilan hali sinalmagan (shartnoma yo'q) —
   kassa ochilgach Click'ning test to'lovi bilan tekshirilishi shart. */

"use strict";

const crypto = require("crypto");
const Y = require("./_lib/yordam");
const { mahsulot } = require("./_lib/mahsulot");
const kv = Y.kv;

const md5 = (s) => crypto.createHash("md5").update(s, "utf8").digest("hex");

module.exports = async function (req, res) {
  res.setHeader("Cache-Control", "no-store");
  const b = req.body && typeof req.body === "object" ? req.body : {};
  const J = (o) => res.status(200).json(Object.assign({
    click_trans_id: Number(b.click_trans_id) || 0,
    merchant_trans_id: String(b.merchant_trans_id || ""),
  }, o));

  if (req.method !== "POST") return res.status(405).json({ error: -8, error_note: "Faqat POST" });
  if (!kv.faol()) return J({ error: -7, error_note: "Server ombori sozlanmagan" });
  const SECRET = process.env.CLICK_SECRET_KEY || "";
  const SID = process.env.CLICK_SERVICE_ID || "";
  if (!SECRET || !SID) return J({ error: -7, error_note: "Click hali ulanmagan" });

  const action = Number(b.action);
  const bid = String(b.merchant_trans_id || "").slice(0, 32);

  /* imzo tekshiruvi — birinchi */
  const asos = String(b.click_trans_id) + SID + SECRET + bid +
    (action === 1 ? String(b.merchant_prepare_id) : "") +
    String(b.amount) + String(action) + String(b.sign_time);
  if (String(b.service_id) !== SID || md5(asos) !== String(b.sign_string || "").toLowerCase())
    return J({ error: -1, error_note: "SIGN CHECK FAILED" });

  try {
    const buy = await kv.jget("b:" + bid, null);
    if (!buy) return J({ error: -5, error_note: "Buyurtma topilmadi" });
    if (Math.abs(Number(b.amount) - buy.narx) > 0.01)
      return J({ error: -2, error_note: "Summa noto'g'ri" });

    if (action === 0) {                                   /* PREPARE */
      if (buy.holat === "tolandi") return J({ error: -4, error_note: "Allaqachon to'langan" });
      if (buy.holat === "bekor") return J({ error: -9, error_note: "Buyurtma bekor qilingan" });
      const prep = Math.floor(Date.now() / 1000);
      buy.click = { prep, trans: Number(b.click_trans_id) || 0 };
      await kv.jset("b:" + bid, buy, 30 * 86400);
      return J({ merchant_prepare_id: prep, error: 0, error_note: "Success" });
    }

    if (action === 1) {                                   /* COMPLETE */
      if (!buy.click || Number(b.merchant_prepare_id) !== buy.click.prep)
        return J({ error: -6, error_note: "Tranzaksiya topilmadi" });
      /* Click to'lovni bekor qilgan bo'lsa error maydoni manfiy keladi */
      if (Number(b.error) < 0) {
        buy.holat = "bekor";
        await kv.jset("b:" + bid, buy, 30 * 86400);
        return J({ error: -9, error_note: "To'lov bekor qilindi" });
      }
      if (buy.holat === "tolandi")
        return J({ merchant_confirm_id: buy.click.prep, error: -4, error_note: "Allaqachon to'langan" });
      const m = mahsulot(buy.mahsulot);
      /* Yechilgan summa yoziladi (api/payme.js dagidek izoh). */
      await Y.mahsulotBer(buy.email, buy.mahsulot,
        { narx: buy.narx, nom: m ? m.nom : null, usul: "click", tx: String(b.click_trans_id || "") });
      buy.holat = "tolandi"; buy.usul = "click";
      await kv.jset("b:" + bid, buy, 180 * 86400);
      return J({ merchant_confirm_id: buy.click.prep, error: 0, error_note: "Success" });
    }

    return J({ error: -3, error_note: "Action noto'g'ri" });
  } catch (e) {
    return J({ error: -7, error_note: "Server ombori javob bermayapti" });
  }
};
