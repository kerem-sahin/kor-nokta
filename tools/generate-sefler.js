// kör nokta: "şefler" vakaları (bütün polisler şef, 8 yöne bakar). Web'de tadım grubu.
// Ölçü (deney raporu): polis başına 4–5 şüpheli; 6×6'dan 8×8'e 6 basamak.
// Kullanım: node tools/generate-sefler.js [tohum]  ->  sefler.js
const fs=require('fs'),path=require('path');
const {tryCase,fits,mulberry32}=require('./generate.js');
const SPECS=[
  {title:'şef geldi',     N:6,k:1,S:5, want:{tMax:0,stepsMin:3}},
  {title:'çapraz bakış',  N:6,k:2,S:9, want:{tMax:0,stepsMin:5}},
  {title:'merkez',        N:7,k:2,S:10,want:{tMax:0,stepsMin:6}, inner:true},
  {title:'telsiz odası',  N:7,k:2,S:10,want:{tMax:1,sayimMin:1,stepsMin:6}, inner:true},
  {title:'üç rütbe',      N:7,k:3,S:14,want:{tMax:1,stepsMin:7}, inner:true},
  {title:'emniyet',       N:8,k:3,S:15,want:{tMax:1,stepsMin:8}, inner:true},
  {title:'gece amiri',    N:8,k:3,S:15,want:{tMin:1,tMax:2,stepsMin:8}, inner:true},
  {title:'operasyon',N:8,k:4,S:19,want:{tMin:1,tMax:3,stepsMin:9}, inner:true},
];
const seed=+(process.argv[2]||20261206),R=mulberry32(seed),FIRST=45;
const out=[];
SPECS.forEach((spec,i)=>{
  let best=null;const t0=Date.now();
  while(Date.now()-t0<120000){
    const r=tryCase(R,{...spec,chief:1});if(!r||!fits(r.g,spec.want))continue;
    const score=r.g.steps+r.g.sayim*2+r.g.trials;
    if(!best||score>best.score)best={...r,score};
    if(Date.now()-t0>25000&&best)break;
  }
  if(!best){console.log(`${spec.title}: üretilemedi`);return}
  const c=best.c,g=best.g;
  console.log(`${spec.title}: ${c.N}x${c.N} şef=${c.k} şüpheli=${c.S.length} | adım=${g.steps} sayım=${g.sayim} varsayım=${g.trials} | ${((Date.now()-t0)/1000).toFixed(0)} sn`);
  out.push({no:FIRST+out.length,title:spec.title,N:c.N,k:c.k,S:c.S,V:c.V,chief:1,steps:g.steps,trials:g.trials});
});
fs.writeFileSync(path.join(__dirname,'..','sefler.js'),'// Şefli vakalar (bütün polisler 8 yöne bakar). Otomatik üretildi: node tools/generate-sefler.js\nwindow.KN_SEF = '+JSON.stringify(out)+';\n');
console.log('yazıldı:',out.length);
