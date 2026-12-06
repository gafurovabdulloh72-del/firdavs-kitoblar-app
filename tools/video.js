/* app/video.json ni mundarija böyiça tekişlaydi:
   yangi dars qöşilsa — böş yozuv qöşiladi, borlariga tegilmaydi.
   build.js şuni her safar çaqiradi. */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const FAYL = path.join(ROOT, "app", "video.json");

function bosqich(juz) { return juz <= 2 ? juz : 3; }

module.exports = function sync(mund, jim) {
  let v = null;
  if (fs.existsSync(FAYL)) {
    try { v = JSON.parse(fs.readFileSync(FAYL, "utf8")); }
    catch (e) {
      throw new Error("app/video.json buzuq — tuzating yoki o'chirib qayta quring: " + e.message);
    }
  }
  if (!v || typeof v !== "object" || Array.isArray(v)) {
    v = {
      versiya: 1,
      yangilandi: new Date().toISOString().slice(0, 10),
      izoh: "Video darsliklar röyxati. «turi»: youtube | mp4 | vimeo | boş (hali suratga olinmagan). " +
            "«id»: YouTube uçun video kodi (youtu.be/XXXX dagi XXXX), mp4 uçun töliq manzil. " +
            "«bepul»: true bölsa sotib olmasdan ham körsatiladi (namuna dars). " +
            "«vaqt»: soniyada. Admin panelidan (#admin) tahrirlanadi.",
      darslar: {}
    };
  }
  if (!v.darslar) v.darslar = {};

  // mundarijadagi barça darslarni yig'amiz
  const bor = {};
  [1, 2, 3, 4].forEach(function (j) {
    ["madina-" + j, "qoida-" + j].forEach(function (s) {
      const kt = mund[s]; if (!kt) return;
      kt.boblar.forEach(function (x) {
        if (!x.dars) return;
        const k = j + "-" + x.dars;
        if (!bor[k]) bor[k] = { juz: j, n: x.dars, ar: "" };
        if (x.ar && !bor[k].ar) bor[k].ar = x.ar;
      });
    });
  });

  let yangi = 0;
  const kalit = Object.keys(bor).sort(function (a, b) {
    const A = a.split("-").map(Number), B = b.split("-").map(Number);
    return A[0] - B[0] || A[1] - B[1];
  });
  const chiq = {};
  kalit.forEach(function (k) {
    if (v.darslar[k]) { chiq[k] = v.darslar[k]; return; }
    yangi++;
    chiq[k] = { bosq: bosqich(bor[k].juz), nom: "", turi: "", id: "", vaqt: 0, bepul: bor[k].n === 1 };
  });
  // röyxatdan çiqqan darslar — saqlab qolamiz, yöqotmaymiz
  Object.keys(v.darslar).forEach(function (k) { if (!chiq[k]) chiq[k] = v.darslar[k]; });
  v.darslar = chiq;
  if (yangi) {
    /* versiya ösmasa, admin bir marta "joriy qiliş" bosgan qurilma
       yangi darslarni umrbod körmaydi (vidYukla versiyani soliştiradi). */
    v.versiya = (v.versiya || 0) + 1;
    v.yangilandi = new Date().toISOString().slice(0, 10);
  }

  fs.writeFileSync(FAYL, JSON.stringify(v, null, 2) + "\n");
  const t = Object.keys(chiq).length;
  const tayyor = Object.keys(chiq).filter(function (k) { return chiq[k].id; }).length;
  if (!jim) console.log("app/video.json  " + t + " dars, " + tayyor + " tasida video bor" +
    (yangi ? "  (+" + yangi + " yangi)" : ""));
  return v;
};
