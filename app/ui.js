/* Firdavs kitoblari — ilova ichidagi oynalar va xabarlar.
   Brauzerning alert() / confirm() / prompt() oynalari örniga: ular
   saytning nomini körsatadi, uslubga tuşmaydi va telefonda xunuk.

   Hamma yerda işlaydi — ilova qobiği ham, kitob sahifalari ham.
   Özining uslubini özi qöşadi, heç narsaga boğliq emas.

   Işlatiş:
     FUI.tasdiq({sarlavha:"...", matn:"...", ha:"Öçiriş", xavf:true})
        → Promise<true|false>
     FUI.ogoh({sarlavha:"...", matn:"..."})          → Promise
     FUI.sora({sarlavha:"...", qiymat:"", yornaq:""}) → Promise<matn|null>
     FUI.xabar("Saqlandi", "ok")                      → qisqa xabar
     FUI.varaq({sarlavha:"...", html:"...", tugmalar:[...]}) → Promise<qaytgan>
*/
(function (W) {
  "use strict";
  if (W.FUI) return;

  var ANIM = !W.matchMedia || !W.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var navbat = [], ochiq = null, uslubBor = false;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- uslub (bir marta qöşiladi) ---------- */
  function uslub() {
    if (uslubBor) return;
    uslubBor = true;
    var s = document.createElement("style");
    s.setAttribute("data-fui", "");
    s.textContent = [
      ':root{--fui-r:20px;--fui-pad:22px}',
      '.fui-ich .fui-p{margin:0 0 12px;font-size:.94rem;line-height:1.5;opacity:.86}',
      '.fui-ich .fui-url{margin:0;padding:11px 13px;border-radius:11px;word-break:break-all;',
      '  font-size:.86rem;background:var(--fui-sunk,rgba(0,0,0,.06))}',
      '.fui-ich .fui-ch{display:flex;align-items:center;gap:11px;padding:10px 2px;cursor:pointer;',
      '  font-size:.95rem;border-bottom:1px solid var(--fui-line,rgba(0,0,0,.08))}',
      '.fui-ich .fui-ch:last-child{border-bottom:0}',
      '.fui-ich .fui-ch input{width:20px;height:20px;flex:none;accent-color:var(--fui-acc,#C24500)}',
      '.fui-ich .fui-list{margin:0;padding-inline-start:20px;font-size:.93rem;line-height:1.6}',
      '.fui-ich .fui-kod{display:block;margin:10px 0 4px;padding:14px;border-radius:12px;',
      '  font-family:ui-monospace,Menlo,Consolas,monospace;font-size:1.14rem;letter-spacing:.09em;',
      '  text-align:center;font-weight:700;background:var(--fui-sunk,rgba(0,0,0,.06))}',
      '.fui-ich .fui-qadam{display:flex;gap:12px;align-items:flex-start;margin:0 0 13px}',
      '.fui-ich .fui-qadam b{flex:none;width:26px;height:26px;border-radius:50%;display:flex;',
      '  align-items:center;justify-content:center;font-size:.86rem;color:#fff;background:var(--fui-acc,#C24500)}',
      '.fui-ich .fui-qadam span{font-size:.94rem;line-height:1.45}',
      '.fui-fon{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;',
      '  justify-content:center;padding:18px;background:rgba(16,14,11,.52);',
      '  -webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);opacity:0;transition:opacity .2s}',
      '.fui-fon.on{opacity:1}',
      '@media(max-width:560px){.fui-fon{align-items:flex-end;padding:0}}',
      '.fui-oyna{width:100%;max-width:27rem;box-sizing:border-box;',
      '  background:var(--fui-card,var(--card,#fff));color:var(--fui-ink,var(--ink,#171310));',
      '  border:1px solid var(--fui-line,var(--line,rgba(0,0,0,.09)));border-radius:var(--fui-r);',
      '  box-shadow:0 24px 60px -12px rgba(16,14,11,.4),0 2px 8px rgba(16,14,11,.12);',
      '  padding:var(--fui-pad);transform:translateY(14px) scale(.97);transition:transform .22s cubic-bezier(.2,.9,.3,1);',
      '  font-family:var(--ui,"Inter",system-ui,-apple-system,sans-serif);max-height:86vh;overflow:auto;',
      '  -webkit-overflow-scrolling:touch}',
      '.fui-fon.on .fui-oyna{transform:none}',
      '@media(max-width:560px){',
      '  .fui-oyna{max-width:none;border-radius:var(--fui-r) var(--fui-r) 0 0;border-bottom:0;',
      '    padding-bottom:calc(var(--fui-pad) + env(safe-area-inset-bottom,0px));',
      '    transform:translateY(100%);max-height:88vh}',
      '  .fui-fon.on .fui-oyna{transform:none}}',
      '.fui-tut{display:none}',
      '@media(max-width:560px){.fui-tut{display:block;width:40px;height:4px;border-radius:99px;',
      '  background:currentColor;opacity:.18;margin:-8px auto 14px}}',
      '.fui-bel{display:flex;align-items:center;justify-content:center;width:3rem;height:3rem;',
      '  border-radius:16px;margin:0 auto 14px;background:var(--fui-a9,rgba(0,0,0,.05))}',
      '.fui-bel svg{width:1.6rem;height:1.6rem;fill:none;stroke:currentColor;stroke-width:2;',
      '  stroke-linecap:round;stroke-linejoin:round}',
      '.fui-oyna h3{margin:0 0 8px;font-size:1.18rem;font-weight:800;line-height:1.3;text-align:center;',
      '  letter-spacing:-.01em}',
      '.fui-oyna p{margin:0;font-size:.95rem;line-height:1.62;text-align:center;',
      '  color:var(--fui-mut,var(--mut,#6E655B))}',
      '.fui-oyna p b{color:var(--fui-ink,var(--ink,#171310));font-weight:650}',
      '.fui-ich{margin-top:16px}',
      '.fui-kir{width:100%;box-sizing:border-box;margin-top:16px;padding:13px 15px;border-radius:13px;',
      '  font:inherit;font-size:1rem;color:inherit;',
      '  background:var(--fui-sunk,var(--sunk,rgba(0,0,0,.04)));',
      '  border:1.5px solid var(--fui-line,var(--line,rgba(0,0,0,.12)))}',
      '.fui-kir:focus{outline:0;border-color:var(--fui-acc,var(--brand,#E85600))}',
      '.fui-xato{margin:8px 0 0;font-size:.85rem;color:var(--fui-dan,#D92D20);text-align:center;min-height:1.1em}',
      '.fui-tug{display:flex;flex-direction:column;gap:9px;margin-top:20px}',
      '@media(min-width:561px){.fui-tug{flex-direction:row-reverse}.fui-tug button{flex:1}}',
      '.fui-tug button{appearance:none;-webkit-appearance:none;width:100%;padding:14px 18px;',
      '  border-radius:999px;font:inherit;font-size:1rem;font-weight:700;cursor:pointer;',
      '  border:1.5px solid transparent;transition:transform .12s,filter .15s;min-height:50px}',
      '.fui-tug button:active{transform:scale(.975)}',
      '.fui-tug button:focus-visible{outline:3px solid var(--fui-acc,var(--brand,#E85600));outline-offset:2px}',
      '.fui-asos{background:var(--fui-acc,var(--brand,#E85600));color:#fff}',
      '.fui-asos:hover{filter:brightness(1.07)}',
      '.fui-ikki{background:transparent;color:var(--fui-ink,var(--ink,#171310));',
      '  border-color:var(--fui-line,var(--line,rgba(0,0,0,.14)))}',
      '.fui-ikki:hover{background:var(--fui-sunk,var(--sunk,rgba(0,0,0,.04)))}',
      '.fui-xavf{background:var(--fui-dan,#D92D20);color:#fff}',
      '.fui-xavf:hover{filter:brightness(1.07)}',
      '.fui-oyna.dan .fui-bel{background:rgba(217,45,32,.11);color:var(--fui-dan,#D92D20)}',
      '.fui-oyna.ok .fui-bel{background:rgba(5,150,105,.12);color:#059669}',
      '.fui-oyna.sav .fui-bel{color:var(--fui-acc,var(--brand,#E85600));',
      '  background:color-mix(in srgb,var(--fui-acc,#E85600) 12%,transparent)}',
      /* qisqa xabarlar */
      '.fui-xlar{position:fixed;left:50%;transform:translateX(-50%);z-index:2147483100;',
      '  bottom:calc(env(safe-area-inset-bottom,0px) + 86px);display:flex;flex-direction:column;',
      '  gap:8px;align-items:center;width:calc(100% - 28px);max-width:25rem;pointer-events:none}',
      '.fui-x{box-sizing:border-box;width:auto;max-width:100%;display:flex;align-items:center;gap:10px;',
      '  padding:13px 17px;border-radius:15px;font:600 .92rem/1.45 var(--ui,"Inter",system-ui,sans-serif);',
      '  background:#2A2621;color:#FBF9F2;box-shadow:0 12px 32px -8px rgba(16,14,11,.5);',
      '  opacity:0;transform:translateY(10px);transition:opacity .22s,transform .22s;pointer-events:auto}',
      '.fui-x.on{opacity:1;transform:none}',
      '.fui-x svg{flex:none;width:1.15rem;height:1.15rem;fill:none;stroke:currentColor;stroke-width:2.4;',
      '  stroke-linecap:round;stroke-linejoin:round}',
      '.fui-x.ok svg{color:#4ADE80}.fui-x.xato svg{color:#FCA5A5}',
      '.fui-x span{min-width:0}',
      '@media(prefers-reduced-motion:reduce){.fui-fon,.fui-oyna,.fui-x{transition:none!important}}'
    ].join("");
    (document.head || document.documentElement).appendChild(s);
  }

  var IK = {
    sav:  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 16.5v.01"/><path d="M12 13.4c0-2 2.2-2.2 2.2-4A2.2 2.2 0 0 0 9.9 8.8"/></svg>',
    dan:  '<svg viewBox="0 0 24 24"><path d="M12 3.8 2.6 20h18.8z"/><path d="M12 10v4.2"/><path d="M12 17.4v.01"/></svg>',
    ok:   '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8.3 12.2 2.6 2.6 4.8-5.2"/></svg>',
    xato: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.2"/><path d="M12 7.8v.01"/></svg>',
    yoz:  '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.4 2.4 0 0 0-3.4-3.4L4.6 16.6z"/></svg>'
  };

  /* ---------- asosiy oyna ---------- */
  function koch(o) {
    if (ochiq) { navbat.push(o); return o.vada; }
    ochiq = o;
    uslub();
    var oldingi = document.activeElement;

    var fon = document.createElement("div");
    fon.className = "fui-fon";
    fon.setAttribute("role", "dialog");
    fon.setAttribute("aria-modal", "true");

    var id = "fui-" + Math.random().toString(36).slice(2, 8);
    var h = '<div class="fui-oyna' + (o.sinf ? " " + o.sinf : "") + '" tabindex="-1">' +
      '<div class="fui-tut" aria-hidden="true"></div>';
    if (o.belgi) h += '<div class="fui-bel" aria-hidden="true">' + IK[o.belgi] + "</div>";
    if (o.sarlavha) { h += '<h3 id="' + id + '">' + esc(o.sarlavha) + "</h3>"; fon.setAttribute("aria-labelledby", id); }
    if (o.matn) h += "<p>" + (o.xavfsizHTML ? o.matn : esc(o.matn)) + "</p>";
    if (o.html) h += '<div class="fui-ich">' + o.html + "</div>";
    if (o.kir) {
      h += '<input class="fui-kir" type="' + esc(o.kir.turi || "text") + '" ' +
        'value="' + esc(o.kir.qiymat || "") + '" placeholder="' + esc(o.kir.yornaq || "") + '" ' +
        (o.kir.inputmode ? 'inputmode="' + esc(o.kir.inputmode) + '" ' : "") +
        (o.kir.uzun ? 'maxlength="' + (+o.kir.uzun) + '" ' : "") +
        'aria-label="' + esc(o.kir.nom || o.sarlavha || "Qiymat") + '" autocomplete="off">' +
        '<p class="fui-xato" role="alert"></p>';
    }
    h += '<div class="fui-tug">';
    (o.tugmalar || []).forEach(function (t, i) {
      h += '<button type="button" data-i="' + i + '" class="' +
        (t.uslub === "xavf" ? "fui-xavf" : t.uslub === "ikki" ? "fui-ikki" : "fui-asos") + '">' +
        esc(t.nom) + "</button>";
    });
    h += "</div></div>";
    fon.innerHTML = h;
    document.body.appendChild(fon);

    var oyna = fon.firstChild, kir = fon.querySelector(".fui-kir");
    var xatoJoy = fon.querySelector(".fui-xato");

    function yop(natija) {
      if (ochiq !== o) return;
      fon.classList.remove("on");
      document.removeEventListener("keydown", tugma, true);
      var ket = function () {
        if (fon.parentNode) fon.parentNode.removeChild(fon);
        ochiq = null;
        try { if (oldingi && oldingi.focus) oldingi.focus(); } catch (e) {}
        o.hal(natija);
        if (navbat.length) { var k = navbat.shift(); koch(k); }
      };
      if (ANIM) setTimeout(ket, 200); else ket();
    }
    o.yop = yop;

    function tanla(i) {
      var t = (o.tugmalar || [])[i]; if (!t) return;
      if (t.tekshir) {
        var x = t.tekshir(kir ? kir.value : null);
        if (x) { if (xatoJoy) xatoJoy.textContent = x; if (kir) kir.focus(); return; }
      }
      if (typeof t.qiymat === "function") {
        var r = t.qiymat(kir ? kir.value : null, oyna);
        if (r === "qolsin") return;           /* oyna yopilmasin */
        yop(r);
        return;
      }
      yop(t.qiymat);
    }

    fon.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-i]") : null;
      if (b) { tanla(+b.getAttribute("data-i")); return; }
      if (e.target === fon && o.fonYopadi !== false) yop(o.bekor);
    });

    function tugma(e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); yop(o.bekor); return; }
      if (e.key === "Enter" && kir && document.activeElement === kir) {
        e.preventDefault(); tanla(0); return;
      }
      if (e.key !== "Tab") return;
      var f = fon.querySelectorAll("button,input,select,textarea,a[href]");
      if (!f.length) return;
      var bir = f[0], oxir = f[f.length - 1];
      if (e.shiftKey && document.activeElement === bir) { e.preventDefault(); oxir.focus(); }
      else if (!e.shiftKey && document.activeElement === oxir) { e.preventDefault(); bir.focus(); }
      else if (!fon.contains(document.activeElement)) { e.preventDefault(); bir.focus(); }
    }
    document.addEventListener("keydown", tugma, true);

    requestAnimationFrame(function () {
      fon.classList.add("on");
      try { (kir || fon.querySelector(".fui-asos,.fui-xavf") || oyna).focus(); } catch (e) {}
    });
    return o.vada;
  }

  function yarat(o) {
    var hal;
    o.vada = new Promise(function (r) { hal = r; });
    o.hal = hal;
    return koch(o);
  }

  /* ---------- taşqi yuza ---------- */
  var FUI = {
    tasdiq: function (c) {
      c = c || {};
      return yarat({
        sarlavha: c.sarlavha || "Tasdiqlaysizmi?",
        matn: c.matn, xavfsizHTML: c.xavfsizHTML,
        belgi: c.belgi || (c.xavf ? "dan" : "sav"),
        sinf: c.xavf ? "dan" : "sav",
        bekor: false,
        tugmalar: [
          { nom: c.ha || "Ha", uslub: c.xavf ? "xavf" : "asos", qiymat: true },
          { nom: c.yoq || "Bekor qiliş", uslub: "ikki", qiymat: false }
        ]
      });
    },
    ogoh: function (c) {
      c = c || {};
      return yarat({
        sarlavha: c.sarlavha || "Xabar",
        matn: c.matn, xavfsizHTML: c.xavfsizHTML,
        belgi: c.belgi || "info",
        sinf: c.belgi === "ok" ? "ok" : c.belgi === "dan" ? "dan" : "sav",
        bekor: true,
        tugmalar: [{ nom: c.tugma || "Tuşundim", uslub: "asos", qiymat: true }]
      });
    },
    sora: function (c) {
      c = c || {};
      return yarat({
        sarlavha: c.sarlavha || "Qiymat kiriting",
        matn: c.matn, belgi: c.belgi || "yoz", sinf: "sav",
        bekor: null,
        kir: { qiymat: c.qiymat, yornaq: c.yornaq, turi: c.turi,
               inputmode: c.inputmode, uzun: c.uzun, nom: c.nom },
        tugmalar: [
          { nom: c.ha || "Saqlaş", uslub: "asos", tekshir: c.tekshir,
            qiymat: function (v) { return v; } },
          { nom: c.yoq || "Bekor qiliş", uslub: "ikki", qiymat: null }
        ]
      });
    },
    varaq: function (c) {
      c = c || {};
      return yarat({
        sarlavha: c.sarlavha, matn: c.matn, html: c.html, belgi: c.belgi,
        sinf: c.sinf, bekor: c.bekor === undefined ? null : c.bekor,
        tugmalar: c.tugmalar || [{ nom: "Yopiş", uslub: "ikki", qiymat: null }]
      });
    },
    yopiq: function () { return !ochiq; },
    yop: function () { if (ochiq && ochiq.yop) ochiq.yop(ochiq.bekor); },

    /* qisqa xabar — hech narsani to'xtatmaydi */
    xabar: function (matn, turi, vaqt) {
      uslub();
      var joy = document.querySelector(".fui-xlar");
      if (!joy) {
        joy = document.createElement("div");
        joy.className = "fui-xlar";
        joy.setAttribute("role", "status");
        joy.setAttribute("aria-live", "polite");
        document.body.appendChild(joy);
      }
      turi = turi || "info";
      var x = document.createElement("div");
      x.className = "fui-x " + turi;
      x.innerHTML = (IK[turi] || IK.info) + "<span>" + esc(matn) + "</span>";
      joy.appendChild(x);
      while (joy.children.length > 3) joy.removeChild(joy.firstChild);
      requestAnimationFrame(function () { x.classList.add("on"); });
      var t = setTimeout(ket, vaqt || (turi === "xato" ? 5200 : 3200));
      function ket() {
        clearTimeout(t);
        x.classList.remove("on");
        setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, ANIM ? 240 : 0);
      }
      x.addEventListener("click", ket);
      return ket;
    }
  };

  W.FUI = FUI;
})(window);
