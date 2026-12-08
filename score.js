(function(root){
  'use strict';
  const num=v=>Number.isFinite(v)&&v>0?v:0;
  // puan = max(20*lvl, 100*lvl - 15*err - 20*hints - 40*ph + max(0, 50 - floor(time/6))), lvl 1..3
  // ph: polis ipucu sayısı (vaka başına en fazla 2); verilmezse 0, eski kayıtlar aynı kalır
  function knScore(o){
    o=o&&typeof o==='object'?o:{};
    const lvl=Math.min(3,Math.max(1,Math.trunc(num(o.lvl)))),err=num(o.err),hints=num(o.hints),ph=num(o.ph),time=num(o.time);
    return Math.round(Math.max(20*lvl,100*lvl-15*err-20*hints-40*ph+Math.max(0,50-Math.floor(time/6))));
  }
  if(typeof module==='object'&&module.exports)module.exports={knScore};
  else root.KN_SCORE=knScore;
})(typeof window!=='undefined'?window:this);
