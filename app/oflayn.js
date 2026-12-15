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
  /* manifestni qayta öqib birlaştiradi — yuklaş va öçiriş bir-birini bosmasin */
  async function writeMan(c, patch, ochir) {
    var r = await c.match(MAN), m = r ? await r.json() : {};
    if (!m || typeof m !== "object" || Array.isArray(m)) m = {};
    if (patch) Object.keys(patch).forEach(function (k) { m[k] = patch[k]; });
    (ochir || []).forEach(function (k) { delete m[k]; });
    await c.put(MAN, new Response(JSON.stringify(m), { headers: { "Content-Type": "application/json" } }));
    return m;
  }
  /* oflayn.json buzilsa yoki almaştirilsa — faqat öz saytimizdagi audio faylga ruxsat */
  function yolOk(y) {
    var u; try { u = new URL(y, ROOT); } catch (e) { return false; }
    return u.origin === location.origin && /^[\w./-]*\/?audio\/[\w./-]+\.mp3$/.test(u.pathname);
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

  /* yuklash: saqlanmagan yoki o'zgargan fayllar; uzilsa — keyin qolgan joyidan davom etadi.
     ÖLÇANGAN MUAMMOLAR VA YEÇIMI:
       1) Avval bitta fayl yuklanmasa butun kitob töxtardi (job.xato qöyilib,
          uçta işçining hammasi çiqib ketardi). Sekin mobil internetda 219 fayldan
          bittasi uzilişi oddiy hol. Endi har fayl 3 marta urinadi (0,4 s · 1,2 s),
          keyin "ötib ketilgan" deb belgilanadi va qolganlari yuklanaveradi.
          Oxirida qança ötib ketilgani aytiladi — «Davom ettiriş» şularni oladi.
       2) Joy tugasa brauzer QuotaExceededError beradi — bu "internet yöq" emas,
          alohida xabar kerak: ayrim telefonlarda saqlaş mumkin bölgan joy 50 MB.
          Joy tugaganda darhol töxtaymiz: davom etişdan foyda yöq.
       3) «Töxtatiş» bosilganda yuklanib turgan mp3 (10 MB ga boradi) baribir
          oxirigaça kelardi. Endi AbortController bilan haqiqatan uziladi.
       4) Oflaynda fetch TypeError bilan yiğiladi, navigator.onLine esa ba'zi
          telefonlarda "true" deb turadi — TypeError ham "internet" deb olinadi. */
  var KETMA_XATO = 8;     /* ketma-ket şunça fayl yuklanmasa — tarmoq o'lgan */
  function tarmoqXatosimi(e) {
    return (e && (e.name === "TypeError" || e instanceof TypeError)) || navigator.onLine === false;
  }
  function joyTugadimi(e) {
    return !!e && (e.name === "QuotaExceededError" || e.code === 22 ||
                   /quota|storage/i.test(String(e.message || "")));
  }
  async function saqla(slug) {
    if (jobs[slug] || !ok()) return;
    var all = (await manifest())[slug];
    if (!all) return;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    var s = await saved();
    var todo = all.files.filter(function (f) { return s.m[f[0]] !== f[1]; });
    var ab = null;
    try { ab = new AbortController(); } catch (e) { ab = null; }
    var job = jobs[slug] = { done: all.files.length - todo.length, total: all.files.length,
                             stop: false, xato: null, otdi: 0, ab: ab };
    emit(slug);
    var i = 0, since = 0, ketma = 0;

    async function bitta(f) {
      /* uç urinış: tarmoq bir soniyaga uzilsa, butun kitob yöqolmasin */
      var oxirgi = null;
      for (var urin = 0; urin < 3; urin++) {
        if (job.stop || job.xato) return false;
        if (urin) await new Promise(function (r) { setTimeout(r, urin === 1 ? 400 : 1200); });
        try {
          var url = new URL(f[0], ROOT).href;
          var r = await fetch(url, { cache: "no-store", signal: ab ? ab.signal : undefined });
          if (r.status !== 200) throw new Error("HTTP " + r.status);
          await s.c.put(url, r);
          s.m[f[0]] = f[1];
          return true;
        } catch (e) {
          oxirgi = e;
          if (e && e.name === "AbortError") return false;
          if (joyTugadimi(e)) { job.xato = "joy"; return false; }
        }
      }
      if (tarmoqXatosimi(oxirgi)) {
        ketma++;
        if (ketma >= KETMA_XATO) job.xato = "internet";
      }
      return false;
    }

    async function worker() {
      while (!job.stop && !job.xato && i < todo.length) {
        var f = todo[i++];
        if (!yolOk(f[0])) { job.done++; emit(slug); continue; }
        var tushdi = await bitta(f);
        if (tushdi) {
          ketma = 0;
          job.done++;
          if (++since >= 5) { since = 0; await writeMan(s.c, s.m); }
        } else if (!job.stop && !job.xato) {
          job.otdi++;       /* ötib ketildi — keyin «Davom ettiriş» oladi */
        }
        emit(slug);
      }
    }
    var w = [];
    for (var k = 0; k < PARALLEL; k++) w.push(worker());
    await Promise.all(w);
    try { await writeMan(s.c, s.m); } catch (e) {}
    var x = job.xato || (job.otdi ? "qism" : null);
    var otdi = job.otdi;
    delete jobs[slug];
    emit(slug);
    return x ? { turi: x, otdi: otdi } : null;
  }

  function toxtat(slug) {
    var j = jobs[slug]; if (!j) return;
    j.stop = true;
    /* yuklanib turgan mp3 ni ham uzamiz — aks holda 10 MB baribir kelardi */
    if (j.ab) { try { j.ab.abort(); } catch (e) {} }
  }

  /* Keşda qolib ketgan "egasiz" audio: ro'yxatdan çiqarilgan yoki
     yarim öçirilgan fayllar. Joy band qiladi, lekin hech kimga kerak emas. */
  async function tozalaOrfan() {
    if (!ok()) return 0;
    var man = await manifest(), kerak = {};
    Object.keys(man).forEach(function (sl) {
      (man[sl].files || []).forEach(function (f) {
        try { kerak[new URL(f[0], ROOT).href] = 1; } catch (e) {}
      });
    });
    var c = await caches.open(AUDIO), kal = await c.keys(), n = 0;
    for (var i = 0; i < kal.length; i++) {
      var u = kal[i].url.split("?")[0];
      if (u === MAN || kerak[u]) continue;
      if (!/\.mp3$/.test(u)) continue;
      try { if (await c.delete(kal[i])) n++; } catch (e) {}
    }
    if (n) {
      /* manifestdan ham çiqaramiz */
      var r = await c.match(MAN), m = r ? await r.json() : {}, ketdi = [];
      Object.keys(m || {}).forEach(function (k) {
        try { if (!kerak[new URL(k, ROOT).href]) ketdi.push(k); } catch (e) { ketdi.push(k); }
      });
      if (ketdi.length) await writeMan(c, null, ketdi);
      emit(null);
    }
    return n;
  }

  async function ochir(slug) {
    var all = (await manifest())[slug];
    if (!all || !ok()) return;
    toxtat(slug);
    var s = await saved();
    var ketdi = [];
    await Promise.all(all.files.map(function (f) {
      delete s.m[f[0]];
      ketdi.push(f[0]);
      try { return s.c.delete(new URL(f[0], ROOT).href); } catch (e) { return null; }
    }));
    await writeMan(s.c, null, ketdi);
    emit(slug);
  }

  function mb(b) { var m = b / 1048576; return (m < 10 ? m.toFixed(1) : Math.round(m)) + " MB"; }

  /* ---- sahifadagi qator: <div class="ofl" data-slug data-nom><span class="ofl-t"></span><button></button></div> ---- */
  var xatolar = {};
  function paintRow(el) {
    var slug = el.getAttribute("data-slug");
    holat(slug).catch(function () { return null; }).then(function (h) {
      if (!h || !ok()) { el.hidden = true; return; }
      var t = el.querySelector(".ofl-t"), b = el.querySelector("button"), txt, act, btn, cls = "";
      if (h.job) {
        txt = "Yuklanmoqda: " + h.job.done + " / " + h.job.total +
          (h.job.otdi ? " · " + h.job.otdi + " ta ötib ketildi" : "") +
          '<span class="ofl-p"><i style="width:' + Math.round(100 * h.job.done / h.job.total) + '%"></i></span>';
        act = "stop"; btn = "Töxtatiş";
      } else if (h.bor === h.jami) {
        txt = "✓ Internetsiz işlaydi · " + mb(h.bayt); cls = "ok"; act = "del"; btn = "Öçiriş";
      } else if (xatolar[slug]) {
        var xt = xatolar[slug], ot = xt.otdi || 0;
        txt = (xt.turi === "internet" ? "Internet uzildi"
             : xt.turi === "joy"      ? "Telefonda joy tugadi"
             : ot + " ta fayl yuklanmadi")
            + " · saqlangan " + h.bor + " / " + h.jami;
        cls = "err"; act = "save"; btn = xt.turi === "joy" ? "Yana urinib köriş" : "Davom ettiriş";
      } else if (h.eski && h.bor + h.eski === h.jami) {
        txt = "Yangilangan audiolar bor: " + h.eski + " ta"; act = "save"; btn = "Yangilaş";
      } else if (h.bor) {
        txt = "Saqlangan " + h.bor + " / " + h.jami; act = "save"; btn = "Davom ettiriş";
      } else {
        txt = h.jami + " ta audio · " + mb(h.bayt); act = "save"; btn = "Oflayn saqlaş";
      }
      /* öçiriş oynasida "qança joy böşaydi" deyiş uçun */
      el.setAttribute("data-hajm", mb(h.borBayt || h.bayt));
      t.innerHTML = txt; t.className = "ofl-t" + (cls ? " " + cls : "");
      b.textContent = btn; b.setAttribute("data-act", act); b.className = act === "save" ? "" : "sokin";
      el.hidden = false;
    });
  }
  /* Saqlaşni BOŞLAŞ: xatoni eslab qolamiz va qatorni qayta çizamiz.
     "Hammasini saqlaş" tugmasi ham şuni çaqiradi — ilgari u saqla() ni
     töğridan çaqirardi va natijani tekşirmasdi: internetsiz bosilsa
     ekranda hiç narsa özgarmasdi, odam "bosdim, hiç narsa bölmadi" deb
     qolardi. */
  function boshla(slug) {
    delete xatolar[slug];
    paint(slug);
    return saqla(slug).then(function (x) {
      if (x) xatolar[slug] = x;
      paint(slug);
      return x || null;
    }, function () { return null; });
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
    if (act === "stop") toxtat(slug);
    else if (act === "del") {
      var nom = row.getAttribute("data-nom") || "Kitob";
      var hajm = row.getAttribute("data-hajm") || "";
      if (window.FUI) {
        FUI.tasdiq({ sarlavha: "Telefondan öçirilsinmi?", xavf: true,
          ha: "Öçiriş", yoq: "Qolsin",
          matn: nom + " audiolari telefondan öçiriladi" + (hajm ? " va " + hajm + " joy böşaydi" : "") +
                ". Internet bilan ularni yana eşitiş va qaytadan saqlaş mumkin." })
          .then(function (ha) { if (ha) ochir(slug); });
      }
      /* FUI har doim oflayn.js dan oldin yuklanadi (index.html ham, kitob
         sahifalari ham). Bo'lmasa — brauzerning confirm() oynasini
         ko'rsatmaymiz (professional emas), o'chirishni ham qilmaymiz. */
    } else {
      boshla(slug).then(function (x) {
        if (x && x.turi === "joy" && window.FUI)
          FUI.ogoh({ sarlavha: "Telefonda joy tugadi", belgi: "xato",
            matn: "Brauzer boşqa saqlaşga ruxsat bermadi. Boşqa kitob audiosini yoki "+
                  "telefondagi keraksiz fayllarni öçirib, yana urinib köring. "+
                  "Saqlangan qism joyida qoladi." });
        else if (x && x.turi === "internet" && window.FUI)
          FUI.xabar("Internet uzildi — saqlangan qism joyida, keyin davom ettiring", "xato", 4200);
      });
    }
  });

  window.FirdavsOflayn = {
    manifest: manifest, holat: holat, saqla: saqla, boshla: boshla, toxtat: toxtat, ochir: ochir, mb: mb, paint: paint,
    tozalaOrfan: tozalaOrfan,
    onChange: function (f) { subs.push(f); }
  };
})();
