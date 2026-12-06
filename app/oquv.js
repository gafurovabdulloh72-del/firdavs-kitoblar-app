/* Firdavs kitoblari — öqişga oid ma'lumot: xatçöp, izoh, bajarilgan dars,
   kunlar va ketma-ketlik, maqsad, sarflangan vaqt, söz yodlaş, zaxira nusxa.

   Hammasi şu qurilmada (localStorage). Server qöşilganda şu yuza saqlanib,
   içi almaştiriladi — index.html va reader.js faqat şu funksiyalarni biladi. */
(function (W) {
  "use strict";
  if (W.Oquv) return;

  var K = {
    xat:  "firdavs:xat",      /* xatçöplar — reader.js ham şuni işlatadi */
    izoh: "firdavs:izoh",     /* dars izohlari: {"1-3": "matn"} */
    bajar:"firdavs:bajar",    /* qölda bajarildi deb belgilangan: {"1-3": vaqt} */
    kun:  "firdavs:kunlar",   /* {"2026-12-06": {d:2, s:840}} — dars soni, soniya */
    maqsad:"firdavs:maqsad",  /* kunlik maqsad: daqiqa */
    soz:  "firdavs:sozlar",   /* yodlanadigan sözlar */
    sozlam:"firdavs:sozlama"  /* umumiy sozlamalar */
  };

  function oq(k, zax) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : zax; } catch (e) { return zax; } }
  function yoz(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { try { W.dispatchEvent(new CustomEvent("oquv:toldi")); } catch (x) {} return false; }
  }
  function obj(k) { var v = oq(k, {}); return (v && typeof v === "object" && !Array.isArray(v)) ? v : {}; }
  function mas(k) { var v = oq(k, []); return Array.isArray(v) ? v : []; }
  function bugun(d) { d = d || new Date(); return d.getFullYear() + "-" +
    ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function kalit(juz, n) { return juz + "-" + n; }

  var subs = [];
  function xabar(nima) { subs.forEach(function (f) { try { f(nima); } catch (e) {} }); }

  /* ---------- xatçöplar ---------- */
  function xatlar() { return mas(K.xat); }
  function xatBormi(slug, id) {
    var L = xatlar();
    for (var i = 0; i < L.length; i++) if (L[i].slug === slug && L[i].id === id) return true;
    return false;
  }
  function xatQosh(slug, id, nom) {
    var L = xatlar();
    if (xatBormi(slug, id)) return false;
    L.unshift({ slug: slug, id: id, nom: nom || id, at: Date.now() });
    yoz(K.xat, L.slice(0, 300)); xabar("xat"); return true;
  }
  function xatOchir(slug, id) {
    var L = xatlar().filter(function (x) { return !(x.slug === slug && x.id === id); });
    yoz(K.xat, L); xabar("xat");
  }
  function xatTozala() { yoz(K.xat, []); xabar("xat"); }

  /* ---------- dars izohlari ---------- */
  function izohlar() { return obj(K.izoh); }
  function izoh(juz, n) { return izohlar()[kalit(juz, n)] || ""; }
  function izohYoz(juz, n, matn) {
    var o = izohlar(), k = kalit(juz, n);
    matn = String(matn == null ? "" : matn).slice(0, 2000).trim();
    if (matn) o[k] = matn; else delete o[k];
    yoz(K.izoh, o); xabar("izoh"); return matn;
  }

  /* ---------- bajarilgan darslar ---------- */
  function bajarlar() { return obj(K.bajar); }
  function bajarildi(juz, n) { return !!bajarlar()[kalit(juz, n)]; }
  function bajarBelgi(juz, n, on) {
    var o = bajarlar(), k = kalit(juz, n);
    if (on === undefined) on = !o[k];
    if (on) { o[k] = Date.now(); kunQosh(1, 0); } else delete o[k];
    yoz(K.bajar, o); xabar("bajar"); return on;
  }
  function bajarSoni() { return Object.keys(bajarlar()).length; }

  /* ---------- kunlar, ketma-ketlik, vaqt ---------- */
  function kunlar() { return obj(K.kun); }
  function kunQosh(dars, soniya) {
    var o = kunlar(), b = bugun();
    var k = o[b] || { d: 0, s: 0 };
    k.d += (dars || 0); k.s += Math.max(0, Math.round(soniya || 0));
    o[b] = k;
    /* 400 kundan eskisini taşlaymiz */
    var kal = Object.keys(o).sort();
    while (kal.length > 400) delete o[kal.shift()];
    yoz(K.kun, o); xabar("kun"); return k;
  }
  function kunBugun() { return kunlar()[bugun()] || { d: 0, s: 0 }; }
  /* ketma-ket kunlar — bugun hisobga olinadi, bugun böş bölsa kecha'dan sanaydi */
  function ketma() {
    var o = kunlar(), n = 0, d = new Date();
    if (!o[bugun(d)]) d.setDate(d.getDate() - 1);
    for (var i = 0; i < 400; i++) {
      if (!o[bugun(d)]) break;
      n++; d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function songi(kun) {
    var o = kunlar(), chiq = [], d = new Date();
    for (var i = 0; i < (kun || 30); i++) {
      var b = bugun(d);
      chiq.unshift({ sana: b, d: (o[b] || {}).d || 0, s: (o[b] || {}).s || 0 });
      d.setDate(d.getDate() - 1);
    }
    return chiq;
  }
  function jami() {
    var o = kunlar(), d = 0, s = 0, kun = 0;
    Object.keys(o).forEach(function (k) { d += o[k].d || 0; s += o[k].s || 0; if (o[k].s || o[k].d) kun++; });
    return { dars: d, soniya: s, kun: kun };
  }
  function maqsad() { var v = parseInt(oq(K.maqsad, 15), 10); return (v > 0 && v <= 600) ? v : 15; }
  function maqsadYoz(daqiqa) {
    daqiqa = Math.max(1, Math.min(600, parseInt(daqiqa, 10) || 15));
    yoz(K.maqsad, daqiqa); xabar("maqsad"); return daqiqa;
  }
  function maqsadFoiz() {
    var m = maqsad() * 60, s = kunBugun().s;
    return Math.min(100, Math.round(s / m * 100));
  }

  /* vaqt o'lchagich — sahifa ochiq va ko'rinib turganda sanaydi */
  var oxirgiUrish = 0;
  function urish() {
    var t = Date.now();
    if (!oxirgiUrish) { oxirgiUrish = t; return; }
    var otdi = Math.round((t - oxirgiUrish) / 1000);
    oxirgiUrish = t;
    if (otdi > 0 && otdi < 120) kunQosh(0, otdi);   /* 2 daqiqadan uzun tanaffus sanalmaydi */
  }
  function soatBosh() {
    if (soatBosh.ishga) return; soatBosh.ishga = true;
    setInterval(function () {
      if (document.visibilityState === "visible" && document.hasFocus()) urish();
      else oxirgiUrish = 0;
    }, 30000);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") oxirgiUrish = Date.now(); else { urish(); oxirgiUrish = 0; }
    });
    W.addEventListener("pagehide", urish);
    oxirgiUrish = Date.now();
  }

  /* ---------- söz yodlaş (oraliqli takror) ---------- */
  /* daraja: 0..6 — kun oraligi: bugun, 1, 3, 7, 16, 35, 75 */
  var ORALIQ = [0, 1, 3, 7, 16, 35, 75];
  function sozlar() { return mas(K.soz); }
  function sozId(ar, uz) { return (String(ar) + "|" + String(uz)).replace(/\s+/g, " ").trim(); }
  function sozQosh(ar, uz, manba) {
    ar = String(ar || "").trim(); uz = String(uz || "").trim();
    if (!ar && !uz) return null;
    var L = sozlar(), id = sozId(ar, uz);
    for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
    var s = { id: id, ar: ar, uz: uz, manba: manba || "", daraja: 0,
              keyingi: Date.now(), qoshildi: Date.now(), togri: 0, xato: 0 };
    L.push(s); yoz(K.soz, L.slice(0, 3000)); xabar("soz"); return s;
  }
  function sozOchir(id) {
    yoz(K.soz, sozlar().filter(function (s) { return s.id !== id; })); xabar("soz");
  }
  function sozBormi(ar, uz) {
    var id = sozId(ar, uz), L = sozlar();
    for (var i = 0; i < L.length; i++) if (L[i].id === id) return true;
    return false;
  }
  function navbat(limit) {
    var t = Date.now();
    return sozlar().filter(function (s) { return (s.keyingi || 0) <= t; })
      .sort(function (a, b) { return (a.keyingi || 0) - (b.keyingi || 0); })
      .slice(0, limit || 20);
  }
  function javob(id, bildim) {
    var L = sozlar();
    for (var i = 0; i < L.length; i++) if (L[i].id === id) {
      var s = L[i];
      if (bildim) { s.daraja = Math.min(ORALIQ.length - 1, (s.daraja || 0) + 1); s.togri = (s.togri || 0) + 1; }
      else { s.daraja = 0; s.xato = (s.xato || 0) + 1; }
      var kun = ORALIQ[s.daraja];
      s.keyingi = Date.now() + (kun ? kun * 864e5 : 6e5);   /* bilmasa 10 daqiqadan keyin */
      s.korildi = Date.now();
      yoz(K.soz, L); xabar("soz"); return s;
    }
    return null;
  }
  function sozHisob() {
    var L = sozlar(), t = Date.now(), y = { jami: L.length, navbat: 0, yangi: 0, bilingan: 0 };
    L.forEach(function (s) {
      if ((s.keyingi || 0) <= t) y.navbat++;
      if (!s.daraja) y.yangi++; else if (s.daraja >= 4) y.bilingan++;
    });
    return y;
  }

  /* ---------- sozlamalar ---------- */
  function sozlama() { return obj(K.sozlam); }
  function sozlamaOl(nom, zax) { var v = sozlama()[nom]; return v === undefined ? zax : v; }
  function sozlamaYoz(nom, qiymat) {
    var o = sozlama(); o[nom] = qiymat; yoz(K.sozlam, o); xabar("sozlama"); return qiymat;
  }

  /* ---------- zaxira nusxa ---------- */
  var ZAXIRA = ["firdavs:theme", "firdavs:katta", "firdavs:zoom", "firdavs:lead", "firdavs:rate",
    K.xat, K.izoh, K.bajar, K.kun, K.maqsad, K.soz, K.sozlam,
    "firdavs:kor", "firdavs:hisoblar", "firdavs:sessiya", "firdavs:narx", "firdavs:videolar",
    "madina-nrm", "daftar-nv"];
  function hamma() {
    var chiq = { nusxa: 1, sana: new Date().toISOString(), malumot: {} };
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k) continue;
        if (ZAXIRA.indexOf(k) >= 0 || /^firdavs:(pos|read|aud|rj|vpos):/.test(k) ||
            k === "madina-nrm" || k === "daftar-nv") {
          chiq.malumot[k] = localStorage.getItem(k);
        }
      }
    } catch (e) {}
    return chiq;
  }
  function tikla(paket, qoshib) {
    if (!paket || !paket.malumot || typeof paket.malumot !== "object") return { xato: "Fayl toğri emas." };
    var n = 0, xato = 0;
    Object.keys(paket.malumot).forEach(function (k) {
      if (!/^(firdavs:|madina-nrm|daftar-nv)/.test(k)) return;       /* begona kalitlarni olmaymiz */
      if (qoshib && localStorage.getItem(k) != null) return;
      try { localStorage.setItem(k, String(paket.malumot[k])); n++; } catch (e) { xato++; }
    });
    xabar("tikla");
    return { ok: true, soni: n, xato: xato };
  }
  function tozala(nimalar) {
    var oq2 = [];
    try { for (var i = 0; i < localStorage.length; i++) oq2.push(localStorage.key(i)); } catch (e) {}
    var naqsh = {
      oqish: /^firdavs:(pos|read):/, xat: new RegExp("^" + K.xat + "$"),
      izoh: new RegExp("^" + K.izoh + "$"), bajar: new RegExp("^" + K.bajar + "$"),
      kun: new RegExp("^" + K.kun + "$"), soz: new RegExp("^" + K.soz + "$"),
      daftar: /^firdavs:rj:|^madina-nrm$|^daftar-nv$/, video: /^firdavs:(kor|vpos:)/
    };
    var n = 0;
    (nimalar || []).forEach(function (t) {
      var r = naqsh[t]; if (!r) return;
      oq2.forEach(function (k) { if (k && r.test(k)) { try { localStorage.removeItem(k); n++; } catch (e) {} } });
    });
    xabar("tozala");
    return n;
  }
  function joy() {
    var b = 0;
    try { for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i); if (!k) continue;
      b += k.length + (localStorage.getItem(k) || "").length;
    } } catch (e) {}
    return b * 2;   /* UTF-16 */
  }

  W.Oquv = {
    bugun: bugun,
    xatlar: xatlar, xatQosh: xatQosh, xatOchir: xatOchir, xatBormi: xatBormi, xatTozala: xatTozala,
    izoh: izoh, izohYoz: izohYoz, izohlar: izohlar,
    bajarildi: bajarildi, bajarBelgi: bajarBelgi, bajarSoni: bajarSoni, bajarlar: bajarlar,
    kunlar: kunlar, kunQosh: kunQosh, kunBugun: kunBugun, ketma: ketma, songi: songi, jami: jami,
    maqsad: maqsad, maqsadYoz: maqsadYoz, maqsadFoiz: maqsadFoiz, soatBosh: soatBosh,
    sozlar: sozlar, sozQosh: sozQosh, sozOchir: sozOchir, sozBormi: sozBormi,
    navbat: navbat, javob: javob, sozHisob: sozHisob, ORALIQ: ORALIQ,
    sozlama: sozlama, sozlamaOl: sozlamaOl, sozlamaYoz: sozlamaYoz,
    hamma: hamma, tikla: tikla, tozala: tozala, joy: joy,
    onChange: function (f) { subs.push(f); }
  };
})(window);
