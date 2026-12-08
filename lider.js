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

const V = '11.0.2', B = `https://www.gstatic.com/firebasejs/${V}/`;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const dKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const fmt = s => { s = Math.round(s || 0); return s >= 3600 ? Math.floor(s / 3600) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60) : Math.floor(s / 60) + ':' + pad(s % 60); };
const NAME_RE = /^[a-z0-9çğıöşü_.]{3,16}$/;
const MAIL_KEY = 'kn_lb_mail';
const local = () => { try { return JSON.parse(localStorage.getItem('kn_v5') || '{}') || {}; } catch (e) { return {}; } };
const toast = m => { const t = $('#toast'); if (!t) return; t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, Math.max(2200, m.length * 55)); };

let fb = null, user = null, me = null, news = false, tab = 'gun', busy = false;

const api = {
  ready: false,
  // vaka kapanınca index.html çağırır. günün vakasıysa {rank,count} döner
  async solved(c) {
    if (!fb || !user || !me) return null;
    await syncOne(c.key, c.score, c.time).catch(e => console.warn('[kn-lb] puan gönderilemedi', e));
    return c.daily ? dailyRank().catch(e => { console.warn('[kn-lb] günün sırası alınamadı', e); return null; }) : null;
  },
  signedIn: () => !!(user && me),
  render,
};
window.KN_LB = api;

async function boot() {
  if (!CFG) { render(); return; }
  const [app, auth, fs] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(f => import(B + f)));
  const a = app.initializeApp(CFG);
  fb = { ...auth, ...fs, auth: auth.getAuth(a), db: fs.getFirestore(a) };
  fb.auth.languageCode = 'tr';
  api.ready = true;
  // e-posta bağlantısıyla dönüldüyse girişi tamamla
  if (fb.isSignInWithEmailLink(fb.auth, location.href)) {
    let mail = localStorage.getItem(MAIL_KEY);
    if (!mail) mail = prompt('giriş için e-posta adresini yaz:');
    try { if (mail) await fb.signInWithEmailLink(fb.auth, mail, location.href); localStorage.removeItem(MAIL_KEY); }
    catch (e) { toast('bağlantının süresi dolmuş olabilir. yeniden dene.'); }
    history.replaceState(null, '', location.pathname + '#siralama');
    dispatchEvent(new HashChangeEvent('hashchange'));
  }
  fb.onAuthStateChanged(fb.auth, async u => {
    user = u; me = null;
    if (u) {
      const [s, p] = await Promise.all([fb.getDoc(fb.doc(fb.db, 'users', u.uid)), fb.getDoc(fb.doc(fb.db, 'private', u.uid)).catch(() => null)]);
      me = s.exists() ? s.data() : null; news = !!(p && p.exists() && p.data().news);
      if (me) syncAll();
    }
    render();
  });
}

/* ---------- puan gönderimi ---------- */
const upKey = () => 'kn_lb_up_' + user.uid;
const upSet = () => { try { return JSON.parse(localStorage.getItem(upKey()) || '{}'); } catch (e) { return {}; } };
function markUp(k) { const u = upSet(); u[k] = 1; localStorage.setItem(upKey(), JSON.stringify(u)); }

// tek vaka: çözüm kaydı + kullanıcı toplamı tek seferde. sunucuda zaten varsa (başka cihaz) atlanır.
async function syncOne(key, score, time) {
  key = String(key);
  if (upSet()[key]) return;
  const id = user.uid + '_' + key, sref = fb.doc(fb.db, 'solves', id);
  if ((await fb.getDoc(sref)).exists()) { markUp(key); return; }
  const today = 'd' + dKey(new Date());
  const day = key === today ? key.slice(1) : null; // günün vakası yalnızca o gün günlük sıralamaya girer
  const t = Math.max(0, Math.round(time || 0)), sc = Math.round(score);
  const b = fb.writeBatch(fb.db);
  b.set(sref, { uid: user.uid, name: me.name, case: key, score: sc, time: t, day, at: fb.serverTimestamp() });
  b.update(fb.doc(fb.db, 'users', user.uid), { total: fb.increment(sc), solves: fb.increment(1), time: fb.increment(t), last: key, at: fb.serverTimestamp() });
  await b.commit();
  markUp(key);
  me.total += sc; me.solves += 1; me.time += t;
}
// girişte: bu tarayıcıda kapanmış, henüz gönderilmemiş vakalar
async function syncAll() {
  const st = local(), up = upSet();
  for (const [k, v] of Object.entries(st)) {
    if (!v || typeof v !== 'object' || v.done !== true || !Number.isFinite(v.score) || up[k]) continue;
    if (!/^(\d{1,4}|d\d{4}-\d\d-\d\d)$/.test(k)) continue;
    try { await syncOne(k, v.score, v.time); } catch (e) { /* kural reddi: geç */ }
  }
  render();
}

/* ---------- sıralamalar ---------- */
async function dailyRows() {
  const q = fb.query(fb.collection(fb.db, 'solves'), fb.where('day', '==', dKey(new Date())), fb.limit(1000));
  return (await fb.getDocs(q)).docs.map(d => d.data()).sort((a, b) => b.score - a.score || a.time - b.time);
}
// eşitlik anahtarı: puanı ve süresi aynı olanlar aynı sırayı paylaşır (1, 2, 2, 4)
const tieKey = (r, t) => t === 'gun' ? r.score + '|' + r.time : r.total + '|' + Math.round(r.solves ? r.time / r.solves : 0);
function ranks(rows, t) { const o = []; rows.forEach((r, i) => o.push(i && tieKey(r, t) === tieKey(rows[i - 1], t) ? o[i - 1] : i + 1)); return o; }
async function dailyRank() {
  const rows = await dailyRows(), i = rows.findIndex(r => r.uid === user.uid);
  return i < 0 ? null : { rank: ranks(rows, 'gun')[i], count: rows.length };
}
async function overallRows() {
  const q = fb.query(fb.collection(fb.db, 'users'), fb.where('total', '>', 0), fb.orderBy('total', 'desc'), fb.limit(50));
  const avg = r => r.solves ? r.time / r.solves : 1e9;
  return (await fb.getDocs(q)).docs.map(d => ({ uid: d.id, ...d.data() })).sort((a, b) => b.total - a.total || avg(a) - avg(b));
}
async function myOverallRank() {
  if (!me || !me.total) return null;
  const c = await fb.getCountFromServer(fb.query(fb.collection(fb.db, 'users'), fb.where('total', '>', me.total)));
  return c.data().count + 1;
}

/* ---------- sayfa ---------- */
function render() {
  const el = $('#rankBody'); if (!el || $('#vRank').hidden) return;
  if (!CFG) { el.innerHTML = `<p class="lb-note">sıralama çok yakında.</p>`; return; }
  if (!fb) { el.innerHTML = `<p class="lb-note">yükleniyor…</p>`; return; }
  el.innerHTML = `<div class="lb-tabs" role="tablist">
      <button type="button" role="tab" data-t="gun" aria-selected="${tab === 'gun'}">günün vakası</button>
      <button type="button" role="tab" data-t="genel" aria-selected="${tab === 'genel'}">genel</button></div>
    <p class="lb-note">${tab === 'gun' ? 'bugünün vakasını bugün çözenler. gece yarısı yenilenir.' : 'arşiv ve günün vakalarından gelen bütün puanlar. her vaka yalnızca ilk çözümde sayılır.'}</p>
    <ol class="lb-list" id="lbList"><li class="lb-empty">yükleniyor…</li></ol>
    <div id="lbAcc">${accHtml()}</div>`;
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
  bindAcc();
  fillList().catch(() => { const l = $('#lbList'); if (l) l.innerHTML = `<li class="lb-empty">sıralama yüklenemedi. bağlantını kontrol et.</li>`; });
}

async function fillList() {
  const t = tab, rows = t === 'gun' ? await dailyRows() : await overallRows();
  const l = $('#lbList'); if (!l || t !== tab) return;
  const mine = user && me ? user.uid : null;
  const top = rows.slice(0, 50), rk = ranks(rows, t);
  let h = top.map((r, i) => row(rk[i], r, t, r.uid === mine)).join('');
  if (!rows.length) h = `<li class="lb-empty">${t === 'gun' ? 'bugün henüz kimse çözmedi. ilk sen ol.' : 'henüz kimse yok.'}</li>`;
  if (mine && !top.some(r => r.uid === mine)) {
    if (t === 'gun') { const i = rows.findIndex(r => r.uid === mine); if (i >= 0) h += `<li class="lb-gap" aria-hidden="true">…</li>` + row(rk[i], rows[i], t, true); }
    else { const n = await myOverallRank(); if (n) h += `<li class="lb-gap" aria-hidden="true">…</li>` + row(n, { uid: user.uid, name: me.name, total: me.total, solves: me.solves, time: me.time }, t, true); }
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
function accHtml() {
  if (!user) return `<h2 class="head">sıralamaya katıl</h2>
    <p class="lb-note">oyun hesapsız da oynanır. sıralamada görünmek için giriş yap; bu tarayıcıda kapanan vakaların puanı da gelir.</p>
    <div class="lb-acts"><button class="btn ink" type="button" id="lbGoogle">google ile gir</button></div>
    <form class="lb-form" id="lbMailF"><input type="email" id="lbMail" placeholder="e-posta adresin" autocomplete="email" required aria-label="e-posta adresin"><button class="btn" type="submit">giriş bağlantısı gönder</button></form>`;
  if (!me) return `<h2 class="head">adını seç</h2>
    <p class="lb-note">sıralamada bu ad görünür. 3–16 karakter: küçük harf, rakam, nokta ya da alt çizgi. sonradan değiştirilemez.</p>
    <form class="lb-form" id="lbNameF"><input id="lbName" maxlength="16" autocomplete="nickname" autocapitalize="none" spellcheck="false" required aria-label="ad"><button class="btn ink" type="submit">kaydet</button>
      <label class="lb-chk"><input type="checkbox" id="lbNews"><span>yeni vakalar ve duyurular için ara sıra e-posta almak istiyorum. (isteğe bağlı, istediğin an kapatabilirsin.)</span></label>
      <p class="lb-note">kaydederek <a href="gizlilik/" target="_blank" rel="noopener">gizlilik metnini</a> okuduğunu kabul edersin.</p></form>
    <button class="link" type="button" id="lbOut">çıkış yap<span class="ar" aria-hidden="true">→</span></button>`;
  return `<h2 class="head">hesap</h2>
    <p class="lb-note">sıralamada <b>${esc(me.name)}</b> olarak görünüyorsun.</p>
    <button class="link" type="button" role="switch" id="lbNewsT" aria-checked="${news}">duyuru e-postaları<span class="sw"></span></button>
    <button class="link" type="button" id="lbOut">çıkış yap<span class="ar" aria-hidden="true">→</span></button>
    <button class="link" type="button" id="lbDel">hesabımı sil<span class="ar" aria-hidden="true">→</span></button>`;
}
function bindAcc() {
  const on = (id, ev, f) => { const e = $(id); if (e) e[ev] = f; };
  on('#lbGoogle', 'onclick', async () => {
    try { await fb.signInWithPopup(fb.auth, new fb.GoogleAuthProvider()); }
    catch (e) { if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') toast('giriş yapılamadı. yeniden dene.'); }
  });
  on('#lbMailF', 'onsubmit', async e => {
    e.preventDefault(); if (busy) return; busy = true;
    const mail = $('#lbMail').value.trim();
    try {
      await fb.sendSignInLinkToEmail(fb.auth, mail, { url: location.origin + location.pathname + '#siralama', handleCodeInApp: true });
      localStorage.setItem(MAIL_KEY, mail); toast('bağlantı gönderildi. e-postana bak.');
    } catch (e) { toast('bağlantı gönderilemedi. adresi kontrol et.'); }
    busy = false;
  });
  on('#lbNameF', 'onsubmit', async e => {
    e.preventDefault(); if (busy) return;
    const n = $('#lbName').value.trim().toLocaleLowerCase('tr');
    if (!NAME_RE.test(n)) { toast('3–16 karakter: küçük harf, rakam, nokta ya da alt çizgi.'); return; }
    if (bad(n)) { toast('bu ad kullanılamaz.'); return; }
    busy = true;
    try {
      const b = fb.writeBatch(fb.db);
      b.set(fb.doc(fb.db, 'names', n), { uid: user.uid });
      b.set(fb.doc(fb.db, 'users', user.uid), { name: n, total: 0, solves: 0, time: 0, last: '', at: fb.serverTimestamp() });
      const nw = !!$('#lbNews').checked;
      b.set(fb.doc(fb.db, 'private', user.uid), { mail: user.email || '', news: nw, at: fb.serverTimestamp() });
      await b.commit();
      me = { name: n, total: 0, solves: 0, time: 0 }; news = nw;
      toast('hoş geldin, ' + n + '.'); render(); syncAll();
    } catch (e) { toast('bu ad alınmış. başka bir ad dene.'); }
    busy = false;
  });
  on('#lbOut', 'onclick', () => fb.signOut(fb.auth));
  on('#lbNewsT', 'onclick', async () => {
    const v = !news;
    try { await fb.setDoc(fb.doc(fb.db, 'private', user.uid), { mail: user.email || '', news: v, at: fb.serverTimestamp() }); news = v; render(); toast(v ? 'duyuru e-postaları açık.' : 'duyuru e-postaları kapandı.'); }
    catch (e) { toast('kaydedilemedi. yeniden dene.'); }
  });
  on('#lbDel', 'onclick', delAccount);
}
async function delAccount() {
  if (!confirm('hesabın, adın ve sıralamadaki bütün puanların silinecek. bu tarayıcıdaki ilerlemen kalır. emin misin?')) return;
  try {
    const sol = await fb.getDocs(fb.query(fb.collection(fb.db, 'solves'), fb.where('uid', '==', user.uid)));
    const b = fb.writeBatch(fb.db);
    sol.docs.forEach(d => b.delete(d.ref));
    b.delete(fb.doc(fb.db, 'names', me.name));
    b.delete(fb.doc(fb.db, 'private', user.uid));
    b.delete(fb.doc(fb.db, 'users', user.uid));
    await b.commit();
    localStorage.removeItem(upKey());
    await fb.deleteUser(user).catch(() => fb.signOut(fb.auth));
    toast('hesabın silindi.');
  } catch (e) { toast('silinemedi. çıkış yapıp yeniden girince tekrar dene.'); }
}
// kısa bir kaba söz süzgeci (ad içinde geçiyorsa reddedilir)
const BAD = ['amk', 'aq', 'orospu', 'piç', 'pic', 'sik', 'yarak', 'yarrak', 'amcık', 'amcik', 'göt', 'got', 'ibne', 'kahpe', 'pezevenk', 'gavat', 'fuck', 'shit', 'admin', 'korenokta', 'kornokta'];
const bad = n => { const s = n.replace(/[._0-9]/g, ''); return BAD.some(w => w.length <= 4 ? s === w : s.includes(w)); };

addEventListener('hashchange', () => setTimeout(render));
boot().catch(() => { fb = null; const el = $('#rankBody'); if (el) el.innerHTML = `<p class="lb-note">sıralama şu an yüklenemedi.</p>`; });
