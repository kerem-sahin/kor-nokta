// kör nokta: "duvarlar" vakaları (duvar görüşü keser, duvara polis konamaz). Web'de tadım grubu.
// Ölçü (deney): tahtanın ~%10'u duvar; polis başına 2,5–3 şüpheli. Duvarsız hâlinde tek çözümü olmayan vakalar seçilir,
// yani duvar çözüm için gerçekten gerekir.
// Kullanım: node tools/generate-duvar.js [tohum] [yalnız şu sıralar, örn. 2]  ->  duvarlar.js
const fs=require('fs'),path=require('path');
const {tryCase,fits,exact,mulberry32}=require('./generate.js');
const SPECS=[
  {title:'çıkmaz sokak',  N:6,k:2,S:5, W:3, want:{tMax:0,stepsMin:4}},
  {title:'duvar dibi',    N:7,k:3,S:8, W:5, want:{tMax:0,stepsMin:8,sayimMin:3}}, // ısınma tek vaka: 54 düşündürsün
  {title:'arka avlu',     N:7,k:3,S:8, W:5, want:{tMax:0,stepsMin:6}, inner:true},
  {title:'dar geçit',     N:7,k:3,S:8, W:5, want:{tMax:1,sayimMin:1,stepsMin:6}, inner:true},
  {title:'eski han',      N:7,k:4,S:10,W:5, want:{tMax:1,stepsMin:7}, inner:true},
  {title:'labirent',      N:8,k:4,S:11,W:6, want:{tMax:1,stepsMin:8}, inner:true},
  {title:'kapalı çarşı',  N:8,k:4,S:11,W:6, want:{tMin:1,tMax:2,stepsMin:8}, inner:true},
  {title:'surlar',        N:8,k:5,S:13,W:6, want:{tMin:1,tMax:3,stepsMin:9}, inner:true},
];
const seed=+(process.argv[2]||20261207),R=mulberry32(seed),FIRST=53;
const only=process.argv[3]?process.argv[3].split(',').map(Number):null;
const prev=(()=>{try{const w={};new Function('window',fs.readFileSync(path.join(__dirname,'..','duvarlar.js'),'utf8'))(w);return w.KN_DUV||[]}catch(e){return[]}})();
const out=[];
SPECS.forEach((spec,i)=>{
  if(only&&!only.includes(i+1)&&prev[i]){out.push(prev[i]);return}
  let best=null;const t0=Date.now();
  while(Date.now()-t0<150000){
    const r=tryCase(R,spec);if(!r||!fits(r.g,spec.want))continue;
    const {N,k,S,V}=r.c;if(exact({N,k,S,V}).length===1)continue; // duvarsız da tek çözümse duvar süs olur
    const score=r.g.steps+r.g.sayim*2+r.g.trials;
    if(!best||score>best.score)best={...r,score};
    if(Date.now()-t0>30000&&best)break;
  }
  if(!best){console.log(`${spec.title}: üretilemedi`);return}
  const c=best.c,g=best.g;
  console.log(`${spec.title}: ${c.N}x${c.N} polis=${c.k} şüpheli=${c.S.length} duvar=${c.W.length} | adım=${g.steps} sayım=${g.sayim} varsayım=${g.trials} | ${((Date.now()-t0)/1000).toFixed(0)} sn`);
  out.push({no:FIRST+out.length,title:spec.title,N:c.N,k:c.k,S:c.S,V:c.V,W:c.W,steps:g.steps,trials:g.trials});
});
fs.writeFileSync(path.join(__dirname,'..','duvarlar.js'),'// Duvarlı vakalar (duvar görüşü keser). Otomatik üretildi: node tools/generate-duvar.js\nwindow.KN_DUV = '+JSON.stringify(out)+';\n');
console.log('yazıldı:',out.length);
