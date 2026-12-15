/* Firdavs kitoblari — öquvçi qobiği (kitob içida işlaydi):
   pastki panel · mundarija · köriniş (mavzu, harf, qator oraliği) · ustoz audiosi uçun pleyer.
   Kitobning öz matniga tegmaydi: faqat qobiq qöşiladi. */
(function () {
  "use strict";
  var root = document.documentElement;
  var slug = root.getAttribute("data-book") || location.pathname.split("/").pop().replace(/\.html$/, "");
  var K = {
    theme: "firdavs:theme", zoom: "firdavs:zoom", lead: "firdavs:lead", rate: "firdavs:rate",
    pos: "firdavs:pos:" + slug, read: "firdavs:read:" + slug
  };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function jget(k) { try { return JSON.parse(get(k) || "null"); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"'`]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" }[c]; }); }
  function clean(s) { return String(s || "").replace(/\s+/g, " ").trim(); }
  function fmt(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }
  function fmtL(s) {   // uzun davomiylik: «1 soat 28 daqiqa»
    s = Math.max(0, Math.round(s || 0));
    var h = Math.floor(s / 3600), m = Math.round((s - h * 3600) / 60);
    if (m === 60) { h++; m = 0; }
    return h ? (h + " soat" + (m ? " " + m + " daqiqa" : "")) : (m ? m + " daqiqa" : fmt(s));
  }
  function node(tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; n.setAttribute("data-fk", ""); return n; }

  var ic = {
    home: '<svg viewBox="0 0 24 24"><path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    wave: '<svg viewBox="0 0 24 24"><path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    auto: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
    loop: '<svg viewBox="0 0 24 24"><path d="M4 9a5 5 0 0 1 5-5h9l-3-3M20 15a5 5 0 0 1-5 5H6l3 3"/></svg>',
    chain: '<svg viewBox="0 0 24 24"><path d="M5 5v14l9-7zM18 5v14"/></svg>',
    uy: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    xat: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>',
    back5: '<svg viewBox="0 0 24 24"><path class="arc" d="M12 6A7 7 0 1 1 5.94 9.5" fill="none" stroke="currentColor" stroke-width="2"/><path class="ah" d="M12.4 2.4V9.6L7.6 6z"/><text x="12" y="16.4" text-anchor="middle">5</text></svg>',
    fwd5: '<svg viewBox="0 0 24 24"><g transform="matrix(-1 0 0 1 24 0)"><path class="arc" d="M12 6A7 7 0 1 1 5.94 9.5" fill="none" stroke="currentColor" stroke-width="2"/><path class="ah" d="M12.4 2.4V9.6L7.6 6z"/></g><text x="12" y="16.4" text-anchor="middle">5</text></svg>',
    quloq: '<svg viewBox="0 0 24 24"><path d="M4 13v-1a8 8 0 0 1 16 0v1"/><path d="M4 13h2.4a1 1 0 0 1 1 1v3.6a1 1 0 0 1-1 1H5.4a1.4 1.4 0 0 1-1.4-1.4z"/><path d="M20 13h-2.4a1 1 0 0 0-1 1v3.6a1 1 0 0 0 1 1h1a1.4 1.4 0 0 0 1.4-1.4z"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M18 5.5v13l-9.5-6.5z"/><path d="M6 5.5v13"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M6 5.5v13l9.5-6.5z"/><path d="M18 5.5v13"/></svg>'
  };

  /* ================= 1. Köriniş: mavzu, harf, qator oraliği ================= */
  var theme = get(K.theme) || "";
  function applyTheme() {
    if (theme === "dark" || theme === "light") { root.setAttribute("data-theme", theme); root.style.colorScheme = theme; }
    else { root.removeAttribute("data-theme"); root.style.colorScheme = ""; }
  }
  applyTheme();

  var zoom = parseFloat(get(K.zoom)) || 1;
  function applyZoom() { root.style.setProperty("--fk-zoom", zoom.toFixed(2)); }
  applyZoom();

  /* Qator oraliği: har elementning ÖZ nisbati (line-height ÷ font-size) topiladi va
     şu nisbat köpaytiriladi — kitobning uslubi buzilmaydi, harakatlar bir-biriga tegmaydi. */
  var LEADS = [0.94, 1, 1.18], LEAD_NAMES = ["Ixçam", "Oddiy", "Keng"];
  var LEAD_SEL = "p, li, td, th, dd, dt, figcaption, blockquote, .ar, .lt";
  var lead = parseFloat(get(K.lead)) || 1, leadEls = null;
  function applyLead() {
    root.style.setProperty("--fk-lead", lead.toFixed(2));
    if (lead === 1 && !leadEls) return;
    if (!leadEls) {
      leadEls = [];
      var all = document.querySelectorAll(LEAD_SEL);
      for (var i = 0; i < all.length; i++) {            // avval faqat ÖQILADI — bitta hisob-kitob
        var st = getComputedStyle(all[i]), lh = parseFloat(st.lineHeight), fs = parseFloat(st.fontSize);
        if (!lh || !fs) continue;                       // "normal" — tegilmaydi
        leadEls.push([all[i], lh / fs]);
      }
    }
    for (var j = 0; j < leadEls.length; j++) leadEls[j][0].style.lineHeight = (leadEls[j][1] * lead).toFixed(3);
  }

  /* ================= 2. Mundarija ================= */
  function arabicOf(sec) {
    if (!sec) return "";
    var h = sec.querySelector("h2.dars-head, .dars-head, h2, h3");
    if (!h) return "";
    var c = h.cloneNode(true), junk = c.querySelectorAll(".nrm, .aud, .dn, .dars-no, input, script, svg");
    for (var i = 0; i < junk.length; i++) junk[i].parentNode.removeChild(junk[i]);
    var runs = clean(c.textContent).match(/[؀-ۿ][؀-ۿـ-ٟ\s]*/g);
    if (!runs) return "";
    runs.sort(function (a, b) { return b.length - a.length; });
    return clean(runs[0]).slice(0, 36);
  }
  function tocItems() {
    var links = document.querySelectorAll(".topnav a[href^='#'], .bc-list a[href^='#'], .cv-toc a[href^='#']");
    var out = [], seen = {};
    for (var i = 0; i < links.length; i++) {
      var a = links[i], id = a.getAttribute("href").slice(1), host = id && document.getElementById(id);
      if (!id || seen[id] || !host) continue;
      seen[id] = 1;
      var ar = a.querySelector(".bc-la, .t-ar, .ct-ar");
      var uz = a.querySelector(".bc-lu, .ct-uz");
      var num = a.querySelector(".bc-ln");
      var sec = host.tagName === "SECTION" ? host : (host.closest ? host.closest("section") : null) || host;
      var au = sec.querySelectorAll ? sec.querySelectorAll(".au[data-dur]") : [];
      var dur = 0;
      for (var k = 0; k < au.length; k++) dur += parseFloat(au[k].getAttribute("data-dur")) || 0;
      out.push({
        id: id, el: host, sec: sec,
        uz: clean((uz ? uz.textContent : a.textContent)),
        ar: ar ? clean(ar.textContent) : arabicOf(sec),
        num: num ? clean(num.textContent) : String(out.length + 1),
        n: au.length, dur: dur
      });
    }
    return out;
  }
  var toc = tocItems(), tocById = {};
  for (var ti = 0; ti < toc.length; ti++) tocById[toc[ti].id] = toc[ti];

  function top(id) { var e = document.getElementById(id); return e ? e.getBoundingClientRect().top + window.scrollY : null; }
  function spanOf(i) {
    var a = top(toc[i].id);
    var b = i + 1 < toc.length ? top(toc[i + 1].id) : document.documentElement.scrollHeight;
    return [a, b];
  }
  /* bölim sarlavhasi sakraşda scroll-margin-top (≈112px) pastda turadi;
     90px bilan qaralsa, sakrab borilgan dars "hali oldingisi" deb çiqardi */
  var curOfset = 0;
  function current() {
    if (!curOfset) {
      var e0 = toc.length && document.getElementById(toc[0].id);
      curOfset = (e0 ? parseFloat(getComputedStyle(e0).scrollMarginTop) || 80 : 80) + 12;
    }
    var y = window.scrollY + curOfset, best = null;
    for (var i = 0; i < toc.length; i++) { var t = top(toc[i].id); if (t !== null && t <= y) best = i; }
    return best === null ? null : toc[best];
  }

  /* ================= 3. Öqilgan joy va öqilgan darslar ================= */
  var readMap = jget(K.read) || {};
  if (!readMap.d) readMap.d = {};

  function anchorPos() {
    var y = window.scrollY, idx = -1;
    for (var i = 0; i < toc.length; i++) { var t = top(toc[i].id); if (t !== null && t <= y + 1) idx = i; }
    if (idx < 0) return { frac: y / Math.max(1, document.documentElement.scrollHeight) };
    var s = spanOf(idx);
    return { id: toc[idx].id, frac: Math.max(0, Math.min(1, (y - s[0]) / Math.max(1, s[1] - s[0]))) };
  }
  function anchorY(p) {
    if (!p.id) return p.frac * document.documentElement.scrollHeight;
    for (var i = 0; i < toc.length; i++) if (toc[i].id === p.id) { var s = spanOf(i); return s[0] + p.frac * (s[1] - s[0]); }
    return null;
  }
  function trackRead() {
    var bottom = window.scrollY + window.innerHeight, sum = 0, done = 0;
    for (var i = 0; i < toc.length; i++) {
      var s = spanOf(i);
      if (s[0] === null) continue;
      var p = Math.round(100 * Math.max(0, Math.min(1, (bottom - s[0]) / Math.max(1, s[1] - s[0]))));
      if (p > (readMap.d[toc[i].id] || 0)) readMap.d[toc[i].id] = p;
      var v = Math.min(100, readMap.d[toc[i].id] || 0);
      sum += v; if (v >= 92) done++;
    }
    readMap.n = toc.length;
    readMap.done = done;
    readMap.pct = toc.length ? Math.round(sum / toc.length) : 0;
    set(K.read, JSON.stringify(readMap));
  }
  function pageProgress() {
    var h = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return Math.round(100 * Math.min(1, Math.max(0, window.scrollY / h)));
  }
  var saveTimer;
  function savePos() {
    var c = current(), ap = anchorPos();
    set(K.pos, JSON.stringify({
      aid: ap.id || "", frac: ap.frac, pct: pageProgress(),
      id: c ? c.id : "", label: c ? c.uz : "", at: Date.now()
    }));
    trackRead();
  }
  window.addEventListener("scroll", function () {
    if (prog) prog.style.width = pageProgress() + "%";
    clearTimeout(saveTimer); saveTimer = setTimeout(savePos, 400);
  }, { passive: true });

  /* content-visibility (kitob.css 27.12) bilan hali çizilmagan darslarning
     böyi taxminiy böladi: sahifa renderlangan sari joylar siljiydi. Şuning
     uçun maqsad joyni bir martalik scrollTo bilan emas, 1.5 s davomida
     uşlab turamiz — foydalanuvçi özi aylantira boşlasa, darrov töxtaymiz. */
  var joylTimer = null, joylStop = null;
  function joyUshla(hisob) {
    if (joylStop) joylStop();
    var n = 0, off = false;
    var TUR = ["wheel", "touchstart", "pointerdown", "keydown"];
    function stop() {
      if (off) return; off = true; clearTimeout(joylTimer);
      for (var i = 0; i < TUR.length; i++) removeEventListener(TUR[i], stop, true);
      if (joylStop === stop) joylStop = null;
    }
    joylStop = stop;
    for (var i = 0; i < TUR.length; i++) addEventListener(TUR[i], stop, true);
    (function loop() {
      if (off || ++n > 25) { stop(); return; }
      var y = hisob();
      if (y !== null) {
        y = Math.max(0, y);
        if (Math.abs(y - window.scrollY) > 24) window.scrollTo(0, y);
      }
      joylTimer = setTimeout(loop, 60);
    })();
  }
  function ankerY(id) {
    var e = document.getElementById(id);
    if (!e) return null;
    var m = parseFloat(getComputedStyle(e).scrollMarginTop) || 0;
    return e.getBoundingClientRect().top + window.scrollY - m;
  }
  function ankerUshla() {
    var id = ""; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { id = location.hash.slice(1); }
    if (!id || !document.getElementById(id)) return;
    joyUshla(function () { return ankerY(id); });
  }
  window.addEventListener("hashchange", ankerUshla);

  function restore() {
    if (location.hash || /[?&]tingla=/.test(location.search)) return;
    var p = jget(K.pos);
    if (!p || !p.pct) return;
    var y = anchorY({ id: p.aid, frac: p.frac || 0 });
    if (y !== null && y > 200)
      joyUshla(function () { return anchorY({ id: p.aid, frac: p.frac || 0 }); });
  }
  function afterFonts(fn) {
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(fn, 50); });
    else setTimeout(fn, 300);
  }
  afterFonts(function () {
    applyLead(); restore(); ankerUshla();
    if (prog) prog.style.width = pageProgress() + "%";
    trackRead();          /* "X/Y bölim öqildi" darhol körinsin */
    /* leadEls ni böş paytda oldindan hisoblaymiz: "qator oraliği" ni
       birinçi özgartiriş 0.4-0.5 s muzlatib qöyardi (18 000 tugun). */
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 1200); };
    idle(function () { if (!leadEls) { var L = lead; lead = 1.0001; applyLead(); lead = L; applyLead(); } });
  });

  /* ================= 4. Pastki panel ================= */
  var hasAudio = !!document.querySelector(".au[data-dur]");
  /* Çiqiş: o'qiyotgan darsning sahifasiga qaytaradi, bo'lmasa kitoblar röyxatiga.
     Sahifa surilgan sari qayta hisoblanadi (pastda, xatHolat içida). */
  var JUZ = (/-(\d+)$/.exec(slug) || [])[1];
  function homeHash() {
    var k = root.getAttribute("data-kind");
    if (JUZ && (k === "asl" || k === "qoida")) {
      var c = current(), d = c && /^dars-(\d+)$/.exec(c.id);
      if (d) return "#dars-" + JUZ + "-" + d[1];
    }
    return "#kitoblar";
  }
  var bar = node("nav", "fk-bar");
  bar.setAttribute("aria-label", "Öquvçi paneli");
  bar.innerHTML =
    '<i class="fk-prog" data-fk></i>' +
    '<a class="fk-home" href="../index.html' + homeHash() + '">' + ic.home + "<span>Darslar</span></a>" +
    '<button class="fk-toc" type="button">' + ic.list + "<span>Mundarija</span></button>" +
    '<button class="fk-view" type="button"><b>Aa</b><span>Köriniş</span></button>' +
    (hasAudio ? '<button class="fk-tin" type="button">' + ic.quloq + "<span>Tinglaş</span></button>" : "");
  document.body.appendChild(bar);
  var prog = bar.querySelector(".fk-prog");


  /* ================= 4b. Yuqori panel: çiqiş + xatçöp ================= */
  var topbar = node("header", "fk-top");
  topbar.innerHTML =
    '<a class="fk-out" href="../index.html' + homeHash() + '" aria-label="Orqaga qaytiş">' + ic.uy + "<span>Darslar</span></a>" +
    '<span class="fk-nom" data-fk></span>' +
    (hasAudio ? '<button class="fk-aud" type="button" aria-label="Ustoz öqişi">' + ic.quloq + "</button>" : "") +
    '<button class="fk-xat" type="button" aria-label="Xatçöp"></button>';
  document.body.insertBefore(topbar, document.body.firstChild);
  topbar.querySelector(".fk-nom").textContent = (document.title || "").replace(/\s*—.*$/, "");

  var XAT = "firdavs:xat";
  function xatOq() { try { return JSON.parse(localStorage.getItem(XAT) || "[]"); } catch (e) { return []; } }
  function xatYoz(v) { try { localStorage.setItem(XAT, JSON.stringify(v)); } catch (e) {} }
  var xatBtn = topbar.querySelector(".fk-xat");
  function xatHolat() {
    var c = current() || toc[0], list = xatOq(), bor = false;
    if (c) for (var i = 0; i < list.length; i++) if (list[i].slug === slug && list[i].id === c.id) bor = true;
    xatBtn.innerHTML = ic.xat;
    xatBtn.classList.toggle("on", bor);
    xatBtn.setAttribute("aria-pressed", bor ? "true" : "false");
    return bor;
  }
  xatBtn.addEventListener("click", function () {
    var c = current() || toc[0]; if (!c) return;
    var list = xatOq(), chiq = [], bor = false;
    for (var i = 0; i < list.length; i++) {
      if (list[i].slug === slug && list[i].id === c.id) bor = true; else chiq.push(list[i]);
    }
    if (!bor) chiq.unshift({ slug: slug, id: c.id, nom: c.uz || c.id, at: Date.now() });
    xatYoz(chiq.slice(0, 40));
    xatHolat();
    topbar.classList.add("flash");
    setTimeout(function () { topbar.classList.remove("flash"); }, 450);
  });

  /* çiqiş havolasi surilgan sari yangilanadi */
  function uyYangila() {
    var h = "../index.html" + homeHash();
    var a = topbar.querySelector(".fk-out"), b = bar.querySelector(".fk-home");
    if (a) a.setAttribute("href", h);
    if (b) b.setAttribute("href", h);
  }
  uyYangila();

  /* langar ofseti: yopişqoq panellarning balandligini ölçab qöyamiz */
  function ancYangila() {
    var t = topbar ? topbar.getBoundingClientRect().height : 0;
    var n = document.querySelector(".topnav");
    var nh = 0;
    if (n) { var cs = getComputedStyle(n); if (cs.position === "sticky") nh = n.getBoundingClientRect().height; }
    root.style.setProperty("--kb-anc", Math.round(t + nh + 14) + "px");
  }
  ancYangila();
  window.addEventListener("resize", ancYangila);

  xatHolat();
  var xatTimer;
  window.addEventListener("scroll", function () {
    clearTimeout(xatTimer); xatTimer = setTimeout(function () { xatHolat(); uyYangila(); }, 300);
  }, { passive: true });

  /* ================= 5. Varaq (mundarija / köriniş) ================= */
  var dim = node("div", "fk-dim"), sheet = node("div", "fk-sheet");
  dim.hidden = true; sheet.hidden = true;
  document.body.appendChild(dim); document.body.appendChild(sheet);
  var closeTimer;
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("tabindex", "-1");
  dim.setAttribute("aria-hidden", "true");
  var oldFocus = null;
  function fokuslanadigan() {
    return [].slice.call(sheet.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'
    )).filter(function (x) { return x.offsetParent !== null || x === document.activeElement; });
  }
  function openSheet(html, after, nom) {
    clearTimeout(closeTimer);
    oldFocus = document.activeElement;
    sheet.innerHTML = html;
    sheet.setAttribute("aria-label", nom || "Varaq");
    dim.hidden = false; sheet.hidden = false;
    var w = document.querySelector(".wrap");
    if (w) w.setAttribute("aria-hidden", "true");
    requestAnimationFrame(function () { dim.classList.add("in"); sheet.classList.add("in"); });
    if (after) after();
    /* fokus varaqqa köçsin — ortdagi 294 ta havolada qolib ketmasin */
    var f = fokuslanadigan();
    try { (f[0] || sheet).focus(); } catch (e) {}
  }
  function closeSheet() {
    dim.classList.remove("in"); sheet.classList.remove("in");
    var w = document.querySelector(".wrap");
    if (w) w.removeAttribute("aria-hidden");
    closeTimer = setTimeout(function () { dim.hidden = true; sheet.hidden = true; }, 280);
    if (oldFocus && oldFocus.focus) { try { oldFocus.focus(); } catch (e) {} }
    oldFocus = null;
  }
  /* Tab varaq içida aylanadi */
  sheet.addEventListener("keydown", function (e) {
    if (e.key !== "Tab" || sheet.hidden) return;
    var f = fokuslanadigan();
    if (!f.length) return;
    var bir = f[0], oxir = f[f.length - 1];
    if (e.shiftKey && document.activeElement === bir) { e.preventDefault(); oxir.focus(); }
    else if (!e.shiftKey && document.activeElement === oxir) { e.preventDefault(); bir.focus(); }
  });
  dim.addEventListener("click", closeSheet);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) closeSheet(); });
  sheet.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".fk-x")) closeSheet(); });
  /* varaqni pastga surib yopiş */
  sheet.addEventListener("pointerdown", function (e) {
    var h = e.target.closest && e.target.closest(".fk-grab, .fk-head");
    if (!h) return;
    var y0 = e.clientY, dy = 0;
    sheet.style.transition = "none";
    function move(ev) { dy = Math.max(0, ev.clientY - y0); sheet.style.transform = "translateY(" + dy + "px)"; }
    function up() {
      document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up);
      sheet.style.transition = ""; sheet.style.transform = "";
      if (dy > 70) closeSheet();
    }
    document.addEventListener("pointermove", move); document.addEventListener("pointerup", up);
  });
  function head(title, sub) {
    return '<i class="fk-grab" data-fk></i><div class="fk-head" data-fk><div><h3>' + esc(title) + "</h3>" +
      (sub ? "<p>" + esc(sub) + "</p>" : "") + '</div><button class="fk-x" type="button" aria-label="Yopiş" data-fk>' + ic.close + "</button></div>";
  }

  /* ---- mundarija ---- */
  bar.querySelector(".fk-toc").addEventListener("click", function () {
    var c = current(), sub = readMap.n ? readMap.done + "/" + readMap.n + " bölim öqildi · " + (readMap.pct || 0) + "%" : "";
    var h = head("Mundarija", sub) +
      '<input class="fk-q" type="search" inputmode="search" data-fk ' +
      'placeholder="B\u00f6lim qidiri\u015f\u2026" aria-label="B\u00f6lim qidiri\u015f">' +
      '<p class="fk-qn" data-fk role="status" aria-live="polite"></p>' +
      '<div class="fk-body" data-fk>';
    if (!toc.length) h += '<p class="fk-empty" data-fk>Bu kitobda bölimlar röyxati yöq.</p>';
    for (var i = 0; i < toc.length; i++) {
      var x = toc[i], p = Math.min(100, readMap.d[x.id] || 0), now = c && c.id === x.id;
      var state = p >= 92 ? '<span class="s" data-fk>' + ic.check + "</span>"
        : p > 3 ? '<span class="s" data-fk>' + p + "%</span>" : '<span class="s" data-fk></span>';
      h += '<a class="fk-ti' + (now ? " now" : "") + (p >= 92 ? " done" : "") + '" href="#' + esc(x.id) + '" data-fk>' +
        '<span class="n" data-fk>' + esc(x.num) + "</span>" +
        '<span class="tx" data-fk><span class="u" data-fk><span>' + esc(x.uz) + "</span>" +
        (x.ar ? "<i>" + esc(x.ar) + "</i>" : "") + "</span>" +
        (x.n ? '<span class="m" data-fk><em>' + ic.wave + x.n + " ta audio</em><em>" + fmt(x.dur) + "</em></span>" : "") +
        "</span>" + state + "</a>";
    }
    h += "</div>";
    openSheet(h, function () {
      var now = sheet.querySelector("a.now"); if (now) now.scrollIntoView({ block: "center" });
      var links = sheet.querySelectorAll("a.fk-ti");
      for (var j = 0; j < links.length; j++) links[j].addEventListener("click", closeSheet);
      var q = sheet.querySelector(".fk-q"), qn = sheet.querySelector(".fk-qn");
      if (!q) return;
      q.addEventListener("input", function () {
        var t = q.value.trim().toLowerCase(), k = 0;
        for (var i2 = 0; i2 < links.length; i2++) {
          var a = links[i2];
          var bor = !t || a.textContent.toLowerCase().indexOf(t) >= 0;
          a.hidden = !bor;
          if (bor) k++;
        }
        if (qn) qn.textContent = t ? (k ? k + " ta bölim topildi" : "Hiç narsa topilmadi") : "";
      });
    }, "Mundarija");
  });

  /* ---- köriniş ---- */
  function seg(name, items, val) {
    var h = '<div class="fk-seg" data-fk role="group">';
    for (var i = 0; i < items.length; i++) {
      h += '<button type="button" data-' + name + '="' + esc(items[i][0]) + '"' + (String(items[i][0]) === String(val) ? ' class="on"' : "") +
        " data-fk>" + items[i][1] + "</button>";
    }
    return h + "</div>";
  }
  function setSheet() {
    var h = head("Köriniş", "Mavzu, harf kattaligi va qator oraliği") + '<div class="fk-body" data-fk><div class="fk-set" data-fk>' +
      '<div class="fk-r" data-fk><span class="k" data-fk>Mavzu</span>' +
      seg("theme", [["", ic.auto + "Avto"], ["light", ic.sun + "Kunduz"], ["dark", ic.moon + "Tungi"]], theme) + "</div>" +
      '<div class="fk-r" data-fk><span class="k" data-fk>Harf</span><div class="fk-step" data-fk>' +
      '<button type="button" data-z="-1" aria-label="Kiçikroq" data-fk>A−</button>' +
      '<span class="v" data-fk id="fk-zv">' + Math.round(zoom * 100) + "%</span>" +
      '<button type="button" data-z="1" aria-label="Kattaroq" data-fk>A+</button></div></div>' +
      '<div class="fk-r" data-fk><span class="k" data-fk>Qator</span>' +
      seg("lead", [[LEADS[0], LEAD_NAMES[0]], [LEADS[1], LEAD_NAMES[1]], [LEADS[2], LEAD_NAMES[2]]], lead) + "</div>" +
      '<div class="fk-prev" data-fk>هٰذا بَيْتٌ. ذٰلِكَ مَسْجِدٌ.</div>' +
      '<button class="fk-reset" type="button" data-fk>Standart holatga qaytariş</button>' +
      "</div></div>";
    openSheet(h, null, "Köriniş sozlamalari");
  }
  /* sozlamalar tugmalari — bitta marta ulanadi (varaq içi har safar qayta çiziladi) */
  sheet.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button") : null;
    if (!b) return;
    var i, list;
    if (b.hasAttribute("data-theme")) {
      theme = b.getAttribute("data-theme"); set(K.theme, theme); applyTheme();
      list = sheet.querySelectorAll("[data-theme]");
      for (i = 0; i < list.length; i++) list[i].classList.toggle("on", list[i].getAttribute("data-theme") === theme);
    } else if (b.hasAttribute("data-z")) {
      /* 1.6 da bosma uçun yozilgan bloklar ekrandan taşqariga çiqib kesilardi */
      zoom = Math.min(1.35, Math.max(0.8, Math.round((zoom + (+b.getAttribute("data-z")) * 0.1) * 100) / 100));
      set(K.zoom, zoom); applyZoom();
      var zv = sheet.querySelector("#fk-zv"); if (zv) zv.textContent = Math.round(zoom * 100) + "%";
    } else if (b.hasAttribute("data-lead")) {
      lead = parseFloat(b.getAttribute("data-lead")); set(K.lead, lead); applyLead();
      list = sheet.querySelectorAll("[data-lead]");
      for (i = 0; i < list.length; i++) list[i].classList.toggle("on", parseFloat(list[i].getAttribute("data-lead")) === lead);
    } else if (b.classList.contains("fk-reset")) {
      theme = ""; zoom = 1; lead = 1;
      set(K.theme, theme); set(K.zoom, zoom); set(K.lead, lead);
      applyTheme(); applyZoom(); applyLead();
      setSheet();
    }
  });
  bar.querySelector(".fk-view").addEventListener("click", setSheet);

  /* ================= 5b. Ko'rinişga kirganda oçiladi (yengil animatsiya) =================
     Faqat mazmun bloklari; o'lçam o'zgarmaydi (opacity + translateY), şuning uçun
     saqlangan o'qiş joyi va audio tugmalarining joylaşuvi buzilmaydi. */
  (function () {
    if (!window.IntersectionObserver || !window.matchMedia) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var SEL = ".row, .pic-grid figure, .words, .fig, .gtbl, .icon-grid figure, .mini, .def-row, .num-grid .ni, .ex-grid .t-ex, .conv, .table-scroll, .dl, .bc-li, .sec-cover, .rj-group, .lg-item, .nv-box";
    var els = document.querySelectorAll(SEL);
    if (!els.length || els.length > 900) return;
    root.classList.add("kb-anim");
    for (var i = 0; i < els.length; i++) els[i].classList.add("kb-r");
    var io = new IntersectionObserver(function (rows) {
      for (var j = 0; j < rows.length; j++) {
        if (!rows[j].isIntersecting) continue;
        rows[j].target.classList.add("kb-in");
        io.unobserve(rows[j].target);
      }
    }, { rootMargin: "0px 0px -7% 0px", threshold: 0.02 });
    for (var k = 0; k < els.length; k++) io.observe(els[k]);
    /* kuzatuvçi işlamasa — hammasi ko'rinib qolsin.
       (Faqat EKRANDA turgani oçilmagan bo'lsa; pastdagilar hali navbatini kutadi.) */
    setTimeout(function () {
      var all = document.querySelectorAll(".kb-r"), i, r;
      for (i = 0; i < all.length; i++) {
        r = all[i].getBoundingClientRect();
        if (r.bottom > 4 && r.top < window.innerHeight * 0.88 && !all[i].classList.contains("kb-in")) {
          root.classList.remove("kb-anim");
          return;
        }
      }
    }, 2500);
  })();

  /* ================= 6. Tinglaş rejimi — audio kitobning ICHIDA =================
     Kitobning har bandidagi kiçik «▶» tugmalari bitta pleyerga birlaşadi:
     ketma-ket öqiş, takror, tezlik, röyxat, telefon ekrani boşqaruvi (Media Session). */
  if (hasAudio) (function () {
    var RATES = [0.75, 1, 1.25, 1.5];
    var REPS = [0, 3, -1];                       // takror: yöq · 3 marta · çeksiz
    var KA = "firdavs:aud:" + slug;              // oxirgi tinglangan joy
    var nomi = (document.title || "").replace(/\s*—.*$/, "");
    var A = {
      el: null, btn: null, last: null, host: null, pending: null, i: -1,
      rep: 0, repN: 0, chain: true, rate: parseFloat(get(K.rate)) || 1
    };
    function noop() {}

    var card = node("div", "fk-play");
    card.hidden = true;
    card.innerHTML =
      '<div class="fk-p1" data-fk>' +
        '<button class="fk-nx" type="button" data-step="-1" aria-label="Oldingi audio" data-fk>' + ic.prev + "</button>" +
        '<button class="fk-sk" type="button" data-skip="-5" aria-label="5 soniya orqaga" data-fk>' + ic.back5 + "</button>" +
        '<button class="fk-pp" type="button" aria-label="Tinglaş" data-fk>' + ic.pause + "</button>" +
        '<button class="fk-sk" type="button" data-skip="5" aria-label="5 soniya oldinga" data-fk>' + ic.fwd5 + "</button>" +
        '<button class="fk-nx" type="button" data-step="1" aria-label="Keyingi audio" data-fk>' + ic.next + "</button>" +
        '<button class="fk-t" type="button" data-fk><b data-fk></b><span data-fk></span></button>' +
        '<button class="fk-x" type="button" aria-label="Yopiş" data-fk>' + ic.close + "</button>" +
      "</div>" +
      '<p class="fk-perr" data-fk role="status" aria-live="polite" hidden></p>' +
      '<div class="fk-p2" data-fk>' +
        '<span class="fk-time" data-fk>0:00</span>' +
        '<span class="fk-seek" data-fk><i data-fk><b data-fk></b></i></span>' +
        '<button class="fk-chip fk-rate" type="button" aria-label="Tezlik" data-fk>1×</button>' +
        '<button class="fk-chip fk-loop" type="button" aria-label="Takror" title="Takror" data-fk>' + ic.loop + "</button>" +
        '<button class="fk-chip fk-chain on" type="button" aria-label="Ketma-ket" title="Ketma-ket öqiş" data-fk>' + ic.chain + "</button>" +
      "</div>";
    document.body.appendChild(card);
    var errEl = card.querySelector(".fk-perr");
    var pp = card.querySelector(".fk-pp"), tEl = card.querySelector(".fk-t"),
        timeEl = card.querySelector(".fk-time"), seek = card.querySelector(".fk-seek"),
        fill = card.querySelector(".fk-seek b"), rateB = card.querySelector(".fk-rate"),
        loopB = card.querySelector(".fk-loop"), chainB = card.querySelector(".fk-chain");
    rateB.textContent = A.rate + "×";

    /* ---- audio röyxati: kitob matnining özidan ---- */
    function allAu() { return Array.prototype.slice.call(document.querySelectorAll(".au[data-dur]")); }
    function hostOf(btn) { return (btn.closest && btn.closest(".has-au")) || (btn.parentNode && btn.parentNode.parentNode) || null; }
    function arOf(btn) {
      var host = hostOf(btn);
      if (!host) return "";
      var lt = host.querySelector(".lt") || host;
      var c = lt.cloneNode(true), junk = c.querySelectorAll(".nrm, .aud, input, svg");
      for (var i = 0; i < junk.length; i++) junk[i].parentNode.removeChild(junk[i]);
      return clean(c.textContent).slice(0, 46);
    }
    var LIST = null;
    function list() {
      if (LIST) return LIST;
      LIST = allAu().map(function (b, i) {
        /* dars içidagi içki <section> mundarijada yöq — yuqoriga çiqib
           mundarijada bor bölimni topamiz, aks holda har audio öziga
           alohida guruh bölib qolardi. */
        var sec = b.closest ? b.closest("section[id]") : null;
        while (sec && !tocById[sec.id]) {
          sec = sec.parentElement && sec.parentElement.closest
              ? sec.parentElement.closest("section[id]") : null;
        }
        var item = sec && tocById[sec.id];
        return {
          i: i, btn: b, ar: arOf(b),
          sec: item ? item.uz : "", secId: sec ? sec.id : "",
          dur: parseFloat(b.getAttribute("data-dur")) || 0
        };
      });
      return LIST;
    }
    function at(i) { var L = list(); return L[i] || null; }
    function dur() { return A.btn ? (parseFloat(A.btn.getAttribute("data-dur")) || (A.el && isFinite(A.el.duration) ? A.el.duration : 0)) : 0; }

    /* ---- telefon ekrani / quloqçin tugmalari ---- */
    var msReady = false;
    function msInit() {
      var ms = navigator.mediaSession;
      if (!ms || msReady) return;
      msReady = true;
      var acts = [
        ["play", function () { if (A.el) A.el.play().catch(noop); }],
        ["pause", function () { if (A.el) A.el.pause(); }],
        ["previoustrack", function () { step(-1); }],
        ["nexttrack", function () { step(1); }],
        ["seekbackward", function (d) { skipBy(-((d && d.seekOffset) || 5)); }],
        ["seekforward", function (d) { skipBy((d && d.seekOffset) || 5); }],
        ["seekto", function (d) { if (A.el && d && d.seekTime != null) { A.el.currentTime = d.seekTime; paint(); } }],
        ["stop", function () { if (A.el) A.el.pause(); hide(); }]
      ];
      for (var i = 0; i < acts.length; i++) {
        try { ms.setActionHandler(acts[i][0], acts[i][1]); } catch (e) {}
      }
    }
    function msMeta() {
      var ms = navigator.mediaSession;
      if (!ms || typeof window.MediaMetadata !== "function") return;
      var x = at(A.i) || {};
      try {
        ms.metadata = new window.MediaMetadata({
          title: x.ar || "Ustoz öqişi",
          artist: (A.i >= 0 ? (A.i + 1) + "/" + list().length + " · " : "") + (x.sec || nomi),
          album: nomi,
          artwork: [
            { src: "../icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "../icons/icon-512.png", sizes: "512x512", type: "image/png" }
          ]
        });
      } catch (e) {}
    }
    var msSec = -1;
    function msPos() {
      var ms = navigator.mediaSession;
      if (!ms || !ms.setPositionState || !A.el) return;
      var d = dur(), t = A.el.currentTime || 0, k = Math.floor(t);
      if (k === msSec) return;
      msSec = k;
      if (!isFinite(d) || d <= 0) return;
      try { ms.setPositionState({ duration: d, playbackRate: A.el.playbackRate || 1, position: Math.min(t, d) }); } catch (e) {}
    }

    /* ---- oxirgi joyni eslab qoliş ---- */
    var saveT = 0;
    function saveAt(force) {
      var now = Date.now();
      if (!force && now - saveT < 3000) return;
      saveT = now;
      if (A.i < 0) return;
      set(KA, JSON.stringify({ n: A.i, t: Math.round((A.el && A.el.currentTime) || 0), at: now }));
    }

    function xatoKor(matn) {
      if (!errEl) return;
      errEl.textContent = matn;
      errEl.hidden = false;
      show();
    }
    function xatoTozala() { if (errEl && !errEl.hidden) { errEl.hidden = true; errEl.textContent = ""; } }
    function paint() {
      var d = dur(), t = (A.el && A.el.currentTime) || 0;
      timeEl.textContent = fmt(t) + " / " + fmt(d);
      fill.style.width = (d ? Math.min(100, (t / d) * 100) : 0) + "%";
      /* Belgi almaşadi-yu, aria-label "Tinglaş" bölib qolardi: ekran
         öquvçi işlatadigan öquvçiga tugma öynayotganda ham "Tinglaş"
         deb eşittirardi, aslida u "Töxtatiş" edi. Ikkisi birga özgarsin. */
      var oynayapti = !!(A.el && !A.el.paused);
      pp.innerHTML = oynayapti ? ic.pause : ic.play;
      pp.setAttribute("aria-label", oynayapti ? "Töxtatiş" : "Tinglaş");
      if (navigator.mediaSession) navigator.mediaSession.playbackState = A.el && !A.el.paused ? "playing" : "paused";
      msPos(); saveAt();
    }
    function mark(on) {
      if (A.host) A.host.classList.remove("fk-nowplay");
      A.host = on ? hostOf(A.btn) : null;
      if (A.host) A.host.classList.add("fk-nowplay");
    }
    function ends() {
      var n = list().length;
      card.querySelector('[data-step="-1"]').disabled = A.i <= 0;
      card.querySelector('[data-step="1"]').disabled = A.i < 0 || A.i >= n - 1;
    }
    function show() {
      A.i = allAu().indexOf(A.btn);
      if (A.btn !== A.last) { A.repN = 0; A.last = A.btn; }
      var x = at(A.i), ar = (x && x.ar) || arOf(A.btn);
      tEl.querySelector("b").innerHTML = ar ? "<i data-fk>" + esc(ar) + "</i>" : "Ustoz öqişi";
      tEl.querySelector("span").textContent =
        (A.i >= 0 ? (A.i + 1) + "/" + list().length + " · " : "") + ((x && x.sec) || "ustoz öqişi");
      card.hidden = false;
      requestAnimationFrame(function () {
        card.classList.add("in");
        root.style.setProperty("--fk-player", (card.offsetHeight + 8) + "px");
      });
      var tb = topbar.querySelector(".fk-aud"); if (tb) tb.classList.add("on");
      ends(); mark(true); paint(); msInit(); msMeta(); msPos(); saveAt(true);
    }
    function hide() {
      card.classList.remove("in");
      root.style.setProperty("--fk-player", "0px");
      setTimeout(function () { if (!card.classList.contains("in")) card.hidden = true; }, 280);
      var tb = topbar.querySelector(".fk-aud"); if (tb) tb.classList.remove("on");
      if (navigator.mediaSession) navigator.mediaSession.playbackState = "none";
      mark(false); A.btn = null;
    }

    /* ---- boşqariş ---- */
    function skipBy(n) {
      if (!A.el) return;
      var d = dur(), t = (A.el.currentTime || 0) + n;
      A.el.currentTime = Math.max(0, d ? Math.min(d, t) : Math.max(0, t));
      msSec = -1; paint();
    }
    function hol(btn) {
      var h = hostOf(btn);
      if (h && h.scrollIntoView) h.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    function go(i) {
      var L = list();
      if (i < 0 || i >= L.length) return;
      var b = L[i].btn;
      if (!A.chain) { A.chain = true; chainB.classList.add("on"); }
      hol(b);
      if (A.el && A.btn === b) { if (A.el.paused) A.el.play().catch(noop); return; }
      A.pending = b;
      b.click();                                  // foydalanuvçi bosişi bilan bir oqimda (iOS talabi)
    }
    function step(d) {
      var i = (A.i >= 0 ? A.i : -1) + d;
      if (i < 0 || i >= list().length) return;
      go(i);
    }

    /* ---- kitobning pleyeri `new Audio()` bilan yaratiladi — qobiq öşa elementga ulanadi ---- */
    var Native = window.Audio;
    if (Native) {
      var Hooked = function (src) {
        var a = arguments.length ? new Native(src) : new Native();
        a.addEventListener("play", function () {
          if (A.pending) { A.btn = A.pending; A.pending = null; A.el = a; a.playbackRate = A.rate; a.loop = A.rep === -1; xatoTozala(); show(); }
          if (a === A.el) { msSec = -1; paint(); }
        });
        a.addEventListener("pause", function () { if (a === A.el) { paint(); saveAt(true); } });
        /* AUDIO YUKLANMASA. Ilgari matndagi tugma faqat "xato" deb
           yozilib qolardi, pleyer esa 0:00 da turardi: öquvçi nima
           bölganini — interneti yöqmi, bu dars oflaynga saqlanmaganmi,
           fayl yöqmi — bilmasdi. Endi sababini aytamiz. */
        a.addEventListener("error", function () {
          if (a !== A.el && A.pending === null) return;
          var kod = (a.error && a.error.code) || 0;
          xatoKor(kod === 4 || !navigator.onLine
            ? "Audio eşittirilmadi. Internet yöq bölsa, bu kitobning audiosini "
              + "oldindan «Oflayn markazi» dan saqlab qöying."
            : "Audio yuklanmadi. Internetni tekşirib, qaytadan urinib köring.");
        });
        a.addEventListener("timeupdate", function () { if (a === A.el) paint(); });
        a.addEventListener("ended", function () {
          if (a !== A.el) return;
          var cur = A.btn;
          /* Kitobning öz «ended» işlovçisi ham şu yerda: u tugmani tozalab bölgaç
             keyingisini boşlaymiz (aks holda yangi tugma darrov öçib qoladi). */
          if (A.rep === 3 && cur) {
            A.repN++;
            if (A.repN < 3) { setTimeout(function () { A.pending = cur; cur.click(); }, 0); return; }
            A.repN = 0;
          }
          if (A.chain) {
            var L = allAu(), i = L.indexOf(cur), nx = i >= 0 ? L[i + 1] : null;
            if (nx) { setTimeout(function () { A.pending = nx; nx.click(); hol(nx); }, 0); return; }
          }
          /* pleyer yaşirinmasin: bitta parçani qayta tinglaş uçun
             matndan tugmani yana izlaş kerak bölardi. */
          saveAt(true); paint();
        });
        return a;
      };
      Hooked.prototype = Native.prototype;
      window.Audio = Hooked;
    }

    /* kitobdagi tugma bosilişi (qobiqning öz tugmalari hisobga olinmaydi) */
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest || t.closest("[data-fk]")) return;
      var b = t.closest(".au[data-dur]");
      if (b) { A.pending = b; return; }
      if (t.closest(".sb")) return;
      if (t.closest(".dl, .mh-player")) A.pending = null;   // sözlaşuv pleyeri — qobiq aralaşmaydi
    }, true);

    pp.addEventListener("click", function () {
      if (!A.el) { go(A.i >= 0 ? A.i : 0); return; }
      if (A.el.paused) A.el.play().catch(noop); else A.el.pause();
    });
    card.addEventListener("click", function (e) {
      var q = e.target.closest ? e.target.closest(".fk-sk, .fk-nx, .fk-x, .fk-t") : null;
      if (!q) return;
      if (q.classList.contains("fk-sk")) skipBy(+q.getAttribute("data-skip"));
      else if (q.classList.contains("fk-nx")) step(+q.getAttribute("data-step"));
      else if (q.classList.contains("fk-x")) { if (A.el) A.el.pause(); saveAt(true); hide(); }
      else if (A.btn) hol(A.btn);
    });
    rateB.addEventListener("click", function () {
      A.rate = RATES[(RATES.indexOf(A.rate) + 1) % RATES.length];
      set(K.rate, A.rate); rateB.textContent = A.rate + "×";
      if (A.el) A.el.playbackRate = A.rate;
    });
    loopB.addEventListener("click", function () {
      A.rep = REPS[(REPS.indexOf(A.rep) + 1) % REPS.length];
      A.repN = 0;
      loopB.innerHTML = ic.loop + (A.rep === 3 ? '<b data-fk>3×</b>' : A.rep === -1 ? '<b data-fk>∞</b>' : "");
      loopB.classList.toggle("on", A.rep !== 0);
      loopB.setAttribute("title", A.rep === 3 ? "Takror: 3 marta" : A.rep === -1 ? "Takror: çeksiz" : "Takror: yöq");
      if (A.el) A.el.loop = A.rep === -1;
    });
    chainB.addEventListener("click", function () {
      A.chain = !A.chain;
      chainB.classList.toggle("on", A.chain);
    });

    /* vaqt çiziğini suriş */
    function seekTo(x) {
      if (!A.el) return;
      var r = seek.getBoundingClientRect(), d = dur();
      if (!d || !r.width) return;
      A.el.currentTime = Math.max(0, Math.min(d, ((x - r.left) / r.width) * d));
      msSec = -1; paint();
    }
    seek.addEventListener("pointerdown", function (e) {
      seekTo(e.clientX);
      function move(ev) { seekTo(ev.clientX); }
      function up() { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); }
      document.addEventListener("pointermove", move); document.addEventListener("pointerup", up);
    });

    /* ================= 6b. Audio varağı — butun kitobning röyxati ================= */
    function audSheet() {
      var L = list(), tot = 0, i;
      for (i = 0; i < L.length; i++) tot += L[i].dur;
      var oxir = jget(KA) || {};
      var dav = A.i >= 0 ? A.i : (typeof oxir.n === "number" && oxir.n > 0 && oxir.n < L.length ? oxir.n : -1);
      var h = head("Ustoz öqişi", L.length + " ta audio · " + fmtL(tot) + " · kitob içida eşitiladi") +
        '<div class="fk-body" data-fk><div class="fk-apad" data-fk>';
      if (dav > 0) {
        var r = L[dav];
        h += '<button class="fk-abig" type="button" data-go="' + dav + '" data-fk>' + ic.play +
             '<span data-fk><b data-fk>Davom ettiriş</b><i data-fk>' + (dav + 1) + "/" + L.length +
             (r.sec ? " · " + esc(r.sec) : "") + "</i></span></button>" +
             '<button class="fk-asm" type="button" data-go="0" data-fk>Boşidan</button>';
      } else {
        h += '<button class="fk-abig" type="button" data-go="0" data-fk>' + ic.play +
             '<span data-fk><b data-fk>Boşidan tinglaş</b><i data-fk>' + L.length +
             " ta audio ketma-ket öqiladi</i></span></button>";
      }
      h += "</div>";
      var bolim = null;
      for (i = 0; i < L.length; i++) {
        var x = L[i];
        if (x.secId !== bolim) { bolim = x.secId; h += '<div class="fk-agrp" data-fk>' + esc(x.sec || "Audio") + "</div>"; }
        h += '<button class="fk-at' + (i === A.i ? " now" : "") + '" type="button" data-go="' + i + '" data-fk>' +
             '<span class="n" data-fk>' + (i + 1) + "</span>" +
             '<span class="tx" data-fk>' + (x.ar ? "<i data-fk>" + esc(x.ar) + "</i>" : "Ustoz öqişi") + "</span>" +
             '<span class="d" data-fk>' + fmt(x.dur) + "</span></button>";
      }
      h += '<a class="fk-anrm" href="../normativ.html?kitob=' + esc(slug) + '" data-fk>Normativ maşq — öz öqiş vaqtingni ölçaş</a></div>';
      openSheet(h, function () {
        var now = sheet.querySelector(".fk-at.now");
        if (now) now.scrollIntoView({ block: "center" });
      }, "Audio röyxati");
    }
    sheet.addEventListener("click", function (e) {
      var g = e.target.closest ? e.target.closest("[data-go]") : null;
      if (!g) return;
      closeSheet();
      go(+g.getAttribute("data-go"));
    });

    var tb = topbar.querySelector(".fk-aud"); if (tb) tb.addEventListener("click", audSheet);
    var bb = bar.querySelector(".fk-tin"); if (bb) bb.addEventListener("click", audSheet);

    /* ---- kutubxonadan «tinglaş» bilan kelinganda ---- */
    var q = /[?&]tingla=([^&#]*)/.exec(location.search);
    if (q) {
      var v = decodeURIComponent(q[1] || "");
      setTimeout(function () {
        if (v && v !== "1") {
          var L = list();
          for (var i = 0; i < L.length; i++) if (L[i].secId === v) { go(i); return; }
        }
        audSheet();
      }, 450);
    }
  })();
})();
