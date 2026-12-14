/* Firdavs kitoblari — KV ombori (Upstash Redis, REST orqali).
   NEGA REDIS: Vercel funksiyalari har so'rovda yangi nusxada uyg'onishi
   mumkin — xotiradagi narsa YO'QOLADI. Hisoblar, sessiyalar, buyurtmalar,
   izohlar, like'lar — hammasi shu omborda turadi.

   Sozlash (bir marta): Upstash'da bepul Redis bazasi ochiladi, Vercel'ga
   ikki o'zgaruvchi qo'yiladi (ikkala nom ham qabul qilinadi):
     KV_REST_API_URL   yoki UPSTASH_REDIS_REST_URL
     KV_REST_API_TOKEN yoki UPSTASH_REDIS_REST_TOKEN
   O'zgaruvchilar yo'q bo'lsa `faol()` false — API'lar buni halol aytadi,
   ilova esa eski (telefonda saqlanadigan demo) rejimda ishlayveradi. */

"use strict";

function sozlama() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}

function faol() { return !!sozlama(); }

/* Bitta buyruq: cmd("GET", "h:a@b.c") → qiymat (string | number | null).
   Upstash xato qaytarsa Error otiladi — chaqiruvchi halol 503 beradi. */
async function cmd(...args) {
  const s = sozlama();
  if (!s) throw new Error("kv_sozlanmagan");
  const r = await fetch(s.url, {
    method: "POST",
    headers: { Authorization: "Bearer " + s.token, "Content-Type": "application/json" },
    body: JSON.stringify(args.map(String)),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || typeof j !== "object" || "error" in j && j.error)
    throw new Error("kv_xato: " + ((j && j.error) || r.status));
  return j.result;
}

/* Bir nechta buyruq bitta so'rovda (tezlik chegarasi kabi juft amallar uchun). */
async function pipe(buyruqlar) {
  const s = sozlama();
  if (!s) throw new Error("kv_sozlanmagan");
  const r = await fetch(s.url + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + s.token, "Content-Type": "application/json" },
    body: JSON.stringify(buyruqlar.map((b) => b.map(String))),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !Array.isArray(j)) throw new Error("kv_xato: " + r.status);
  for (const x of j) if (x && x.error) throw new Error("kv_xato: " + x.error);
  return j.map((x) => (x ? x.result : null));
}

/* JSON qiymatlar: buzuq yozuv (qo'lda buzilgan) ilovani yiqitmasin. */
async function jget(kalit, standart) {
  const v = await cmd("GET", kalit);
  if (v === null || v === undefined) return standart;
  try { const o = JSON.parse(v); return o === null ? standart : o; }
  catch (e) { return standart; }
}
async function jset(kalit, qiymat, exSoniya) {
  const v = JSON.stringify(qiymat);
  return exSoniya ? cmd("SET", kalit, v, "EX", exSoniya) : cmd("SET", kalit, v);
}

/* Tezlik chegarasi: INCR + birinchisida EXPIRE. true = ruxsat, false = ko'p. */
async function chegara(kalit, eng, oynaSoniya) {
  const [n] = await pipe([["INCR", kalit]]);
  if (Number(n) === 1) await cmd("EXPIRE", kalit, oynaSoniya);
  return Number(n) <= eng;
}

module.exports = { faol, cmd, pipe, jget, jset, chegara };
