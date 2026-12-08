// sıralama: Firebase (giriş + Firestore). oyun bunsuz da çalışır; ayar yoksa sayfa "yakında" der.
// puan kaynağı: index.html'deki kayıt (localStorage kn_v5). sunucuda her vaka yalnızca ilk kez sayılır.
// Firebase web ayarı: gizli değil, her ziyaretçinin tarayıcısına gider; güvenliği firestore.rules sağlar
const CFG = {
  apiKey: 'AIzaSyDMXcQTQVURrePTbJWjyBmDNye5X6TN8PI',
  authDomain: 'kor-nokta.firebaseapp.com',
  projectId: 'kor-nokta',
  storageBucket: 'kor-nokta.firebasestorage.app',
  messagingSenderId: '807647425635',
  appId: '1:807647425635:web:89cbb2c8efd582c8e9f456',
};

// App Check (reCAPTCHA): veritabanı yalnızca bu siteden gelen isteklere cevap verir. site anahtarı herkese açıktır.
const RECAPTCHA = '6Lf7a0IuAAAAADNW4xapkDDurBdZxZbd6hZqQCES';
const V = '11.0.2', B = `https://www.gstatic.com/firebasejs/${V}/`;
const ON_KEY = 'kn_lb_on', DEL_KEY = 'kn_lb_del';
const CACHE_MS = 60e3; // sıralama listeleri bir dakika önbellekte: sekme değiştirmek yeniden okumaz
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const dKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const fmt = s => { s = Math.round(s || 0); return s >= 3600 ? Math.floor(s / 3600) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60) : Math.floor(s / 60) + ':' + pad(s % 60); };
const NAME_RE = /^[a-z0-9çğıöşü_.]{3,16}$/;
const MAIL_KEY = 'kn_lb_mail';
const ls = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  del: k => { try { localStorage.removeItem(k); } catch (e) {} },
};
const local = () => { try { return JSON.parse(ls.get('kn_v5') || '{}') || {}; } catch (e) { return {}; } };
const toast = m => { const t = $('#toast'); if (!t) return; t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, Math.max(2200, m.length * 55)); };

// meState: '' hazır · 'loading' hesap okunuyor · 'error' okunamadı
let meState = '', fb = null, user = null, me = null, news = false, tab = 'gun', busy = false, booting = null, linkLogin = false;
const cache = {};

const api = {
  ready: false,
  // vaka kapanınca index.html çağırır. günün vakasıysa {rank,count} döner
  async solved(c) {
    if (!fb || !user || !me) return null;
    let ok = true;
    await syncOne(c.key, c.score, c.time).catch(e => { ok = false; console.warn('[kn-lb] puan gönderilemedi', e); });
    if (!c.daily) return null;
    if (!ok) return { fail: true };
    return dailyRank().catch(e => { console.warn('[kn-lb] günün sırası alınamadı', e); return null; });
  },
  signedIn: () => !!(user && me),
  render,
};
window.KN_LB = api;

// Firebase ve reCAPTCHA yalnızca gerektiğinde yüklenir: sıralama sayfası açılınca, girişli kullanıcıda
// ya da e-posta bağlantısıyla dönüşte. sıralamaya hiç bakmayan oyuncunun tarayıcısına Google betiği gelmez.
const needed = () => ls.get(ON_KEY) || location.hash === '#siralama' || /[?&]oobCode=/.test(location.search);
function boot() { return booting || (booting = start().catch(e => { console.warn('[kn-lb] yüklenemedi', e); booting = null; fb = null; failed = true; render(); })); }
let failed = false; // Firebase betikleri gelmedi (engelleyici, bağlantı): sonsuza dek "yükleniyor" denmesin
async function start() {
  const [app, auth, fs, ac] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js', 'firebase-app-check.js'].map(f => import(B + f)));
  const a = app.initializeApp(CFG);
  ac.initializeAppCheck(a, { provider: new ac.ReCaptchaEnterpriseProvider(RECAPTCHA), isTokenAutoRefreshEnabled: true });
  fb = { ...auth, ...fs, auth: auth.getAuth(a), db: fs.getFirestore(a) };
  fb.auth.languageCode = 'tr';
  api.ready = true;
  // e-posta bağlantısıyla dönüldüyse girişi tamamla
  if (fb.isSignInWithEmailLink(fb.auth, location.href)) {
    let mail = ls.get(MAIL_KEY);
    if (!mail) mail = prompt('giriş için e-posta adresini yaz:');
    try { if (mail) { await fb.signInWithEmailLink(fb.auth, mail, location.href); linkLogin = true; } ls.del(MAIL_KEY); }
    catch (e) { toast('bağlantının süresi dolmuş olabilir. yeniden dene.'); }
    history.replaceState(null, '', location.pathname + '#siralama');
    dispatchEvent(new HashChangeEvent('hashchange'));
  }
  fb.onAuthStateChanged(fb.auth, loadMe);
}
// girişli kullanıcının sıralama kaydı. okunamazsa "adını seç" formu gösterilmez (kayıtlı oyuncu yanlış ad formuna düşmesin)
async function loadMe(u) {
  user = u; me = null; meState = u ? 'loading' : '';
  render();
  if (u) {
    try {
      const [s, p] = await Promise.all([fb.getDoc(fb.doc(fb.db, 'users', u.uid)), fb.getDoc(fb.doc(fb.db, 'private', u.uid)).catch(() => null)]);
      if (user !== u) return;
      me = s.exists() ? s.data() : null; news = !!(p && p.exists() && p.data().news); meState = '';
    } catch (e) { console.warn('[kn-lb] hesap okunamadı', e); meState = 'error'; render(); return; }
    ls.set(ON_KEY, '1');
    // bekleyen silme yalnızca: aynı hesap, son bir saat içinde istenmiş, bu açılışta e-posta bağlantısıyla girilmiş
    let del = null; try { del = JSON.parse(ls.get(DEL_KEY) || 'null'); } catch (e) {}
    ls.del(DEL_KEY);
    if (me && del && linkLogin && del.uid === u.uid && Date.now() - del.t < 3600e3) delAccount(true);
    else if (me) syncAll();
  } else ls.del(ON_KEY);
  render();
}

/* ---------- puan gönderimi ---------- */
const upKey = () => 'kn_lb_up_' + user.uid;
const upSet = () => { try { return JSON.parse(ls.get(upKey()) || '{}'); } catch (e) { return {}; } };
function markUp(k) { const u = upSet(); u[k] = 1; ls.set(upKey(), JSON.stringify(u)); }

// tek vaka: çözüm kaydı + kullanıcı toplamı tek seferde. sunucuda zaten varsa (başka cihaz) atlanır.
async function syncOne(key, score, time) {
  key = String(key);
  if (upSet()[key]) return;
  const id = user.uid + '_' + key, sref = fb.doc(fb.db, 'solves', id);
  if ((await fb.getDoc(sref)).exists()) { markUp(key); return; }
  const today = 'd' + dKey(new Date());
  const day = key === today ? key.slice(1) : null; // günün vakası yalnızca o gün günlük sıralamaya girer
  const t = Math.min(86400, Math.max(0, Math.round(time || 0))), sc = Math.round(score);
  const b = fb.writeBatch(fb.db);
  b.set(sref, { uid: user.uid, name: me.name, case: key, score: sc, time: t, day, at: fb.serverTimestamp() });
  b.update(fb.doc(fb.db, 'users', user.uid), { total: fb.increment(sc), solves: fb.increment(1), time: fb.increment(t), last: key, at: fb.serverTimestamp() });
  try { await b.commit(); }
  catch (e) { if (e && e.code === 'permission-denied') markUp(key); throw e; } // kural reddi kalıcı: her açılışta yeniden denenmesin
  markUp(key);
  me.total += sc; me.solves += 1; me.time += t;
}
// girişte: bu tarayıcıda kapanmış, henüz gönderilmemiş vakalar
async function syncAll() {
  const st = local(), up = upSet();
  for (const [k, v] of Object.entries(st)) {
    if (!v || typeof v !== 'object' || v.done !== true || !Number.isFinite(v.score) || up[k]) continue;
    if (!/^(\d{1,3}|d\d{4}-\d\d-\d\d)$/.test(k)) continue;
    if (/^\d+$/.test(k) && +k <= 14) continue; // giriş vakaları puansız, sıralamaya girmez
    try { await syncOne(k, v.score, v.time); } catch (e) { /* kural reddi: geç */ }
  }
  render();
}

/* ---------- sıralamalar ---------- */
// bir dakikalık önbellek: aynı liste art arda istenirse sunucudan yeniden okunmaz
async function cached(k, f) { const c = cache[k]; if (c && Date.now() - c.t < CACHE_MS) return c.v; const v = await f(); cache[k] = { t: Date.now(), v }; return v; }
const solvesToday = () => fb.query(fb.collection(fb.db, 'solves'), fb.where('day', '==', dKey(new Date())));
// günün ilk 50'si: puan çok, eşitse süre az önde. okuma maliyeti çözen sayısından bağımsız, en fazla 50
const dailyRows = () => cached('gun' + dKey(new Date()), async () =>
  (await fb.getDocs(fb.query(solvesToday(), fb.orderBy('score', 'desc'), fb.orderBy('time', 'asc'), fb.limit(50)))).docs.map(d => d.data()));
// eşitlik anahtarı: puanı ve süresi aynı olanlar aynı sırayı paylaşır (1, 2, 2, 4)
const tieKey = (r, t) => t === 'gun' ? r.score + '|' + r.time : r.total + '|' + Math.round(r.solves ? r.time / r.solves : 0);
function ranks(rows, t) { const o = []; rows.forEach((r, i) => o.push(i && tieKey(r, t) === tieKey(rows[i - 1], t) ? o[i - 1] : i + 1)); return o; }
// sonuç ekranı için: günün ilk 50'sinde kaçıncıyım. 50'den az çözen varsa toplam sayı da belli.
// (kurallar toplu okumayı 50 kayıtla sınırlıyor; tam sırayı saymak için bütün listeyi okumak gerekirdi)
async function dailyRank() {
  delete cache['gun' + dKey(new Date())];
  const rows = await dailyRows(), i = rows.findIndex(r => r.uid === user.uid);
  // listede yoksam: liste doluysa (50) gerideyim, doluysa değilse kaydım yazılamamış
  if (i < 0) return rows.length >= 50 ? { out: true } : { fail: true };
  return { rank: ranks(rows, 'gun')[i], count: rows.length < 50 ? rows.length : null };
}
const overallRows = () => cached('genel', async () => {
  const q = fb.query(fb.collection(fb.db, 'users'), fb.where('total', '>', 0), fb.orderBy('total', 'desc'), fb.limit(50));
  const avg = r => r.solves ? r.time / r.solves : 1e9;
  return (await fb.getDocs(q)).docs.map(d => ({ uid: d.id, ...d.data() })).sort((a, b) => b.total - a.total || avg(a) - avg(b));
});

/* ---------- sayfa ---------- */
function render() { renderRank(); renderMe(); }
const vis = id => { const v = $(id); return v && !v.hidden; };
function renderRank() {
  const el = $('#rankBody'); if (!el || !vis('#vRank')) return;
  if (!fb) { el.innerHTML = `<p class="lb-note">${failed ? 'sıralama şu an yüklenemedi. bağlantını kontrol edip sayfayı yenile.' : 'yükleniyor…'}</p>`; if (!failed) boot(); return; }
  el.innerHTML = `<div class="lb-tabs" role="tablist">
      <button type="button" role="tab" data-t="gun" aria-selected="${tab === 'gun'}">günün vakası</button>
      <button type="button" role="tab" data-t="genel" aria-selected="${tab === 'genel'}">genel</button></div>
    <p class="lb-note">${tab === 'gun' ? 'bugünün vakasını bugün çözenler. gece yarısı yenilenir.' : 'arşiv ve günün vakalarından gelen bütün puanlar. her vaka yalnızca ilk çözümde sayılır; giriş vakaları (1–14) sayılmaz.'}</p>
    <ol class="lb-list" id="lbList"><li class="lb-empty">yükleniyor…</li></ol>
    <div id="lbAcc">${rankAccHtml()}</div>
    <p class="lb-note lb-rc">sıralama kötüye kullanıma karşı reCAPTCHA ile korunuyor; Google'ın <a href="https://policies.google.com/privacy?hl=tr" target="_blank" rel="noopener">gizlilik politikası</a> ve <a href="https://policies.google.com/terms?hl=tr" target="_blank" rel="noopener">hizmet şartları</a> geçerli.</p>`;
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
  bindAcc(el);
  fillList().catch(e => { console.warn('[kn-lb] liste yüklenemedi', e); const l = $('#lbList'); if (l) l.innerHTML = `<li class="lb-empty">sıralama yüklenemedi. bağlantını kontrol et.</li>`; });
}

async function fillList() {
  const t = tab, rows = t === 'gun' ? await dailyRows() : await overallRows();
  const l = $('#lbList'); if (!l || t !== tab) return;
  const mine = user && me ? user.uid : null;
  const top = rows.slice(0, 50), rk = ranks(rows, t);
  let h = top.map((r, i) => row(rk[i], r, t, r.uid === mine)).join('');
  if (!rows.length) h = `<li class="lb-empty">${t === 'gun' ? 'bugün henüz kimse çözmedi. ilk sen ol.' : 'henüz kimse yok.'}</li>`;
  if (mine && !top.some(r => r.uid === mine)) {
    if (t === 'gun') {
      const s = await fb.getDoc(fb.doc(fb.db, 'solves', mine + '_d' + dKey(new Date())));
      if (s.exists() && s.data().day) h += `<li class="lb-gap" aria-hidden="true">…</li>` + row('50+', s.data(), t, true);
    }
    else if (me.total) h += `<li class="lb-gap" aria-hidden="true">…</li>` + row('50+', { uid: user.uid, name: me.name, total: me.total, solves: me.solves, time: me.time }, t, true);
  }
  l.innerHTML = h;
}
function row(n, r, t, mine) {
  const sub = t === 'gun' ? fmt(r.time) : `${r.solves} vaka · ort. ${fmt(r.solves ? r.time / r.solves : 0)}`;
  return `<li class="lb-row${mine ? ' me' : ''}"><span class="lb-n num">${n}</span>${avatar(r.uid)}<span class="lb-who"><b>${esc(r.name)}</b><span class="num">${sub}</span></span><span class="lb-p num">${t === 'gun' ? r.score : r.total}</span></li>`;
}

// hesaptan üretilen 5×5 desen: ayna simetrik mürekkep kareler + tek turuncu "kör nokta" karesi
function avatar(uid) {
  let h = 2166136261; for (const ch of String(uid || '')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const bit = i => (h >>> i) & 1;
  let cells = '', dot = 5 + (h >>> 20) % 15; // turuncu kare: orta sütun dışında bir yer
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) {
    const i = y * 3 + x;
    if (!bit(i)) continue;
    cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    if (x < 2) cells += `<rect x="${4 - x}" y="${y}" width="1" height="1"/>`;
  }
  const dx = dot % 5, dy = Math.floor(dot / 5) % 5;
  return `<svg class="lb-av" viewBox="-.5 -.5 6 6" aria-hidden="true"><g fill="var(--g)">${cells}</g><rect x="${dx}" y="${dy}" width="1" height="1" fill="var(--acc)"/></svg>`;
}

/* ---------- hesap ---------- */
const loadingHtml = () => meState === 'error'
  ? `<p class="lb-note">hesabın şu an okunamadı. <button class="lb-inl" type="button" data-a="retry">yeniden dene</button></p>`
  : `<p class="lb-note">hesabın yükleniyor…</p>`;
// sıralama sayfası: katılma ve ad seçme. hesap ayarları profilde
function rankAccHtml() {
  if (!user) return `<h2 class="head">sıralamaya katıl</h2>
    <p class="lb-note">oyun hesapsız da oynanır. sıralamada görünmek için google ya da e-postanla devam et; bu tarayıcıda kapattığın vakaların puanı da gelir. daha önce katıldıysan aynı yolla dön.</p>
    <div class="lb-acts"><button class="btn ink" type="button" data-a="google">google ile devam et</button></div>
    <form class="lb-form" data-f="mail"><input type="email" name="mail" placeholder="e-posta adresin" autocomplete="email" required aria-label="e-posta adresin"><button class="btn" type="submit">bağlantı gönder</button></form>`;
  if (meState) return loadingHtml();
  if (!me) return `<h2 class="head">adını seç</h2>
    <p class="lb-note">sıralamada bu ad görünür. 3–16 karakter: küçük harf, rakam, nokta ya da alt çizgi. sonradan değiştirilemez.</p>
    <form class="lb-form" data-f="name"><input name="name" maxlength="16" autocomplete="nickname" autocapitalize="none" spellcheck="false" required aria-label="ad"><button class="btn ink" type="submit">kaydet</button>
      <label class="lb-chk"><input type="checkbox" name="news"><span>yeni vakalar ve duyurular için ara sıra e-posta almak istiyorum. (isteğe bağlı, istediğin an kapatabilirsin.)</span></label>
      <p class="lb-note">kaydederek <a href="gizlilik/" target="_blank" rel="noopener">gizlilik metnini</a> okuduğunu kabul edersin.</p></form>
    <button class="link" type="button" data-a="out">çıkış yap<span class="ar" aria-hidden="true">→</span></button>`;
  return `<p class="lb-note lb-me">sıralamada <b>${esc(me.name)}</b> olarak görünüyorsun. <button class="lb-inl" type="button" data-a="profile">hesap ayarları</button></p>`;
}
// profil: hesap kartı ve ayarları. girişi hiç olmayanda Firebase yüklenmez, yalnızca bağlantı görünür
function renderMe() {
  const el = $('#meAcc'); if (!el || !vis('#vMe')) return;
  let h;
  if (!fb && !booting && !needed()) h = `<p class="lb-note">hesap yalnızca sıralama için. ilerlemen bu tarayıcıda saklanıyor.</p>
    <button class="link" type="button" data-a="rank">sıralamaya katıl<span class="ar" aria-hidden="true">→</span></button>`;
  else if (!fb) h = `<p class="lb-note">${failed ? 'hesap şu an yüklenemedi. bağlantını kontrol edip sayfayı yenile.' : 'hesabın yükleniyor…'}</p>`;
  else if (!user) h = `<p class="lb-note">hesap yalnızca sıralama için. ilerlemen bu tarayıcıda saklanıyor.</p>
    <button class="link" type="button" data-a="rank">sıralamaya katıl<span class="ar" aria-hidden="true">→</span></button>`;
  else if (meState) h = loadingHtml();
  else if (!me) h = `<p class="lb-note">giriş yaptın ama sıralama adını henüz seçmedin.</p>
    <button class="link" type="button" data-a="rank">adını seç<span class="ar" aria-hidden="true">→</span></button>
    <button class="link" type="button" data-a="out">çıkış yap<span class="ar" aria-hidden="true">→</span></button>`;
  else h = `<div class="acc-card">${avatar(user.uid)}<span class="lb-who"><b>${esc(me.name)}</b><span class="num">sıralamada ${me.total} puan · ${me.solves} vaka</span><span>${esc(user.email || '')}</span></span></div>
    <button class="link" type="button" role="switch" data-a="news" aria-checked="${news}">duyuru e-postaları<span class="sw"></span></button>
    <button class="link" type="button" data-a="out">çıkış yap<span class="ar" aria-hidden="true">→</span></button>
    <button class="link" type="button" data-a="del">hesabımı sil<span class="ar" aria-hidden="true">→</span></button>`;
  el.innerHTML = `<h2 class="head">hesap</h2>${h}`;
  if (!fb && !booting && !failed && needed()) boot();
  bindAcc(el);
}
function bindAcc(root) {
  const q = s => root.querySelector(s);
  const on = (s, ev, f) => { const e = q(s); if (e) e[ev] = f; };
  const go = h => { location.hash = h; };
  on('[data-a="rank"]', 'onclick', () => go('siralama'));
  on('[data-a="profile"]', 'onclick', () => go('profil'));
  on('[data-a="retry"]', 'onclick', () => loadMe(user));
  on('[data-a="google"]', 'onclick', async () => {
    try { await fb.signInWithPopup(fb.auth, new fb.GoogleAuthProvider()); }
    catch (e) { if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') toast('giriş yapılamadı. yeniden dene.'); }
  });
  on('[data-f="mail"]', 'onsubmit', async e => {
    e.preventDefault(); if (busy) return; busy = true;
    const mail = e.target.elements.mail.value.trim();
    try {
      await fb.sendSignInLinkToEmail(fb.auth, mail, { url: location.origin + location.pathname + '#siralama', handleCodeInApp: true });
      ls.set(MAIL_KEY, mail); toast('bağlantı gönderildi. e-postana bak.');
    } catch (e) { toast('bağlantı gönderilemedi. adresi kontrol et.'); }
    busy = false;
  });
  on('[data-f="name"]', 'onsubmit', async e => {
    e.preventDefault(); if (busy) return;
    const n = e.target.elements.name.value.trim().toLocaleLowerCase('tr');
    if (!NAME_RE.test(n)) { toast('3–16 karakter: küçük harf, rakam, nokta ya da alt çizgi.'); return; }
    if (bad(n)) { toast('bu ad kullanılamaz.'); return; }
    busy = true;
    try {
      const b = fb.writeBatch(fb.db);
      b.set(fb.doc(fb.db, 'names', n), { uid: user.uid });
      b.set(fb.doc(fb.db, 'users', user.uid), { name: n, total: 0, solves: 0, time: 0, last: '', at: fb.serverTimestamp() });
      const nw = !!e.target.elements.news.checked;
      b.set(fb.doc(fb.db, 'private', user.uid), { mail: user.email || '', news: nw, at: fb.serverTimestamp() });
      await b.commit();
      me = { name: n, total: 0, solves: 0, time: 0 }; news = nw;
      toast('hoş geldin, ' + n + '.'); render(); syncAll();
    } catch (e) { toast('bu ad alınmış. başka bir ad dene.'); }
    busy = false;
  });
  on('[data-a="out"]', 'onclick', () => fb.signOut(fb.auth));
  on('[data-a="news"]', 'onclick', async () => {
    const v = !news;
    try { await fb.setDoc(fb.doc(fb.db, 'private', user.uid), { mail: user.email || '', news: v, at: fb.serverTimestamp() }); news = v; render(); toast(v ? 'duyuru e-postaları açık.' : 'duyuru e-postaları kapandı.'); }
    catch (e) { toast('kaydedilemedi. yeniden dene.'); }
  });
  on('[data-a="del"]', 'onclick', () => delAccount(false));
}
// Firebase hesabı silmeden önce yakın zamanda giriş ister. önce kimliği tazele, sonra her şeyi birlikte sil:
// yarım kalırsa ne puanlar ne giriş kaydı geride kalsın.
async function fresh() {
  if (Date.now() - Date.parse(user.metadata.lastSignInTime || 0) < 4 * 60e3) return true;
  if (user.providerData.some(p => p.providerId === 'google.com')) { await fb.reauthenticateWithPopup(user, new fb.GoogleAuthProvider()); return true; }
  // e-posta bağlantısıyla girenler: yeni bağlantı gönder, dönünce silme kendiliğinden tamamlanır
  await fb.sendSignInLinkToEmail(fb.auth, user.email, { url: location.origin + location.pathname + '#siralama', handleCodeInApp: true });
  ls.set(MAIL_KEY, user.email); ls.set(DEL_KEY, JSON.stringify({ uid: user.uid, t: Date.now() }));
  await fb.signOut(fb.auth);
  toast('güvenlik için e-postana bir bağlantı gönderdik. bağlantıyı bu tarayıcıda açınca hesabın silinecek.');
  return false;
}
async function delAccount(confirmed) {
  if (!confirmed && !confirm('hesabın, adın, e-posta kaydın ve sıralamadaki bütün puanların silinecek. bu tarayıcıdaki ilerlemen kalır. emin misin?')) return;
  try {
    if (!(await fresh())) return;
    // çözümler 50'şer okunur (kural sınırı), hepsi hesapla birlikte tek seferde silinir
    const refs = []; let last = null;
    for (;;) {
      const q = fb.query(fb.collection(fb.db, 'solves'), fb.where('uid', '==', user.uid), fb.orderBy(fb.documentId()), ...(last ? [fb.startAfter(last)] : []), fb.limit(50));
      const page = await fb.getDocs(q); page.docs.forEach(d => refs.push(d.ref));
      if (page.size < 50) break; last = page.docs[page.size - 1];
    }
    // tek toplu yazma en fazla 500 işlem: hesap kayıtları ilk partide, kalan çözümler 400'erli sonraki partilerde
    for (let i = 0; i === 0 || i < refs.length; i += 400) {
      const b = fb.writeBatch(fb.db);
      refs.slice(i, i + 400).forEach(r => b.delete(r));
      if (i === 0) { b.delete(fb.doc(fb.db, 'names', me.name)); b.delete(fb.doc(fb.db, 'private', user.uid)); b.delete(fb.doc(fb.db, 'users', user.uid)); }
      await b.commit();
    }
    ls.del(upKey());
    await fb.deleteUser(user);
    ls.del(ON_KEY);
    toast('hesabın silindi.');
    location.hash = 'profil';
  } catch (e) {
    console.warn('[kn-lb] hesap silinemedi', e);
    toast(e && e.code === 'auth/popup-closed-by-user' ? 'silme iptal edildi.' : 'silinemedi. çıkış yapıp yeniden girince tekrar dene.');
  }
}
// kısa bir kaba söz süzgeci (ad içinde geçiyorsa reddedilir)
const BAD = ['amk', 'aq', 'orospu', 'piç', 'pic', 'sik', 'yarak', 'yarrak', 'amcık', 'amcik', 'göt', 'got', 'ibne', 'kahpe', 'pezevenk', 'gavat', 'fuck', 'shit', 'admin', 'korenokta', 'kornokta'];
const bad = n => { const s = n.replace(/[._0-9]/g, ''); return BAD.some(w => w.length <= 4 ? s === w : s.includes(w)); };

addEventListener('hashchange', () => setTimeout(render));
if (needed()) boot();
render(); // sayfa bu modülden önce açıldıysa (profil, sıralama) bekleme yazısının yerine çiz
