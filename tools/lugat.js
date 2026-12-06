/* src/*.html dan lug'at, savol va atamalarni ajratib oladi.
   Çiqişi: app/lugat.json, app/savol.json, app/atama.json
   build.js her safar çaqiradi. src ga tegilmaydi — faqat öqiladi. */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");

/* harakatlarni (fatha/damma/…) tuşirib, izlaşga qulay şakl */
function sof(s) {
  return String(s || "")
    .replace(/[ً-ْٰـۖ-ࣰۭ-ࣳ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim();
}
function tozla(h) {
  return String(h || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, " ").trim();
}
/* "1–2-dars", "5-dars · 26 söz", "Kiriş" → birinçi dars raqami yoki null */
function darsRaqam(t) {
  const m = /(\d+)\s*[–—-]\s*(\d+)\s*-\s*dars/.exec(t) || /(\d+)\s*-\s*dars/.exec(t);
  return m ? +m[1] : null;
}
function darsOraliq(t) {
  const m = /(\d+)\s*[–—-]\s*(\d+)\s*-\s*dars/.exec(t);
  if (m) return [+m[1], +m[2]];
  const k = /(\d+)\s*-\s*dars/.exec(t);
  return k ? [+k[1], +k[1]] : null;
}

function oqi(slug) {
  const f = path.join(ROOT, "src", slug + ".html");
  return fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
}

/* ---------- 1. LUG'AT: 3000+ söz ---------- */
function lugat() {
  const chiq = [];
  let id = 0;
  for (const slug of ["daftar-1", "daftar-2", "daftar-3", "daftar-4"]) {
    const html = oqi(slug); if (!html) continue;
    const juz = +slug.split("-")[1];
    /* sarlavha va söz qatorlarini tartibda yuramiz */
    const re = /<div class="lug-dars">([\s\S]*?)<\/div>\s*(?=<)|<div class="lug-sub">([\s\S]*?)<\/div>\s*(?=<)|<div class="lg-item">([\s\S]*?)<\/div>/g;
    let m, bolim = "", dars = null, kichik = "";
    const seen = new Set();
    while ((m = re.exec(html))) {
      if (m[1] != null) {                           /* lug-dars — yangi dars */
        const uz = tozla((/<span class="ld-uz">([\s\S]*?)<\/span>/.exec(m[1]) || [])[1]);
        bolim = uz; kichik = ""; dars = darsRaqam(uz);
        continue;
      }
      if (m[2] != null) {                           /* lug-sub — kiçik guruh */
        kichik = tozla((/<span class="ls-uz">([\s\S]*?)<\/span>/.exec(m[2]) || [])[1]);
        continue;
      }
      const blok = m[3];
      if (blok == null) continue;
      const ar = tozla((/<span class="lg-ar">([\s\S]*?)<\/span>/.exec(blok) || [])[1]);
      const uz = tozla((/<span class="lg-uz">([\s\S]*?)<\/span>/.exec(blok) || [])[1]);
      const nn = tozla((/<span class="lg-n">([\s\S]*?)<\/span>/.exec(blok) || [])[1]);
      if (!ar || !uz) continue;
      const kalit = slug + "|" + dars + "|" + nn + "|" + ar + "|" + uz;
      if (seen.has(kalit)) continue;
      seen.add(kalit);
      chiq.push({            /* s = "daftar-"+j — joy tejaş uçun yozilmaydi */
        i: ++id, j: juz, d: dars, n: +nn || 0,
        ar: ar, uz: uz, q: sof(ar),
        b: kichik || bolim
      });
    }
  }
  return chiq;
}

/* ---------- 2. SAVOLLAR: daftardagi tekşiruv savollari ---------- */
function savollar() {
  const chiq = [];
  let id = 0;
  for (const slug of ["daftar-1", "daftar-2", "daftar-3", "daftar-4"]) {
    const html = oqi(slug); if (!html) continue;
    const juz = +slug.split("-")[1];
    const re = /<div class="qhead">([\s\S]*?)<\/div>\s*(?=<)|<td class="q([^"]*)">([\s\S]*?)<\/td>/g;
    let m, bolim = "", oraliq = null;
    while ((m = re.exec(html))) {
      const bosh = m[1];
      if (bosh != null) {
        bolim = tozla((/<span class="qh-uz">([\s\S]*?)<\/span>/.exec(bosh) || [])[1]);
        oraliq = darsOraliq(bolim);
        continue;
      }
      const t = tozla(m[3]);
      if (!t || t.length < 4) continue;
      chiq.push({
        i: ++id, j: juz,
        d: oraliq ? oraliq[0] : null,
        d2: oraliq ? oraliq[1] : null,
        t: t, b: bolim,
        qisqa: /\bc\b/.test(m[2] || "") ? 1 : 0     /* td.q.c — qisqa töldiriş maşqi */
      });
    }
  }
  return chiq;
}

/* ---------- 3. FE'L ŞAKLLARI: qoida kitoblaridagi tasrif jadvallari ----------
   .gw katakçalari — tasrif jadvalining «arabça + özbekça» xonalari.
   DIQQAT: ölçandi — 1632 katakdan 194 tasi «هما», 119 tasi «أنتَ» va
   şunga öxşaş olmoşlar, ya'ni jadval sarlavhalari. Ular luğat emas,
   şuning uçun taşlanadi. Özbekça tarjimasi arabça bölgan yozuvlar ham
   (masalan «حذف النون») tuşadi. Qolgani — fe'lning mozi/amr/masdar
   şakllari, bu haqiqatan foydali. */
const OLMOSH = /^(هو|هما|هم|هي|هن|انت|انتما|انتم|انتن|انا|نحن)$/;
const ARABMI = /[\u0620-\u064A\u066E-\u06D3]/;
function atamalar() {
  const chiq = [];
  const korildi = new Map();
  for (const slug of ["qoida-1", "qoida-2", "qoida-3", "qoida-4"]) {
    const html = oqi(slug); if (!html) continue;
    const juz = +slug.split("-")[1];
    /* bölim sarlavhalari bilan birga yuramiz, şunda "qaysi darsda" ma'lum böladi */
    const re = /<section[^>]+id="(dars-\d+|[\w-]+)"|<td class="gw">([\s\S]*?)<\/td>/g;
    let m, sec = "";
    while ((m = re.exec(html))) {
      if (m[1]) { sec = m[1]; continue; }
      const ar = tozla((/<span class="ar[^"]*">([\s\S]*?)<\/span>/.exec(m[2]) || [])[1]);
      const uz = tozla((/<span class="gu">([\s\S]*?)<\/span>/.exec(m[2]) || [])[1]);
      if (!ar || !uz) continue;
      if (OLMOSH.test(sof(ar))) continue;      /* jadval sarlavhasi, luğat emas */
      if (ARABMI.test(uz)) continue;           /* «tarjimasi» arabça — izoh, tarjima emas */
      if (uz.length > 60) continue;            /* butun gap tuşib qolgan */
      const k = sof(ar) + "|" + uz.toLowerCase();
      if (korildi.has(k)) continue;
      const d = /^dars-(\d+)$/.exec(sec);
      korildi.set(k, 1);
      chiq.push({ s: slug, j: juz, d: d ? +d[1] : null, id: sec || "",
                  ar: ar, uz: uz, q: sof(ar) });
    }
  }
  chiq.sort((a, b) => a.q.localeCompare(b.q, "ar"));
  chiq.forEach((x, i) => { x.i = i + 1; });
  return chiq;
}

function yoz(nom, paket, jim) {
  const f = path.join(ROOT, "app", nom);
  fs.writeFileSync(f, JSON.stringify(paket) + "\n");
  if (!jim) {
    const kb = Math.round(fs.statSync(f).size / 1024);
    console.log("app/" + nom + "  " + paket.n + " ta" + (kb ? "  " + kb + " KB" : ""));
  }
}

module.exports = function qur(jim) {
  const bugun = new Date().toISOString().slice(0, 10);
  const L = lugat(), S = savollar(), A = atamalar();
  yoz("lugat.json", { versiya: 1, yangilandi: bugun, n: L.length, sozlar: L }, jim);
  yoz("savol.json", { versiya: 1, yangilandi: bugun, n: S.length, savollar: S }, jim);
  yoz("atama.json", { versiya: 1, yangilandi: bugun, n: A.length, atamalar: A }, jim);
  return { lugat: L.length, savol: S.length, atama: A.length };
};

if (require.main === module) console.log(module.exports(false));
