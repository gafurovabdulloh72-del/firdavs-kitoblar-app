/* Firdavs kitoblari — SERVER testlari (api/*.js funksiyalari).
   Tarmoq kerak emas: Upstash o'rniga soxta Redis (global.fetch tutib
   olinadi), Gemini o'rniga soxta javob. Yugurtirish:
     node tools/test/server.test.js */

"use strict";

const crypto = require("crypto");

/* ---------- muhit (require'lardan OLDIN) ---------- */
process.env.KV_REST_API_URL = "https://fake-kv.test";
process.env.KV_REST_API_TOKEN = "test-token";
process.env.ADMIN_EMAIL = "admin@firdavs.uz";
process.env.PAYME_MERCHANT_ID = "merch123";
process.env.PAYME_KALIT = "payme-sir";
process.env.CLICK_SERVICE_ID = "777";
process.env.CLICK_MERCHANT_ID = "555";
process.env.CLICK_SECRET_KEY = "click-sir";
process.env.GEMINI_API_KEY = "test-gemini";

/* ---------- soxta Redis ---------- */
const DB = new Map();     // kalit -> {v, exp?} ; set -> {s:Set} ; list -> {l:[]}
function tirikmi(k) {
  const x = DB.get(k);
  if (!x) return null;
  if (x.exp && Date.now() > x.exp) { DB.delete(k); return null; }
  return x;
}
function redis(args) {
  const [cmd, k, ...rest] = args;
  switch (cmd) {
    case "GET": { const x = tirikmi(k); return x ? x.v : null; }
    case "SET": {
      const v = rest[0];
      let exp;
      const i = rest.indexOf("EX");
      if (i >= 0) exp = Date.now() + Number(rest[i + 1]) * 1000;
      DB.set(k, { v, exp });
      return "OK";
    }
    case "DEL": { const bor = tirikmi(k) ? 1 : 0; DB.delete(k); return bor; }
    case "INCR": {
      const x = tirikmi(k);
      const n = (x ? Number(x.v) : 0) + 1;
      DB.set(k, { v: String(n), exp: x && x.exp });
      return n;
    }
    case "EXPIRE": { const x = tirikmi(k); if (x) { x.exp = Date.now() + Number(rest[0]) * 1000; return 1; } return 0; }
    case "TTL": { const x = tirikmi(k); if (!x) return -2; if (!x.exp) return -1; return Math.ceil((x.exp - Date.now()) / 1000); }
    case "SADD": { let x = tirikmi(k); if (!x || !x.s) { x = { s: new Set() }; DB.set(k, x); } const b = x.s.has(rest[0]) ? 0 : 1; x.s.add(rest[0]); return b; }
    case "SREM": { const x = tirikmi(k); if (!x || !x.s) return 0; return x.s.delete(rest[0]) ? 1 : 0; }
    case "SMEMBERS": { const x = tirikmi(k); return x && x.s ? [...x.s] : []; }
    case "SISMEMBER": { const x = tirikmi(k); return x && x.s && x.s.has(rest[0]) ? 1 : 0; }
    case "SCARD": { const x = tirikmi(k); return x && x.s ? x.s.size : 0; }
    case "LPUSH": { let x = tirikmi(k); if (!x || !x.l) { x = { l: [] }; DB.set(k, x); } for (const v of rest) x.l.unshift(v); return x.l.length; }
    case "RPUSH": { let x = tirikmi(k); if (!x || !x.l) { x = { l: [] }; DB.set(k, x); } for (const v of rest) x.l.push(v); return x.l.length; }
    case "LTRIM": { const x = tirikmi(k); if (x && x.l) x.l = x.l.slice(Number(rest[0]), Number(rest[1]) + 1); return "OK"; }
    case "LRANGE": { const x = tirikmi(k); if (!x || !x.l) return []; const b = Number(rest[1]); return x.l.slice(Number(rest[0]), b < 0 ? undefined : b + 1); }
    case "ECHO": return k;
    default: throw new Error("soxta redisda yo'q: " + cmd);
  }
}

let geminiSoni = 0;
global.fetch = async function (url, opts) {
  url = String(url);
  if (url.startsWith("https://fake-kv.test")) {
    const tana = JSON.parse(opts.body);
    const natija = url.endsWith("/pipeline")
      ? tana.map((a) => ({ result: redis(a) }))
      : { result: redis(tana) };
    return { ok: true, status: 200, json: async () => natija };
  }
  if (url.indexOf("generativelanguage.googleapis.com") >= 0) {
    geminiSoni++;
    return { ok: true, status: 200, json: async () => ({
      candidates: [{ content: { parts: [{ text: "Salom! Bu — soxta AI javobi." }] } }] }) };
  }
  throw new Error("test tarmoqqa chiqdi: " + url);
};

/* ---------- soxta req/res ---------- */
function soxtaRes() {
  const r = { kod: 0, tana: null, sarlavha: {} };
  r.setHeader = (k, v) => { r.sarlavha[k] = v; };
  r.status = (k) => { r.kod = k; return r; };
  r.json = (t) => { r.tana = t; return r; };
  return r;
}
async function chaqir(handler, { method = "POST", body, token, query, headers } = {}) {
  const req = { method, body, query: query || {}, headers: Object.assign({
    "x-forwarded-for": "203.0.113.7" }, headers || {}) };
  if (token) req.headers.authorization = "Bearer " + token;
  const res = soxtaRes();
  await handler(req, res);
  return res;
}

const hisob = require("../../api/hisob");
const tolov = require("../../api/tolov");
const payme = require("../../api/payme");
const click = require("../../api/click");
const video = require("../../api/video");
const ai = require("../../api/ai");

let ok = 0, fail = 0;
function t(nom, shart, izoh) {
  if (shart) { ok++; console.log("ok - " + nom); }
  else { fail++; console.log("FAIL - " + nom + (izoh ? " :: " + JSON.stringify(izoh).slice(0, 300) : "")); }
}

(async () => {
  /* 1. holat */
  let r = await chaqir(hisob, { method: "GET" });
  t("hisob GET: faol", r.tana && r.tana.ok && r.tana.faol === true, r.tana);

  /* 2. ro'yxat */
  r = await chaqir(hisob, { body: { amal: "royxat", ism: "Abdulloh", email: "oquvchi@test.uz", parol: "Dars2026x" } });
  t("royxat: ok + token + men", r.tana && r.tana.ok && r.tana.token && r.tana.men.rol === "oquvchi", r.tana);
  const oTok = r.tana.token;

  r = await chaqir(hisob, { body: { amal: "royxat", ism: "A", email: "oquvchi@test.uz", parol: "Dars2026x" } });
  t("royxat: qisqa ism rad", r.kod === 400, r.tana);
  r = await chaqir(hisob, { body: { amal: "royxat", ism: "Abdulloh", email: "oquvchi@test.uz", parol: "Dars2026x" } });
  t("royxat: takror pochta rad", r.kod === 400 && /allaqachon/.test(r.tana.xato), r.tana);
  r = await chaqir(hisob, { body: { amal: "royxat", ism: "Abdulloh", email: "x@test.uz", parol: "12345678" } });
  t("royxat: harfsiz parol rad", r.kod === 400, r.tana);

  /* admin — ADMIN_EMAIL dan */
  r = await chaqir(hisob, { body: { amal: "royxat", ism: "Ustoz", email: "admin@firdavs.uz", parol: "Ustoz2026x" } });
  t("royxat: ADMIN_EMAIL → rol admin", r.tana && r.tana.ok && r.tana.men.rol === "admin", r.tana);
  const aTok = r.tana.token;

  /* telefon raqam normalizatsiyasi: 90 123 45 68 = +998901234568 */
  r = await chaqir(hisob, { body: { amal: "royxat", ism: "Telefonchi", email: "90 123-45-68", parol: "Tel2026xx" } });
  t("royxat: telefon normalangan", r.tana && r.tana.ok && r.tana.men.email === "+998901234568", r.tana);

  /* 3. kirish: xato parol ×5 → qulf */
  for (let i = 0; i < 5; i++)
    r = await chaqir(hisob, { body: { amal: "kirish", email: "oquvchi@test.uz", parol: "notogri1" } });
  t("kirish: 5 xatodan keyin qulf", r.tana && (r.tana.qulf > 0 || r.tana.kod === "qulf"), r.tana);
  r = await chaqir(hisob, { body: { amal: "kirish", email: "oquvchi@test.uz", parol: "Dars2026x" } });
  t("kirish: qulf paytida to'g'ri parol ham kirmaydi", r.kod === 429 && r.tana.kod === "qulf", r.tana);
  DB.delete("qk:oquvchi@test.uz");
  r = await chaqir(hisob, { body: { amal: "kirish", email: "oquvchi@test.uz", parol: "Dars2026x" } });
  t("kirish: qulf o'tgach to'g'ri parol kiradi", r.tana && r.tana.ok && r.tana.token, r.tana);

  /* 4. me */
  r = await chaqir(hisob, { method: "GET", token: oTok });
  t("GET + token: men qaytadi", r.tana && r.tana.men && r.tana.men.email === "oquvchi@test.uz", r.tana);

  /* 5. tiklash kodi */
  r = await chaqir(hisob, { body: { amal: "tiklashkod" }, token: oTok });
  const kod = r.tana && r.tana.kod;
  t("tiklashkod: kod bir marta beriladi", !!kod && /^[A-Z2-9-]{14}$/.test(kod), r.tana);
  r = await chaqir(hisob, { body: { amal: "kodtikla", email: "oquvchi@test.uz", kod: "AAAA-AAAA-AAAA", yangiParol: "Yangi2026x" } });
  t("kodtikla: noto'g'ri kod rad", r.kod === 401, r.tana);
  r = await chaqir(hisob, { body: { amal: "kodtikla", email: "oquvchi@test.uz", kod, yangiParol: "Yangi2026x" } });
  t("kodtikla: to'g'ri kod bilan parol almashdi", r.tana && r.tana.ok, r.tana);
  r = await chaqir(hisob, { method: "GET", token: oTok });
  t("kodtikla: eski sessiyalar tushdi", r.tana && !r.tana.men, r.tana);
  r = await chaqir(hisob, { body: { amal: "kirish", email: "oquvchi@test.uz", parol: "Yangi2026x" } });
  const oTok2 = r.tana && r.tana.token;
  t("yangi parol bilan kirish", !!oTok2, r.tana);

  /* 6. buyurtma */
  r = await chaqir(tolov, { body: { amal: "buyurtma", mahsulot: "video-1" }, token: oTok2 });
  t("buyurtma: payme havolasi bor", r.tana && r.tana.ok && /checkout\.paycom\.uz/.test(r.tana.tolov.payme), r.tana);
  t("buyurtma: click havolasi bor", r.tana && /my\.click\.uz/.test(r.tana.tolov.click), r.tana);
  const buyId = r.tana.buyurtma;
  r = await chaqir(tolov, { body: { amal: "buyurtma", mahsulot: "video-2" }, token: oTok2 });
  t("buyurtma: 'tayyorlanmoqda' mahsulot rad", r.kod === 400, r.tana);
  r = await chaqir(tolov, { body: { amal: "buyurtma", mahsulot: "video-1" } });
  t("buyurtma: tokensiz rad", r.kod === 401, r.tana);

  /* 7. Payme oqimi */
  const pAuth = { authorization: "Basic " + Buffer.from("Paycom:payme-sir").toString("base64") };
  const summa = 149000 * 100;
  r = await chaqir(payme, { body: { id: 1, method: "CheckPerformTransaction", params: { amount: summa, account: { buyurtma: buyId } } }, headers: pAuth });
  t("payme Check: allow", r.tana && r.tana.result && r.tana.result.allow === true, r.tana);
  r = await chaqir(payme, { body: { id: 2, method: "CheckPerformTransaction", params: { amount: 5, account: { buyurtma: buyId } } }, headers: pAuth });
  t("payme Check: summa xato kodi -31001", r.tana && r.tana.error && r.tana.error.code === -31001, r.tana);
  r = await chaqir(payme, { body: { id: 3, method: "CreateTransaction", params: { id: "ptx1", time: Date.now(), amount: summa, account: { buyurtma: buyId } } }, headers: pAuth });
  t("payme Create: state 1", r.tana && r.tana.result && r.tana.result.state === 1, r.tana);
  r = await chaqir(payme, { body: { id: 4, method: "PerformTransaction", params: { id: "ptx1" } }, headers: pAuth });
  t("payme Perform: state 2", r.tana && r.tana.result && r.tana.result.state === 2, r.tana);
  r = await chaqir(hisob, { method: "GET", token: oTok2 });
  t("payme Perform → mahsulot HISOBDA", r.tana && r.tana.men && !!r.tana.men.sotib["video-1"], r.tana && r.tana.men);
  r = await chaqir(payme, { body: { id: 5, method: "PerformTransaction", params: { id: "ptx1" } }, headers: pAuth });
  t("payme Perform: idempotent", r.tana && r.tana.result && r.tana.result.state === 2, r.tana);
  r = await chaqir(payme, { body: { id: 6, method: "CheckTransaction", params: { id: "ptx1" } }, headers: pAuth });
  t("payme CheckTransaction", r.tana && r.tana.result && r.tana.result.perform_time > 0, r.tana);
  r = await chaqir(payme, { body: { id: 7, method: "CreateTransaction", params: { id: "ptx9", time: Date.now(), amount: summa, account: { buyurtma: "yoq" } } }, headers: pAuth });
  t("payme: yo'q buyurtma -31050", r.tana && r.tana.error && r.tana.error.code === -31050, r.tana);
  r = await chaqir(payme, { body: { id: 8, method: "PerformTransaction", params: { id: "ptx1" } }, headers: { authorization: "Basic " + Buffer.from("Paycom:notogri").toString("base64") } });
  t("payme: noto'g'ri kalit -32504", r.tana && r.tana.error && r.tana.error.code === -32504, r.tana);

  /* qaytarish: state 2 → -2, mahsulot olinadi */
  r = await chaqir(payme, { body: { id: 9, method: "CancelTransaction", params: { id: "ptx1", reason: 5 } }, headers: pAuth });
  t("payme Cancel: state -2", r.tana && r.tana.result && r.tana.result.state === -2, r.tana);
  r = await chaqir(hisob, { method: "GET", token: oTok2 });
  t("payme Cancel → mahsulot hisobdan OLINDI", r.tana && r.tana.men && !r.tana.men.sotib["video-1"], r.tana && r.tana.men);

  /* 8. Click oqimi — yangi buyurtma */
  r = await chaqir(tolov, { body: { amal: "buyurtma", mahsulot: "video-1" }, token: oTok2 });
  const buy2 = r.tana.buyurtma;
  const md5 = (s) => crypto.createHash("md5").update(s).digest("hex");
  let st = "20261214120000";
  let imzo = md5("11" + "777" + "click-sir" + buy2 + "149000" + "0" + st);
  r = await chaqir(click, { body: { click_trans_id: "11", service_id: "777", merchant_trans_id: buy2, amount: "149000", action: "0", error: "0", sign_time: st, sign_string: imzo } });
  t("click Prepare: error 0", r.tana && r.tana.error === 0 && r.tana.merchant_prepare_id > 0, r.tana);
  const prep = r.tana.merchant_prepare_id;
  imzo = md5("11" + "777" + "click-sir" + buy2 + String(prep) + "149000" + "1" + st);
  r = await chaqir(click, { body: { click_trans_id: "11", service_id: "777", merchant_trans_id: buy2, merchant_prepare_id: String(prep), amount: "149000", action: "1", error: "0", sign_time: st, sign_string: imzo } });
  t("click Complete: error 0", r.tana && r.tana.error === 0, r.tana);
  r = await chaqir(hisob, { method: "GET", token: oTok2 });
  t("click Complete → mahsulot hisobda", r.tana && r.tana.men && !!r.tana.men.sotib["video-1"], r.tana && r.tana.men);
  r = await chaqir(click, { body: { click_trans_id: "12", service_id: "777", merchant_trans_id: buy2, amount: "149000", action: "0", error: "0", sign_time: st, sign_string: "notogriimzo" } });
  t("click: imzo xato -1", r.tana && r.tana.error === -1, r.tana);

  /* 8b. IKKI TIZIM BIR BUYURTMAGA — pul ikki marta yechilmasin.
     O'quvchi Payme sahifasini ochib qo'yib, fikridan qaytib Click bilan
     to'laydi. Payme keyin Perform yuborsa, rad etilishi shart. */
  r = await chaqir(hisob, { body: { amal: "royxat", ism: "Said Karimov", email: "said@test.uz", parol: "Dars2026x" } });
  const sTok = r.tana.token;
  r = await chaqir(tolov, { body: { amal: "buyurtma", mahsulot: "video-1" }, token: sTok });
  const buy3 = r.tana.buyurtma;
  r = await chaqir(payme, { body: { id: 40, method: "CreateTransaction", params: { id: "mix1", time: Date.now(), amount: summa, account: { buyurtma: buy3 } } }, headers: pAuth });
  t("aralash: payme tx ochildi", r.tana.result && r.tana.result.state === 1, r.tana);
  imzo = md5("13" + "777" + "click-sir" + buy3 + "149000" + "0" + st);
  r = await chaqir(click, { body: { click_trans_id: "13", service_id: "777", merchant_trans_id: buy3, amount: "149000", action: "0", error: "0", sign_time: st, sign_string: imzo } });
  const prep3 = r.tana.merchant_prepare_id;
  imzo = md5("13" + "777" + "click-sir" + buy3 + String(prep3) + "149000" + "1" + st);
  r = await chaqir(click, { body: { click_trans_id: "13", service_id: "777", merchant_trans_id: buy3, merchant_prepare_id: String(prep3), amount: "149000", action: "1", error: "0", sign_time: st, sign_string: imzo } });
  t("aralash: click bilan to'landi", r.tana.error === 0, r.tana);
  r = await chaqir(payme, { body: { id: 41, method: "PerformTransaction", params: { id: "mix1" } }, headers: pAuth });
  t("ARALASH: click to'laganidan keyin payme Perform RAD (pul ikki marta yechilmaydi)",
    r.tana.error && r.tana.error.code === -31008, r.tana);

  /* 8c. Ustoz naqd pulga ochib berganda, ochiq buyurtma yopilsin — aks holda
     o'quvchi Payme sahifasini yakunlab ikkinchi marta to'lardi. */
  r = await chaqir(hisob, { body: { amal: "royxat", ism: "Naqd Toychi", email: "naqd@test.uz", parol: "Dars2026x" } });
  const nTok = r.tana.token;
  r = await chaqir(tolov, { body: { amal: "buyurtma", mahsulot: "video-1" }, token: nTok });
  const buy4 = r.tana.buyurtma;
  r = await chaqir(payme, { body: { id: 42, method: "CreateTransaction", params: { id: "sov1", time: Date.now(), amount: summa, account: { buyurtma: buy4 } } }, headers: pAuth });
  t("naqd: payme sahifasi ochildi", r.tana.result && r.tana.result.state === 1, r.tana);
  r = await chaqir(tolov, { body: { amal: "bergin", email: "naqd@test.uz", mahsulot: "video-1" }, token: aTok });
  t("naqd: admin ochib berdi + kutayotgan buyurtma yopildi",
    r.tana.ok && r.tana.yopilganBuyurtma === 1, r.tana);
  r = await chaqir(payme, { body: { id: 43, method: "PerformTransaction", params: { id: "sov1" } }, headers: pAuth });
  t("NAQD: admin ochib bergach payme Perform RAD", r.tana.error && r.tana.error.code === -31008, r.tana);

  /* 8d. To'plam va alohida kitob — bir narsaga ikki marta to'lanmasin. */
  r = await chaqir(hisob, { body: { amal: "royxat", ism: "Toplam Aka", email: "toplam@test.uz", parol: "Dars2026x" } });
  const tTok = r.tana.token;
  r = await chaqir(tolov, { body: { amal: "bergin", email: "toplam@test.uz", mahsulot: "video-hammasi" }, token: aTok });
  t("to'plam berildi", r.tana.ok, r.tana);
  r = await chaqir(tolov, { body: { amal: "buyurtma", mahsulot: "video-1" }, token: tTok });
  t("TO'PLAM egasi alohida kitobni qayta sotib OLMAYDI", r.kod === 400 && /to'plam ichida/.test(r.tana.xato), r.tana);

  r = await chaqir(hisob, { body: { amal: "royxat", ism: "Uchala Aka", email: "uchala@test.uz", parol: "Dars2026x" } });
  const uTok = r.tana.token;
  for (const id of ["video-1", "video-2", "video-3"])
    await chaqir(tolov, { body: { amal: "bergin", email: "uchala@test.uz", mahsulot: id }, token: aTok });
  r = await chaqir(tolov, { body: { amal: "buyurtma", mahsulot: "video-hammasi" }, token: uTok });
  t("UCHALASI bor odam to'plamni qayta sotib OLMAYDI", r.kod === 400 && /hojati yo'q/.test(r.tana.xato), r.tana);

  /* 9. video: admin saqlaydi, mehmon/xaridor har xil ko'radi */
  r = await chaqir(video, { body: { amal: "saqla", darslar: {
    "1-1": { nom: "Kirish", vaqt: 300, bepul: true, turi: "youtube", id: "AbC123xyz_-" },
    "1-2": { nom: "Harflar", vaqt: 600, turi: "mp4", id: "https://cdn.test.uz/1-2.mp4",
             sifat: { "480": "https://cdn.test.uz/1-2-480.mp4", "720": "https://cdn.test.uz/1-2-720.mp4" } },
    "1-3": { nom: "Bo'sh dars" },
    "99-99x": { nom: "yaroqsiz kalit" },
  } }, token: aTok });
  t("video saqla (admin): 3 dars", r.tana && r.tana.ok && r.tana.soni === 3, r.tana);
  r = await chaqir(video, { body: { amal: "saqla", darslar: {} }, token: oTok2 });
  t("video saqla: oddiy o'quvchi rad", r.kod === 403, r.tana);

  r = await chaqir(video, { method: "GET" });
  t("video GET (mehmon): bepulning manbasi BOR", r.tana.darslar["1-1"].id === "AbC123xyz_-", r.tana.darslar);
  t("video GET (mehmon): pullikning manbasi YO'Q, bor belgisi bor",
    r.tana.darslar["1-2"].bor === true && !r.tana.darslar["1-2"].id, r.tana.darslar);

  r = await chaqir(video, { method: "GET", token: oTok2 });
  t("video GET (xaridor): pullik manba va sifatlar keldi",
    r.tana.darslar["1-2"].id && r.tana.darslar["1-2"].sifat["720"], r.tana.darslar);

  /* 10. izoh va like */
  r = await chaqir(video, { body: { amal: "izoh", dars: "1-2", matn: "Juda tushunarli dars!" }, token: oTok2 });
  t("izoh: xaridor yozdi", r.tana && r.tana.ok && r.tana.izoh.men === true, r.tana);
  const izohId = r.tana.izoh.id;
  r = await chaqir(video, { body: { amal: "izoh", dars: "1-2", matn: "Mehmon izohi" } });
  t("izoh: tokensiz rad", r.kod === 401, r.tana);
  r = await chaqir(hisob, { body: { amal: "royxat", ism: "Begona", email: "begona@test.uz", parol: "Begona26x" } });
  const bTok = r.tana.token;
  r = await chaqir(video, { body: { amal: "izoh", dars: "1-2", matn: "Men sotib olmaganman" }, token: bTok });
  t("izoh: sotib olmagan pullik darsga yozolmaydi", r.kod === 403, r.tana);
  r = await chaqir(video, { body: { amal: "like", dars: "1-2" }, token: oTok2 });
  t("like: bosildi", r.tana && r.tana.ok && r.tana.soni === 1 && r.tana.men === true, r.tana);
  r = await chaqir(video, { body: { amal: "like", dars: "1-2" }, token: oTok2 });
  t("like: qayta bosilsa olinadi", r.tana && r.tana.soni === 0 && r.tana.men === false, r.tana);
  r = await chaqir(video, { method: "GET", query: { dars: "1-2" }, token: oTok2 });
  t("dars ekrani: video + izohlar keldi", r.tana.video.id && r.tana.izohlar.length === 1 && !("email" in r.tana.izohlar[0]), r.tana);
  r = await chaqir(video, { method: "GET", query: { dars: "1-2" }, token: aTok });
  t("dars ekrani (admin): izohda email ko'rinadi (moderatsiya)", r.tana.izohlar[0].email === "oquvchi@test.uz", r.tana.izohlar);
  r = await chaqir(video, { body: { amal: "izohochir", dars: "1-2", id: izohId }, token: bTok });
  t("izohochir: begona o'chira olmaydi", r.kod === 404, r.tana);
  r = await chaqir(video, { body: { amal: "izohochir", dars: "1-2", id: izohId }, token: aTok });
  t("izohochir: admin o'chiradi", r.tana && r.tana.ok, r.tana);

  /* 11. admin qo'lda berish / olish */
  r = await chaqir(tolov, { body: { amal: "bergin", email: "begona@test.uz", mahsulot: "video-1" }, token: aTok });
  t("bergin (admin): berildi", r.tana && r.tana.ok && !!r.tana.sotib["video-1"], r.tana);
  r = await chaqir(tolov, { body: { amal: "bergin", email: "yoq@test.uz", mahsulot: "video-1" }, token: aTok });
  t("bergin: yo'q hisobga halol rad", r.kod === 404, r.tana);
  r = await chaqir(tolov, { body: { amal: "bergin", email: "begona@test.uz", mahsulot: "video-1" }, token: oTok2 });
  t("bergin: oddiy o'quvchi rad", r.kod === 403, r.tana);
  r = await chaqir(tolov, { body: { amal: "olib", email: "begona@test.uz", mahsulot: "video-1" }, token: aTok });
  t("olib (admin): olindi", r.tana && r.tana.ok && !r.tana.sotib["video-1"], r.tana);
  r = await chaqir(tolov, { body: { amal: "buyurtmalar" }, token: aTok });
  t("buyurtmalar (admin): ro'yxat", r.tana && r.tana.ok && r.tana.buyurtmalar.length >= 2, r.tana);

  /* 12. AI: server tomonda tekshiruv */
  r = await chaqir(ai, { body: { xabarlar: [{ rol: "men", matn: "Salom" }] } });
  t("ai: tokensiz 401", r.kod === 401 && r.tana.kod === "kirish", r.tana);
  r = await chaqir(ai, { body: { xabarlar: [{ rol: "men", matn: "Salom" }] }, token: bTok });
  t("ai: pullik emas 403", r.kod === 403 && r.tana.kod === "tarif", r.tana);
  r = await chaqir(ai, { body: { xabarlar: [{ rol: "men", matn: "Salom" }] }, token: oTok2 });
  t("ai: xaridorga javob", r.tana && r.tana.ok && /soxta AI/.test(r.tana.javob), r.tana);
  t("ai: Gemini chaqirildi", geminiSoni === 1, geminiSoni);

  /* 13. hisoblar ro'yxati (admin) */
  r = await chaqir(hisob, { body: { amal: "royxatlar" }, token: aTok });
  t("royxatlar: admin ko'radi, parol izi yo'q",
    r.tana && r.tana.ok && r.tana.foydalanuvchilar["oquvchi@test.uz"] &&
    !JSON.stringify(r.tana.foydalanuvchilar).includes("hash"), r.tana);

  /* 14. hisob o'chirilganda izi qolmasligi + like ruxsati */
  r = await chaqir(video, { body: { amal: "saqla", darslar: {
    "1-1": { nom: "Pullik", vaqt: 60, turi: "mp4", id: "https://misol.uz/a.mp4" },
    "1-2": { nom: "Bepul", vaqt: 60, bepul: true, turi: "mp4", id: "https://misol.uz/b.mp4" },
  } }, token: aTok });
  t("video: admin darslarni saqladi", r.tana && r.tana.ok, r.tana);
  r = await chaqir(video, { body: { amal: "like", dars: "1-1" }, token: bTok });
  t("like: sotib olmagan odam pullik darsga bosa olmaydi", r.kod === 403, r.tana);
  r = await chaqir(video, { body: { amal: "like", dars: "9-999" }, token: bTok });
  t("like: yo'q darsga bosa olmaydi", r.kod === 403, r.tana);
  r = await chaqir(video, { body: { amal: "like", dars: "1-2" }, token: bTok });
  t("like: bepul darsga bosiladi", r.tana && r.tana.ok && r.tana.men === true, r.tana);
  r = await chaqir(video, { body: { amal: "izoh", dars: "1-2", matn: "Begona odamning izohi" }, token: bTok });
  t("izoh: bepul darsga yozildi", r.tana && r.tana.ok, r.tana);
  r = await chaqir(video, { body: { amal: "izoh", dars: "1-2", matn: "Xaridorning izohi" }, token: oTok2 });
  t("izoh: ikkinchi odam ham yozdi", r.tana && r.tana.ok, r.tana);

  r = await chaqir(hisob, { body: { amal: "ochir" }, token: bTok });
  t("ochir: hisob o'chdi va izohlari ham o'chdi", r.tana && r.tana.ok && r.tana.ochirilganIzoh === 1, r.tana);
  r = await chaqir(video, { method: "GET", query: { dars: "1-2" }, token: aTok });
  t("ochir: o'chirgan odamning izohi yo'q, boshqasiniki joyida",
    r.tana && r.tana.izohlar.length === 1 && r.tana.izohlar[0].matn === "Xaridorning izohi", r.tana && r.tana.izohlar);
  t("ochir: like'i ham olindi", r.tana && r.tana.like.soni === 0, r.tana && r.tana.like);
  t("ochir: pochtasi omborda qolmadi", !JSON.stringify(r.tana).includes("begona@test.uz"), r.tana && r.tana.izohlar);

  console.log("\n" + ok + " ok, " + fail + " fail");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("TEST YIQILDI:", e); process.exit(1); });
