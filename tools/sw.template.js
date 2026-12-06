/* Firdavs kitoblari — oflayn xizmatchi. tools/build.js hosil qiladi, qo'lda tahrirlanmaydi. */
const VERSION = "__VERSION__";
const BUILT = "__BUILT__";
const CACHE = "firdavs-" + VERSION;
const FILES = __FILES__;                 // [yo'l, fayl xeshi] — xesh o'zgarmagan fayl eski keshdan olinadi, qayta yuklanmaydi
const MANIFEST = "./__manifest__.json";  // keshdagi yo'l → xesh ro'yxati (serverda bunday fayl yo'q)
// Kitob audiolari alohida keshda: o'quvchi kitob bo'yicha saqlaydi (app/oflayn.js), ilova yangilanganda o'chmaydi.
const AUDIO = "firdavs-audio";
const AUDIO_MAN = "./__oflayn__.json";   // audio keshidagi yo'l (oldida ./ yo'q) → xesh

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
    const man = {};
    for (const [f, h] of FILES) man[f] = h;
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
  })());
});

self.addEventListener("message", (e) => {
  try { if (!e.source || new URL(e.source.url).origin !== location.origin) return; } catch (err) { return; }
  if (e.data === "SKIP_WAITING") self.skipWaiting();
  else if (e.data === "VERSION" && e.ports && e.ports[0]) e.ports[0].postMessage({ version: VERSION, built: BUILT });
});

async function cacheFirst(req) {
  const cached = await caches.match(req, { ignoreSearch: true, cacheName: CACHE });
  if (cached) return cached;
  const res = await fetch(req);
  if (res.redirected) {
    let u; try { u = new URL(res.url); } catch (err) { return new Response("", { status: 502 }); }
    if (u.origin !== location.origin) return new Response("", { status: 502 });
    return Response.redirect(res.url, 302);
  }
  if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
  return res;
}

// sahifalar: avval tarmoq (yangilanish darrov ko'rinsin), 4 s javob bo'lmasa — kesh
async function networkFirst(req) {
  const cached = caches.match(req, { ignoreSearch: true, cacheName: CACHE }).catch(() => null);
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000))
    ]);
    if (res.redirected) {
      let u; try { u = new URL(res.url); } catch (err) { return new Response("", { status: 502 }); }
      if (u.origin !== location.origin) return new Response("", { status: 502 });
      return Response.redirect(res.url, 302);
    }
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  } catch (err) {
    return (await cached) || Response.error();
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
  if (e.request.cache === "no-store") return;   // version.json kabi «doim jonli» so'rovlar keshlanmaydi
  if (/\/audio\/.+\.mp3$/.test(url.pathname)) { e.respondWith(audio(e.request)); return; }
  // ro'yxatlar (kitoblar, audio indeksi): avval tarmoq — yangi kitob/audio darrov ko'rinsin, oflayn bo'lsa kesh
  if (/\/(app\/(books|narx|video)\.json|audio\/[^/]+\/index\.json)$/.test(url.pathname)) { e.respondWith(networkFirst(e.request)); return; }
  // ilovaning o'z kodi: avval tarmoq. index.html doim yangi kelgani uchun uning
  // yonidagi js/css ham yangi bo'lishi shart — aks holda eski hisob.js yangi
  // sahifaga tushib, ilova o'chib qolardi. Oflaynda kesh ishlayveradi.
  if (/\/app\/[^/]+\.(js|css)$|\/(index|normativ)\.html$/.test(url.pathname)) { e.respondWith(networkFirst(e.request)); return; }
  e.respondWith(e.request.mode === "navigate" ? networkFirst(e.request) : cacheFirst(e.request));
});
