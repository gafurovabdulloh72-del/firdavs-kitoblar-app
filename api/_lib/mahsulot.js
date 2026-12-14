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

module.exports = { NARX, mahsulot };
