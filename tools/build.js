#!/usr/bin/env node
// Firdavs kitoblari — qurish skripti.
//   src/<slug>.html  (artifactdan olingan nusxa, o'zgartirilmaydi)
//     → kitob/<slug>.html (shriftlar lokal, o'quvchi paneli ulangan, audio yo'li ../audio/)
//   audio/<id>/N.mp3 (kitobdagi ustoz audiolari) → audio/<id>/index.json (Normativlar sahifasi ro'yxati)
//   + sw.js (oflayn keshi ro'yxati, versiya = fayllar xeshi)
//
//   node tools/build.js            hammasini quradi
//   node tools/build.js qoida-1    faqat bitta kitobni
"use strict";
/* Kitob matni artifactdan keladi (src/ ga tegilmaydi), lekin TUNGI temada ikki joyda
   matn fonga yetarlicha ajralmasdi — WCAG AA (4.5) dan past edi:
   · «▶ Imlo» asosiy tugmasi: oq matn yorqin yashil fonda 2.11 — endi to'q matn, 7.29.
   · Muhadasa yo'llanmasidagi yorliq (.mr-tag): 4.28 — endi yorqinroq yashil, 6.46.
   Yorug' temada ikkalasi ham joyida (5.85 va 5.24), shuning uchun unga tegilmaydi.
   Qolgan «past kontrast» joylar — kitob muqovasining aynan nusxasi, ularga ham tegilmaydi.
   Qoidalar :root[data-theme] bilan yoziladi: sahifaning o'z uslublari kechroq
   joylashgani uchun aniqligi bir xil qoida ustun chiqib ketardi. */
const A11Y_RANG =
  "<style>" +
  "@media (prefers-color-scheme: dark){" +
  ':root:not([data-theme="light"]) .im-player .im-btn.pri' +
  "{background:#2ACB7E;border-color:#2ACB7E;color:#0C2A1C}" +
  ':root:not([data-theme="light"]) .mh-ref .mr-tag{color:#4FD994}}' +
  ':root[data-theme="dark"] .im-player .im-btn.pri' +
  "{background:#2ACB7E;border-color:#2ACB7E;color:#0C2A1C}" +
  ':root[data-theme="dark"] .mh-ref .mr-tag{color:#4FD994}' +
  "</style>";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "kitob");
const BOOKS = require("../app/books.json");

const only = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });

// ---- kitobdagi audio ro'yxati (Normativlar sahifasi uchun) ----
const clean = (s) => s.replace(/<[^>]+>/g, " ").replace(/&middot;/g, "·").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/&#(\d+);/g, (m, c) => String.fromCodePoint(+c)).replace(/\s+/g, " ").trim();
// audio tugmasining o'zi (matndan olib tashlash uchun)
const AUD = /<span class="aud[^"]*">[\s\S]*?<span class="ad">[^<]*<\/span><\/button><\/span>/g;
function audioIndex(html, b) {
  const items = [];
  // dars keyingi darsgacha: Madina 3–4 da dars ichida yana <section> bor
  const boshlar = [...html.matchAll(/<section class="dars" id="dars-(\d+)">/g)];
  for (let bi = 0; bi < boshlar.length; bi++) {
    const m = boshlar[bi];
    const dars = +m[1], body = html.slice(m.index + m[0].length, bi + 1 < boshlar.length ? boshlar[bi + 1].index : html.length);
    const h2 = /<h2 class="dars-head[^"]*">([\s\S]*?)<\/h2>/.exec(body);
    const darsTitle = h2 ? clean(h2[1].split('<span class="nrm">')[0]) : "";
    const audRe = /<span class="aud[^"]*">[\s\S]*?data-au="(\d+)" data-dur="(\d+)"(?: data-t="([^"]*)")?/g;
    let a;
    while ((a = audRe.exec(body))) {
      const before = body.slice(0, a.index);
      // eng yaqin ega element: sarlavha/band, sarlavhasiz matn qatori yoki jadval qatori (qr — Madina 2, 24-dars sonlari)
      const hostRe = /<(h2|div|p|span) class="(dars-head|topic|tamrin|lead|part|nrm-row|qr|nv)[^"]*"[^>]*>/g;
      let host = null, hm;
      while ((hm = hostRe.exec(before))) host = { tag: hm[1], cls: hm[2], end: hm.index + hm[0].length };
      const seg = host ? before.slice(host.end).replace(AUD, " ") : "";   // shu egadagi oldingi tugma (ikkinchi tugma bo'lsa) hisobga olinmaydi
      let title = host && host.cls !== "nrm-row" && host.cls !== "dars-head" ? clean(seg.split('<span class="nrm">')[0]) : "";
      if (a[3]) title = (title ? title + " · " : "") + a[3];   // data-t: tugmaning o'z nomi (masalan, sonlar oralig'i)
      const nrm = (/<\/svg>([\d٠-٩]+:[\d٠-٩]{2})<\/span>/.exec(seg) || [])[1] || "";
      // keyingi matnning boshi (sarlavhasiz matn va «(أ)» kabi qisqa sarlavhalar uchun)
      const after = body.slice(a.index).replace(AUD, " ");
      const snippet = clean(after.replace(/<span class="nrm">[\s\S]*?<\/span><\/span>/g, " ")
        .replace(/<h2[\s\S]*?<\/h2>/g, " ")).split(" ").slice(0, 7).join(" ");
      // Madina 3–4 da mashq qatori div.nv, yorlig'i «معيار التمرين»
      const mashq = host && (host.cls === "lead" || (host.cls === "nv" && !seg.includes("معيار النصّ")));
      items.push({ n: +a[1], dars, darsTitle, kind: mashq ? "mashq" : "matn",
                   title: title || "Dars matni", snippet, nrm, dur: +a[2], file: "audio/" + b.audio + "/" + a[1] + ".mp3" });
    }
  }
  items.sort((x, y) => x.n - y.n);
  return { slug: b.slug, uz: b.uz, ar: b.ar, items };
}

// ---- kitob boblari (qidiruv va «Darslar» ko'rinishi uchun) ----
// Sahifa ichidagi mundarija havolalaridan olinadi: .topnav (data-spy) va .bc-list (a.bc-li).
function bobIndex(html, b) {
  const boblar = [];
  const korildi = new Set();
  const qoy = (id, nom, ar, raqam) => {
    if (!id || korildi.has(id)) return;
    if (!new RegExp('id="' + id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"').test(html)) return;
    korildi.add(id);
    // shu bo'limdagi audio soni va davomiyligi
    const boshi = html.search(new RegExp('id="' + id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"'));
    const keyingi = html.slice(boshi + 1).search(/<section[^>]+id="/);
    const tan = html.slice(boshi, keyingi > 0 ? boshi + 1 + keyingi : boshi + 60000);
    const au = [...tan.matchAll(/data-au="\d+" data-dur="(\d+)"/g)];
    const dars = /^dars-(\d+)$/.test(id) ? +id.slice(5) : null;
    // arabcha sarlavha berilmagan bo'lsa — bo'lim sarlavhasidagi eng uzun arab bo'lagi
    if (!ar) {
      const h2 = /<h2 class="dars-head[^"]*">([\s\S]*?)<\/h2>/.exec(tan);
      if (h2) {
        const toza = clean(h2[1].replace(/<span class="(nrm|aud)[\s\S]*?<\/span>/g, " "));
        const runs = toza.match(/[\u0600-\u06FF][\u0600-\u06FF\u0640-\u065F\s]*/g) || [];
        runs.sort((x, y) => y.length - x.length);
        // oxiridagi yolg'iz arab raqamlari (dars nomeri) sarlavhaga kirmasin
        if (runs[0]) ar = runs[0].replace(/[\u0660-\u0669\s\u0640]+$/, "").trim().slice(0, 40);
      }
    }
    boblar.push({
      id, nom: clean(nom).slice(0, 60), ar: clean(ar || "").slice(0, 40),
      raqam: clean(raqam || "").slice(0, 8) || String(boblar.length + 1),
      dars, n: au.length, dur: au.reduce((s, m) => s + (+m[1] || 0), 0)
    });
  };
  // .topnav — <a href="#id" data-spy>Nom</a>
  for (const m of html.matchAll(/<a\s+href="#([^"]+)"[^>]*\bdata-spy\b[^>]*>([\s\S]*?)<\/a>/g)) qoy(m[1], m[2], "", "");
  // .bc-list — <a class="bc-li" href="#id"><span class="bc-ln">..</span><span class="bc-lu">..</span><span class="bc-la">..</span></a>
  for (const m of html.matchAll(/<a\s+class="bc-li"\s+href="#([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const ich = m[2];
    const g = (c) => (new RegExp('<span class="' + c + '">([\\s\\S]*?)<\\/span>').exec(ich) || [])[1] || "";
    qoy(m[1], g("bc-lu") || ich, g("bc-la"), g("bc-ln"));
  }
  return { slug: b.slug, uz: b.uz, kind: b.kind, juz: b.juz, audio: b.audio || null, boblar };
}

const MUNDARIJA = {};

for (const b of BOOKS) {
  if (only && b.slug !== only) continue;
  const inFile = path.join(SRC, b.slug + ".html");
  if (!fs.existsSync(inFile)) { console.warn("yo'q: " + inFile); continue; }
  let html = fs.readFileSync(inFile, "utf8");

  // 0. Kitobga xos yo'l almashtirishlari (books.json "yol": [[artifactdagi, ilovadagi], ...])
  for (const [eski, yangi] of b.yol || []) {
    if (!html.includes(eski)) console.warn("  yol topilmadi: " + eski);
    html = html.split(eski).join(yangi);
  }

  // 1. Google Fonts → lokal shriftlar
  html = html.replace(/<link[^>]*fonts\.g(oogleapis|static)\.com[^>]*>\s*/g, "");

  // 1b. Artifact nusxasida <title> <body> ichida qolib ketgan edi — HTML qoidasiga xilof,
  //     brauzer uni o'zi <head> ga ko'tarib qo'yardi. Shrift uslubi ham shu yerda edi, ya'ni
  //     sahifa avval shriftsiz chizilardi. Ikkalasi ham <head> ga ko'chiriladi; yonida
  //     tavsif (ulashganda va qidiruvda ko'rinadi) va brauzer paneli rangi.
  const tm = /<title>([\s\S]*?)<\/title>\s*/.exec(html);
  if (tm) html = html.replace(tm[0], "");
  //     Sarlavha books.json dan olinadi: artifact nusxalarida u har xil edi (daftar-1 da
  //     raqam tushib qolgan), ilova esa hamma joyda shu nomni ko'rsatadi. Ilova nomi
  //     «—» bilan qo'shiladi — reader.js yuqori paneldagi nomni aynan shu belgigacha oladi.
  const sarlavha = b.uz + " \u2014 Firdavs kitoblari";
  if (tm && tm[1].trim() !== b.uz)
    console.warn("  sarlavha books.json dan olindi: «" + tm[1].trim() + "» → «" + b.uz + "»");
  const tavsif = (b.uz + " — " + (b.sub || "") + ". Firdavs kitoblari: arab tilini o'rganish ilovasi.")
    .replace(/\s+/g, " ").replace(/"/g, "&quot;");
  html = html.replace("</head>",
    '<link rel="stylesheet" href="../fonts/fonts.css">' +
    "<title>" + sarlavha + "</title>" +
    '<meta name="description" content="' + tavsif + '">' +
    '<meta name="theme-color" content="#F8F4EA" media="(prefers-color-scheme: light)">' +
    '<meta name="theme-color" content="#1B1915" media="(prefers-color-scheme: dark)">' +
    A11Y_RANG +
    "</head>");

  // 2. <html> ga kitob belgisi
  html = html.replace(/<html>/, `<html lang="uz" data-book="${b.slug}" data-kind="${b.kind}">`);

  // 3. O'quvchi paneli (pastki panel, mavzu, harf kattaligi, o'qilgan joy)
  //    mavzu sahifa chizilishidan OLDIN qo'yiladi — tungi rejimda oq yaltirash bo'lmasin
  //    3b. Madina va Qoida muqovasi — asl kitob logotipi, butunlay SVG chiziqlardan iborat:
  //    sahifada kitob nomi MATN ko'rinishida yo'q edi, ya'ni ekran o'quvchisi ham, qidiruv
  //    tizimi ham qaysi kitob ochilganini bilmasdi. Ko'rinmas h1 qo'yamiz (daftarlarda bor).
  const SR = "position:absolute;width:1px;height:1px;margin:-1px;padding:0;" +
             "overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";
  const h1 = /<h1[\s>]/.test(html) ? ""
           : '\n<h1 style="' + SR + '">' + b.uz + "</h1>";
  html = html.replace(/<body>/,
    '<body>\n<script>try{var t=localStorage.getItem("firdavs:theme");if(t){document.documentElement.setAttribute("data-theme",t);document.documentElement.style.colorScheme=t;}}catch(e){}</script>' + h1);
  //    artifact nusxasida </body></html> ikki marta uchraydi — hammasi olib tashlanib, bir marta yopiladi
  html = html.replace(/<\/body>\s*<\/html>\s*/g, "").replace(/\s*$/, "\n") +
    `<link rel="stylesheet" href="../app/reader.css">\n<link rel="stylesheet" href="../app/kitob.css">\n<script src="../app/oquv.js"></script>\n<script src="../app/ui.js"></script>\n<script src="../app/hisob.js"></script>\n<script src="../app/yoz.js"></script>\n<script defer src="../app/reader.js"></script>\n</body></html>\n`;

  // 4. Audio: artifactda audio/<id>/N.mp3 sahifa yonida; ilovada audio/ papkasi ildizda (kitob/ dan bir pog'ona yuqorida)
  if (b.audio) {
    html = html.replace('p.src = "audio/', 'p.src = "../audio/');
    const idx = audioIndex(html, b);
    const dir = path.join(ROOT, "audio", b.audio);
    fs.mkdirSync(dir, { recursive: true });
    const missing = idx.items.filter((it) => !fs.existsSync(path.join(ROOT, it.file)));
    if (missing.length) console.warn("  audio fayli yo'q: " + missing.map((it) => it.file).join(", "));
    fs.writeFileSync(path.join(dir, "index.json"), JSON.stringify(idx, null, 1));
    console.log("  audio/" + b.audio + "/index.json  " + idx.items.length + " ta audio");
  }

  // 4a-LRU. Imlo pleyeri har bir mp3 ni cache[url] ga solib, hech qachon bo'shatmasdi.
  //     daftar-3 da 219 ta fayl bor — hammasini eshitgan odamda ~4,8 MB Audio obyekti
  //     xotirada qolib ketardi (eski telefonda sahifa sekinlashadi). Oxirgi 12 tasi
  //     saqlanadi, qolgani bo'shatiladi; hozir ijro etilayotganiga tegilmaydi.
  {
    const eskiSatr = "var a = cache[url] || (cache[url] = new Audio(url));";
    if (html.includes(eskiSatr)) {
      html = html.replace(eskiSatr,
        "var a = cache[url];\n" +
        "      if (!a) {\n" +
        "        var kl9 = Object.keys(cache);\n" +
        "        for (var i9 = 0; i9 < kl9.length - 11; i9++) {\n" +
        "          var es9 = cache[kl9[i9]];\n" +
        "          if (!es9 || !es9.paused) continue;\n" +
        "          try { es9.src = \"\"; es9.load(); } catch (e9) {}\n" +
        "          delete cache[kl9[i9]];\n" +
        "        }\n" +
        "        a = cache[url] = new Audio(url);\n" +
        "      }");
      console.log("  imlo pleyeri: Audio keshi 12 ta bilan chegaralandi");
    }
  }

  // 4b. So'zlashuv (muhadasa) audiolari: artifactda data-src="audio/<fayl>.mp3" sahifa yonida;
  //     ilovada audio/<id>/ papkasida (Normativlar sahifasiga kirmaydi — bu ustoz audiosi emas, TTS suhbatlar)
  if (b.mp3) {
    const dir = path.join(ROOT, "audio", b.mp3);
    const refs = [...html.matchAll(/data-src="audio\/([^"]+)"/g)].map((m) => m[1]);
    const missing = refs.filter((f) => !fs.existsSync(path.join(dir, f)));
    if (missing.length) console.warn("  audio fayli yo'q (" + b.mp3 + "): " + missing.join(", "));
    html = html.split('data-src="audio/').join('data-src="../audio/' + b.mp3 + '/');
    console.log("  audio/" + b.mp3 + "/  " + refs.length + " ta so'zlashuv audiosi");
  }

  MUNDARIJA[b.slug] = bobIndex(html, b);

  fs.writeFileSync(path.join(OUT, b.slug + ".html"), html);
  console.log("→ kitob/" + b.slug + ".html  " + (html.length / 1024).toFixed(0) + " KB");
}

const sha = (buf) => crypto.createHash("sha1").update(buf).digest("hex");

// 4c. Butun kutubxona mundarijasi — qidiruv va «Darslar» ko'rinishi uchun (faqat to'liq qurishda)
if (!only) {
  fs.writeFileSync(path.join(ROOT, "app", "mundarija.json"), JSON.stringify(MUNDARIJA));
  const jami = Object.values(MUNDARIJA).reduce((s, k) => s + k.boblar.length, 0);
  console.log("app/mundarija.json  " + Object.keys(MUNDARIJA).length + " kitob, " + jami + " bob");
  require("./video.js")(MUNDARIJA);
  require("./lugat.js")(false);
}

// 5. Kitob audiolari — o'rnatishda yuklanmaydi; o'quvchi kitob bo'yicha «Oflayn saqlash» ni bosadi (app/oflayn.js).
//    app/oflayn.json: { slug: { files: [[yo'l, xesh, bayt], ...], bytes } }. Kitobning audio papkalari:
//    "audio" (ustoz normativlari), "mp3" (so'zlashuv), "oflayn" (boshqa: Qoida 4 inshosi, Daftar 3 imlosi).
//    audio/d3 (bosma daftardagi QR uchun butun dars audiosi) ilovada ishlatilmaydi — hech bir kitobga kirmaydi.
const tabiiy = (a, b) => a.localeCompare(b, "en", { numeric: true });
const oflayn = {};
for (const b of BOOKS) {
  const files = [];
  for (const id of [b.audio, b.mp3, b.oflayn].filter(Boolean)) {
    const dir = path.join(ROOT, "audio", id);
    if (!fs.existsSync(dir)) { console.warn("  audio papkasi yo'q: audio/" + id); continue; }
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".mp3")).sort(tabiiy)) {
      const buf = fs.readFileSync(path.join(dir, f));
      files.push(["audio/" + id + "/" + f, sha(buf).slice(0, 12), buf.length]);
    }
  }
  if (files.length) oflayn[b.slug] = { files, bytes: files.reduce((s, x) => s + x[2], 0) };
}
fs.writeFileSync(path.join(ROOT, "app", "oflayn.json"), JSON.stringify(oflayn));
console.log("app/oflayn.json  " + Object.entries(oflayn).map(([s, o]) => s + " " + o.files.length + " (" + (o.bytes / 1048576).toFixed(1) + " MB)").join(", "));

// 6. Service worker: o'rnatishda keshlanadigan fayllar (audio .mp3 dan tashqari hammasi) + versiya
/* "./index.html" ham kerak: kitob sahifalaridagi "../index.html#…" havolalari
   oflaynda ishlashi uchun — "./" ga mos kelmaydi. */
const list = ["./", "./index.html", "./manifest.webmanifest", "./normativ.html", "./maxfiylik.html"];
const walk = (dir, pre) => {
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p, pre + f + "/");
    else if (!(pre.startsWith("audio/") && f.endsWith(".mp3"))) list.push("./" + pre + f);
  }
};
for (const d of ["app", "fonts", "icons", "kitob", "audio"]) walk(path.join(ROOT, d), d + "/");
const h = crypto.createHash("sha1");
h.update(fs.readFileSync(path.join(ROOT, "index.html")));
/* Ikki bosqichli precache.
   FILES — ilova qobig'i: o'rnatishda yuklanadi, ~1,1 MB.
   KEYIN — kitob sahifalari, kitob ichidagi shriftlar va lug'at/savol/atama
   ro'yxatlari (~9,2 MB): birinchi ekranda kerak emas, shuning uchun xizmatchi
   ularni ishga tushgandan KEYIN, fonda, bittalab yuklaydi. Oflayn imkoniyat
   yo'qolmaydi, lekin birinchi ochilish 81 sekund kutmaydi.
   Eski nusxada bor fayl qayta yuklanmaydi: xeshi bir xil bo'lsa ko'chiriladi. */
const KEYINMI = (f) =>
  /^\.\/kitob\/.+\.html$/.test(f) ||                       // 12 kitob, 7,6 MB
  /^\.\/fonts\/(literata|amiri|scheherazadenew)-/.test(f) || // kitob ichidagi shriftlar, 1,0 MB
  /^\.\/app\/(lugat|savol|atama)\.json$/.test(f) ||          // #soz / #sinov / #atama ochilganda, 0,57 MB
  /^\.\/icons\/ekran-/.test(f);                              // manifest skrinshotlari — ilovaning o'ziga kerak emas
// har fayl uchun alohida xesh: o'zgarmagan fayl telefonda qayta yuklanmaydi (sw.js install)
const files = [], keyin = [];
for (const f of list) {
  const p = f === "./" ? path.join(ROOT, "index.html") : path.join(ROOT, f);
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) continue;
  const buf = fs.readFileSync(p);
  if (f !== "./" && f !== "./index.html") h.update(buf);
  (KEYINMI(f) ? keyin : files).push([f, sha(buf).slice(0, 12)]);
}
const ver = h.digest("hex").slice(0, 10);
const built = new Date().toISOString();
const swTpl = fs.readFileSync(path.join(__dirname, "sw.template.js"), "utf8");
fs.writeFileSync(path.join(ROOT, "sw.js"),
  swTpl.replace("__VERSION__", ver).replace("__BUILT__", built)
       .replace("__FILES__", "[\n" + files.map((x) => " " + JSON.stringify(x)).join(",\n") + "\n]")
       .replace("__KEYIN__", "[\n" + keyin.map((x) => " " + JSON.stringify(x)).join(",\n") + "\n]"));
fs.writeFileSync(path.join(ROOT, "version.json"), JSON.stringify({ version: ver, built: built }));
const olch = (a) => a.reduce((s, [f]) => { const p = f === "./" ? path.join(ROOT, "index.html") : path.join(ROOT, f); return s + fs.statSync(p).size; }, 0) / 1048576;
console.log("sw.js  versiya " + ver +
  "  (darhol: " + files.length + " fayl, " + olch(files).toFixed(1) + " MB" +
  " · fonda: " + keyin.length + " fayl, " + olch(keyin).toFixed(1) + " MB)");
