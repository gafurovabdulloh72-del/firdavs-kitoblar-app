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
     1. NIMA BEPUL, NIMA PULLIK

     Kitoblarning hammasi — matn, ustoz öqişi (audio), qoida şarhi,
     daftar — BEPUL va hisobsiz ham oçiq.
     Sotiladigan narsa faqat bitta: VIDEO DARSLIKLAR.

     Tölov — oylik obuna emas: har kitobning videosi alohida sotiladi,
     bir marta tölanadi va umrbod qoladi. Narxlar app/narx.json da,
     admin panelidan (#admin) tahrirlanadi.
     ============================================================ */

  var BEPUL = { matn: true, audio: true, qoida: true, daftar: true, oflayn: true, xatcho: 0 };

  /* narx.json — asosiy nusxa; admin panelida vaqtinça almaştirilişi mumkin */
  var NARX_KALIT = "firdavs:narx";
  var narx = null, narxP = null;
  function narxYukla() {
    if (narxP) return narxP;
    var mahalliy = jget(NARX_KALIT, null);
    narxP = fetch(new URL("narx.json", document.currentScript
      ? new URL(".", document.currentScript.src) : new URL("app/", location.href)).href)
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (j) {
        narx = mahalliy || j || { versiya: 0, pul: "so'm", mahsulotlar: [], toplam: null };
        if (mahalliy && j && j.versiya > (mahalliy.versiya || 0)) narx = j;  /* serverniki yangiroq */
        return narx;
      });
    return narxP;
  }
  function narxlar() { return narx || jget(NARX_KALIT, null) || { mahsulotlar: [], toplam: null, pul: "so'm" }; }
  function mahsulot(id) {
    var n = narxlar(), t = null;
    (n.mahsulotlar || []).forEach(function (m) { if (m.id === id) t = m; });
    if (n.toplam && n.toplam.id === id) t = n.toplam;
    return t;
  }

  /* Demo hisoblar — birinçi oçilişda yaratiladi */
  var DEMO = [
    { email: "oquvchi@firdavs.uz", parol: "Firdavs2026", ism: "Oddiy öquvçi" },
    { email: "+998901234567", parol: "Firdavs2026", ism: "Telefon bilan" },
    { email: "video@firdavs.uz", parol: "Firdavs2026", ism: "Video olgan öquvçi", sotib: ["video-1"] },
    { email: "admin@firdavs.uz", parol: "Firdavs2026", ism: "Administrator", rol: "admin" }
  ];

  /* Xavfsizlik siyosati */
  var SIYOSAT = {
    parolMin: 8,          /* eng qisqa parol */
    sessiyaKun: 30,       /* sessiya necha kun yaşaydi */
    urinishMax: 5,        /* ketma-ket neça xato uriniş */
    harfShart: true,      /* parolda harf bölişi şart; false qilsangiz faqat raqam ham ötadi */
    qulfSoniya: [30, 60, 300, 900],  /* har qulflaşda uzayib boradi */
    pbkdf2: 600000,       /* parol hash takrorlari (eski hisoblar h.iter bilan işlaydi) */
    pbkdf2demo: 100000    /* demo hisoblar — paroli ekranda yozilgan, maxfiy emas */
  };

  var ODDIY = ["12345678", "parol123", "password", "qwerty123", "11111111",
    "firdavs1", "abcd1234", "123456789", "parol1234", "admin123"];

  /* ============================================================
     2. SAQLAŞ
     ============================================================ */
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function jget(k, d) { try { return JSON.parse(get(k) || "null") || d; } catch (e) { return d; } }
  function jset(k, v) { return set(k, JSON.stringify(v)); }

  function obj(v) { return (v && typeof v === "object" && !Array.isArray(v)) ? v : {}; }
  function hisoblar() { return obj(jget(K.hisoblar, {})); }

  /* ============================================================
     2b. SERVER KO'PRIGI (api/hisob.js, api/tolov.js)

     Server (Upstash ombori) sozlangan bölsa hisob, tarif va tölov
     SERVERDA yaşaydi — telefon faqat sessiya tokenini va hisobning
     nusxasini (firdavs:men) saqlaydi. Server sozlanmagan bölsa
     (GitHub Pages nusxasi, lokal oçiş) ESKI demo yöl işlayveradi —
     hiç narsa buzilmaydi.
     ============================================================ */
  var KS = { srv: "firdavs:srv", men: "firdavs:men", adm: "firdavs:admro" };
  var srvFaol = (function () { var s = jget(KS.srv, null); return s ? !!s.faol : null; })();

  function men() { return jget(KS.men, null); }
  function menYoz(m) { if (m) jset(KS.men, m); else del(KS.men); }
  function srvSessiya() {
    var s = jget(K.sessiya, null);
    if (!s || !s.srv || !s.token || !s.exp || Date.now() > s.exp) return null;
    return s;
  }
  function tok() { var s = srvSessiya(); return s ? s.token : null; }

  /* API manzili: bu fayl kitob sahifalarida ham yuklanadi (/kitob/*.html),
     u yerda "api/" nisbiy yöl "kitob/api/" bölib 404 qaytarardi */
  var API_ASOS = /\/kitob\/[^/]*$/.test(location.pathname) ? "../api/" : "api/";

  function api(yol, tana) {
    var h = { "Content-Type": "application/json" };
    var t = tok(); if (t) h.Authorization = "Bearer " + t;
    return fetch(API_ASOS + yol, { method: "POST", cache: "no-store", headers: h,
      body: JSON.stringify(tana || {}) })
      .then(function (r) { return r.json().then(function (j) { return { st: r.status, j: j }; }); });
  }
  function tarmoqYoq() {
    return { xato: navigator.onLine === false
      ? "Internet yöq — hisob işlari uçun tarmoq kerak."
      : "Server bilan boğlanib bölmadi. Birozdan söng urinib köring." };
  }

  /* serverdan öz hisobimizni yangilab oliş (GET /api/hisob) */
  function menYangila() {
    var h = {}; var t = tok(); if (t) h.Authorization = "Bearer " + t;
    return fetch(API_ASOS + "hisob", { cache: "no-store", headers: h })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) return null;
        srvFaol = !!j.faol;
        jset(KS.srv, { faol: srvFaol, at: Date.now() });
        if (srvFaol) {
          if (t && !j.men) { del(K.sessiya); menYoz(null); }   /* sessiya serverda tuşgan */
          else if (j.men) menYoz(j.men);
        }
        emit();
        return j;
      })
      .catch(function () { return null; });   /* oflayn: keş bilan işlayveramiz */
  }

  function srvKirishJavob(x) {
    if (x.j && x.j.ok && x.j.token) {
      jset(K.sessiya, { email: x.j.men.email, token: x.j.token, exp: x.j.exp, srv: true });
      menYoz(x.j.men);
      emit();
      return { ok: true };
    }
    var j = x.j || {};
    if (j.kod === "qulf") return { xato: "qulf", soniya: j.soniya || 30 };
    if (j.kod === "notogri") return { xato: "notogri", qoldi: j.qoldi || 0, qulf: j.qulf || 0 };
    return { xato: j.xato || "Server xatosi." };
  }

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

  function hash(parol, salt, iter) {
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
          { name: "PBKDF2", salt: unb64(salt),
            iterations: iter || SIYOSAT.pbkdf2, hash: "SHA-256" }, key, 256);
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
  function urinishlar() { return obj(jget(K.urinish, {})); }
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
      u.qulf = Date.now() + s * 1000; u.bosqich++; u.n = 0; u.qoldi = 0;
    } else {
      u.qoldi = SIYOSAT.urinishMax - u.n;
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
    if (!s || !s.exp || !s.token || Date.now() > s.exp) { if (s) del(K.sessiya); return null; }
    /* qölda uzaytirilgan muddat qabul qilinmasin */
    if (s.exp > Date.now() + SIYOSAT.sessiyaKun * 864e5 + 6e4) { del(K.sessiya); return null; }
    var h = hisoblar()[s.email];
    /* token hisobdagi nusxa bilan solişsin — bo'lmasa sessiya özi yasalgan bo'ladi */
    if (!h || !h.sessToken || !teng(String(s.token), String(h.sessToken))) { del(K.sessiya); return null; }
    return s;
  }
  /* sessiyani yasab, uning tokenini hisob yozuviga ham qöyamiz */
  function sessiyaBer(email, all) {
    var tok = b64(rnd(24));
    var a = all || hisoblar();
    if (a[email]) { a[email].sessToken = tok; jset(K.hisoblar, a); }
    jset(K.sessiya, { email: email, token: tok, exp: Date.now() + SIYOSAT.sessiyaKun * 864e5 });
  }
  function foydalanuvchi() {
    /* server sessiyasi — hisob nusxasi firdavs:men dan */
    var ss = srvSessiya();
    if (ss) {
      var m = men(); if (!m) return null;
      return {
        email: ss.email, korinish: telMi(ss.email) ? telKorinish(ss.email) : ss.email,
        tel: telMi(ss.email), ism: m.ism, rol: m.rol || "oquvchi",
        sotib: m.sotib || {}, yaratildi: m.yaratildi || null,
        sessiyaTugaydi: ss.exp, zaif: false, server: true
      };
    }
    if (srvFaol) return null;   /* server rejimida lokal demo hisob ISHLATILMAYDI */
    var s = sessiya(); if (!s) return null;
    var h = hisoblar()[s.email]; if (!h) { del(K.sessiya); return null; }
    return {
      email: s.email, korinish: telMi(s.email) ? telKorinish(s.email) : s.email,
      tel: telMi(s.email), ism: h.ism, rol: h.rol || "oquvchi",
      sotib: h.sotib || {}, yaratildi: h.yaratildi || null,
      sessiyaTugaydi: s.exp, zaif: !!h.zaif
    };
  }
  function kirgan() { return !!foydalanuvchi(); }

  /* SERVER REJIMI: parol telefonda emas, serverda tekshiriladi */
  function kirish(email, parol) {
    if (srvFaol) {
      return api("hisob", { amal: "kirish", email: email, parol: parol })
        .then(srvKirishJavob).catch(tarmoqYoq);
    }
    email = kalit(email);
    var q = qulf(email);
    if (q) return Promise.resolve({ xato: "qulf", soniya: q });
    var h = hisoblar()[email];
    var salt = h ? h.salt : b64(rnd(16));     /* hisob bölmasa ham hisoblaymiz: vaqt farqi bilinmasin */
    return hash(parol, salt, h && h.iter).then(function (hh) {
      if (!h || !teng(hh, h.hash)) {
        var u = urinishQosh(email);
        return { xato: "notogri", qoldi: Math.max(0, u.qoldi || 0), qulf: qulf(email) };
      }
      urinishTozala(email);
      sessiyaBer(email);
      emit();
      return { ok: true };
    });
  }

  function royxat(ism, email, parol) {
    if (srvFaol) {
      return api("hisob", { amal: "royxat", ism: ism, email: email, parol: parol })
        .then(srvKirishJavob).catch(tarmoqYoq);
    }
    if (!C) return Promise.resolve({ xato: "Hisob yaratiş uçun sayt <b>https</b> orqali oçiliş kerak. " +
      "Hozirgi ulanişda parolni xavfsiz saqlab bölmaydi." });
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
        ism: ism, salt: salt, hash: hh, iter: C ? SIYOSAT.pbkdf2 : 0,
        rol: "oquvchi", sotib: {},
        yaratildi: new Date().toISOString(), zaif: !C
      };
      if (!jset(K.hisoblar, all)) return { xato: "Telefon xotirasi tölgan — hisob saqlanmadi." };
      sessiyaBer(email, all);
      emit();
      return { ok: true };
    });
  }

  function parolAlmash(eski, yangi) {
    if (srvFaol) {
      if (!srvSessiya()) return Promise.resolve({ xato: "Avval kiring." });
      return api("hisob", { amal: "parol", eski: eski, yangi: yangi }).then(function (x) {
        if (x.j && x.j.ok) {
          var s = srvSessiya();
          jset(K.sessiya, { email: s.email, token: x.j.token, exp: x.j.exp, srv: true });
          emit();
          return { ok: true };
        }
        return { xato: (x.j && x.j.xato) || "Server xatosi." };
      }).catch(tarmoqYoq);
    }
    var u = foydalanuvchi(); if (!u) return Promise.resolve({ xato: "Avval kiring." });
    var pe = parolTekshir(yangi); if (pe) return Promise.resolve({ xato: pe });
    var all = hisoblar(), h = all[u.email];
    return hash(eski, h.salt, h.iter).then(function (hh) {
      if (!teng(hh, h.hash)) return { xato: "Eski parol töğri emas." };
      var salt = b64(rnd(16));
      return hash(yangi, salt).then(function (nh) {
        h.salt = salt; h.hash = nh; h.iter = C ? SIYOSAT.pbkdf2 : 0; h.zaif = !C;
        all[u.email] = h;
        if (!jset(K.hisoblar, all)) return { xato: "Telefon xotirasi tölgan — saqlanmadi." };
        /* parol almaşgaç sessiya yangilanadi */
        sessiyaBer(u.email, all);
        emit();
        return { ok: true };
      });
    });
  }

  function chiqish() {
    if (srvFaol && srvSessiya()) { try { api("hisob", { amal: "chiqish" }); } catch (e) {} }
    del(K.sessiya); menYoz(null); emit();
  }

  /* Hisobni o'chirish. Server rejimida AVVAL serverdan o'chiriladi:
     tarmoq uzilganda telefondan o'chirib qo'yib "o'chirildi" deyish
     aldov bo'lardi — hisob serverda turaveradi va odam buni bilmaydi. */
  function ochir() {
    if (srvFaol) {
      if (!srvSessiya()) return Promise.resolve({ xato: "Avval hisobga kiring." });
      return api("hisob", { amal: "ochir" }).then(function (r) {
        if (!r || !r.j || r.j.xato || !r.j.ok)
          return { xato: (r && r.j && r.j.xato) || "Hisob o'chirilmadi. Keyinroq urinib ko'ring." };
        del(K.sessiya); menYoz(null); emit();
        return { ok: true };
      }, function () { return tarmoqYoq(); });
    }
    var u = foydalanuvchi(); if (!u) return Promise.resolve({ xato: "Avval hisobga kiring." });
    var all = hisoblar(); delete all[u.email]; jset(K.hisoblar, all);
    del(K.sessiya); emit();
    return Promise.resolve({ ok: true });
  }

  /* ============================================================
     6. RUXSAT

     Darslar hammasi bepul. Faqat video darsliklar sotiladi —
     har kitobniki alohida yoki uçalasi to'plam bo'lib.
     ============================================================ */
  function sotibOlganlar() {
    var u = foydalanuvchi(); if (!u) return [];
    if (u.server) return Object.keys(u.sotib || {});
    var h = hisoblar()[u.email];
    return (h && h.sotib) ? Object.keys(h.sotib) : [];
  }
  /* To'plam olgan odamda alohida kitob ham BOR hisoblanadi, uchala kitobni
     alohida olganda esa to'plam bor hisoblanadi — aks holda bir narsaga ikki
     marta to'lab yuborardi. Server ham aynan shu qoidada (api/_lib/mahsulot.js). */
  function olinganmi(id) {
    var s = sotibOlganlar();
    if (s.indexOf(id) >= 0) return true;
    var n = narxlar(), toplam = (n.toplam && n.toplam.id) || "video-hammasi";
    if (id === toplam) {
      var b = (n.mahsulotlar || []).map(function (m) { return m.id; });
      return b.length > 0 && b.every(function (x) { return s.indexOf(x) >= 0; });
    }
    return s.indexOf(toplam) >= 0;
  }

  /* kitob — bosqiç raqami: 1, 2 yoki 3 */
  function videoOchiq(kitob) {
    var s = sotibOlganlar();
    return s.indexOf("video-hammasi") >= 0 || s.indexOf("video-" + kitob) >= 0;
  }
  /* 4-jild 3-kitobga kiradi */
  function bosqich(juz) { return juz <= 2 ? juz : 3; }
  function videoOchiqJuz(juz) { return videoOchiq(bosqich(juz)); }

  /* hamma dars bepul — eski çaqiruvlar işlaşda davom etsin */
  function darsOchiq() { return true; }
  function kitobOchiq() { return true; }
  function imkon(nom) { return nom === "video" ? false : !!BEPUL[nom]; }
  function sabab() { return null; }

  /* SERVER REJIMI: buyurtma serverda yaratiladi, mahsulotni hisobga faqat
     to'lov webhooki (Payme/Click) yoki admin yozadi — telefon hal qilmaydi. */
  function sotibOl(id) {
    if (srvFaol) {
      if (!srvSessiya()) return Promise.resolve({ xato: "Avval hisobga kiring." });
      return api("tolov", { amal: "buyurtma", mahsulot: id }).then(function (x) {
        if (x.j && x.j.ok) return x.j;    /* {ok, buyurtma, narx, nom, tolov:{payme,click,qolda}} */
        return { xato: (x.j && x.j.xato) || "Server xatosi." };
      }).catch(tarmoqYoq);
    }
    var u = foydalanuvchi(); if (!u) return { xato: "Avval hisobga kiring." };
    var m = mahsulot(id); if (!m) return { xato: "Bunday mahsulot yöq." };
    if (m.holat !== "tayyor") return { xato: "Bu darsliklar hali tayyor emas." };
    if (olinganmi(id)) return { xato: "Bu allaqaçon sizda bor." };
    var all = hisoblar(), h = all[u.email];
    h.sotib = h.sotib || {};
    h.sotib[id] = { sana: new Date().toISOString(), narx: m.narx, demo: true };
    all[u.email] = h;
    if (!jset(K.hisoblar, all)) return { xato: "Telefon xotirasi tölgan — xarid saqlanmadi." };
    emit();
    return { ok: true, demo: true, nom: m.nom };
  }

  /* ============================================================
     6b. ADMIN — narxlarni tahrirlaş
     ============================================================ */
  function adminmi() {
    var u = foydalanuvchi(); if (!u) return false;
    if (u.server) return u.rol === "admin";
    var h = hisoblar()[u.email];
    return !!(h && h.rol === "admin");
  }
  function narxYoz(yangi) {
    if (!adminmi()) return { xato: "Faqat administrator ozgartira oladi." };
    if (!yangi || !yangi.mahsulotlar) return { xato: "Ma\u2019lumot noto\u2018g\u2018ri." };
    var n;
    try { n = JSON.parse(JSON.stringify(yangi)); } catch (e) { return { xato: "Ma\u2019lumot noto\u2018g\u2018ri." }; }
    n.versiya = (narxlar().versiya || 0) + 1;
    n.yangilandi = new Date().toISOString().slice(0, 10);
    narx = n;
    if (!jset(NARX_KALIT, n)) return { xato: "Telefon xotirasi tölgan — saqlanmadi." };
    emit();
    return { ok: true, versiya: n.versiya };
  }
  function narxTikla() {
    if (!adminmi()) return { xato: "Faqat administrator." };
    del(NARX_KALIT); narx = null; narxP = null;
    return narxYukla().then(function () { emit(); return { ok: true }; });
  }

  /* ============================================================
     7. DEMO HISOBLARNI EKİŞ (bir marta)
     ============================================================ */
  function ekilsin() {
    var all = hisoblar(), kerak = DEMO.filter(function (d) { return !all[d.email]; });
    if (!kerak.length) return Promise.resolve(false);
    return Promise.all(kerak.map(function (d) {
      var salt = b64(rnd(16));
      return hash(d.parol, salt, SIYOSAT.pbkdf2demo).then(function (hh) {
        var sotib = {};
        (d.sotib || []).forEach(function (id) {
          sotib[id] = { sana: new Date().toISOString(), narx: 0, demo: true };
        });
        return { e: kalit(d.email), v: { ism: d.ism, salt: salt, hash: hh,
                                  iter: C ? SIYOSAT.pbkdf2demo : 0, rol: d.rol || "oquvchi",
                                  sotib: sotib, yaratildi: new Date().toISOString(), demo: true, zaif: !C } };
      });
    })).then(function (r) {
      var a = hisoblar();
      r.forEach(function (x) { a[x.e] = x.v; });
      jset(K.hisoblar, a);
      emit();
      return true;
    }).catch(function () { return false; });
  }
  var tayyorP = Promise.all([ekilsin(), narxYukla(), menYangila()]);

  /* ============================================================
     7b. SERVER REJIMI UÇUN QÖŞIMÇA YUZA
     ============================================================ */
  /* to'lagandan keyin "tekşiriş" tugmasi şuni çaqiradi */
  function tolovTekshir(buyurtmaId) {
    if (!srvFaol || !srvSessiya()) return Promise.resolve({ xato: "Server rejimi emas." });
    return api("tolov", { amal: "holat", buyurtma: buyurtmaId }).then(function (x) {
      if (x.j && x.j.ok) { if (x.j.men) menYoz(x.j.men); emit(); return x.j; }
      return { xato: (x.j && x.j.xato) || "Server xatosi." };
    }).catch(tarmoqYoq);
  }
  /* admin: qölda beriş/oliş (naqd yoki karta o'tkazmasi bilan tölaganlarga) */
  function adminBergin(email, mahsulotId, olib) {
    return api("tolov", { amal: olib ? "olib" : "bergin", email: email, mahsulot: mahsulotId })
      .then(function (x) { return x.j && x.j.ok ? x.j : { xato: (x.j && x.j.xato) || "Server xatosi." }; })
      .catch(tarmoqYoq);
  }
  function buyurtmalar() {
    return api("tolov", { amal: "buyurtmalar" })
      .then(function (x) { return x.j && x.j.ok ? x.j.buyurtmalar : []; })
      .catch(function () { return []; });
  }
  /* admin hisoblar röyxatini serverdan yangilash (keşga) */
  function royxatYangila() {
    return api("hisob", { amal: "royxatlar" }).then(function (x) {
      if (x.j && x.j.ok) { jset(KS.adm, x.j.foydalanuvchilar); emit(); return x.j.foydalanuvchilar; }
      return null;
    }).catch(function () { return null; });
  }

  /* ============================================================
     8. KITOB SAHIFASI
     Kitoblar hammasi bepul — qulf parda olib taşlandi.
     ============================================================ */

  /* ============================================================
     5b. ISM VA PAROLNI TIKLAŞ KODI
     Serverimiz yöq — poçtaga xat yuborib bölmaydi. Şuning uçun
     hisob yaratilganda bir marta tiklaş kodi beriladi. Kodning
     özi emas, izi (hash) saqlanadi.
     ============================================================ */
  function ismAlmash(ism) {
    var u = foydalanuvchi(); if (!u) return { xato: "Avval kiring." };
    ism = String(ism || "").trim();
    if (ism.length < 2) return { xato: "Ismingizni yozing." };
    if (ism.length > 80) return { xato: "Ism juda uzun." };
    if (u.server) {
      /* Darhol keşda, fonda serverda — ekran kutmasin. Ammo server rad
         etsa yoki tarmoq üzilsa ESKI ismni qaytaramiz: aks holda ekranda
         yangi ism turaveradi-yu, serverda eskisi qolib ketadi. */
      var m = men(), eski = m ? m.ism : "";
      if (m) { m.ism = ism; menYoz(m); }
      var vada = api("hisob", { amal: "ism", ism: ism }).then(function (x) {
        if (x.j && x.j.ok && x.j.men) { menYoz(x.j.men); emit(); return { ok: true }; }
        var m2 = men(); if (m2) { m2.ism = eski; menYoz(m2); }
        emit();
        return { xato: (x.j && x.j.xato) || "Ism almaştirilmadi." };
      }, function () {
        var m3 = men(); if (m3) { m3.ism = eski; menYoz(m3); }
        emit();
        return tarmoqYoq();
      });
      emit();
      return vada;
    }
    var all = hisoblar(), h = all[u.email];
    if (!h) return { xato: "Hisob topilmadi." };
    h.ism = ism; all[u.email] = h;
    if (!jset(K.hisoblar, all)) return { xato: "Telefon xotirasi tölgan." };
    emit();
    return { ok: true };
  }

  /* XXXX-XXXX-XXXX — oçiq o'qiladigan belgilar (0/O, 1/I aralaşmasin) */
  var KODBELGI = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function kodYasa() {
    var a = rnd(12), s = "";
    for (var i = 0; i < 12; i++) {
      if (i && i % 4 === 0) s += "-";
      s += KODBELGI.charAt(a[i] % KODBELGI.length);
    }
    return s;
  }
  function kodNorm(k) { return String(k || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }

  /* SERVER REJIMI: kod serverda yasaladi — natija Promise bölib keladi,
     UI ikkala şaklni ham tuşunadi (then bormi — kutadi). */
  function tiklashKodi() {
    var u = foydalanuvchi(); if (!u) return { xato: "Avval kiring." };
    if (u.server) {
      return api("hisob", { amal: "tiklashkod" }).then(function (x) {
        if (x.j && x.j.ok) {
          var m = men(); if (m) { m.kodBor = true; menYoz(m); }
          return { ok: true, kod: x.j.kod };
        }
        return { xato: (x.j && x.j.xato) || "Server xatosi." };
      }).catch(tarmoqYoq);
    }
    if (!C) return { xato: "Bu uçun sayt https orqali oçiliş kerak." };
    var kod = kodYasa(), salt = b64(rnd(16));
    var all = hisoblar(), h = all[u.email];
    if (!h) return { xato: "Hisob topilmadi." };
    /* kodni sinxron yozib bölmaydi (hash — promise), şuning uçun fonda saqlaymiz */
    hash(kodNorm(kod), salt, SIYOSAT.pbkdf2demo).then(function (hh) {
      var a2 = hisoblar(), h2 = a2[u.email];
      if (!h2) return;
      h2.kodSalt = salt; h2.kodHash = hh; h2.kodSana = new Date().toISOString();
      a2[u.email] = h2; jset(K.hisoblar, a2);
    });
    return { ok: true, kod: kod };
  }

  function kodBilanTikla(email, kod, yangiParol) {
    /* böş forma yuborilganda eng birinçi böş maydon aytilsin —
       avval parol haqida ogohlantirsa, foydalanuvçi adaşadi */
    if (!String(email == null ? "" : email).trim())
      return Promise.resolve({ xato: "Pochta yoki telefon raqamini yozing." });
    if (!String(kod == null ? "" : kod).trim())
      return Promise.resolve({ xato: "Tiklaş kodini yozing." });
    if (srvFaol) {
      return api("hisob", { amal: "kodtikla", email: email, kod: kod, yangiParol: yangiParol })
        .then(function (x) {
          if (x.j && x.j.ok) { del(K.sessiya); menYoz(null); emit(); return { ok: true }; }
          return { xato: (x.j && x.j.xato) || "Server xatosi." };
        }).catch(tarmoqYoq);
    }
    email = kalit(email);
    var pe = parolTekshir(yangiParol);
    if (pe) return Promise.resolve({ xato: pe });
    var all = hisoblar(), h = all[email];
    if (!h || !h.kodHash) return Promise.resolve({
      xato: "Bu hisob uçun tiklaş kodi olinmagan — kodsiz parolni almaştirib bölmaydi. "+
            "Parolingizni eslasangiz, kiring va «Hisobingiz» → «Parolni tiklaş kodi» dan oling." });
    var k = kodNorm(kod);
    if (k.length !== 12) return Promise.resolve({ xato: "Kod 12 belgidan iborat böliş kerak." });
    return hash(k, h.kodSalt, SIYOSAT.pbkdf2demo).then(function (hh) {
      if (!teng(hh, h.kodHash)) {
        urinishQosh(email);
        return { xato: "Kod töğri emas." };
      }
      var salt = b64(rnd(16));
      return hash(yangiParol, salt).then(function (nh) {
        var a2 = hisoblar(), h2 = a2[email];
        h2.salt = salt; h2.hash = nh; h2.iter = C ? SIYOSAT.pbkdf2 : 0; h2.zaif = !C;
        delete h2.kodHash; delete h2.kodSalt;   /* kod bir marta işlaydi */
        delete h2.sessToken;                    /* boşqa qurilmalardagi sessiya tuşsin */
        a2[email] = h2;
        if (!jset(K.hisoblar, a2)) return { xato: "Telefon xotirasi tölgan." };
        urinishTozala(email);
        del(K.sessiya);
        emit();
        return { ok: true };
      });
    });
  }
  function kodBormi() {
    var u = foydalanuvchi(); if (!u) return false;
    if (u.server) { var m = men(); return !!(m && m.kodBor); }
    var h = hisoblar()[u.email];
    return !!(h && h.kodHash);
  }

  /* ============================================================
     9. TAŞQI YUZA
     ============================================================ */
  window.Firdavs = {
    SIYOSAT: SIYOSAT, DEMO: DEMO, BEPUL: BEPUL,
    tayyor: function (f) { return tayyorP.then(f); },
    kirgan: kirgan, foydalanuvchi: foydalanuvchi,
    kirish: kirish, royxat: royxat, chiqish: chiqish, ochir: ochir,
    parolAlmash: parolAlmash, parolTekshir: parolTekshir, emailTekshir: emailTekshir,
    ismAlmash: ismAlmash, tiklashKodi: tiklashKodi,
    kodBilanTikla: kodBilanTikla, kodBormi: kodBormi,
    telNorm: telNorm, telKorinish: telKorinish, telMi: telMi, kalit: kalit,
    qulf: qulf,
    /* narx va sotib oliş */
    narxlar: narxlar, mahsulot: mahsulot, narxYukla: narxYukla,
    sotibOl: sotibOl, olinganmi: olinganmi, sotibOlganlar: sotibOlganlar,
    videoOchiq: videoOchiq, videoOchiqJuz: videoOchiqJuz, bosqich: bosqich,
    /* admin */
    adminmi: adminmi, narxYoz: narxYoz, narxTikla: narxTikla,
    /* admin statistikasi uçun — parol izi berilmaydi */
    hisoblar: function () {
      if (!adminmi()) return null;
      if (srvFaol) return obj(jget(KS.adm, {}));   /* serverdagi röyxat keşi (royxatYangila to'ldiradi) */
      var a = hisoblar(), o = {};
      Object.keys(a).forEach(function (e) {
        o[e] = { ism: a[e].ism, rol: a[e].rol || "oquvchi", sotib: a[e].sotib || {},
                 yaratildi: a[e].yaratildi || null, demo: !!a[e].demo };
      });
      return o;
    },
    /* server rejimi yuzasi */
    server: function () { return { faol: srvFaol === true, nomalum: srvFaol === null }; },
    token: tok, yangila: menYangila,
    tolovTekshir: tolovTekshir, adminBergin: adminBergin,
    buyurtmalar: buyurtmalar, royxatYangila: royxatYangila,
    /* eski çaqiruvlar — hamma dars bepul */
    darsOchiq: darsOchiq, kitobOchiq: kitobOchiq, imkon: imkon, sabab: sabab,
    xavfsizMi: !!C,
    onChange: function (f) { subs.push(f); }
  };
})();
