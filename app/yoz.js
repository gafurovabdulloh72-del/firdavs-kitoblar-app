/* Firdavs kitoblari — yozish maydonçalari (kitob içida işlaydi).
   Kitobning öz matniga tegmaydi: faqat maydonçalar qöşiladi.

   Üç ış qiladi:
   1) VAQT NIQOBI — «Mening vaqtim / natijam» (.my, .nv-my) maydonçalarida
      harf yoziş butunlay töxtatiladi, raqamlar özi «0:03» şakliga tuşadi.
   2) TELEFON KLAVIATURASI — bu maydonçalarda faqat raqamli klaviatura çiqadi
      (inputmode + pattern: iOS va Android ikkisi uçun ham).
   3) DAFTAR JADVALI — «Sana · Tekşirdi · Imzo» katakçalari böş <div> edi,
      şu brauzerda yoziladigan maydonçaga aylantiriladi va saqlanadi.

   Niqob «capture» fazasida işlaydi: kitobning özidagi saqlaş skripti
   (localStorage: madina-nrm / daftar-nv) keyin işga tuşadi, demak
   u allaqaçon toğrilangan qiymatni saqlaydi. */
(function () {
  "use strict";
  var root = document.documentElement;
  var slug = root.getAttribute("data-book") || location.pathname.split("/").pop().replace(/\.html$/, "");
  var KEY = "firdavs:rj:" + slug;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- 1. Vaqt niqobi: raqamlar öngdan töladi ---------- */
  /*  3 → 0:03 · 30 → 0:30 · 130 → 1:30 · 1230 → 12:30  */
  function vaqt(v) {
    var d = String(v || "").replace(/\D/g, "");
    if (!d) return "";
    d = d.replace(/^0+/, "") || "0";      /* özimiz qöygan nollar qayta öqilmasin */
    d = d.slice(-4);                       /* öngdan töladi: oxirgi 4 raqam */
    while (d.length < 3) d = "0" + d;
    /* DIQQAT: soniyani bu yerda çeklamaymiz. 730 yozilganda oraliq holat 0:73
       böladi — çeklasak "59" bölib qolib, keyingi raqam yöqolardi. Çegara
       maydonçadan çiqqanda tekis() da qöyiladi. */
    return d.slice(0, d.length - 2) + ":" + d.slice(-2);
  }
  /*  Sana: 0612 → 06.12 · 061226 → 06.12.26 (har ikki raqamdan keyin nuqta) */
  function sana(v) {
    var d = String(v || "").replace(/\D/g, "").slice(0, 6), o = "";
    for (var i = 0; i < d.length; i++) { if (i && i % 2 === 0) o += "."; o += d.charAt(i); }
    return o;
  }
  /*  Soniya 59 dan oşmasin (maydonçadan çiqqanda toğrilanadi) */
  function tekis(v) {
    var m = /^(\d+):(\d\d)$/.exec(v);
    if (!m) return v;
    var mm = +m[1], ss = +m[2];
    if (ss > 59) ss = 59;
    if (mm > 599) mm = 599;
    return mm + ":" + (ss < 10 ? "0" : "") + ss;
  }

  /*  Oddiy son: faqat raqam  */
  function son(v) { return String(v || "").replace(/\D/g, ""); }

  var NIQOB = { vaqt: vaqt, sana: sana, son: son };

  /* Qiymatni almaştiriş. el.value = y brauzerning "orqaga qaytariş" (Ctrl+Z)
     tarixini öçirib taşlaydi, şuning uçun imkoni bölsa insertText bilan yozamiz. */
  function qoy(el, y) {
    if (el.value === y) return;
    var ok = false;
    try {
      el.setSelectionRange(0, el.value.length);
      ok = document.execCommand && document.execCommand("insertText", false, y);
    } catch (e) { ok = false; }
    if (!ok) el.value = y;
    try { el.setSelectionRange(y.length, y.length); } catch (e) {}
  }

  /*  Maydonçani raqamli qilib belgilaş: telefonda raqamli klaviatura çiqadi  */
  function raqamli(el, tur) {
    el.setAttribute("data-niqob", tur);
    el.setAttribute("inputmode", "numeric");
    el.setAttribute("pattern", "[0-9" + (tur === "sana" ? "." : tur === "vaqt" ? ":" : "") + "]*");  /* eski iOS uçun */
    el.setAttribute("autocomplete", "off");
    el.setAttribute("autocorrect", "off");
    el.setAttribute("autocapitalize", "off");
    el.setAttribute("spellcheck", "false");
    el.setAttribute("enterkeyhint", "done");
  }

  function qolla(el) {
    var tur = el.getAttribute("data-niqob");
    var f = tur && NIQOB[tur];
    if (!f) return;
    qoy(el, f(el.value));
  }

  /* Niqob öngdan töladi — maydonçaga kirganda butun qiymat tanlanadi,
     şunda örtasiga yozib 12:30 → 91:23 kabi ma'nosiz natija çiqmaydi. */
  document.addEventListener("focus", function (e) {
    var el = e.target;
    if (el && el.tagName === "INPUT" && el.hasAttribute("data-niqob") && el.value)
      setTimeout(function () { try { el.setSelectionRange(0, el.value.length); } catch (x) {} }, 0);
  }, true);

  /* Kitobning öz «input» tinglovçisidan oldin işlaş uçun — capture */
  document.addEventListener("input", function (e) {
    var el = e.target;
    if (el && el.tagName === "INPUT" && el.hasAttribute("data-niqob")) qolla(el);
  }, true);

  document.addEventListener("blur", function (e) {
    var el = e.target;
    if (el && el.tagName === "INPUT" && el.getAttribute("data-niqob") === "vaqt") {
      var y = tekis(el.value);
      if (y !== el.value) {
        el.value = y;
        el.dispatchEvent(new Event("input", { bubbles: true }));   /* saqlansin */
      }
    }
    /* .nv-my va .my ham xuddi şunday: kitobning öz kalitlari bilan işlaydi */
    if (el && el.tagName === "INPUT" && el.classList &&
        (el.classList.contains("my") || el.classList.contains("nv-my")) &&
        !el.hasAttribute("data-niqob")) {
      var z = tekis(el.value);
      if (z !== el.value) { el.value = z; el.dispatchEvent(new Event("input", { bubbles: true })); }
    }
  }, true);

  /* Harf tuşlari bosilganda hatto flaş ham körinmasin */
  document.addEventListener("keypress", function (e) {
    var el = e.target;
    if (!el || el.tagName !== "INPUT" || !el.hasAttribute("data-niqob")) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var ch = e.key;
    if (ch && ch.length === 1 && !/[0-9]/.test(ch)) e.preventDefault();
  }, true);

  /* Harf yopiştirilsa ham ötmasin */
  document.addEventListener("paste", function (e) {
    var el = e.target;
    if (!el || el.tagName !== "INPUT" || !el.hasAttribute("data-niqob")) return;
    var t = "";
    try { t = (e.clipboardData || window.clipboardData).getData("text"); } catch (x) {}
    e.preventDefault();
    var tur = el.getAttribute("data-niqob");
    el.value = NIQOB[tur](String(el.value || "") + String(t || ""));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, true);

  /* Kitobda allaqaçon turgan vaqt maydonçalari */
  (function () {
    var b = document.querySelectorAll("input.my, input.nv-my");
    for (var i = 0; i < b.length; i++) { raqamli(b[i], "vaqt"); b[i].value = vaqt(b[i].value); }
  })();

  /* ---------- 2. Daftar jadvali: Sana · Tekşirdi · Imzo ---------- */
  (function () {
    var guruh = document.querySelectorAll(".rj-group");
    if (!guruh.length) return;

    var saq = {};
    try { saq = JSON.parse(get(KEY) || "{}") || {}; } catch (e) { saq = {}; }
    var kech = 0;
    function yoz() {
      clearTimeout(kech);
      kech = setTimeout(function () { set(KEY, JSON.stringify(saq)); }, 250);
    }
    /* sahifa yopilsa 250 ms kutilmaydi — oxirgi harf ham saqlanadi */
    window.addEventListener("pagehide", function () {
      clearTimeout(kech); set(KEY, JSON.stringify(saq));
    });

    var MAYDON = {
      "rj-date": { niqob: "sana", ph: "kk.oo", uzun: 8, nom: "Sana" },
      "rj-name": { niqob: null, ph: "", uzun: 24, nom: "Tekşirgan ustoz" },
      "rj-sign": { niqob: null, ph: "", uzun: 14, nom: "Imzo" }
    };

    for (var g = 0; g < guruh.length; g++) {
      var qat = guruh[g].querySelectorAll(".rj-date, .rj-name, .rj-sign");
      var r = -1;
      for (var j = 0; j < qat.length; j++) {
        var cell = qat[j];
        var cls = cell.classList.contains("rj-date") ? "rj-date"
                : cell.classList.contains("rj-name") ? "rj-name"
                : cell.classList.contains("rj-sign") ? "rj-sign" : null;
        var t = cls ? MAYDON[cls] : null;
        if (!t) continue;
        if (cls === "rj-date") r++;
        if (cell.querySelector("input")) continue;
        if (cell.textContent.trim()) continue;      /* kitobda yozuv bor ekan — tegmaymiz */

        var k = g + "." + r + "." + cls.slice(3);
        var el = document.createElement("input");
        el.type = "text";
        el.className = "rj-in";
        el.maxLength = t.uzun;
        if (t.ph) el.placeholder = t.ph;
        var vaz = "";
        var tq = cell.parentNode && cell.parentNode.querySelector(".rj-task");
        if (tq) vaz = tq.textContent.replace(/\s+/g, " ").trim().slice(0, 48);
        el.setAttribute("aria-label", (vaz ? vaz + " · " : (r + 1) + "-qator · ") + t.nom);
        el.setAttribute("data-rj", k);
        if (t.niqob) raqamli(el, t.niqob);
        else { el.setAttribute("autocomplete", "off"); el.setAttribute("spellcheck", "false"); }
        if (saq[k]) el.value = saq[k];
        cell.appendChild(el);
      }
    }

    /* «Bajarildi: ___» — jadval ostidagi hisob */
    var fill = document.querySelector(".rj-total .rj-fill");
    if (fill && !fill.querySelector("input")) {
      var fi = document.createElement("input");
      fi.type = "text"; fi.className = "rj-in rj-son"; fi.maxLength = 4;
      fi.setAttribute("aria-label", "Bajarilgan vazifalar soni");
      fi.setAttribute("data-rj", "jami");
      raqamli(fi, "son");
      if (saq.jami) fi.value = saq.jami;
      fill.appendChild(fi);
    }

    document.addEventListener("input", function (e) {
      var el = e.target;
      if (!el || !el.hasAttribute || !el.hasAttribute("data-rj")) return;
      var k = el.getAttribute("data-rj");
      if (el.value) saq[k] = el.value; else delete saq[k];
      yoz();
    });

    /* Enter — pastdagi şu ustundagi keyingi katakça */
    document.addEventListener("keydown", function (e) {
      var el = e.target;
      if (e.key !== "Enter" || !el || !el.hasAttribute || !el.hasAttribute("data-rj")) return;
      e.preventDefault();
      /* kalit: "<guruh>.<qator>.<ustun>" — ustunni saqlab pastdagi qatorga ötamiz */
      var p = String(el.getAttribute("data-rj")).split(".");
      if (p.length !== 3) return;
      var nav = document.querySelector('input[data-rj="' + p[0] + "." + (+p[1] + 1) + "." + p[2] + '"]');
      if (!nav) nav = document.querySelector('input[data-rj="' + (+p[0] + 1) + ".0." + p[2] + '"]');
      if (nav) { nav.focus(); try { nav.select(); } catch (e2) {} }
    });
  })();
})();
