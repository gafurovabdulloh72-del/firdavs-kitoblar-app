/* Firdavs kitoblari — oflayn xizmatchi. tools/build.js hosil qiladi, qo'lda tahrirlanmaydi. */
const VERSION = "3ec3140c0f";
const BUILT = "2026-12-15T12:24:25.892Z";
const CACHE = "firdavs-" + VERSION;
const FILES = [
 ["./","cc4de6f0711a"],
 ["./index.html","cc4de6f0711a"],
 ["./manifest.webmanifest","c3f8b1b7ba0c"],
 ["./normativ.html","0d8ec6184b90"],
 ["./maxfiylik.html","273cee6599cb"],
 ["./app/ai.js","1aace9f7d771"],
 ["./app/books.json","e6c4e6da6fd9"],
 ["./app/hisob.js","95b1709534a2"],
 ["./app/kitob.css","120ac797c564"],
 ["./app/mundarija.json","d5d24e0cc531"],
 ["./app/narx.json","abbe5f34b74b"],
 ["./app/oflayn.js","4b5fbd9081a5"],
 ["./app/oflayn.json","e126333ecc1b"],
 ["./app/oquv.js","8a8331fff602"],
 ["./app/reader.css","7e72805c9edd"],
 ["./app/reader.js","c02c054e988e"],
 ["./app/ui.js","f8e91d05f4d2"],
 ["./app/video.json","f8228745e8d4"],
 ["./app/yoz.js","747f653524f8"],
 ["./fonts/Inter-OFL.txt","cdd01b7e68db"],
 ["./fonts/fonts.css","185aa6b515fb"],
 ["./fonts/inter-var.woff2","7c9aa32f8425"],
 ["./icons/belgi.png","4e744bbe674b"],
 ["./icons/icon-180.png","f9ecb087e186"],
 ["./icons/icon-192-maskable.png","0a2d7499181c"],
 ["./icons/icon-192.png","9b2a0b5eccd0"],
 ["./icons/icon-512-maskable.png","452fa6f185fb"],
 ["./icons/icon-512.png","58a0b80b63b9"],
 ["./icons/muqova/daftar-1.webp","e7977e9375c0"],
 ["./icons/muqova/daftar-2.webp","7c747977e049"],
 ["./icons/muqova/daftar-3.webp","73c0a77fdc07"],
 ["./icons/muqova/daftar-4.webp","791788fffae5"],
 ["./icons/muqova/madina-1.webp","476b51566f5b"],
 ["./icons/muqova/madina-2.webp","9a50d9938611"],
 ["./icons/muqova/madina-3.webp","956827b79cbf"],
 ["./icons/muqova/madina-4.webp","8d5460e5a0b4"],
 ["./icons/muqova/qoida-1.webp","d24da5658063"],
 ["./icons/muqova/qoida-2.webp","4ac405afb078"],
 ["./icons/muqova/qoida-3.webp","23a341d2d1d1"],
 ["./icons/muqova/qoida-4.webp","af42144bf9ba"],
 ["./audio/m1/index.json","87ff36a7af66"],
 ["./audio/m2/index.json","9df8a8859e3b"],
 ["./audio/m3/index.json","873e23473459"],
 ["./audio/m4/index.json","3750eca71524"]
];                 // [yo'l, fayl xeshi] — xesh o'zgarmagan fayl eski keshdan olinadi, qayta yuklanmaydi
/* KEYIN — kitob sahifalari va Literata: ishga tushgandan keyin fonda yuklanadi.
   Shunda birinchi ochilish 3,8 MB emas, ~0,8 MB kutadi (sekin 3G: 81 s → ~15 s). */
const KEYIN = [
 ["./app/atama.json","70c929a37f8a"],
 ["./app/lugat.json","eb651992fe08"],
 ["./app/savol.json","566bce6fa8a7"],
 ["./fonts/amiri-J7aRnpd8CGxBHpUgtLMA7w.woff2","b53ce82485a1"],
 ["./fonts/amiri-J7aRnpd8CGxBHpUrtLMA7w.woff2","2dfffa914688"],
 ["./fonts/amiri-J7aRnpd8CGxBHpUutLM.woff2","40bf01157d3e"],
 ["./fonts/amiri-J7acnpd8CGxBHp2VkaY6zp5yGw.woff2","d4fcd1fe15ba"],
 ["./fonts/amiri-J7acnpd8CGxBHp2VkaY_zp4.woff2","a73a7c3b018c"],
 ["./fonts/amiri-J7acnpd8CGxBHp2VkaYxzp5yGw.woff2","4fde6b58bbe5"],
 ["./fonts/amiri-J7afnpd8CGxBHpUrhL8Y66NL.woff2","e57440e6ee0c"],
 ["./fonts/amiri-J7afnpd8CGxBHpUrhLEY6w.woff2","66b8c448db10"],
 ["./fonts/amiri-J7afnpd8CGxBHpUrhLQY66NL.woff2","a5bfdef4ce1c"],
 ["./fonts/literata-or3PQ6P12-iJxAIgLa78DkTtAoDhk0oVpaK3YLanFLHpPf2TbLi4J_3WTFCW.woff2","663764f6c5c8"],
 ["./fonts/literata-or3PQ6P12-iJxAIgLa78DkTtAoDhk0oVpaK3YLanFLHpPf2TbLi4J_7WTFCW.woff2","9222063f410d"],
 ["./fonts/literata-or3PQ6P12-iJxAIgLa78DkTtAoDhk0oVpaK3YLanFLHpPf2TbLi4J_HWTA.woff2","a7ad7aeaa1bd"],
 ["./fonts/literata-or3PQ6P12-iJxAIgLa78DkTtAoDhk0oVpaK3YLanFLHpPf2TbLi4J_LWTFCW.woff2","17c83bd550be"],
 ["./fonts/literata-or3PQ6P12-iJxAIgLa78DkTtAoDhk0oVpaK3YLanFLHpPf2TbLi4J_XWTFCW.woff2","237a911d5637"],
 ["./fonts/literata-or3PQ6P12-iJxAIgLa78DkTtAoDhk0oVpaK3YLanFLHpPf2TbLi4J__WTFCW.woff2","03de303d59d9"],
 ["./fonts/literata-or3PQ6P12-iJxAIgLa78DkTtAoDhk0oVpaK3YLanFLHpPf2TbLi4J_zWTFCW.woff2","df17e9c22589"],
 ["./fonts/literata-or3yQ6P12-iJxAIgLYT1PLs1a-t7PU0AbeE9KK5Q5ClqOw.woff2","df2632640662"],
 ["./fonts/literata-or3yQ6P12-iJxAIgLYT1PLs1a-t7PU0AbeE9KK5U5Ck.woff2","567bcd5ea062"],
 ["./fonts/literata-or3yQ6P12-iJxAIgLYT1PLs1a-t7PU0AbeE9KK5X5ClqOw.woff2","a88cea3647ae"],
 ["./fonts/literata-or3yQ6P12-iJxAIgLYT1PLs1a-t7PU0AbeE9KK5Y5ClqOw.woff2","bc793f5b28e8"],
 ["./fonts/literata-or3yQ6P12-iJxAIgLYT1PLs1a-t7PU0AbeE9KK5Z5ClqOw.woff2","0c27ce0e8fa4"],
 ["./fonts/literata-or3yQ6P12-iJxAIgLYT1PLs1a-t7PU0AbeE9KK5a5ClqOw.woff2","1e642b4d25b4"],
 ["./fonts/literata-or3yQ6P12-iJxAIgLYT1PLs1a-t7PU0AbeE9KK5b5ClqOw.woff2","c0cf10b09be6"],
 ["./fonts/scheherazadenew-4UaZrFhTvxVnHDvUkUiHg8jprP4DOwFmO24p.woff2","78261fcfa7b5"],
 ["./fonts/scheherazadenew-4UaZrFhTvxVnHDvUkUiHg8jprP4DOwRmOw.woff2","b236f789cfda"],
 ["./fonts/scheherazadenew-4UaZrFhTvxVnHDvUkUiHg8jprP4DOwpmO24p.woff2","1c9f62381754"],
 ["./fonts/scheherazadenew-4UaerFhTvxVnHDvUkUiHg8jprP4DM79DLl8I-bKn.woff2","c04cfd8fd88c"],
 ["./fonts/scheherazadenew-4UaerFhTvxVnHDvUkUiHg8jprP4DM79DLlEI-Q.woff2","35c3462af426"],
 ["./fonts/scheherazadenew-4UaerFhTvxVnHDvUkUiHg8jprP4DM79DLlQI-bKn.woff2","f5d688e9ff3c"],
 ["./icons/ekran-darslar.png","0ad81044e427"],
 ["./icons/ekran-kitoblar.png","935ded790eff"],
 ["./icons/ekran-stol.png","b2fc9829b22a"],
 ["./kitob/daftar-1.html","aae8859753c0"],
 ["./kitob/daftar-2.html","ba7c987d247f"],
 ["./kitob/daftar-3.html","42bb52623e9b"],
 ["./kitob/daftar-4.html","df4cdb78778c"],
 ["./kitob/madina-1.html","ad8baa34b73f"],
 ["./kitob/madina-2.html","dedd6554b630"],
 ["./kitob/madina-3.html","a1679f96616d"],
 ["./kitob/madina-4.html","9d846a8953f9"],
 ["./kitob/qoida-1.html","8571f87cfe93"],
 ["./kitob/qoida-2.html","49cf53453516"],
 ["./kitob/qoida-3.html","be29cb6dff3a"],
 ["./kitob/qoida-4.html","e97078a18e1e"]
];
const MANIFEST = "./__manifest__.json";  // keshdagi yo'l → xesh ro'yxati (serverda bunday fayl yo'q)
// Kitob audiolari alohida keshda: o'quvchi kitob bo'yicha saqlaydi (app/oflayn.js), ilova yangilanganda o'chmaydi.
const AUDIO = "firdavs-audio";
const AUDIO_MAN = "./__oflayn__.json";   // audio keshidagi yo'l (oldida ./ yo'q) → xesh

// precache röyxatidagi yöllar — faqat şular keşga qöşiladi
const KESHLASA = new Set(FILES.concat(KEYIN).map(([f]) => f.replace(/^\.\//, "")).concat(["", "index.html"]));

const json = (o) => new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json" } });

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    let old = null, oldMan = {};
    for (const k of await caches.keys()) {
      if (k === CACHE || k === AUDIO || !k.startsWith("firdavs-")) continue;
      const oc = await caches.open(k);
      const m = await oc.match(MANIFEST);
      if (m) { old = oc; oldMan = await m.json(); break; }
    }
    // bittalab: bitta fayl yuklanmasa, qolganlari baribir keshlansin
    await Promise.all(FILES.map(async ([f, h]) => {
      try {
        if (old && oldMan[f] === h) {
          const r = await old.match(f, { ignoreSearch: true });
          if (r) { await c.put(f, r); return; }
        }
        await c.add(f);
      } catch (err) {}
    }));
    /* KEYIN: xeshi o'zgarmagan fayl eski keshdan ko'chiriladi — demak ilova
       yangilanganda kitoblar QAYTA YUKLANMAYDI. Yangi yoki o'zgargan fayl
       activate dan keyin fonda olinadi. */
    for (const [f, h] of KEYIN) {
      try {
        if (old && oldMan[f] === h) {
          const r = await old.match(f, { ignoreSearch: true });
          if (r) await c.put(f, r);
        }
      } catch (err) {}
    }
    const man = {};
    for (const [f, h] of FILES.concat(KEYIN)) man[f] = h;
    await c.put(MANIFEST, json(man));
    // Oldingi nusxalar audioni o'rnatishda yuklab olgan edi: o'sha fayllar audio keshiga ko'chadi —
    // o'quvchi ularni qayta yuklamaydi, kutubxonada «saqlangan» bo'lib ko'rinadi.
    if (old) {
      try {
        const ac = await caches.open(AUDIO);
        const r0 = await ac.match(AUDIO_MAN);
        const am = r0 ? await r0.json() : {};
        let moved = 0;
        for (const f of Object.keys(oldMan)) {
          if (!/^\.\/audio\/.+\.mp3$/.test(f)) continue;
          const key = f.slice(2);
          if (am[key]) continue;
          const r = await old.match(f, { ignoreSearch: true });
          if (r) { await ac.put(key, r); am[key] = oldMan[f]; moved++; }
        }
        if (moved) await ac.put(AUDIO_MAN, json(am));
      } catch (err) {}
    }
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys())
      if (k !== CACHE && k !== AUDIO && k.startsWith("firdavs-")) await caches.delete(k);
    await self.clients.claim();
    keyinYukla();          // kutmaymiz: ilova darrov ishlay boshlaydi
  })());
});

/* Fonda, bittalab: tarmoqni bo'g'masin va o'qishga xalaqit qilmasin.
   Xato bo'lsa jim o'tadi — keyingi ochilishda yana urinadi (va kitob
   ochilganda cacheFirst o'zi ham keshlab qo'yadi). */
let keyinIsh = null;
function keyinYukla() {
  if (keyinIsh) return keyinIsh;
  keyinIsh = (async () => {
    try {
      const c = await caches.open(CACHE);
      let qoldi = 0;
      for (const [f] of KEYIN) {
        if (await c.match(f, { ignoreSearch: true })) continue;
        qoldi++;
        try { await c.add(f); } catch (err) {}
        await new Promise((r) => setTimeout(r, 120));
      }
      /* hamma vaqt javob beramiz: ilova «fonda saqlanmoqda» deb qotib qolmasin */
      xabarQil({ turi: "keyin-tugadi", soni: qoldi });
    } catch (err) {} finally { keyinIsh = null; }
  })();
  return keyinIsh;
}
async function xabarQil(m) {
  try { for (const cl of await self.clients.matchAll()) cl.postMessage(m); } catch (err) {}
}

self.addEventListener("message", (e) => {
  try { if (!e.source || new URL(e.source.url).origin !== location.origin) return; } catch (err) { return; }
  if (e.data === "SKIP_WAITING") self.skipWaiting();
  else if (e.data === "KEYIN") e.waitUntil(keyinYukla());
  else if (e.data === "VERSION" && e.ports && e.ports[0]) e.ports[0].postMessage({ version: VERSION, built: BUILT });
});

async function cacheFirst(req) {
  const cached = await caches.match(req, { ignoreSearch: true, cacheName: CACHE });
  if (cached) return cached;
  let res;
  try { res = await fetch(req); }
  catch (err) {
    if (req.mode === "navigate") {
      const bosh = await caches.match("./", { ignoreSearch: true, cacheName: CACHE });
      if (bosh) return bosh;
    }
    throw err;
  }
  if (res.redirected) {
    let u; try { u = new URL(res.url); } catch (err) { return new Response("", { status: 502 }); }
    if (u.origin !== location.origin) return new Response("", { status: 502 });
    return Response.redirect(res.url, 302);
  }
  if (res.ok && KESHLASA.has(new URL(req.url).pathname.replace(/^\//, "")))
    (await caches.open(CACHE)).put(req, res.clone());
  return res;
}

// sahifalar: avval tarmoq (yangilanish darrov ko'rinsin), 4 s javob bo'lmasa — kesh
async function networkFirst(req) {
  const cached = caches.match(req, { ignoreSearch: true, cacheName: CACHE }).catch(() => null);
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 2500))
    ]);
    if (res.redirected) {
      let u; try { u = new URL(res.url); } catch (err) { return new Response("", { status: 502 }); }
      if (u.origin !== location.origin) return new Response("", { status: 502 });
      return Response.redirect(res.url, 302);
    }
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  } catch (err) {
    const c = await cached;
    if (c) return c;
    /* navigatsiya bölsa — brauzerning böş xato sahifasi örniga ilovaning özi */
    if (req.mode === "navigate") {
      const bosh = await caches.match("./", { ignoreSearch: true, cacheName: CACHE });
      if (bosh) return bosh;
    }
    return Response.error();
  }
}

// audio: saqlangan to'liq fayldan Range (206) javob yasaladi — Safari/Chrome pleyeri shuni kutadi.
// Saqlanmagan audio tarmoqdan olinadi (saqlash — faqat «Oflayn saqlash» tugmasi bilan, app/oflayn.js).
async function audio(req) {
  const url = req.url.split("?")[0];
  const cached = (await (await caches.open(AUDIO)).match(url)) ||
                 (await caches.match(url, { cacheName: CACHE }));
  const rh = req.headers.get("range");
  if (cached) {
    if (!rh) return cached;
    const buf = await cached.arrayBuffer();
    const total = buf.byteLength;
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(rh).trim());
    if (!m || (!m[1] && !m[2])) return cached;      // tuşunarsiz Range — to'liq 200
    let a = m[1] ? +m[1] : Math.max(0, total - (+m[2] || 0));
    let b = m[1] ? (m[2] ? +m[2] : total - 1) : total - 1;
    if (!isFinite(a) || !isFinite(b) || a >= total || b < a)
      return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + total } });
    b = Math.min(b, total - 1);
    return new Response(buf.slice(a, b + 1), { status: 206, headers: {
      "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": "bytes " + a + "-" + b + "/" + total,
      "Content-Length": String(b - a + 1), "Accept-Ranges": "bytes" } });
  }
  return fetch(req);
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== "GET") return;
  if (url.pathname.startsWith("/api/")) return; // server so'rovlari HECH QACHON keshlanmaydi (hisob, to'lov, video)
  if (e.request.cache === "no-store") return;   // version.json kabi «doim jonli» so'rovlar keshlanmaydi
  if (/\/audio\/.+\.mp3$/.test(url.pathname)) { e.respondWith(audio(e.request)); return; }
  // ma'lumot ro'yxatlari: avval tarmoq — yangi kitob/narx/video darrov ko'rinsin, oflaynda kesh
  if (/\/app\/(books|narx|video|lugat|savol|atama)\.json$|\/audio\/[^/]+\/index\.json$/.test(url.pathname)) {
    e.respondWith(networkFirst(e.request)); return;
  }
  // Ilovaning KODI (html + js + css) — hammasi keshdan, bitta avloddan.
  // Sababi: avval index.html tarmoqdan (yangi), app/hisob.js esa keshdan (eski)
  // kelib, ilova bo'm-bo'sh ochilardi. Endi ular faqat xizmatchi yangilanganda
  // BIRGA almashadi; yangi nusxa haqida foydalanuvchiga toast aytadi.
  // Bu oflayn tezlikni ham qaytaradi: sekin tarmoqda 6-8 s kutish yo'q.
  e.respondWith(cacheFirst(e.request));
});
