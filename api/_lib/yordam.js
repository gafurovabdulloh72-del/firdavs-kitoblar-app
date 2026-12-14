/* Firdavs kitoblari — server yordamchilari: hisob ombori, sessiya, parol,
   kirish nomini birlashtirish, tezlik chegarasi.

   HALOLLIK QOIDALARI (o'zgarmaydi):
   - Parol faqat scrypt izi (hash) bo'lib saqlanadi, ochiq hech qayerda yo'q.
   - Sessiya tokeni tasodifiy 32 bayt; omborda token → email bo'lib turadi,
     muddati o'tsa Redis o'zi o'chiradi (EX).
   - Server javobida hech qachon parol izi, tuz yoki tiklash kodi izi
     qaytarilmaydi. */

"use strict";

const crypto = require("crypto");
const kv = require("./kv");

const SIYOSAT = {
  parolMin: 8,
  sessiyaKun: 30,
  urinishMax: 5,
  qulfSoniya: [30, 60, 300, 900],
};

const ODDIY = ["12345678", "parol123", "password", "qwerty123", "11111111",
  "firdavs1", "abcd1234", "123456789", "parol1234", "admin123"];

/* ---------- kirish nomi (app/hisob.js bilan BIR XIL qoidalar) ---------- */
function telNorm(v) {
  const s = String(v || "").trim();
  if (!/^[+\d][\d\s()\-.]*$/.test(s)) return null;
  let d = s.replace(/\D/g, "");
  if (!d) return null;
  if (s.charAt(0) !== "+") {
    if (d.length === 9) d = "998" + d;
    else if (d.length === 10 && d.charAt(0) === "0") d = "998" + d.slice(1);
  }
  if (d.length < 9 || d.length > 15) return null;
  return "+" + d;
}
function kalit(v) {
  const s = String(v || "").trim();
  return telNorm(s) || s.toLowerCase();
}
function emailTekshir(e) {
  e = String(e || "").trim();
  if (!e) return "Pochta yoki telefon raqamini yozing.";
  if (e.indexOf("@") < 0 && /\d/.test(e)) {
    if (!telNorm(e)) return "Telefon raqami to'g'ri emas. Masalan: +998 90 123 45 67";
    return null;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return "Pochta manzili to'g'ri emas.";
  if (e.length > 180) return "Pochta manzili juda uzun.";
  return null;
}
function parolTekshir(p) {
  p = String(p || "");
  if (p.length < SIYOSAT.parolMin) return "Parol kamida " + SIYOSAT.parolMin + " ta belgidan iborat bo'lsin.";
  if (p.length > 200) return "Parol juda uzun.";
  if (!/[^\d\s]/.test(p)) return "Parolda kamida bitta harf bo'lsin.";
  if (!/\d/.test(p)) return "Parolda kamida bitta raqam bo'lsin.";
  if (/^(.)\1+$/.test(p)) return "Parol juda oddiy — belgilar takrorlanmasin.";
  if (ODDIY.indexOf(p.toLowerCase()) >= 0) return "Bu parol keng tarqalgan. Boshqasini tanlang.";
  return null;
}

/* ---------- parol izi: scrypt (xotira talab qiladi — GPU bilan ham qimmat) ---------- */
function tuz() { return crypto.randomBytes(16).toString("base64"); }
function iz(parol, salt) {
  return crypto.scryptSync(String(parol), String(salt), 32, { N: 16384, r: 8, p: 1 }).toString("base64");
}
function teng(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
function token() { return crypto.randomBytes(32).toString("base64url"); }

/* ---------- hisob ombori ----------
   h:<kalit>  → {ism, salt, hash, rol, sotib:{}, yaratildi, kodSalt?, kodHash?}
   h:index    → SET (barcha kalitlar — admin ro'yxati uchun)
   s:<token>  → kalit (EX sessiyaKun) */
async function foydOl(email) { return kv.jget("h:" + email, null); }
async function foydYoz(email, f) {
  await kv.jset("h:" + email, f);
  await kv.cmd("SADD", "h:index", email);
}

/* ADMIN_EMAIL (vergul bilan bir nechta) — shu pochtalar admin bo'ladi.
   Demak admin bo'lish uchun Vercel sozlamasiga kirish kerak, kod yoki
   ombor yozuvini o'zgartirishning o'zi yetmaydi. */
function adminmiEmail(email) {
  return String(process.env.ADMIN_EMAIL || "").toLowerCase().split(",")
    .map((s) => kalit(s.trim())).filter(Boolean).indexOf(email) >= 0;
}
function rol(email, f) { return adminmiEmail(email) ? "admin" : (f && f.rol === "admin" ? "admin" : "oquvchi"); }

async function sessiyaYarat(email) {
  const t = token();
  await kv.pipe([
    ["SET", "s:" + t, email, "EX", SIYOSAT.sessiyaKun * 86400],
    ["SADD", "st:" + email, t],
    ["EXPIRE", "st:" + email, SIYOSAT.sessiyaKun * 86400],
  ]);
  return { token: t, exp: Date.now() + SIYOSAT.sessiyaKun * 864e5 };
}

/* Parol almashganda / tiklanganda BOSHQA qurilmalardagi sessiyalar tushadi. */
async function sessiyalarniOchir(email) {
  const lar = (await kv.cmd("SMEMBERS", "st:" + email)) || [];
  const b = lar.map((t) => ["DEL", "s:" + t]);
  b.push(["DEL", "st:" + email]);
  await kv.pipe(b);
}

/* So'rovdan foydalanuvchi: Authorization: Bearer <token>.
   null = kirilmagan (xato emas — ko'p joyda mehmonga ham javob bor). */
async function kimSorayapti(req) {
  const m = /^Bearer\s+([\w.-]{20,100})$/.exec(String(req.headers.authorization || ""));
  if (!m) return null;
  const email = await kv.cmd("GET", "s:" + m[1]);
  if (!email) return null;
  const f = await foydOl(email);
  if (!f) return null;
  return { email, f, token: m[1], rol: rol(email, f), admin: rol(email, f) === "admin" };
}

/* Hisob o'chirilganda undan iz qolmasin: like va izohlari ham ketsin.
   Maxfiylik sahifasida "o'z izohingizni istalgan payt o'chira olasiz"
   deyilgan — hisob o'chgandan keyin odam buni qila olmaydi, demak
   o'chirishning o'zi tozalashi kerak. Qaysi darsga tegilgani alohida
   ro'yxatda turadi (lku:/izu:), aks holda butun darslar ro'yxatini
   aylanib chiqishga to'g'ri kelardi va funksiya vaqti yetmasdi. */
async function izlariniTozala(email) {
  const lk = (await kv.cmd("SMEMBERS", "lku:" + email)) || [];
  const b = lk.map((d) => ["SREM", "lk:" + d, email]);
  b.push(["DEL", "lku:" + email]);
  await kv.pipe(b);
  const iz = ((await kv.cmd("SMEMBERS", "izu:" + email)) || []).slice(0, 200);
  let ochdi = 0;
  for (const d of iz) {
    const xom = (await kv.cmd("LRANGE", "iz:" + d, 0, 199)) || [];
    const qoladi = xom.filter((x) => {
      try { return JSON.parse(x).email !== email; } catch (e) { return true; }
    });
    if (qoladi.length === xom.length) continue;
    ochdi += xom.length - qoladi.length;
    const buyruq = [["DEL", "iz:" + d]];
    if (qoladi.length) buyruq.push(["RPUSH", "iz:" + d].concat(qoladi));
    await kv.pipe(buyruq);
  }
  await kv.cmd("DEL", "izu:" + email);
  return ochdi;
}

/* Mijozga qaytariladigan ko'rinish — parol izisiz. */
function menKorinish(email, f) {
  return {
    email, ism: f.ism || "", rol: rol(email, f),
    sotib: f.sotib || {}, yaratildi: f.yaratildi || null,
    kodBor: !!f.kodHash,
  };
}

/* Sotib olingan narsani yozish/olib tashlash — bitta joyda, to'lov ham,
   admin ham shu orqali yuradi (yozuvda KIM berganini saqlaymiz). */
async function mahsulotBer(email, mahsulotId, info) {
  const f = await foydOl(email);
  if (!f) return null;
  f.sotib = f.sotib || {};
  f.sotib[mahsulotId] = Object.assign({ sana: new Date().toISOString() }, info || {});
  await foydYoz(email, f);
  return f;
}
async function mahsulotOl(email, mahsulotId) {
  const f = await foydOl(email);
  if (!f || !f.sotib || !f.sotib[mahsulotId]) return null;
  delete f.sotib[mahsulotId];
  await foydYoz(email, f);
  return f;
}
function videoOchiqmi(f, juz) {
  const s = (f && f.sotib) || {};
  const bosq = juz <= 2 ? juz : 3;
  return !!(s["video-hammasi"] || s["video-" + bosq]);
}
function pullikmi(f) { return !!(f && f.sotib && Object.keys(f.sotib).length); }

/* ---------- HTTP mayda-chuydalari ---------- */
function ip(req) {
  return String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "nomalum";
}
function javob(res, kod, tana) { return res.status(kod).json(tana); }
/* KV yo'q/yiqildi — yolg'on "ok" emas, ochiq 503. */
function kvYoq(res) {
  return javob(res, 503, { xato: "Server ombori sozlanmagan yoki javob bermayapti.", kod: "ombor" });
}

module.exports = {
  SIYOSAT, kv,
  telNorm, kalit, emailTekshir, parolTekshir,
  tuz, iz, teng, token,
  foydOl, foydYoz, adminmiEmail, rol, sessiyaYarat, sessiyalarniOchir, kimSorayapti, menKorinish,
  izlariniTozala,
  mahsulotBer, mahsulotOl, videoOchiqmi, pullikmi,
  ip, javob, kvYoq,
};
