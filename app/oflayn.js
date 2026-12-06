/* Firdavs kitoblari — kitob audiolarini oflayn saqlash (kitob bo'yicha).
   Audio o'rnatishda yuklanmaydi: o'quvchi kitob yonidagi «Oflayn saqlaş» ni bosadi, faqat o'sha kitobning
   audiolari «firdavs-audio» keshiga tushadi. Bu kesh ilova yangilanganda o'chmaydi; oflayn xizmatchi (sw.js)
   audio so'rovini avval shu yerdan beradi.
   Ro'yxat: app/oflayn.json (tools/build.js yozadi) — { slug: { files: [[yo'l, xesh, bayt], ...], bytes } }.
   Saqlanganlar: audio keshidagi __oflayn__.json — { yo'l: xesh }; xesh o'zgarsa — «yangilanish bor». */
(function () {
  var AUDIO = "firdavs-audio";
  var ROOT = new URL("../", document.currentScript ? document.currentScript.src : location.href);
  var MAN = new URL("__oflayn__.json", ROOT).href;
  var PARALLEL = 3;
  var manP = null, jobs = {}, subs = [];

  function manifest() {
    if (!manP) manP = fetch(new URL("app/oflayn.json", ROOT).href)
      .then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
    return manP;
  }
  function ok() { return "caches" in window; }
  async function saved() {
    var c = await caches.open(AUDIO), r = await c.match(MAN);
    return { c: c, m: r ? await r.json() : {} };
  }
  async function writeMan(c, m) {
    await c.put(MAN, new Response(JSON.stringify(m), { headers: { "Content-Type": "application/json" } }));
  }
  function emit(slug) { subs.forEach(function (f) { try { f(slug); } catch (e) {} }); }

  /* kitob holati: jami / saqlangan / eskirgan fayllar va baytlar */
  async function holat(slug) {
    var all = (await manifest())[slug];
    if (!all) return null;
    var h = { jami: all.files.length, bayt: all.bytes, bor: 0, borBayt: 0, eski: 0, job: jobs[slug] || null };
    if (!ok()) return h;
    var s = await saved();
    all.files.forEach(function (f) {
      if (s.m[f[0]] === f[1]) { h.bor++; h.borBayt += f[2]; }
      else if (s.m[f[0]]) h.eski++;
    });
    return h;
  }

  /* yuklash: saqlanmagan yoki o'zgargan fayllar; uzilsa — keyin qolgan joyidan davom etadi */
  async function saqla(slug) {
    if (jobs[slug] || !ok()) return;
    var all = (await manifest())[slug];
    if (!all) return;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    var s = await saved();
    var todo = all.files.filter(function (f) { return s.m[f[0]] !== f[1]; });
    var job = jobs[slug] = { done: all.files.length - todo.length, total: all.files.length, stop: false, xato: null };
    emit(slug);
    var i = 0, since = 0;
    async function worker() {
      while (!job.stop && !job.xato && i < todo.length) {
        var f = todo[i++];
        try {
          var url = new URL(f[0], ROOT).href;
          var r = await fetch(url, { cache: "no-store" });
          if (r.status !== 200) throw new Error("HTTP " + r.status);
          await s.c.put(url, r);
          s.m[f[0]] = f[1];
          job.done++;
          if (++since >= 5) { since = 0; await writeMan(s.c, s.m); }
          emit(slug);
        } catch (e) { job.xato = navigator.onLine === false ? "internet" : "yuklanmadi"; }
      }
    }
    var w = [];
    for (var k = 0; k < PARALLEL; k++) w.push(worker());
    await Promise.all(w);
    await writeMan(s.c, s.m);
    var x = job.xato;
    delete jobs[slug];
    emit(slug);
    return x;
  }

  function toxtat(slug) { if (jobs[slug]) jobs[slug].stop = true; }

  async function ochir(slug) {
    var all = (await manifest())[slug];
    if (!all || !ok()) return;
    toxtat(slug);
    var s = await saved();
    await Promise.all(all.files.map(function (f) {
      delete s.m[f[0]];
      return s.c.delete(new URL(f[0], ROOT).href);
    }));
    await writeMan(s.c, s.m);
    emit(slug);
  }

  function mb(b) { var m = b / 1048576; return (m < 10 ? m.toFixed(1) : Math.round(m)) + " MB"; }

  /* ---- sahifadagi qator: <div class="ofl" data-slug data-nom><span class="ofl-t"></span><button></button></div> ---- */
  var xatolar = {};
  function paintRow(el) {
    var slug = el.getAttribute("data-slug");
    holat(slug).then(function (h) {
      if (!h || !ok()) { el.hidden = true; return; }
      /* oflayn saqlaş — pullik tarif imkoniyati (app/hisob.js) */
      var F = window.Firdavs;
      if (F && !F.imkon("oflayn") && !h.bor && !h.job) {
        el.querySelector(".ofl-t").innerHTML = "Internetsiz tinglaş · " + mb(h.bayt);
        el.querySelector(".ofl-t").className = "ofl-t";
        var b0 = el.querySelector("button");
        b0.textContent = "Pullik tarifda"; b0.setAttribute("data-act", "tarif"); b0.className = "sokin";
        el.hidden = false; return;
      }
      var t = el.querySelector(".ofl-t"), b = el.querySelector("button"), txt, act, btn, cls = "";
      if (h.job) {
        txt = "Yuklanmoqda: " + h.job.done + " / " + h.job.total +
          '<span class="ofl-p"><i style="width:' + Math.round(100 * h.job.done / h.job.total) + '%"></i></span>';
        act = "stop"; btn = "Töxtatiş";
      } else if (h.bor === h.jami) {
        txt = "✓ Internetsiz işlaydi · " + mb(h.bayt); cls = "ok"; act = "del"; btn = "Öçiriş";
      } else if (xatolar[slug]) {
        txt = (xatolar[slug] === "internet" ? "Internet yöq" : "Hammasi yuklanmadi") + " · saqlangan " + h.bor + " / " + h.jami;
        cls = "err"; act = "save"; btn = "Davom ettiriş";
      } else if (h.eski && h.bor + h.eski === h.jami) {
        txt = "Yangilangan audiolar bor: " + h.eski + " ta"; act = "save"; btn = "Yangilaş";
      } else if (h.bor) {
        txt = "Saqlangan " + h.bor + " / " + h.jami; act = "save"; btn = "Davom ettiriş";
      } else {
        txt = h.jami + " ta audio · " + mb(h.bayt); act = "save"; btn = "Oflayn saqlaş";
      }
      t.innerHTML = txt; t.className = "ofl-t" + (cls ? " " + cls : "");
      b.textContent = btn; b.setAttribute("data-act", act); b.className = act === "save" ? "" : "sokin";
      el.hidden = false;
    });
  }
  function paint(slug) {
    var rows = document.querySelectorAll(".ofl[data-slug" + (slug ? '="' + slug + '"' : "") + "]");
    for (var i = 0; i < rows.length; i++) paintRow(rows[i]);
  }
  subs.push(paint);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".ofl[data-slug] button");
    if (!b) return;
    var row = b.parentNode, slug = row.getAttribute("data-slug"), act = b.getAttribute("data-act");
    if (act === "tarif") { location.href = (/\/kitob\//.test(location.pathname) ? "../" : "") + "index.html#tarif"; return; }
    if (act === "stop") toxtat(slug);
    else if (act === "del") {
      if (confirm((row.getAttribute("data-nom") || "Kitob") + " audiolari telefondan öçirilsinmi? Internet bilan ularni yana eşitiş mumkin.")) ochir(slug);
    } else {
      delete xatolar[slug];
      saqla(slug).then(function (x) { if (x) xatolar[slug] = x; paint(slug); });
    }
  });

  window.FirdavsOflayn = {
    manifest: manifest, holat: holat, saqla: saqla, toxtat: toxtat, ochir: ochir, mb: mb, paint: paint,
    onChange: function (f) { subs.push(f); }
  };
})();
