// günlük dosyada yalnız seçilen haftanın gününe ait GELECEK günleri yeniden üretir; geçmiş günlere dokunmaz.
// Kullanım: node tools/daily-replace.js <haftanın günü 0-6> <parça no> <parça sayısı> <tohum>  ->  stdout'a JSON {indeks: vaka}
const fs=require('fs'),path=require('path');
const {tryCase,fits,mulberry32}=require('./generate.js');
const {WEEK}=require('./daily.js');
const [wd,part,parts,seed]=process.argv.slice(2).map(Number);
const w={};new Function('window',fs.readFileSync(path.join(__dirname,'..','daily.js'),'utf8'))(w);
const D=w.KN_DAILY,d0=new Date(D.start+'T12:00:00'),today=new Date();today.setHours(0,0,0,0);
const idx=D.cases.map((c,i)=>i).filter(i=>{const d=new Date(d0.getTime()+i*864e5);return d.getDay()===wd&&d>today}).filter((i,j)=>j%parts===part);
const R=mulberry32(seed+part*7919),spec=WEEK[wd],out={};
for(const i of idx){let r=null;const t0=Date.now();while(!r){const x=tryCase(R,spec);if(x&&fits(x.g,spec.want))r=x}
  out[i]={N:r.c.N,k:r.c.k,S:r.c.S,V:r.c.V,steps:r.g.steps,trials:r.g.trials};
  process.stderr.write(`gün ${i}: ${r.c.N}x${r.c.N} varsayım ${r.g.trials} ${((Date.now()-t0)/1000).toFixed(0)}s\n`)}
process.stdout.write(JSON.stringify(out));
