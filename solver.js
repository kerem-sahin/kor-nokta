// kör nokta: çözücü, ipucu ve kontrol motoru (tarayıcı + node)
// Kurallar:
//  1) Polis bulunduğu satır ve sütun boyunca görür; görüşü önüne çıkan ilk kişide durur
//     (şüpheli, kurban ya da başka bir polis).
//  2) Tahtada k polis vardı, yerleri bilinmiyor. Katil dışındaki her şüpheliyi en az bir polis gördü.
//  3) Katili de kurbanı da hiçbir polis görmedi. Katil kurbanın hemen yanındadır (çapraz dahil).
// Şefli vaka (c.chief): bütün polisler şef, 8 yöne bakar (satır, sütun ve iki çapraz).
// Duvarlı vaka (c.W:[[r,c]..]): duvar görüşü keser, duvara polis konamaz.
// Vaka: {N, k, S:[[r,c]..], V:[r,c], police:[[r,c]..], killer, chief?}
// Çıkarım modeli polisleri görüş engeli saymaz (basitleştirme); tek çözüm üreticide gerçek kuralla doğrulanır.
(function (root) {
  'use strict';
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const D8 = D4.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
  const dirs = c => c.chief ? D8 : D4;
  const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

  // ---------- tahta modeli ----------
  function build(c) {
    const N = c.N, key = (r, q) => r * N + q;
    const person = new Map();
    c.S.forEach((s, i) => person.set(key(s[0], s[1]), { t: 's', i }));
    person.set(key(c.V[0], c.V[1]), { t: 'v' });
    (c.W || []).forEach(w => person.set(key(w[0], w[1]), { t: 'w' }));
    // bir kişiden 4 yöne (şefli vakada 8 yöne), ilk kişiye kadar uzanan boş kareler
    const line = p => {
      const out = [];
      for (const [dr, dc] of dirs(c)) {
        let r = p[0] + dr, q = p[1] + dc;
        while (r >= 0 && q >= 0 && r < N && q < N && !person.has(key(r, q))) { out.push(key(r, q)); r += dr; q += dc; }
      }
      return out;
    };
    const vline = new Set(line(c.V));
    const cells = [];            // polis konabilecek kareler (kurbanı görmeyen boş kareler)
    for (let i = 0; i < N * N; i++) if (!person.has(i) && !vline.has(i)) cells.push(i);
    const idx = new Map(cells.map((k, i) => [k, i]));
    const seers = c.S.map(s => line(s).filter(k => idx.has(k)).map(k => idx.get(k)));
    const cand = c.S.map((s, i) => i).filter(i => cheb(c.S[i], c.V) === 1);
    return { c, N, cells, idx, seers, cand, vline: [...vline], person, key };
  }

  // durum: st[i] 0 bilinmiyor, 1 polis, -1 polis yok; kz[s] 0 bilinmiyor, 1 katil, -1 katil değil
  function fresh(m) {
    return { st: new Array(m.cells.length).fill(0), kz: m.c.S.map((s, i) => m.cand.includes(i) ? 0 : -1) };
  }
  const clone = s => ({ st: s.st.slice(), kz: s.kz.slice() });
  const seen = (m, s, i) => m.seers[i].some(a => s.st[a] === 1);
  // harf okunuşuna göre ek: A/I/K (ka) -> ı, O/U -> u, Q (kü) -> ü, öbürleri (be, ce, ...) -> i
  const vow = i => /[AIK]/.test(L[i]) ? 'ı' : /[OU]/.test(L[i]) ? 'u' : L[i] === 'Q' ? 'ü' : 'i';
  const acc = i => L[i] + "'y" + vow(i);
  const gen = i => L[i] + "'n" + vow(i) + 'n';
  const names = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ve ' + a[a.length - 1];

  // tek bir çıkarım adımı bul (öncelik sırasıyla). Döner: null (adım yok) | {bad:true, why} | adım
  function nextStep(m, s, allowTrial) {
    const k = m.c.k, S = m.c.S;
    const pol = s.st.filter(x => x === 1).length;
    const rem = k - pol;
    if (rem < 0) return { bad: true, why: `${k} polisten fazlası gerekiyor` };
    // katil durumu tutarlılığı
    const killers = s.kz.map((v, i) => v === 1 ? i : -1).filter(i => i >= 0);
    if (killers.length > 1) return { bad: true, why: 'iki katil çıkıyor' };
    const live = m.cand.filter(i => s.kz[i] !== -1);
    if (!live.length) return { bad: true, why: 'kurbanın yanında katil olabilecek kimse kalmıyor' };
    for (const i of killers) if (seen(m, s, i)) return { bad: true, why: `bir polis katili (${L[i]}) görüyor` };
    for (let i = 0; i < S.length; i++) {
      if (s.kz[i] === -1 && !seen(m, s, i) && !m.seers[i].some(a => s.st[a] === 0))
        return { bad: true, why: `${acc(i)} görebilecek kare kalmıyor` };
    }

    // R2: polisin gördüğü aday katil olamaz (sessiz adım)
    for (const i of m.cand) if (s.kz[i] === 0 && seen(m, s, i))
      return { kind: 'gorulen', silent: true, kz: { [i]: -1 }, sus: [i] };

    // R6: tek aday kaldıysa katil o; katil belliyse öbürleri değil
    if (killers.length === 1) {
      const others = m.cand.filter(i => i !== killers[0] && s.kz[i] === 0);
      if (others.length) { const kz = {}; others.forEach(i => kz[i] = -1); return { kind: 'tekkatil', silent: true, kz }; }
    }
    if (!killers.length && live.length === 1) {
      const i = live[0];
      return { kind: 'tekaday', kz: { [i]: 1 }, sus: [i], focusSus: m.cand,
        short: 'Kurbanın yanındaki şüphelilere bak.',
        long: `Kurbanın yanındaki şüphelilerden görülmemiş olabilecek tek kişi ${L[i]} kaldı. Katil o.` };
    }

    // R3: katilin görüş hattına polis konamaz
    for (const i of killers) {
      const z = m.seers[i].filter(a => s.st[a] === 0);
      if (z.length) {
        const st = {}; z.forEach(a => st[a] = -1);
        return { kind: 'katilhatti', st, sus: [i], cells: z,
          short: `${L[i]} katil. Onu kim görebilirdi?`,
          long: `Katili kimse görmedi. ${gen(i)} satırında${m.c.chief ? ', sütununda ve çaprazlarında' : ' ve sütununda'}, araya kimse girmeden uzanan karelere polis konamaz.` };
      }
    }

    // R7: bütün polisler yerinde
    if (rem === 0) {
      const z = s.st.map((v, a) => v === 0 ? a : -1).filter(a => a >= 0);
      if (z.length) { const st = {}; z.forEach(a => st[a] = -1);
        return { kind: 'dolu', st, cells: z, short: 'Elinde polis kaldı mı? Bir say.', long: 'Bütün polisler yerinde. Başka kareye polis konamaz.' }; }
    }

    // R4: görülmesi gereken şüpheliyi tek kare görebiliyor
    for (let i = 0; i < S.length; i++) {
      if (s.kz[i] !== -1 || seen(m, s, i)) continue;
      const u = m.seers[i].filter(a => s.st[a] === 0);
      if (u.length === 1) return { kind: 'tekkare', st: { [u[0]]: 1 }, sus: [i], cells: u,
        short: `${acc(i)} kim görebilir?`,
        long: `${L[i]} katil değil, onu bir polis görmüş olmalı. ${acc(i)} görebilecek tek boş kare kaldı: polis orada.` };
    }

    // R5: görülemeyen aday katildir
    for (const i of m.cand) {
      if (s.kz[i] !== 0 || seen(m, s, i)) continue;
      if (!m.seers[i].some(a => s.st[a] === 0)) return { kind: 'gorulemez', kz: { [i]: 1 }, sus: [i],
        short: `${acc(i)} görebilecek kare kaldı mı?`,
        long: `${acc(i)} görebilecek hiçbir boş kare kalmadı. Onu kimse görmedi: katil ${L[i]}.` };
    }

    // R8: sayım. Ayrı ayrı polis isteyen şüpheliler kalan polis sayısına eşitse, polis başka yere konamaz
    if (rem > 0) {
      const need = [];
      for (let i = 0; i < S.length; i++) {
        if (s.kz[i] !== -1 || seen(m, s, i)) continue;
        need.push({ i, u: m.seers[i].filter(a => s.st[a] === 0) });
      }
      need.sort((x, y) => x.u.length - y.u.length);
      const used = new Set(), pack = [];
      for (const n of need) if (n.u.every(a => !used.has(a))) { pack.push(n); n.u.forEach(a => used.add(a)); }
      if (pack.length > rem) return { bad: true, why: `${names(pack.map(n => L[n.i]))} için ${pack.length} ayrı polis gerekiyor, ${rem} kaldı` };
      if (pack.length === rem) {
        const z = s.st.map((v, a) => v === 0 && !used.has(a) ? a : -1).filter(a => a >= 0);
        if (z.length) { const st = {}; z.forEach(a => st[a] = -1);
          const ns = pack.map(n => L[n.i]);
          return { kind: 'sayim', st, cells: z, sus: pack.map(n => n.i),
            short: pack.length === 1 ? `Kaç polis kaldı? ${acc(pack[0].i)} kim görebilir?` : `${ns.slice(0, -1).join(', ')} ve ${acc(pack[pack.length - 1].i)} ayrı ayrı polisler görmeli. Elinde kaç polis kaldı?`,
            long: pack.length === 1
              ? `${acc(pack[0].i)} bir polis görmüş olmalı ve elinde tek polis kaldı. o polis ${acc(pack[0].i)} görebilecek karelerden birinde; başka kareye polis konamaz.`
              : `${names(ns)} birbirinden uzak: her biri ayrı bir polis istiyor ve elinde tam ${rem} polis kaldı. Polislerin hepsi bunları görecek karelere gidecek; başka kareye polis konamaz.` }; }
      }
    }

    if (!allowTrial) return null;
    // R9: varsayım. Bir kareye polis koyunca (ya da bir adayı katil sayınca) çelişki çıkıyorsa tersi doğrudur
    for (let a = 0; a < s.st.length; a++) {
      if (s.st[a] !== 0) continue;
      const t = clone(s); t.st[a] = 1; const r = run(m, t, false);
      if (r.bad) return { kind: 'varsayim', st: { [a]: -1 }, cells: [a],
        short: 'Bu karede polis olamaz. Nedenini bulabilir misin?',
        long: `Bu kareye polis koyarsan ${r.why}. Demek ki burada polis yok.` };
    }
    for (const i of m.cand) {
      if (s.kz[i] !== 0) continue;
      const t = clone(s); t.kz[i] = 1; const r = run(m, t, false);
      if (r.bad) return { kind: 'varsayimkatil', kz: { [i]: -1 }, sus: [i],
        short: `${L[i]} katil olabilir mi?`,
        long: `${L[i]} katil olsaydı ${r.why}. Demek ki ${L[i]} katil değil, onu bir polis görmüş.` };
    }
    return mustBePolice(m, s);
  }
  // boş bırakılınca çelişki çıkan kare: polis kesin orada
  function mustBePolice(m, s) {
    for (let a = 0; a < s.st.length; a++) {
      if (s.st[a] !== 0) continue;
      const t = clone(s); t.st[a] = -1; const r = run(m, t, false);
      if (r.bad) return { kind: 'varsayimpolis', st: { [a]: 1 }, cells: [a],
        short: 'Bu kare boş kalabilir mi?',
        long: `Bu kare boş kalsaydı ${r.why}. Demek ki polis burada.` };
    }
    return null;
  }
  function apply(s, step) {
    if (step.st) for (const a in step.st) s.st[a] = step.st[a];
    if (step.kz) for (const i in step.kz) s.kz[i] = step.kz[i];
  }
  // adımları bitene ya da çelişkiye kadar uygula
  function run(m, s, allowTrial, log) {
    for (let guard = 0; guard < 2000; guard++) {
      const step = nextStep(m, s, allowTrial);
      if (!step) return { done: !s.st.includes(0) && s.kz.includes(1), stuck: true };
      if (step.bad) return { bad: true, why: step.why };
      apply(s, step);
      if (log) log.push(step);
      if (!s.st.includes(0) && s.kz.includes(1)) return { done: true };
    }
    return { stuck: true };
  }

  // tam çözüm yolu ve zorluk ölçüsü
  function grade(c) {
    const m = build(c), s = fresh(m), log = [];
    const r = run(m, s, true, log);
    const sol = new Set(c.police.map(p => m.idx.get(m.key(p[0], p[1]))));
    const ok = r.done && s.st.every((v, a) => (v === 1) === sol.has(a)) && s.kz[c.killer] === 1;
    const cnt = {};
    log.forEach(st => { cnt[st.kind] = (cnt[st.kind] || 0) + 1; });
    const trials = (cnt.varsayim || 0) + (cnt.varsayimkatil || 0) + (cnt.varsayimpolis || 0);
    return { ok, steps: log.filter(x => !x.silent).length, trials, sayim: cnt.sayim || 0, cnt, log };
  }

  // cevap vaka dosyasında yok: çözücü kendisi bulur (üretici tahminsiz çözülebildiğini garanti eder)
  function solve(c) {
    if (c.police && c.killer != null) return c;
    const m = build(c), s = fresh(m);
    run(m, s, true, null);
    c.police = m.cells.filter((k, a) => s.st[a] === 1).map(k => [Math.floor(k / c.N), k % c.N]);
    c.killer = s.kz.indexOf(1);
    return c;
  }

  // ---------- oyuncu durumu ----------
  // ps: {police:Set(kare anahtarı), cross:Set(kare anahtarı), innocent:Set(şüpheli no), pick: şüpheli no | null}
  function hint(c, ps) {
    solve(c);
    const m = build(c), sol = new Set(c.police.map(p => m.key(p[0], p[1])));
    // önce yanlışlar
    for (const k of ps.police) if (!sol.has(k)) {
      let why = 'Bu polis çözümle uyuşmuyor.';
      if (m.vline.includes(k)) why = 'Bu kareden kurban görünüyor. Kurbanı kimse görmedi, buraya polis konamaz.';
      else if (m.idx.has(k) && m.seers[c.killer].includes(m.idx.get(k))) why = 'Bu polis yanlış yerde.';
      return { kind: 'yanlis', wrong: true, cells: [k], short: 'Yerleştirdiğin bir polis yanlış.', long: why };
    }
    for (const k of ps.cross) if (sol.has(k))
      return { kind: 'yanlis', wrong: true, cells: [k], short: '× koyduğun bir karede aslında polis var.', long: 'Bu karedeki ×’i kaldır: polis burada olmalı.' };
    if (ps.pick != null && ps.pick !== c.killer)
      return { kind: 'yanlis', wrong: true, cells: [c.S[ps.pick][0] * c.N + c.S[ps.pick][1]], sus: [ps.pick], short: 'Seçtiğin katil yanlış.',
        long: cheb(c.S[ps.pick], c.V) !== 1 ? `${L[ps.pick]} kurbanın yanında değil, katil olamaz.` : `${L[ps.pick]} katil değil: onu bir polis görmüş olmalı.` };
    if (ps.police.size === c.k && ps.pick === c.killer)
      return { kind: 'bitti', short: 'Çözüm tamam görünüyor. Kontrol et.', long: 'Çözüm tamam görünüyor. Kontrol et.' };
    if (ps.innocent && ps.innocent.has(c.killer))
      return { kind: 'yanlis', wrong: true, cells: [c.S[c.killer][0] * c.N + c.S[c.killer][1]], sus: [c.killer], short: 'Masum diye işaretlediğin biri aslında masum değil.', long: `${L[c.killer]} için koyduğun masum notunu kaldır.` };
    // oyuncunun doğru işaretlerinden başla, bir sonraki "yerleştirme" adımına kadar ilerle
    const s = fresh(m);
    if (ps.innocent) for (const i of ps.innocent) if (m.cand.includes(i)) s.kz[i] = -1;
    if (ps.pick != null) { s.kz = s.kz.map((v, i) => m.cand.includes(i) ? (i === ps.pick ? 1 : -1) : v); }
    for (const k of ps.police) if (m.idx.has(k)) s.st[m.idx.get(k)] = 1;
    for (const k of ps.cross) if (m.idx.has(k)) s.st[m.idx.get(k)] = -1;
    const chain = [];
    for (let guard = 0; guard < 500; guard++) {
      // varsayım gerekiyorsa önce polisin kesin olduğu kareyi göster, polis olamayacak kareyi sonra
      const step = nextStep(m, s, false) || mustBePolice(m, s) || nextStep(m, s, true);
      if (!step || step.bad) break;
      apply(s, step);
      if (step.silent) continue;
      chain.push(step);
      const placesPolice = step.st && Object.values(step.st).some(v => v === 1);
      if (placesPolice || step.kz && Object.values(step.kz).some(v => v === 1)) break;
    }
    if (!chain.length) return { kind: 'bitti', short: 'Çözüm tamam görünüyor. Kontrol et.', long: 'Çözüm tamam görünüyor. Kontrol et.' };
    // gösterilecek adım: zincirin ilk adımı (oyuncu onu yapınca sıradaki gelir)
    const st = chain[0];
    const toKey = a => m.cells[a];
    return {
      kind: st.kind,
      short: st.short, long: st.long,
      sus: st.sus || [], focusSus: st.focusSus || st.sus || [],
      cells: (st.cells || []).map(toKey),
      police: st.st ? Object.keys(st.st).filter(a => st.st[a] === 1).map(a => toKey(+a)) : [],
      empty: st.st ? Object.keys(st.st).filter(a => st.st[a] === -1).map(a => toKey(+a)) : [],
      killer: st.kz ? Object.keys(st.kz).filter(i => st.kz[i] === 1).map(Number)[0] : undefined,
      innocent: st.kz ? Object.keys(st.kz).filter(i => st.kz[i] === -1).map(Number) : [],
      vline: m.vline,
    };
  }

  // gerçek kuralla görüş: polisler de görüşü keser
  function sightOf(c, policeKeys) {
    const N = c.N, b = build(c), pol = new Set(policeKeys);
    const at = k => b.person.get(k) || (pol.has(k) ? { t: 'p' } : null);
    const res = [];
    for (const k of policeKeys) {
      const r0 = Math.floor(k / N), c0 = k % N, rays = [];
      for (const [dr, dc] of dirs(c)) {
        let r = r0 + dr, q = c0 + dc;
        while (r >= 0 && q >= 0 && r < N && q < N && !at(r * N + q)) { r += dr; q += dc; }
        const inside = r >= 0 && q >= 0 && r < N && q < N;
        rays.push({ end: [r, q], hit: inside ? at(r * N + q) : null });
      }
      res.push({ k, rays });
    }
    return res;
  }
  // oyuncunun cevabını kurallara göre kontrol et
  function check(c, policeKeys, pick) {
    const N = c.N;
    if (policeKeys.length !== c.k) return { ok: false, msg: `Bu gece ${c.k} polis var, sen ${policeKeys.length} tane koydun.` };
    const sg = sightOf(c, policeKeys), seenS = new Set();
    for (const p of sg) for (const ray of p.rays) {
      if (!ray.hit) continue;
      if (ray.hit.t === 'v') return { ok: false, msg: 'Bir polis kurbanı görüyor. Kurbanı kimse görmedi.', cells: [p.k, c.V[0] * N + c.V[1]] };
      if (ray.hit.t === 's') seenS.add(ray.hit.i);
    }
    if (pick == null) return { ok: false, msg: 'Kontrol için katili de seç: şüpheliye dokun.' };
    if (cheb(c.S[pick], c.V) !== 1) return { ok: false, msg: `${L[pick]} kurbanın yanında değil. Katil kurbanın hemen yanında olmalı.`, cells: [c.S[pick][0] * N + c.S[pick][1]] };
    if (seenS.has(pick)) return { ok: false, msg: `Bir polis ${L[pick]} şüphelisini görüyor. Katili kimse görmedi.`, cells: [c.S[pick][0] * N + c.S[pick][1]] };
    const uns = c.S.map((s, i) => i).filter(i => i !== pick && !seenS.has(i));
    if (uns.length) return { ok: false, msg: `${names(uns.map(i => L[i]))} hiçbir polis tarafından görülmüyor. Katil dışında herkesi bir polis görmeli.`, cells: uns.map(i => c.S[i][0] * N + c.S[i][1]) };
    return { ok: true, msg: `Dosya kapandı. Katil ${L[pick]}: onu da kurbanı da hiçbir polis görmedi.` };
  }

  const API = { L, cheb, D4, D8, build, grade, hint, check, sightOf, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.KN = API;
})(typeof window !== 'undefined' ? window : globalThis);
