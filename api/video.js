/* Firdavs kitoblari — VIDEO SERVERI: himoyalangan manbalar, izoh, like.

   NEGA SERVER: ilgari video havolalari hammaga ochiq app/video.json da
   yotardi — "yashirin YouTube havolasi" himoya emas. Endi havolalar
   OMBORDA (v:darslar) turadi va faqat ko'rishga haqli odamga qaytadi:
   bepul namuna — hammaga, qolgani — sotib olganlarga va adminga.

   GET  /api/video                 → {ok, faol, darslar}
        darslar["juz-n"] = {nom, vaqt, bepul, bor}        — hammaga
                          + {turi, id, sifat}             — faqat haqlilarga
   GET  /api/video?dars=juz-n      → {ok, video, like:{soni,men}, izohlar}
   POST {amal: ...}:
     saqla     {darslar}           → admin: butun ro'yxatni omborga yozish
     izoh      {dars, matn}        → izoh qoldirish (kirgan, ko'ra oladigan)
     izohochir {dars, id}          → o'z izohini (yoki admin istalganini) o'chirish
     like      {dars}              → like bosish/olish (toggle)

   Izohda boshqalarga faqat ISM ko'rinadi — pochta hech qachon chiqmaydi
   (admin bundan mustasno: moderatsiya uchun ko'radi). */

"use strict";

const crypto = require("crypto");
const Y = require("./_lib/yordam");
const kv = Y.kv;

const DARS_RE = /^\d{1,2}-\d{1,3}$/;
const TURLAR = ["", "youtube", "vimeo", "mp4"];

function juzi(dars) { return parseInt(dars, 10) || 0; }
function koraOladimi(v, dars, kim) {
  if (!v) return false;
  if (v.bepul) return true;
  if (!kim) return false;
  return kim.admin || Y.videoOchiqmi(kim.f, juzi(dars));
}
/* mijozga qaytadigan ko'rinish: manba faqat haqliga */
function korinish(v, ochiq) {
  const o = { nom: v.nom || "", vaqt: Number(v.vaqt) || 0, bepul: !!v.bepul,
              bor: !!(v.turi && v.id) };
  if (ochiq && o.bor) { o.turi = v.turi; o.id = v.id; if (v.sifat) o.sifat = v.sifat; }
  return o;
}
function httpsUrlmi(u) {
  try { return new URL(String(u)).protocol === "https:"; } catch (e) { return false; }
}
/* admin yuborgan bitta yozuvni tozalab olish — yaroqsiz qiymat omborga kirmaydi */
function tozala(x) {
  const v = {};
  v.nom = String((x && x.nom) || "").slice(0, 200);
  v.vaqt = Math.max(0, Math.min(86400, Number((x && x.vaqt) || 0) || 0));
  v.bepul = !!(x && x.bepul);
  v.turi = TURLAR.indexOf(x && x.turi) >= 0 ? x.turi : "";
  v.id = String((x && x.id) || "").slice(0, 500);
  if (v.turi === "youtube" && !/^[A-Za-z0-9_-]{6,20}$/.test(v.id)) { v.turi = ""; v.id = ""; }
  if (v.turi === "vimeo" && !/^\d{6,15}$/.test(v.id)) { v.turi = ""; v.id = ""; }
  if (v.turi === "mp4" && !httpsUrlmi(v.id)) { v.turi = ""; v.id = ""; }
  if (v.turi === "mp4" && x && x.sifat && typeof x.sifat === "object") {
    const s = {};
    for (const k of Object.keys(x.sifat).slice(0, 8)) {
      if (!/^\d{3,4}$/.test(k)) continue;
      const u = String(x.sifat[k] || "").slice(0, 500);
      if (httpsUrlmi(u)) s[k] = u;
    }
    if (Object.keys(s).length) v.sifat = s;
  }
  if (!v.turi) delete v.id;
  return v;
}

module.exports = async function (req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!kv.faol()) {
    if (req.method === "GET") return Y.javob(res, 200, { ok: true, faol: false });
    return Y.javob(res, 503, { xato: "Server ombori sozlanmagan.", kod: "sozlanmagan" });
  }

  try {
    const kim = await Y.kimSorayapti(req);

    if (req.method === "GET") {
      const hammasi = (await kv.jget("v:darslar", {})) || {};
      const dars = String((req.query && req.query.dars) || "").slice(0, 10);

      if (dars) {                                   /* bitta dars ekrani */
        if (!DARS_RE.test(dars)) return Y.javob(res, 400, { xato: "Dars noto'g'ri." });
        const v = hammasi[dars] || null;
        const ochiq = koraOladimi(v, dars, kim);
        const [soni, men] = await kv.pipe([
          ["SCARD", "lk:" + dars],
          kim ? ["SISMEMBER", "lk:" + dars, kim.email] : ["ECHO", "0"],
        ]);
        const xom = ((await kv.cmd("LRANGE", "iz:" + dars, 0, 199)) || []);
        const izohlar = [];
        for (const s of xom) {
          let i; try { i = JSON.parse(s); } catch (e) { continue; }
          const k = { id: i.id, ism: i.ism, at: i.at, matn: i.matn,
                      men: !!(kim && i.email === kim.email) };
          if (kim && kim.admin) k.email = i.email;
          izohlar.push(k);
        }
        return Y.javob(res, 200, {
          ok: true, faol: true,
          video: v ? korinish(v, ochiq) : null, ochiq,
          like: { soni: Number(soni) || 0, men: Number(men) === 1 },
          izohlar,
        });
      }

      const darslar = {};                           /* butun ro'yxat */
      for (const k of Object.keys(hammasi)) {
        if (!DARS_RE.test(k)) continue;
        darslar[k] = korinish(hammasi[k], koraOladimi(hammasi[k], k, kim));
      }
      return Y.javob(res, 200, { ok: true, faol: true, darslar });
    }

    if (req.method !== "POST") return Y.javob(res, 405, { xato: "Faqat GET yoki POST" });
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const amal = String(b.amal || "");

    if (!(await kv.chegara("cx:v:" + Y.ip(req), 30, 60)))
      return Y.javob(res, 429, { xato: "Juda tez-tez so'rov." });
    if (!kim) return Y.javob(res, 401, { xato: "Avval hisobga kiring.", kod: "kirish" });

    if (amal === "saqla") {
      if (!kim.admin) return Y.javob(res, 403, { xato: "Faqat administrator." });
      const kirdi = b.darslar && typeof b.darslar === "object" ? b.darslar : null;
      if (!kirdi) return Y.javob(res, 400, { xato: "darslar yo'q." });
      const toza = {};
      for (const k of Object.keys(kirdi).slice(0, 500)) {
        if (DARS_RE.test(k)) toza[k] = tozala(kirdi[k]);
      }
      await kv.jset("v:darslar", toza);
      return Y.javob(res, 200, { ok: true, soni: Object.keys(toza).length });
    }

    const dars = String(b.dars || "").slice(0, 10);
    if (!DARS_RE.test(dars)) return Y.javob(res, 400, { xato: "Dars noto'g'ri." });

    if (amal === "like") {
      /* Like ham izoh kabi ko'rish huquqini talab qiladi: aks holda
         sotib olmagan odam ham yopiq darsning sanog'ini ko'tarardi. */
      const hammasiL = (await kv.jget("v:darslar", {})) || {};
      if (!koraOladimi(hammasiL[dars], dars, kim))
        return Y.javob(res, 403, { xato: "Like bosish uchun bu videoni ko'rish huquqi kerak." });
      const bor = Number(await kv.cmd("SISMEMBER", "lk:" + dars, kim.email)) === 1;
      await kv.pipe(bor
        ? [["SREM", "lk:" + dars, kim.email], ["SREM", "lku:" + kim.email, dars]]
        : [["SADD", "lk:" + dars, kim.email], ["SADD", "lku:" + kim.email, dars]]);
      const soni = Number(await kv.cmd("SCARD", "lk:" + dars)) || 0;
      return Y.javob(res, 200, { ok: true, soni, men: !bor });
    }

    if (amal === "izoh") {
      const hammasi = (await kv.jget("v:darslar", {})) || {};
      if (!koraOladimi(hammasi[dars], dars, kim))
        return Y.javob(res, 403, { xato: "Izoh qoldirish uchun bu videoni ko'rish huquqi kerak." });
      const matn = String(b.matn || "").trim().slice(0, 500);
      if (matn.length < 2) return Y.javob(res, 400, { xato: "Izoh juda qisqa." });
      if (!(await kv.chegara("cx:iz:" + kim.email, 20, 86400)))
        return Y.javob(res, 429, { xato: "Bugungi izohlar chegarasi tugadi (kuniga 20 ta)." });
      const i = { id: crypto.randomBytes(6).toString("hex"), email: kim.email,
                  ism: kim.f.ism || "O'quvchi", matn, at: new Date().toISOString() };
      await kv.pipe([
        ["LPUSH", "iz:" + dars, JSON.stringify(i)],
        ["LTRIM", "iz:" + dars, 0, 199],
        ["SADD", "izu:" + kim.email, dars],   /* hisob o'chganda topish uchun */
      ]);
      return Y.javob(res, 200, { ok: true,
        izoh: { id: i.id, ism: i.ism, at: i.at, matn: i.matn, men: true } });
    }

    if (amal === "izohochir") {
      const id = String(b.id || "").slice(0, 16);
      const xom = ((await kv.cmd("LRANGE", "iz:" + dars, 0, 199)) || []);
      let topildi = false;
      const qoladi = [];
      for (const s of xom) {
        let i; try { i = JSON.parse(s); } catch (e) { continue; }
        if (i.id === id && (kim.admin || i.email === kim.email)) { topildi = true; continue; }
        qoladi.push(s);
      }
      if (!topildi) return Y.javob(res, 404, { xato: "Izoh topilmadi yoki sizniki emas." });
      const buyruqlar = [["DEL", "iz:" + dars]];
      if (qoladi.length) buyruqlar.push(["RPUSH", "iz:" + dars].concat(qoladi));
      await kv.pipe(buyruqlar);
      return Y.javob(res, 200, { ok: true });
    }

    return Y.javob(res, 400, { xato: "Noma'lum amal." });
  } catch (e) {
    return Y.kvYoq(res);
  }
};
