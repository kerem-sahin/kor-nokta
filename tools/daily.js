// günün vakası üreticisi: haftanın gününe göre zorluk (pazartesi kolay, pazar zor)
// Kullanım: node tools/daily.js <başlangıç YYYY-AA-GG> <gün sayısı> [tohum] [çıktı]  ->  daily.js
// Parça parça üretip birleştirmek için: tools/daily-merge.js
// Cevaplar (polis yerleri, katil) dosyaya yazılmaz: oyun açılınca KN.solve bulur.
const fs=require('fs'),path=require('path');
const {tryCase,fits,mulberry32}=require('./generate.js');
// getDay(): 0 pazar ... 6 cumartesi
const WEEK={
  1:{N:6,k:2,S:6, want:{tMax:0,stepsMin:4}},
  2:{N:6,k:2,S:7, want:{tMax:0,stepsMin:5}},
  3:{N:7,k:3,S:8, want:{tMax:0,stepsMin:6}},
  4:{N:7,k:3,S:9, want:{tMax:1,stepsMin:7}},
  5:{N:8,k:3,S:11,want:{tMin:1,tMax:1,stepsMin:8}, inner:true},
  6:{N:8,k:4,S:12,want:{tMin:1,tMax:2,stepsMin:8}, inner:true},
  0:{N:8,k:4,S:13,want:{tMin:2,tMax:3,stepsMin:10}, inner:true}, // pazar: tahta büyümez, daha çok deneme ister (2026-12-03 kararı)
};
module.exports={WEEK};
if(require.main===module){
  const [start,daysArg,seedArg,outArg]=process.argv.slice(2);
  const days=+daysArg||7,R=mulberry32(+seedArg||20261203);
  const d0=new Date(start+'T12:00:00');
  const out=[];
  for(let d=0;d<days;d++){
    const day=new Date(d0.getTime()+d*864e5),spec=WEEK[day.getDay()],t0=Date.now();
    let r=null;while(!r){const x=tryCase(R,spec);if(x&&fits(x.g,spec.want))r=x}
    out.push({N:r.c.N,k:r.c.k,S:r.c.S,V:r.c.V,steps:r.g.steps,trials:r.g.trials});
    console.log(day.toISOString().slice(0,10),'gün',day.getDay(),`${r.c.N}x${r.c.N}`,'adım',r.g.steps,'varsayım',r.g.trials,((Date.now()-t0)/1000).toFixed(1)+'s');
  }
  fs.writeFileSync(outArg||path.join(__dirname,'..','daily.js'),'// Otomatik üretildi: node tools/daily.js\nwindow.KN_DAILY = '+JSON.stringify({start,cases:out})+';\n');
}
