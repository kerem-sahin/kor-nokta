// JS çözücünün (solver.js) referans çıktısını yazar: iOS'taki Swift motoru (Engine.swift) bununla birebir karşılaştırılır.
// Kullanım: node tools/export-fixtures.js [çıktı dosyası]
//   varsayılan: ../kor-nokta-ios/KorNoktaEngine/Tests/KorNoktaEngineTests/fixtures.json
// Kapsam: 14 vaka + bütün günler + şef/duvar vakaları (web'deki 16 ve iOS tam sürümündeki devamları)
// için solve ve grade; birkaç ara durumda hint, check ve sightOf.
// Rastgele durumlar sabit tohumla üretilir: betik her çalıştığında aynı dosyayı yazar.
const fs = require('fs'), path = require('path');
const KN = require('../solver.js');
const { cases, daily, load } = require('./export-json.js');
const ROOT = path.join(__dirname, '..');

const copy = o => JSON.parse(JSON.stringify(o));
function mulberry32(a) {
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const pickN = (R, arr, n) => { const a = arr.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(R() * a.length), 1)[0]); return out; };

// çözüm adımını karşılaştırılabilir biçime getir (nesne anahtarları -> sıralı [anahtar, değer] çiftleri)
const pairs = o => Object.keys(o).map(Number).sort((x, y) => x - y).map(a => [a, o[a]]);
function normStep(s) {
  const o = { kind: s.kind };
  if (s.silent) o.silent = true;
  if (s.st) o.st = pairs(s.st);
  if (s.kz) o.kz = pairs(s.kz);
  for (const f of ['sus', 'cells', 'focusSus', 'short', 'long']) if (s[f] !== undefined) o[f] = s[f];
  return o;
}
// oyuncu durumu: diziler (sıra korunur), hint'e Set olarak verilir
const toPS = p => ({ police: new Set(p.police), cross: new Set(p.cross), innocent: p.innocent ? new Set(p.innocent) : undefined, pick: p.pick });
const runHint = (input, p) => JSON.parse(JSON.stringify(KN.hint(copy(input), toPS(p))));

function entry(input, seed) {
  const R = mulberry32(seed);
  const solved = KN.solve(copy(input));
  const N = input.N, key = (r, q) => r * N + q;
  const sol = solved.police.map(p => key(p[0], p[1]));
  const g = KN.grade(copy(solved));
  const occupied = new Set(input.S.map(s => key(s[0], s[1])).concat([key(input.V[0], input.V[1])], (input.W || []).map(w => key(w[0], w[1]))));
  const empty = []; for (let i = 0; i < N * N; i++) if (!occupied.has(i)) empty.push(i);
  const sIdx = input.S.map((s, i) => i);

  const hints = [];
  // 1) ipucu zinciri: boş tahtadan başla, ipucunun söylediğini uygula, "bitti"ye kadar
  let p = { police: [], cross: [], innocent: [], pick: null };
  for (let g2 = 0; g2 < 80; g2++) {
    const h = runHint(input, p);
    hints.push({ ps: copy(p), out: h });
    if (h.kind === 'bitti' || h.wrong) break;
    for (const k of h.police || []) if (!p.police.includes(k)) p.police.push(k);
    for (const k of h.empty || []) if (!p.cross.includes(k)) p.cross.push(k);
    for (const i of h.innocent || []) if (!p.innocent.includes(i)) p.innocent.push(i);
    if (h.killer !== undefined) p.pick = h.killer;
  }
  // 2) hedefli durumlar: yanlış katil, masum işaretli katil, polis yerine ×, tam çözüm
  const nonKiller = sIdx.filter(i => i !== solved.killer);
  const half = sol.slice(0, Math.ceil(sol.length / 2));
  const targeted = [
    { police: half, cross: [], innocent: [], pick: nonKiller[Math.floor(R() * nonKiller.length)] },
    { police: half, cross: [], innocent: [solved.killer], pick: null },
    { police: [], cross: [sol[sol.length - 1]], innocent: [], pick: null },
    { police: sol.slice(), cross: [], innocent: [], pick: solved.killer },
    { police: sol.slice(), cross: [], pick: null },
  ];
  // 3) rastgele durumlar
  for (let t = 0; t < 4; t++) {
    const pol = pickN(R, empty, Math.floor(R() * (input.k + 2)));
    const rest = empty.filter(k => !pol.includes(k));
    targeted.push({
      police: pol,
      cross: pickN(R, rest, Math.floor(R() * 4)),
      innocent: pickN(R, sIdx, Math.floor(R() * 3)),
      pick: R() < 0.3 ? null : sIdx[Math.floor(R() * sIdx.length)],
    });
  }
  for (const q of targeted) hints.push({ ps: q, out: runHint(input, q) });

  // check + sightOf: doğru çözüm, eksik/fazla polis, yanlış katil, katil seçilmemiş, rastgele yerleşimler
  const checkIn = [
    { police: sol, pick: solved.killer },
    { police: sol, pick: null },
    { police: sol.slice(0, -1), pick: solved.killer },
    { police: sol, pick: nonKiller[0] },
    { police: sol, pick: nonKiller[nonKiller.length - 1] },
  ];
  for (let t = 0; t < 4; t++) checkIn.push({ police: pickN(R, empty, input.k), pick: R() < 0.2 ? null : sIdx[Math.floor(R() * sIdx.length)] });
  const checks = checkIn.map(q => ({
    police: q.police, pick: q.pick,
    out: copy(KN.check(copy(input), q.police, q.pick == null ? null : q.pick)),
    sight: copy(KN.sightOf(copy(input), q.police)),
  }));

  return {
    input,
    solve: { police: solved.police, killer: solved.killer },
    grade: { ok: g.ok, steps: g.steps, trials: g.trials, sayim: g.sayim, cnt: g.cnt, log: g.log.map(normStep) },
    hints, checks,
  };
}

// şef ve duvar kuralları: web'deki vakalar ve iOS paketindeki devamları (dosya yoksa yalnız web'dekiler)
const iosPacks = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'kor-nokta-ios', 'KorNokta', 'Content', 'packs.json'), 'utf8')); } catch (e) { return []; } })();
const rules = [...load('sefler.js', 'KN_SEF'), ...load('duvarlar.js', 'KN_DUV'),
  ...iosPacks.flatMap(p => p.cases).filter(c => c.chief || c.W)];
const out = {
  note: 'Otomatik üretildi: node tools/export-fixtures.js (kör nokta web reposu). Elle değiştirme.',
  cases: cases.map((c, i) => entry(c, 1000 + i)),
  daily: daily.cases.map((c, i) => entry(c, 5000 + i)),
  rules: rules.map((c, i) => entry(c, 9000 + i)),
};
const file = path.resolve(process.argv[2] || path.join(ROOT, '..', 'kor-nokta-ios', 'KorNoktaEngine', 'Tests', 'KorNoktaEngineTests', 'fixtures.json'));
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(out) + '\n');
const all = [...out.cases, ...out.daily, ...out.rules];
const nh = all.reduce((a, e) => a + e.hints.length, 0);
const nc = all.reduce((a, e) => a + e.checks.length, 0);
const bad = all.filter(e => !e.grade.ok).length;
console.log(`${out.cases.length} vaka + ${out.daily.length} gün + ${out.rules.length} şef/duvar, ${nh} ipucu, ${nc} kontrol; grade.ok olmayan: ${bad} -> ${file} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
