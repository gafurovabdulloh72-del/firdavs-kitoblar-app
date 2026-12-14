/* Narxlar — manba app/narx.json (require bilan: Vercel funksiya paketiga
   o'zi kiradi). Narx SERVERDA tekshiriladi: mijoz "men 1000 so'm to'layman"
   deb o'zi summa yuborolmaydi. */
"use strict";

const NARX = require("../../app/narx.json");

function mahsulot(id) {
  let t = null;
  (NARX.mahsulotlar || []).forEach((m) => { if (m.id === id) t = m; });
  if (NARX.toplam && NARX.toplam.id === id) t = NARX.toplam;
  return t;
}

/* Kim nimaga EGA ekanini bitta joyda hal qilamiz. Oddiy sotib[id] tekshiruvi
   kamlik qilardi: to'plam olgan odam yana alohida kitobni, uchala kitobni
   alohida olgan odam esa yana to'plamni sotib olib, bir narsaga IKKI MARTA
   to'lab yuborishi mumkin edi. */
const TOPLAM = (NARX.toplam && NARX.toplam.id) || "video-hammasi";
function bolaklar() { return (NARX.mahsulotlar || []).map((m) => m.id); }
function egaDir(sotib, id) {
  const s = sotib || {};
  if (s[id]) return true;
  if (id === TOPLAM) {
    const b = bolaklar();
    return b.length > 0 && b.every((x) => s[x]);
  }
  return !!s[TOPLAM];
}

module.exports = { NARX, mahsulot, egaDir, TOPLAM };
