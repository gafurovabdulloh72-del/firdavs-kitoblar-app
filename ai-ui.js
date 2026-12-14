const {chromium}=require("playwright");
const B="http://localhost:8095";
const P=async(y,t,tok)=>{const h={"content-type":"application/json"};if(tok)h.authorization="Bearer "+tok;
 return (await fetch(B+y,{method:"POST",headers:h,body:JSON.stringify(t)})).json()};
let ok=0,fail=0;const kam=[];
const t=(n,s,i)=>{if(s){ok++;console.log("ok   - "+n)}else{fail++;kam.push(n);console.log("FAIL - "+n+(i?" :: "+JSON.stringify(i).slice(0,280):""))}};
const SHOT="/tmp/claude-0/s/478873486492/scratchpad/shots/";
const sessiya=(pg,em,tok)=>pg.addInitScript(d=>{localStorage.setItem("firdavs:sessiya",JSON.stringify(d))},
  {email:em,token:tok,exp:Date.now()+30*864e5,srv:true});
(async()=>{
 let a=await P("/api/hisob",{amal:"kirish",email:"admin@firdavs.uz",parol:"Ustoz2026x"});
 if(!a.ok) a=await P("/api/hisob",{amal:"royxat",ism:"Ustoz",email:"admin@firdavs.uz",parol:"Ustoz2026x"});
 const adm=a.token;
 const emB="aibepul"+Date.now()+"@test.uz", emX="aixarid"+Date.now()+"@test.uz";
 const uB=await P("/api/hisob",{amal:"royxat",ism:"Bepul Aka",email:emB,parol:"Dars2026x"});
 const uX=await P("/api/hisob",{amal:"royxat",ism:"Xaridor Aka",email:emX,parol:"Dars2026x"});
 await P("/api/tolov",{amal:"bergin",email:emX,mahsulot:"video-1"},adm);
 const br=await chromium.launch();

 /* --- 1. MEHMON --- */
 let pg=await br.newPage({viewport:{width:390,height:844}});
 const x1=[];pg.on("pageerror",e=>x1.push(e.message.slice(0,80)));
 await pg.goto(B+"/#ai");await pg.waitForTimeout(2000);
 let v=await pg.evaluate(()=>({matn:document.body.innerText,yoz:!!document.getElementById("aiq")}));
 t("mehmon: suhbat maydoni YO'Q", !v.yoz, v.yoz);
 t("mehmon: «hisobga kiring» deyiladi", /hisobga kiring/i.test(v.matn), v.matn.slice(0,200));
 await pg.screenshot({path:SHOT+"ai-1-mehmon.png"});await pg.close();

 /* --- 2. KIRGAN, LEKIN SOTIB OLMAGAN --- */
 pg=await br.newPage({viewport:{width:390,height:844}});
 const x2=[];pg.on("pageerror",e=>x2.push(e.message.slice(0,80)));
 await sessiya(pg,emB,uB.token);
 await pg.goto(B+"/#ai");await pg.waitForTimeout(2200);
 v=await pg.evaluate(()=>({matn:document.body.innerText,yoz:!!document.getElementById("aiq"),
   havola:!!document.querySelector('a[href="#tarif"]')}));
 t("sotib olmagan: suhbat maydoni YO'Q", !v.yoz, v.yoz);
 t("sotib olmagan: nega yopiqligi tushuntirilgan", /video darslik olgan/i.test(v.matn), v.matn.slice(0,260));
 t("sotib olmagan: tarifga havola bor", v.havola);
 await pg.screenshot({path:SHOT+"ai-2-tarif.png"});await pg.close();

 /* --- 3. XARIDOR: to'liq suhbat --- */
 pg=await br.newPage({viewport:{width:390,height:844}});
 const x3=[];pg.on("pageerror",e=>x3.push(e.message.slice(0,80)));
 await sessiya(pg,emX,uX.token);
 await pg.goto(B+"/#ai");await pg.waitForTimeout(2400);
 v=await pg.evaluate(()=>({yoz:!!document.getElementById("aiq"),
   tugma:!!document.querySelector("[data-aiyub]"),
   tavsiya:[...document.querySelectorAll("[data-aisav]")].length,
   qold:(document.getElementById("aiqold")||{}).textContent,
   matn:document.body.innerText}));
 t("xaridor: suhbat maydoni bor", v.yoz&&v.tugma, v);
 t("xaridor: tayyor savol tugmalari bor ("+v.tavsiya+" ta)", v.tavsiya>=3, v.tavsiya);
 t("qolgan savollar soni ko'rsatiladi", /\d/.test(v.qold||""), v.qold);
 t("ogohlantirish bor: «AI xato qilişi mumkin»", /xato qilişi mumkin/i.test(v.matn));
 t("suhbat serverda qolmasligi aytilgan", /serverda qolmaydi/i.test(v.matn));
 await pg.screenshot({path:SHOT+"ai-3-bosh.png",fullPage:true});

 /* savol yuboramiz */
 await pg.fill("#aiq","Tanvin nima?");
 await pg.click("[data-aiyub]",{force:true});
 await pg.waitForTimeout(2600);
 v=await pg.evaluate(()=>{const c=document.getElementById("aichat");
   return {n:c.querySelectorAll("[class*=pufak],.men,.ai").length, matn:c.innerText}});
 t("savol ekranda ko'rindi", /Tanvin nima/.test(v.matn), v.matn.slice(0,200));
 t("AI javobi ekranda ko'rindi", /Soxta javob|soxta AI javobi/i.test(v.matn), v.matn.slice(0,300));
 t("yozuv maydoni tozalandi", (await pg.inputValue("#aiq"))==="", await pg.inputValue("#aiq"));
 await pg.screenshot({path:SHOT+"ai-4-javob.png",fullPage:true});

 /* bo'sh savol yuborilmasin */
 const oldin=await pg.evaluate(()=>document.getElementById("aichat").innerText.length);
 await pg.fill("#aiq","   ");
 await pg.click("[data-aiyub]",{force:true});await pg.waitForTimeout(1200);
 const keyin=await pg.evaluate(()=>document.getElementById("aichat").innerText.length);
 t("bo'sh savol yuborilmaydi", oldin===keyin, {oldin,keyin});

 /* tayyor savol tugmasi */
 await pg.evaluate(()=>{location.hash="#bosh"});await pg.waitForTimeout(300);
 await pg.evaluate(()=>{location.hash="#ai"});await pg.waitForTimeout(1400);
 t("suhbat saqlanib qoldi (qurilmada)", /Tanvin/.test(await pg.evaluate(()=>document.body.innerText)));
 const toz=await pg.$("[data-aitoz]");
 t("«Suhbatni tozalaş» tugmasi paydo bo'ldi", !!toz);
 if(toz){await toz.click({force:true});await pg.waitForTimeout(900);
  const d=await pg.$("[class*=fui] button:has-text('Tozala')");
  if(d){await d.click({force:true});await pg.waitForTimeout(1200)}
  t("suhbat tozalandi", !/Tanvin/.test(await pg.evaluate(()=>document.body.innerText)),
    (await pg.evaluate(()=>document.body.innerText)).slice(0,160));}

 t("JS xatosi yo'q (mehmon)", x1.length===0, x1);
 t("JS xatosi yo'q (bepul)", x2.length===0, x2);
 t("JS xatosi yo'q (xaridor)", x3.length===0, x3);
 console.log("\n"+ok+" ok, "+fail+" fail");
 if(kam.length)console.log("KAMCHILIK:\n - "+kam.join("\n - "));
 await br.close();process.exit(0);
})().catch(e=>{console.error("PORTLADI:",e);process.exit(1)});
