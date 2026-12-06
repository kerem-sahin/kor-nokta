// kör nokta vaka üreticisi (gizli polis kuralları; kurallar solver.js başında)
// Her vaka: kurbanın yanında en az iki şüpheli, gerçek kurala göre tek çözüm (polis yerleri + katil),
// solver.js çözücüsü tahminsiz bitirebiliyor. Zorluk: varsayım (deneme) ve sayım adımı sayısı.
// Kullanım: node tools/generate.js [tohum]  ->  cases.js (+ index.html'deki sürüm etiketi)
const fs = require('fs');
const path = require('path');
const KN = require('../solver.js');
const cheb = KN.cheb;

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const D4=KN.D4,D8=KN.D8;

// hızlı sayım (polisler görüşü kesmez varsayımı): her aday katil için k polisle örtme
function quickCount(c){
  const {N,S,V,k}=c,DIR=c.chief?D8:D4;let total=0,found=null;
  const occ=new Set([...S,V,...(c.W||[])].map(p=>p[0]*N+p[1]));
  const line=p=>{const o=[];for(const[dr,dc]of DIR){let r=p[0]+dr,q=p[1]+dc;while(r>=0&&q>=0&&r<N&&q<N&&!occ.has(r*N+q)){o.push(r*N+q);r+=dr;q+=dc}}return o};
  const vl=new Set(line(V));
  for(let K=0;K<S.length;K++){
    if(cheb(S[K],V)!==1)continue;
    const forb=new Set([...vl,...line(S[K])]);
    const cells=[];for(let i=0;i<N*N;i++)if(!occ.has(i)&&!forb.has(i))cells.push(i);
    const ix=new Map(cells.map((x,i)=>[x,i]));
    const sets=[];let bad=false;
    S.forEach((s,i)=>{if(i===K)return;const l=line(s).filter(x=>ix.has(x)).map(x=>ix.get(x));if(!l.length)bad=true;sets.push(l)});
    if(bad)continue;
    // geri izleme: ilk örtülmemiş kümeden seç
    const chosen=[],seenSol=new Set();
    const rec=()=>{if(total>1)return;
      const un=sets.find(st=>!st.some(a=>chosen.includes(a)));
      if(!un){ if(chosen.length===k){const key=K+':'+chosen.slice().sort((x,y)=>x-y).join(',');if(!seenSol.has(key)){seenSol.add(key);total++;found={K,police:chosen.map(a=>cells[a])}}} else if(chosen.length<k) total+=2; return }
      if(chosen.length>=k)return;
      for(const a of un){if(chosen.includes(a))continue;chosen.push(a);rec();chosen.pop()}};
    rec();
    if(total>1)return{total};
  }
  // geri izleme aynı kümeyi farklı sırayla sayabilir: tekilleştirme kesin kontrolde
  return{total,found};
}

// kesin kontrol: polisler de görüşü keser. Tüm k'lı kombinasyonlar.
function exact(c){const {N,S,V,k}=c;const occ0=new Set([...S,V,...(c.W||[])].map(p=>p[0]*N+p[1]));
  const empty=[];for(let i=0;i<N*N;i++)if(!occ0.has(i))empty.push(i);
  const sols=[];
  const sees=(occ,from,t)=>{const r0=Math.floor(from/N),c0=from%N,[r1,c1]=t;
    const diag=Math.abs(r0-r1)===Math.abs(c0-c1);if(r0!==r1&&c0!==c1&&!(c.chief&&diag))return false;
    const dr=Math.sign(r1-r0),dc=Math.sign(c1-c0);let r=r0+dr,q=c0+dc;while(r!==r1||q!==c1){if(occ.has(r*N+q))return false;r+=dr;q+=dc}return true};
  const rec=(st,chs)=>{if(sols.length>1)return;if(chs.length===k){const occ=new Set([...occ0,...chs]);
      if(chs.some(q=>sees(occ,q,V)))return;
      const uns=S.map((p,i)=>i).filter(i=>!chs.some(q=>sees(occ,q,S[i])));
      if(uns.length!==1||cheb(S[uns[0]],V)!==1)return;sols.push({chs:chs.slice(),K:uns[0]});return}
    for(let i=st;i<=empty.length-(k-chs.length);i++){chs.push(empty[i]);rec(i+1,chs);chs.pop()}};
  rec(0,[]);return sols}

function tryCase(R,spec){
  const {N,k,S:ns}=spec;
  const cells=[];for(let r=0;r<N;r++)for(let q=0;q<N;q++)cells.push([r,q]);
  for(let i=cells.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]]}
  const V=cells[0],S=cells.slice(1,1+ns),W=cells.slice(1+ns,1+ns+(spec.W||0));
  // kurban kenarda olmasın (köşe/kenar kolaylaştırıyor), yanında en az 2 şüpheli olsun
  if(spec.inner&&(V[0]===0||V[1]===0||V[0]===N-1||V[1]===N-1))return null;
  const adj=S.filter(s=>cheb(s,V)===1).length;
  if(adj<(spec.adj||2))return null;
  const c={N,k,S,V};if(spec.chief)c.chief=1;if(W.length)c.W=W;
  const q=quickCount(c);if(q.total!==1)return null;
  const ex=exact(c);if(ex.length!==1)return null;
  c.police=ex[0].chs.map(x=>[Math.floor(x/N),x%N]);c.killer=ex[0].K;
  const g=KN.grade(c);if(!g.ok)return null;
  return{c,g};
}

const SPECS=[
  // giriş: kuralları öğreten küçük vakalar
  {title:'ilk nöbet',     N:5,k:1,S:3, want:{tMax:0,stepsMin:2}, intro:1},
  {title:'kör köşe',      N:5,k:1,S:4, want:{tMax:0,stepsMin:3}, intro:2},
  {title:'iki devriye',   N:6,k:2,S:5, want:{tMax:0,stepsMin:4}, intro:3},
  // asıl vakalar
  {title:'ara sokak',     N:6,k:2,S:6, want:{tMax:0,stepsMin:4}},
  {title:'gece otobüsü',  N:6,k:2,S:7, want:{tMax:0,sayimMin:1}},
  {title:'kalabalık',     N:7,k:3,S:8, want:{tMax:0,stepsMin:6}},
  {title:'pazar yeri',    N:7,k:3,S:9, want:{tMax:0,sayimMin:1,stepsMin:6}, inner:true},
  {title:'arka bahçe',    N:7,k:3,S:9, want:{tMin:1,tMax:1}},
  {title:'liman',         N:7,k:3,S:10,want:{tMax:1,sayimMin:1,stepsMin:7}, inner:true},
  {title:'çarşı içi',     N:8,k:3,S:11,want:{tMax:1,stepsMin:7}, inner:true},
  {title:'kör nokta',     N:8,k:4,S:12,want:{tMin:1,tMax:2,stepsMin:8}, inner:true},
  {title:'son tren',      N:8,k:4,S:13,want:{tMin:1,tMax:2,sayimMin:1,stepsMin:9}, inner:true},
  {title:'sis',           N:8,k:4,S:13,want:{tMin:2,tMax:3,stepsMin:9}, inner:true},
  {title:'büyük çarşı',   N:9,k:4,S:15,want:{tMin:1,tMax:3,stepsMin:10}, inner:true},
  {title:'son sefer',     N:9,k:4,S:16,want:{tMin:2,tMax:5,stepsMin:12}, inner:true},
];
const fits=(g,w)=>g.trials<=(w.tMax??99)&&g.trials>=(w.tMin??0)&&g.steps>=(w.stepsMin??0)&&g.sayim>=(w.sayimMin??0);

if(require.main===module){
  const seed=+(process.argv[2]||20261201);
  const only=process.argv[3]?process.argv[3].split(',').map(Number):null;
  const R=mulberry32(seed);
  const prev=(()=>{try{const w={};new Function('window',fs.readFileSync(path.join(__dirname,'..','cases.js'),'utf8'))(w);return w.KN_CASES||[]}catch(e){return[]}})();
  const out=SPECS.map((spec,i)=>{
    if(only&&!only.includes(i+1)&&prev[i])return prev[i];
    let best=null;const t0=Date.now();
    while(Date.now()-t0<(spec.N>=9?240000:90000)){
      const r=tryCase(R,spec);if(!r||!fits(r.g,spec.want))continue;
      const score=r.g.steps+r.g.sayim*2+r.g.trials;
      if(!best||score>best.score)best={...r,score};
      if(Date.now()-t0>(spec.N>=9?60000:20000)&&best)break;
    }
    if(!best){console.log(`#${i+1} ${spec.title}: üretilemedi, atlandı`);return null}
    const c=best.c,g=best.g;
    console.log(`#${i+1} ${spec.title}: ${c.N}x${c.N} polis=${c.k} şüpheli=${c.S.length} | adım=${g.steps} sayım=${g.sayim} varsayım=${g.trials}`);
    // cevap (polis yerleri, katil) dosyaya yazılmaz: oyun açılınca KN.solve bulur
    return{no:i+1,title:spec.title,N:c.N,k:c.k,S:c.S,V:c.V,intro:spec.intro||0,steps:g.steps,trials:g.trials};
  }).filter(Boolean).map((c,i)=>({...c,no:i+1}));
  const txt='// Otomatik üretildi: node tools/generate.js\nwindow.KN_CASES = '+JSON.stringify(out)+';\n';
  fs.writeFileSync(path.join(__dirname,'..','cases.js'),txt);
  const v=require('crypto').createHash('sha1').update(txt).digest('hex').slice(0,8);
  const ip=path.join(__dirname,'..','index.html');
  try{fs.writeFileSync(ip,fs.readFileSync(ip,'utf8').replace(/cases\.js\?v=[0-9a-z]+/,'cases.js?v='+v))}catch(e){}
}
module.exports={exact,quickCount,tryCase,fits,mulberry32};
