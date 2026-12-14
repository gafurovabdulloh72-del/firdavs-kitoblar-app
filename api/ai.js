/* Firdavs kitoblari — AI ustoz orqa tomoni (Vercel serverless funksiyasi).
   NEGA SERVER KERAK: Gemini API kaliti brauzerga tushsa, uni istalgan
   o'quvchi DevTools dan ko'chirib olardi. Kalit shu yerda — Vercel'ning
   muhit o'zgaruvchisida (GEMINI_API_KEY) turadi va hech qachon javobda
   qaytarilmaydi. Ilovaning o'zi statikligicha qoladi.

   Sozlash (admin, bir marta):
     Vercel → Project → Settings → Environment Variables:
       GEMINI_API_KEY  = AIza...   (majburiy; aistudio.google.com/apikey)
       GEMINI_MODEL    = gemini-2.5-flash   (ixtiyoriy)
       AI_FAOL         = 0         (ixtiyoriy — vaqtincha o'chirish)
   So'ng "Redeploy". Holatni ilovadagi Admin paneli ko'rsatadi.

   DIQQAT: to'lov tekshiruvi hozircha mijoz tomonida (REJA.md dagi
   hujjatlashtirilgan cheklov) — shuning uchun bu funksiya o'z
   himoyasini ham olib yuradi: IP bo'yicha tezlik chegarasi, xabar
   soni/uzunligi chegarasi, model oq ro'yxati. */

"use strict";

const Y = require("./_lib/yordam");
const kv = Y.kv;

const MODELLAR = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-pro"];

/* IP bo'yicha tezlik chegarasi — issiq lambda ichida, kafolatsiz, lekin
   ommaviy suiiste'molni arzonlashtiradi: daqiqasiga 10, kuniga 400 so'rov.
   KV (Upstash) sozlangan bo'lsa bu zaxira bo'lib qoladi — asosiy chegara
   Redis'da, server qayta ko'tarilganda ham NOLLANMAYDI. */
const DAQIQA = new Map(), KUN = new Map();
function chegara(ip) {
  const endi = Date.now();
  const d = DAQIQA.get(ip) || { t: endi, n: 0 };
  if (endi - d.t > 60e3) { d.t = endi; d.n = 0; }
  const k = KUN.get(ip) || { t: endi, n: 0 };
  if (endi - k.t > 864e5) { k.t = endi; k.n = 0; }
  d.n++; k.n++;
  DAQIQA.set(ip, d); KUN.set(ip, k);
  if (DAQIQA.size > 5000) DAQIQA.clear();
  if (KUN.size > 20000) KUN.clear();
  return d.n <= 10 && k.n <= 400;
}

const TIZIM =
  "Sen «Firdavs kitoblari» ilovasidagi arab tili ustozisan. O'quvchilar " +
  "Madina universitetining «Durus al-lug'a» (Madina kitoblari, 1-4 jild) " +
  "darsliklari bo'yicha arab tilini o'rganishadi.\n" +
  "QOIDALAR:\n" +
  "1. Faqat o'zbek tilida (lotin alifbosida) javob ber; arabcha misollar " +
  "to'liq harakatlar bilan yozilsin.\n" +
  "2. Qisqa va aniq bo'l: 2-6 jumla, kerak bo'lsa 2-3 misol. Uzun " +
  "ma'ruza o'qima.\n" +
  "3. O'quvchi xato qilsa, avval xatoni mehribonlik bilan ko'rsat, " +
  "keyin to'g'risini tushuntir.\n" +
  "4. Savol darslikdan tashqarida bo'lsa ham arab tiliga oid bo'lsa javob " +
  "ber; arab tili va islomiy matnlarni o'qishga aloqasi yo'q mavzularga " +
  "(siyosat, dasturlash, tibbiyot va h.k.) «Men faqat arab tili bo'yicha " +
  "yordam bera olaman» deb javob ber.\n" +
  "5. Hech qachon fatvo berma, diniy hukm chiqarma — faqat til o'rgat.\n" +
  "6. Tarjima so'ralsa: avval tarjima, keyin bitta qisqa izoh (so'z " +
  "turkumi, bob yoki qoida).";

module.exports = async function (req, res) {
  res.setHeader("Cache-Control", "no-store");
  const KALIT = process.env.GEMINI_API_KEY || "";
  const MODEL = MODELLAR.indexOf(process.env.GEMINI_MODEL) >= 0
    ? process.env.GEMINI_MODEL : MODELLAR[0];
  const FAOL = KALIT && process.env.AI_FAOL !== "0";

  if (req.method === "GET")
    return res.status(200).json({ ok: true, faol: !!FAOL, model: FAOL ? MODEL : null });
  if (req.method !== "POST")
    return res.status(405).json({ xato: "Faqat GET yoki POST" });
  if (!FAOL)
    return res.status(503).json({ xato: "AI hali sozlanmagan", kod: "sozlanmagan" });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "nomalum";
  if (!chegara(ip))
    return res.status(429).json({ xato: "Juda tez-tez so'rov. Bir daqiqadan so'ng urinib ko'ring.", kod: "tezlik" });

  /* HISOB SERVERI FAOL BO'LSA — "pullikmi" endi SERVERDA tekshiriladi
     (REJA.md dagi "mijoz tomonidagi tekshiruv" chegarasi shu bilan yopildi):
     token yo'q yoki pullik emas — AI ochilmaydi, DevTools ham yordam bermaydi.
     Kunlik hisob ham Redis'da: localStorage tozalash foyda bermaydi. */
  if (kv.faol()) {
    try {
      const kim = await Y.kimSorayapti(req);
      if (!kim) return res.status(401).json({ xato: "AI ustoz uchun hisobga kiring.", kod: "kirish" });
      if (!kim.admin && !Y.pullikmi(kim.f))
        return res.status(403).json({ xato: "AI ustoz video darslik olgan o'quvchilarga ochiladi.", kod: "tarif" });
      if (!kim.admin && !(await kv.chegara("cx:ai:" + kim.email, 40, 86400)))
        return res.status(429).json({ xato: "Bugungi 40 ta savol tugadi — ertaga yana davom etasiz.", kod: "kunlik" });
      if (!(await kv.chegara("cx:aip:" + ip, 10, 60)))
        return res.status(429).json({ xato: "Juda tez-tez so'rov. Bir daqiqadan so'ng urinib ko'ring.", kod: "tezlik" });
    } catch (e) {
      return res.status(503).json({ xato: "Server ombori javob bermayapti.", kod: "ombor" });
    }
  }

  const b = req.body && typeof req.body === "object" ? req.body : {};
  const xabarlar = Array.isArray(b.xabarlar) ? b.xabarlar.slice(-24) : [];
  if (!xabarlar.length) return res.status(400).json({ xato: "Xabar yo'q" });

  const contents = [];
  for (const x of xabarlar) {
    const matn = String((x && x.matn) || "").slice(0, 1500).trim();
    if (!matn) continue;
    contents.push({ role: x.rol === "ai" ? "model" : "user", parts: [{ text: matn }] });
  }
  if (!contents.length || contents[contents.length - 1].role !== "user")
    return res.status(400).json({ xato: "Oxirgi xabar o'quvchiniki bo'lishi kerak" });

  /* dars konteksti — tizim ko'rsatmasiga qo'shiladi */
  let tizim = TIZIM;
  const dars = String(b.dars || "").slice(0, 120).trim();
  const sozlar = String(b.sozlar || "").slice(0, 4000).trim();
  if (dars) tizim += "\nO'quvchi hozir shu darsda: " + dars + ".";
  if (sozlar) tizim += "\nShu darsning lug'ati (arabcha=tarjima): " + sozlar;

  try {
    const g = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": KALIT },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: tizim }] },
          contents,
          generationConfig: { maxOutputTokens: 1024, temperature: 0.4 },
          safetySettings: [
            { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
            { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
            { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_LOW_AND_ABOVE" },
            { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" }
          ]
        })
      }
    );
    if (!g.ok) {
      /* Google xatosining matnini o'quvchiga oshkor qilmaymiz (kalit izi
         bo'lishi mumkin) — faqat turkumini qaytaramiz. */
      const kod = g.status === 429 ? "band" : "xizmat";
      return res.status(502).json({
        xato: kod === "band"
          ? "AI hozir band — bir ozdan so'ng urinib ko'ring."
          : "AI xizmatida nosozlik. Keyinroq urinib ko'ring.",
        kod
      });
    }
    const j = await g.json();
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    const javob = parts.map((p) => p.text || "").join("").trim();
    if (!javob)
      return res.status(502).json({ xato: "AI javob bermadi. Savolni boshqacha so'rab ko'ring.", kod: "bosh" });
    return res.status(200).json({ ok: true, javob });
  } catch (e) {
    return res.status(502).json({ xato: "AI xizmatiga ulanib bo'lmadi.", kod: "ulanish" });
  }
};
