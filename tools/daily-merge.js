// parça parça üretilen günlük vaka dosyalarını sırayla birleştirir
// Kullanım: node tools/daily-merge.js parca1.js parca2.js ...  ->  daily.js
const fs=require('fs'),path=require('path');
const parts=process.argv.slice(2).map(f=>{const w={};new Function('window',fs.readFileSync(f,'utf8'))(w);return w.KN_DAILY});
const out={start:parts[0].start,cases:parts.flatMap(p=>p.cases)};
fs.writeFileSync(path.join(__dirname,'..','daily.js'),'// Otomatik üretildi: node tools/daily.js + tools/daily-merge.js\nwindow.KN_DAILY = '+JSON.stringify(out)+';\n');
console.log(out.start,out.cases.length,'gün');
