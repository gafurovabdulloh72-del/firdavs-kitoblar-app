/* Firdavs kitoblari — AI ustoz (mijoz tomoni ma'lumot qatlami).
   Gemini kaliti BU YERDA YO'Q va bo'lmaydi ham: so'rovlar o'z
   saytimizning /api/ai manziliga boradi (Vercel funksiyasi, api/ai.js),
   kalit o'sha yerda, serverda turadi. CSP (connect-src 'self') ham
   brauzerdan chetga chiqishga yo'l qo'ymaydi.

   Suhbat tarixi va kunlik hisob telefon xotirasida (localStorage),
   foydalanuvchiga bog'lab saqlanadi. */
(function (W) {
  "use strict";
  var KUNLIK = 40;                      // har kuni shuncha savol (admin cheklanmaydi)

  function F() { return W.Firdavs; }
  function kim() { var f = F(); var u = f && f.foydalanuvchi(); return u ? u.email : "mehmon"; }
  function kal(x) { return "firdavs:ai:" + x + ":" + kim(); }
  function jget(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* Kim foydalana oladi: "kirish" — hisob kerak, "tarif" — pullik emas,
     "ok" — mumkin. Video darslik olgan har kim + admin. */
  function ruxsat() {
    var f = F();
    if (!f || !f.kirgan()) return "kirish";
    if (f.adminmi() || f.sotibOlganlar().length) return "ok";
    return "tarif";
  }

  /* Server holati: kalit sozlanganmi (GET /api/ai — kalit qaytarilmaydi).
     cache:"no-store" xizmatchini ham, brauzer keshini ham chetlab o'tadi. */
  var holatP = null;
  function holat(yangila) {
    if (!holatP || yangila)
      holatP = fetch("api/ai", { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .catch(function () { return { ok: false }; });
    return holatP;
  }

  function suhbat() { return jget(kal("suhbat")) || []; }
  function suhbatYoz(s) { jset(kal("suhbat"), s.slice(-60)); }
  function tozala() { try { localStorage.removeItem(kal("suhbat")); } catch (e) {} }

  function bugun() { return new Date().toISOString().slice(0, 10); }
  function qoldiq() {
    var f = F();
    if (f && f.adminmi()) return 999;
    var k = jget(kal("kun"));
    return Math.max(0, KUNLIK - (k && k.sana === bugun() ? k.n : 0));
  }
  function sarfla() {
    var k = jget(kal("kun"));
    if (!k || k.sana !== bugun()) k = { sana: bugun(), n: 0 };
    k.n++; jset(kal("kun"), k);
  }

  /* Savol yuborish. ctx = { dars: "1-jild, 4-dars", sozlar: "ar=uz; ..." } */
  function yubor(matn, ctx) {
    matn = String(matn || "").trim().slice(0, 1500);
    if (!matn) return Promise.resolve({ ok: false, xato: "Savol yozilmadi." });
    if (qoldiq() <= 0)
      return Promise.resolve({ ok: false, kod: "kunlik",
        xato: "Bugungi " + KUNLIK + " ta savol tugadi — ertaga yana davom etasiz." });
    var s = suhbat();
    s.push({ rol: "men", matn: matn, t: Date.now() });
    suhbatYoz(s);
    var tana = { xabarlar: s.slice(-12).map(function (x) { return { rol: x.rol, matn: x.matn }; }) };
    if (ctx && ctx.dars) tana.dars = ctx.dars;
    if (ctx && ctx.sozlar) tana.sozlar = ctx.sozlar;
    /* server rejimida token ham boradi — "pullikmi" endi SERVERDA tekshiriladi */
    var sarlavha = { "Content-Type": "application/json" };
    var f0 = F(), t0 = f0 && f0.token && f0.token();
    if (t0) sarlavha.Authorization = "Bearer " + t0;
    return fetch("api/ai", {
      method: "POST", cache: "no-store",
      headers: sarlavha,
      body: JSON.stringify(tana)
    }).then(function (r) {
      return r.json().then(function (j) { return { st: r.status, j: j }; });
    }).then(function (x) {
      if (x.j && x.j.ok && x.j.javob) {
        sarfla();
        var s2 = suhbat();
        s2.push({ rol: "ai", matn: String(x.j.javob).slice(0, 8000), t: Date.now() });
        suhbatYoz(s2);
        return { ok: true, javob: x.j.javob, qoldi: qoldiq() };
      }
      return { ok: false, kod: (x.j && x.j.kod) || "",
               xato: (x.j && x.j.xato) || "AI bilan boğlanib bölmadi." };
    }).catch(function () {
      return { ok: false, kod: "ulanish",
        xato: navigator.onLine === false
          ? "Internet yöq — AI ustoz faqat onlaynda işlaydi."
          : "AI bilan boğlanib bölmadi. Birozdan söng urinib köring." };
    });
  }

  W.FAI = {
    KUNLIK: KUNLIK,
    ruxsat: ruxsat, holat: holat,
    suhbat: suhbat, tozala: tozala,
    qoldiq: qoldiq, yubor: yubor
  };
})(window);
