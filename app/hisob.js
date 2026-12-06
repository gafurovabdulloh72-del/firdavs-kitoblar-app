/* Firdavs kitoblari — hisob, kirish-çiqiş va tarif (bepul / pullik).

   DIQQAT — bu qatlam ÇEKLOV emas, INTERFEYS.
   Sayt statik (server yöq), şuning uçun barça tekşiruv brauzerda bajariladi.
   Tajribali foydalanuvçi DevTools orqali uni çetlab ötib, kitob faylini
   töğridan-töğri oça oladi. Haqiqiy pullik tarif uçun server kerak:
   kitob va audio fayllari himoyalangan manzildan, qisqa muddatli token
   bilan berilişi şart. Şu faylning 2-bölimidagi SERVER nuqtalari —
   aynan alması kerak bo'lgan joylar.

   Saqlanadigan kalitlar:
     firdavs:hisoblar — { email: {ism, salt, hash, tarif, muddat, yaratildi} }
     firdavs:sessiya  — { email, token, exp }
     firdavs:urinish  — { email: {n, qulf} }   kirişdagi xato urinişlar
*/
(function () {
  "use strict";

  var K = { hisoblar: "firdavs:hisoblar", sessiya: "firdavs:sessiya", urinish: "firdavs:urinish" };

  /* ============================================================
     1. TARIF JADVALI — nima bepul, nima pullik.
     Çegarani ozgartiriş uçun faqat şu jadvalni tahrirlang.
       darslar: "*" — hamma dars
                {1:"*"} — faqat 1-kitobning hammasi
                {1:5}   — 1-kitobning 1–5-darslari
     ============================================================ */
  var TARIF = {
    mehmon: {
      nom: "Mehmon", izoh: "Hisobsiz köriş",
      darslar: { 1: 5 }, oflayn: false, video: false, xatcho: 3, yuklab: false
    },
    bepul: {
      nom: "Bepul", izoh: "1-kitob tölig'i bilan",
      darslar: { 1: "*" }, oflayn: false, video: false, xatcho: 25, yuklab: false
    },
    pullik: {
      nom: "Pullik", izoh: "Barça kitoblar va imkoniyatlar",
      darslar: "*", oflayn: true, video: true, xatcho: 0 /* 0 = çeksiz */, yuklab: true
    }
  };

  /* Pullik tarif narxlari (demo) */
  var NARX = [
    { id: "oy1", nom: "1 oy", oy: 1, som: 49000 },
    { id: "oy6", nom: "6 oy", oy: 6, som: 239000, chegirma: "19% arzon" },
    { id: "oy12", nom: "1 yil", oy: 12, som: 399000, chegirma: "32% arzon", tavsiya: true }
  ];

  /* Demo hisoblar — birinçi oçilişda yaratiladi */
  var DEMO = [
    { email: "bepul@firdavs.uz", parol: "Firdavs2026", ism: "Bepul foydalanuvçi", tarif: "bepul" },
    { email: "pullik@firdavs.uz", parol: "Firdavs2026", ism: "Pullik foydalanuvçi", tarif: "pullik", oy: 12 },
    { email: "+998901234567", parol: "Firdavs2026", ism: "Telefon bilan", tarif: "bepul" }
  ];

  /* Xavfsizlik siyosati */
  var SIYOSAT = {
    parolMin: 8,          /* eng qisqa parol */
    sessiyaKun: 30,       /* sessiya necha kun yaşaydi */
    urinishMax: 5,        /* ketma-ket neça xato uriniş */
    harfShart: true,      /* parolda harf bölişi şart; false qilsangiz faqat raqam ham ötadi */
    qulfSoniya: [30, 60, 300, 900],  /* her qulflaşda uzayib boradi */
    pbkdf2: 150000        /* parol hash takrorlari */
  };

  var ODDIY = ["12345678", "parol123", "password", "qwerty123", "11111111",
    "firdavs1", "abcd1234", "123456789", "parol1234", "admin123"];

  /* ============================================================
     2. SAQLAŞ
     ============================================================ */
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function jget(k, d) { try { return JSON.parse(get(k) || "null") || d; } catch (e) { return d; } }
  function jset(k, v) { set(k, JSON.stringify(v)); }

  function hisoblar() { return jget(K.hisoblar, {}); }

  /* ============================================================
     3. PAROL — PBKDF2-SHA256, har hisobga alohida tuz (salt).
     Parol hiç qayerda oçiq saqlanmaydi.
     ============================================================ */
  var C = (typeof crypto !== "undefined" && crypto.subtle) ? crypto : null;

  function rnd(n) {
    var a = new Uint8Array(n);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    return a;
  }
  function b64(buf) {
    var a = new Uint8Array(buf), s = "", i;
    for (i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s);
  }
  function unb64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }

  function hash(parol, salt) {
    if (!C) {
      /* crypto.subtle faqat https (yoki localhost) da işlaydi.
         Bu — zaxira yöl, himoya emas; shunday holatda ogohlantiramiz. */
      var h = 0, s = salt + "\u0000" + parol, i;
      for (i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
      return Promise.resolve("ZAIF:" + salt.slice(0, 6) + ":" + (h >>> 0).toString(36));
    }
    var enc = new TextEncoder();
    return C.subtle.importKey("raw", enc.encode(parol), "PBKDF2", false, ["deriveBits"])
      .then(function (key) {
        return C.subtle.deriveBits(
          { name: "PBKDF2", salt: unb64(salt), iterations: SIYOSAT.pbkdf2, hash: "SHA-256" }, key, 256);
      }).then(b64);
  }

  /* doimiy vaqtda taqqoslaş — parolning uzunligi sir qolsin */
  function teng(a, b) {
    if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
    var d = 0;
    for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return d === 0;
  }

  function parolTekshir(p) {
    p = String(p || "");
    if (p.length < SIYOSAT.parolMin) return "Parol kamida " + SIYOSAT.parolMin + " ta belgidan iborat bölsin.";
    if (p.length > 200) return "Parol juda uzun.";
    if (SIYOSAT.harfShart && !/[^\d\s]/.test(p))
      return "Parolda kamida bitta harf bölsin. Masalan: Dars" + p.slice(0, 4);
    if (!/\d/.test(p)) return "Parolda kamida bitta raqam bölsin.";
    if (/^(.)\1+$/.test(p)) return "Parol juda oddiy — belgilar takrorlanmasin.";
    if (ODDIY.indexOf(p.toLowerCase()) >= 0) return "Bu parol keng tarqalgan. Boşqasini tanlang.";
    return null;
  }
  /* ---- Kiriş nomi: pochta yoki telefon raqam ----
     Raqam har xil yozilişi mumkin — hammasi +998901234567 körinişiga keltiriladi,
     şunda «90 123 45 67» ham, «+998 90 123-45-67» ham bitta hisobga tuşadi. */
  function telNorm(v) {
    var s = String(v || "").trim();
    if (!/^[+\d][\d\s()\-.]*$/.test(s)) return null;    /* faqat raqam va ajratgiçlar */
    var d = s.replace(/\D/g, "");
    if (!d) return null;
    if (s.charAt(0) !== "+") {
      if (d.length === 9) d = "998" + d;                              /* 901234567 */
      else if (d.length === 10 && d.charAt(0) === "0") d = "998" + d.slice(1); /* 0901234567 */
    }
    if (d.length < 9 || d.length > 15) return null;
    return "+" + d;
  }
  function telKorinish(t) {
    var d = String(t || "").replace(/\D/g, "");
    if (d.length === 12 && d.slice(0, 3) === "998")
      return "+998 " + d.slice(3, 5) + " " + d.slice(5, 8) + " " + d.slice(8, 10) + " " + d.slice(10);
    return t;
  }
  function telMi(v) { return String(v || "").indexOf("@") < 0 && !!telNorm(v); }

  /* kiriş nomini bitta körinişga keltiradi — saqlaşda şu kalit işlatiladi */
  function kalit(v) {
    var s = String(v || "").trim();
    return telNorm(s) || s.toLowerCase();
  }
  function emailTekshir(e) {
    e = String(e || "").trim();
    if (!e) return "Pochta yoki telefon raqamini yozing.";
    if (e.indexOf("@") < 0 && /\d/.test(e)) {
      if (!telNorm(e)) return "Telefon raqami töğri emas. Masalan: +998 90 123 45 67";
      return null;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return "Pochta manzili töğri emas.";
    if (e.length > 180) return "Pochta manzili juda uzun.";
    return null;
  }

  /* ============================================================
     4. URINIŞLAR — kirişni zörlab topişga qarşi
     ============================================================ */
  function urinishlar() { return jget(K.urinish, {}); }
  function qulf(email) {
    var u = urinishlar()[email];
    if (!u || !u.qulf) return 0;
    var q = Math.ceil((u.qulf - Date.now()) / 1000);
    return q > 0 ? q : 0;
  }
  function urinishQosh(email) {
    var all = urinishlar(), u = all[email] || { n: 0, bosqich: 0 };
    u.n++;
    if (u.n >= SIYOSAT.urinishMax) {
      var s = SIYOSAT.qulfSoniya[Math.min(u.bosqich, SIYOSAT.qulfSoniya.length - 1)];
      u.qulf = Date.now() + s * 1000; u.bosqich++; u.n = 0;
    }
    all[email] = u; jset(K.urinish, all);
    return u;
  }
  function urinishTozala(email) { var all = urinishlar(); delete all[email]; jset(K.urinish, all); }

  /* ============================================================
     5. SESSIYA VA FOYDALANUVÇI
     ============================================================ */
  var subs = [];
  function emit() { subs.forEach(function (f) { try { f(); } catch (e) {} }); }

  function sessiya() {
    var s = jget(K.sessiya, null);
    if (!s || !s.exp || Date.now() > s.exp) { if (s) del(K.sessiya); return null; }
    return s;
  }
  function foydalanuvchi() {
    var s = sessiya(); if (!s) return null;
    var h = hisoblar()[s.email]; if (!h) { del(K.sessiya); return null; }
    var t = h.tarif, tugadi = false;
    if (t === "pullik" && h.muddat && Date.now() > Date.parse(h.muddat)) { t = "bepul"; tugadi = true; }
    return {
      email: s.email, korinish: telMi(s.email) ? telKorinish(s.email) : s.email,
      tel: telMi(s.email), ism: h.ism, tarif: t, saqlangan: h.tarif,
      muddat: h.muddat || null, tugadi: tugadi, yaratildi: h.yaratildi || null,
      sessiyaTugaydi: s.exp, zaif: !!h.zaif
    };
  }
  function kirgan() { return !!foydalanuvchi(); }
  function tarif() { var u = foydalanuvchi(); return u ? u.tarif : "mehmon"; }
  function qoidalar() { return TARIF[tarif()] || TARIF.mehmon; }

  /* ---- SERVER: haqiqiy variantda bu POST /api/kirish bölishi kerak ---- */
  function kirish(email, parol) {
    email = kalit(email);
    var q = qulf(email);
    if (q) return Promise.resolve({ xato: "qulf", soniya: q });
    var h = hisoblar()[email];
    var salt = h ? h.salt : b64(rnd(16));     /* hisob bölmasa ham hisoblaymiz: vaqt farqi bilinmasin */
    return hash(parol, salt).then(function (hh) {
      if (!h || !teng(hh, h.hash)) {
        var u = urinishQosh(email);
        return { xato: "notogri", qoldi: Math.max(0, SIYOSAT.urinishMax - u.n), qulf: qulf(email) };
      }
      urinishTozala(email);
      jset(K.sessiya, { email: email, token: b64(rnd(24)), exp: Date.now() + SIYOSAT.sessiyaKun * 864e5 });
      emit();
      return { ok: true };
    });
  }

  /* ---- SERVER: POST /api/royxat ---- */
  function royxat(ism, email, parol) {
    var e = emailTekshir(email); if (e) return Promise.resolve({ xato: e });
    email = kalit(email);
    ism = String(ism || "").trim();
    if (ism.length < 2) return Promise.resolve({ xato: "Ismingizni yozing." });
    if (ism.length > 80) return Promise.resolve({ xato: "Ism juda uzun." });
    var pe = parolTekshir(parol); if (pe) return Promise.resolve({ xato: pe });
    var all = hisoblar();
    if (all[email]) return Promise.resolve({
      xato: (telMi(email) ? "Bu raqam" : "Bu pochta") + " bilan hisob allaqaçon bor. Kiring." });
    var salt = b64(rnd(16));
    return hash(parol, salt).then(function (hh) {
      all[email] = {
        ism: ism, salt: salt, hash: hh, tarif: "bepul",
        yaratildi: new Date().toISOString(), zaif: !C
      };
      jset(K.hisoblar, all);
      jset(K.sessiya, { email: email, token: b64(rnd(24)), exp: Date.now() + SIYOSAT.sessiyaKun * 864e5 });
      emit();
      return { ok: true };
    });
  }

  function parolAlmash(eski, yangi) {
    var u = foydalanuvchi(); if (!u) return Promise.resolve({ xato: "Avval kiring." });
    var pe = parolTekshir(yangi); if (pe) return Promise.resolve({ xato: pe });
    var all = hisoblar(), h = all[u.email];
    return hash(eski, h.salt).then(function (hh) {
      if (!teng(hh, h.hash)) return { xato: "Eski parol töğri emas." };
      var salt = b64(rnd(16));
      return hash(yangi, salt).then(function (nh) {
        h.salt = salt; h.hash = nh; h.zaif = !C; all[u.email] = h; jset(K.hisoblar, all);
        /* parol almaşgaç sessiya yangilanadi */
        jset(K.sessiya, { email: u.email, token: b64(rnd(24)), exp: Date.now() + SIYOSAT.sessiyaKun * 864e5 });
        emit();
        return { ok: true };
      });
    });
  }

  function chiqish() { del(K.sessiya); emit(); }

  function ochir() {
    var u = foydalanuvchi(); if (!u) return;
    var all = hisoblar(); delete all[u.email]; jset(K.hisoblar, all);
    del(K.sessiya); emit();
  }

  /* ---- SERVER: haqiqatda töv tizimi (Payme/Click) tasdig'i keladi ---- */
  function tolov(narxId) {
    var u = foydalanuvchi(); if (!u) return { xato: "Avval hisobga kiring." };
    var n = null; NARX.forEach(function (x) { if (x.id === narxId) n = x; });
    if (!n) return { xato: "Tarif topilmadi." };
    var all = hisoblar(), h = all[u.email];
    var bosh = (h.muddat && Date.parse(h.muddat) > Date.now()) ? new Date(h.muddat) : new Date();
    bosh.setMonth(bosh.getMonth() + n.oy);
    h.tarif = "pullik"; h.muddat = bosh.toISOString();
    all[u.email] = h; jset(K.hisoblar, all); emit();
    return { ok: true, muddat: h.muddat, demo: true };
  }

  /* ============================================================
     6. RUXSAT
     ============================================================ */
  function darsOchiq(juz, n) {
    var d = qoidalar().darslar;
    if (d === "*") return true;
    var v = d[juz];
    if (v === undefined) return false;
    return v === "*" || n <= v;
  }
  function kitobOchiq(slug) {
    var m = /-(\d+)$/.exec(String(slug || ""));
    if (!m) return true;
    return darsOchiq(+m[1], 1);
  }
  function imkon(nom) {
    var v = qoidalar()[nom];
    return v === 0 ? Infinity : !!v;
  }
  function chegara(nom) { var v = qoidalar()[nom]; return v === 0 ? Infinity : v; }

  /* nega yopiq: "kiring" (bepul hisob yetadi) yoki "soting" (pullik kerak) */
  function sabab(juz, n) {
    if (darsOchiq(juz, n)) return null;
    var saqlangan = tarif();
    if (saqlangan === "mehmon") {
      var b = TARIF.bepul.darslar[juz];
      if (b !== undefined && (b === "*" || n <= b)) return "kiring";
    }
    return "soting";
  }

  /* ============================================================
     7. DEMO HISOBLARNI EKİŞ (bir marta)
     ============================================================ */
  function ekilsin() {
    var all = hisoblar(), kerak = DEMO.filter(function (d) { return !all[d.email]; });
    if (!kerak.length) return Promise.resolve(false);
    return Promise.all(kerak.map(function (d) {
      var salt = b64(rnd(16));
      return hash(d.parol, salt).then(function (hh) {
        var muddat = null;
        if (d.oy) { var t = new Date(); t.setMonth(t.getMonth() + d.oy); muddat = t.toISOString(); }
        return { e: d.email, v: { ism: d.ism, salt: salt, hash: hh, tarif: d.tarif, muddat: muddat,
                                  yaratildi: new Date().toISOString(), demo: true, zaif: !C } };
      });
    })).then(function (r) {
      var a = hisoblar();
      r.forEach(function (x) { a[x.e] = x.v; });
      jset(K.hisoblar, a);
      emit();
      return true;
    });
  }
  var tayyorP = ekilsin();

  /* ============================================================
     8. KITOB SAHIFASIDAGI QULF
     Kitob fayli bevosita oçilsa — üstiga parda tuşadi.
     Yana bir bor: bu körinişdagi çeklov, server emas.
     ============================================================ */
  function pardaChiz(slug) {
    if (document.getElementById("fq-parda")) return;
    var m = /-(\d+)$/.exec(slug || ""), juz = m ? +m[1] : 0;
    var u = foydalanuvchi();
    var st = document.createElement("style");
    st.textContent =
      "#fq-parda{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;" +
      "padding:24px;background:rgba(20,16,12,.62);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}" +
      "#fq-parda .b{max-width:380px;width:100%;background:#fff;color:#171310;border-radius:20px;padding:26px 22px;" +
      "text-align:center;box-shadow:0 22px 60px rgba(0,0,0,.3);font-family:Inter,system-ui,sans-serif}" +
      "@media(prefers-color-scheme:dark){#fq-parda .b{background:#1C1816;color:#F2EDE7}}" +
      "#fq-parda .i{width:52px;height:52px;margin:0 auto 14px;border-radius:16px;display:flex;align-items:center;" +
      "justify-content:center;background:rgba(232,86,0,.14);color:#E85600}" +
      "#fq-parda h2{margin:0 0 8px;font-size:1.22rem;letter-spacing:-.02em}" +
      "#fq-parda p{margin:0 0 18px;font-size:.95rem;line-height:1.55;opacity:.75}" +
      "#fq-parda a{display:block;padding:14px;border-radius:13px;text-decoration:none;font-weight:600;font-size:1rem}" +
      "#fq-parda .p{background:#E85600;color:#fff;margin-bottom:9px}" +
      "#fq-parda .s{border:1px solid rgba(0,0,0,.14);color:inherit}" +
      "@media(prefers-color-scheme:dark){#fq-parda .s{border-color:rgba(255,255,255,.18)}}";
    document.head.appendChild(st);

    var d = document.createElement("div");
    d.id = "fq-parda";
    d.innerHTML =
      '<div class="b"><div class="i"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></div>' +
      "<h2>" + (juz ? juz + "-kitob yopiq" : "Bu kitob yopiq") + "</h2>" +
      "<p>" + (u
        ? "Bepul tarifda 1-kitob tölig'i bilan oçiq. Qolgan kitoblar uçun pullik tarif kerak."
        : "Birinçi kitobning 1–5-darslari hisobsiz ham oçiq. Qolgani uçun hisobga kiring.") + "</p>" +
      '<a class="p" href="../index.html#tarif">Tariflarni köriş</a>' +
      '<a class="s" href="../index.html#darslar">Darslarga qaytiş</a></div>';
    document.body.appendChild(d);
    document.documentElement.style.overflow = "hidden";
  }

  function qulflaUmuman() {
    var root = document.documentElement;
    var slug = root.getAttribute("data-slug") ||
      (location.pathname.split("/").pop() || "").replace(/\.html$/, "");
    if (!slug) return;
    tayyorP.then(function () {
      if (!kitobOchiq(slug)) pardaChiz(slug);
    });
  }
  if (/\/kitob\//.test(location.pathname)) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", qulflaUmuman);
    else qulflaUmuman();
  }

  /* ============================================================
     9. TAŞQI YUZA
     ============================================================ */
  window.Firdavs = {
    TARIF: TARIF, NARX: NARX, SIYOSAT: SIYOSAT, DEMO: DEMO,
    tayyor: function (f) { tayyorP.then(f); },
    kirgan: kirgan, foydalanuvchi: foydalanuvchi, tarif: tarif, qoidalar: qoidalar,
    kirish: kirish, royxat: royxat, chiqish: chiqish, ochir: ochir,
    parolAlmash: parolAlmash, parolTekshir: parolTekshir, emailTekshir: emailTekshir,
    telNorm: telNorm, telKorinish: telKorinish, telMi: telMi, kalit: kalit,
    tolov: tolov, qulf: qulf,
    darsOchiq: darsOchiq, kitobOchiq: kitobOchiq, imkon: imkon, chegara: chegara, sabab: sabab,
    xavfsizMi: !!C,
    onChange: function (f) { subs.push(f); }
  };
})();
