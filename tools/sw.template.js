/* Firdavs kitoblari — oflayn xizmatchi. tools/build.js hosil qiladi, qo'lda tahrirlanmaydi. */
const VERSION = "__VERSION__";
const BUILT = "__BUILT__";
const CACHE = "firdavs-" + VERSION;
const FILES = __FILES__;                 // [yo'l, fayl xeshi] — xesh o'zgarmagan fayl eski keshdan olinadi, qayta yuklanmaydi
/* KEYIN — kitob sahifalari va Literata: ishga tushgandan keyin fonda yuklanadi.
   Shunda birinchi ochilish 3,8 MB emas, ~0,8 MB kutadi (sekin 3G: 81 s → ~15 s). */
const KEYIN = __KEYIN__;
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
