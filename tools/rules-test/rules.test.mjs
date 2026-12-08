// firestore.rules saldırı testleri: Firebase emülatöründe sahte ve kötü niyetli istekleri dener.
// çalıştırma (Java gerekir): cd tools/rules-test && npm install && npm test
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, collection, query, where, orderBy, limit, increment, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({
  projectId: 'demo-kor-nokta',
  firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8') },
});
const pad = n => String(n).padStart(2, '0');
const dKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const TODAY = dKey(new Date());

let pass = 0, fail = 0;
async function t(name, fn) {
  try { await fn(); pass++; console.log('  ✓', name); }
  catch (e) { fail++; console.log('  ✗', name, '\n     ', String(e.message || e).split('\n')[0]); }
}
const db = (uid, email, verified = true) => (uid ? env.authenticatedContext(uid, { email: email || uid + '@ornek.com', email_verified: verified }) : env.unauthenticatedContext()).firestore();

function register(f, uid, name, extra = {}) {
  const b = writeBatch(f);
  b.set(doc(f, 'names', name), { uid });
  b.set(doc(f, 'users', uid), { name, total: 0, solves: 0, time: 0, last: '', at: serverTimestamp(), ...extra });
  return b.commit();
}
function solve(f, uid, name, key, score, time, day = null, o = {}) {
  const b = writeBatch(f);
  b.set(doc(f, 'solves', (o.id || uid + '_' + key)), { uid: o.uid || uid, name, case: key, score, time, day, at: serverTimestamp(), ...(o.extra || {}) });
  if (!o.noUser) b.update(doc(f, 'users', o.userDoc || uid), { total: increment(o.total ?? score), solves: increment(1), time: increment(time), last: key, at: serverTimestamp() });
  return b.commit();
}

async function fresh() {
  await env.clearFirestore();
  const a = db('alice'), b = db('bob');
  await register(a, 'alice', 'alice');
  await register(b, 'bob', 'bob');
  return { a, b };
}

console.log('hesap ve ad');
await t('geçerli kayıt kabul edilir', async () => { await env.clearFirestore(); await assertSucceeds(register(db('alice'), 'alice', 'alice.1')); });
await t('alınmış ad reddedilir', async () => { await assertFails(register(db('bob'), 'bob', 'alice.1')); });
await t('aynı hesap ikinci ad alamaz', async () => { await assertFails(register(db('alice'), 'alice', 'baska')); });
await t('büyük harfli ad reddedilir', async () => { await assertFails(register(db('c1'), 'c1', 'Kerem')); });
await t('kod içeren ad reddedilir', async () => { await assertFails(register(db('c2'), 'c2', '<img onerror=x>')); });
await t('17 karakterlik ad reddedilir', async () => { await assertFails(register(db('c3'), 'c3', 'a'.repeat(17))); });
await t('puanla başlayan hesap reddedilir', async () => { await assertFails(register(db('c4'), 'c4', 'hileci', { total: 5000 })); });
await t('fazladan alanlı hesap reddedilir', async () => { await assertFails(register(db('c5'), 'c5', 'admin.x', { admin: true })); });
await t('giriş yapmamış biri hesap açamaz', async () => { await assertFails(register(db(null), 'c6', 'anonim')); });
await t('başkası adına hesap açılamaz', async () => { const f = db('mallory'); const b = writeBatch(f); b.set(doc(f, 'names', 'kurban'), { uid: 'victim' }); b.set(doc(f, 'users', 'victim'), { name: 'kurban', total: 0, solves: 0, time: 0, last: '', at: serverTimestamp() }); await assertFails(b.commit()); });
await t('e-postası doğrulanmamış hesap kayıt olamaz', async () => { await assertFails(register(db('u1', null, false), 'u1', 'sahte.1')); });
await t('ad kaydı tek başına yazılamaz (hesapsız ad kapma)', async () => { const f = db('d1'); await assertFails(setDoc(doc(f, 'names', 'kapilmis'), { uid: 'd1' })); });

console.log('puan gönderme');
let s = await fresh();
await t('arşiv vakası kabul edilir', async () => { await assertSucceeds(solve(s.a, 'alice', 'alice', '32', 150, 40)); });
await t('giriş vakası (1–14) reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', '14', 150, 40)); });
await t('toplam doğru artar', async () => { const u = (await getDoc(doc(s.a, 'users', 'alice'))).data(); if (u.total !== 150 || u.solves !== 1 || u.time !== 40) throw new Error(JSON.stringify(u)); });
await t('aynı vaka ikinci kez sayılmaz', async () => { await assertFails(solve(s.a, 'alice', 'alice', '32', 300, 5)); });
await t('351 puan reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', '33', 351, 5)); });
await t('19 puan reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', '33', 19, 5)); });
await t('küsuratlı puan reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', '33', 100.5, 5)); });
await t('negatif süre reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', '33', 100, -1)); });
await t('geçersiz vaka anahtarı reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', '../users/bob', 100, 5)); });
await t('olmayan arşiv vakası (301) reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', '301', 100, 5)); });
await t('dört haneli vaka numarası reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', '9999', 100, 5)); });
await t('sıfır numaralı vaka reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', '0', 100, 5)); });
await t('86.401 saniye reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', '23', 100, 86401)); });
await t('toplam güncellenmeden çözüm yazılamaz', async () => { await assertFails(solve(s.a, 'alice', 'alice', '34', 100, 5, null, { noUser: true })); });
await t('çözümsüz toplam artırılamaz', async () => { await assertFails(updateDoc(doc(s.a, 'users', 'alice'), { total: increment(300), solves: increment(1), time: increment(5), last: '15', at: serverTimestamp() })); });
await t('toplam puandan fazla artırılamaz', async () => { await assertFails(solve(s.a, 'alice', 'alice', '16', 100, 5, null, { total: 999 })); });
await t('ad değiştirilemez', async () => { await assertFails(updateDoc(doc(s.a, 'users', 'alice'), { name: 'yeni.ad' })); });
await t('toplam elle sıfırlanamaz', async () => { await assertFails(updateDoc(doc(s.a, 'users', 'alice'), { total: 0 })); });
await t('çözüme fazladan alan eklenemez', async () => { await assertFails(solve(s.a, 'alice', 'alice', '17', 100, 5, null, { extra: { hack: 1 } })); });
await t('çözümde başkasının adı kullanılamaz', async () => { await assertFails(solve(s.a, 'alice', 'bob', '18', 100, 5)); });
await t('giriş yapmamış biri puan yazamaz', async () => { await assertFails(solve(db(null), 'alice', 'alice', '19', 100, 5)); });

console.log('başkasının kaydı');
await t('bob, alice adına çözüm yazamaz', async () => { await assertFails(solve(s.b, 'alice', 'alice', '20', 100, 5)); });
await t('bob, alice’in toplamını değiştiremez', async () => { await assertFails(updateDoc(doc(s.b, 'users', 'alice'), { total: increment(1) })); });
await t('bob, alice’in çözümünü silemez', async () => { await assertFails(deleteDoc(doc(s.b, 'solves', 'alice_12'))); });
await t('bob, alice’in adını silemez', async () => { await assertFails(deleteDoc(doc(s.b, 'names', 'alice'))); });
await t('bob, alice’in hesabını silemez', async () => { await assertFails(deleteDoc(doc(s.b, 'users', 'alice'))); });
await t('bob kendi kaydını alice’in toplamına bağlayamaz', async () => { await assertFails(solve(s.b, 'bob', 'bob', '21', 100, 5, null, { userDoc: 'alice' })); });

console.log('günün vakası');
s = await fresh();
await t('bugünün vakası bugün kabul edilir', async () => { await assertSucceeds(solve(s.a, 'alice', 'alice', 'd' + TODAY, 140, 30, TODAY)); });
await t('eski günün vakası günlük sıralamaya yazılamaz', async () => { await assertFails(solve(s.a, 'alice', 'alice', 'd2020-01-01', 140, 30, '2020-01-01')); });
await t('gelecek günün vakası yazılamaz', async () => { await assertFails(solve(s.a, 'alice', 'alice', 'd2099-01-01', 140, 30, '2099-01-01')); });
await t('gün ile vaka uyuşmazsa reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', '22', 140, 30, TODAY)); });
await t('başlangıçtan önceki gün genel sıralamaya da yazılamaz', async () => { await assertFails(solve(s.a, 'alice', 'alice', 'd2020-01-02', 140, 30, null)); });
await t('gelecek gün genel sıralamaya yazılamaz', async () => { await assertFails(solve(s.a, 'alice', 'alice', 'd2099-01-01', 140, 30, null)); });
await t('geçersiz tarih (13. ay) reddedilir', async () => { await assertFails(solve(s.a, 'alice', 'alice', 'd2026-13-01', 140, 30, null)); });
await t('eski günün vakası genel sıralamaya girer', async () => { await assertSucceeds(solve(s.a, 'alice', 'alice', 'd2026-12-03', 140, 30, null)); });

console.log('e-posta ve izin');
s = await fresh();
await t('kendi iznini yazar', async () => { await assertSucceeds(setDoc(doc(s.a, 'private', 'alice'), { mail: 'alice@ornek.com', news: true, at: serverTimestamp() })); });
await t('kendi kaydını okur', async () => { await assertSucceeds(getDoc(doc(s.a, 'private', 'alice'))); });
await t('başkası e-postayı okuyamaz', async () => { await assertFails(getDoc(doc(s.b, 'private', 'alice'))); });
await t('giriş yapmamış biri e-postayı okuyamaz', async () => { await assertFails(getDoc(doc(db(null), 'private', 'alice'))); });
await t('e-posta listesi toplu okunamaz', async () => { await assertFails(getDocs(collection(s.b, 'private'))); });
await t('izne fazladan alan eklenemez', async () => { await assertFails(setDoc(doc(s.a, 'private', 'alice'), { mail: 'alice@ornek.com', news: true, x: 1, at: serverTimestamp() })); });
await t('izin evet/hayır olmalı', async () => { await assertFails(setDoc(doc(s.a, 'private', 'alice'), { mail: 'alice@ornek.com', news: 'evet', at: serverTimestamp() })); });
await t('başkasının iznine yazılamaz', async () => { await assertFails(setDoc(doc(s.b, 'private', 'alice'), { mail: 'bob@ornek.com', news: true, at: serverTimestamp() })); });
await t('doğrulanmamış hesap izin yazamaz', async () => { const f = db('u2', 'kurban@ornek.com', false); await assertFails(setDoc(doc(f, 'private', 'u2'), { mail: 'kurban@ornek.com', news: true, at: serverTimestamp() })); });
await t('başka e-posta yazılamaz', async () => { await assertFails(setDoc(doc(s.a, 'private', 'alice'), { mail: 'baska@ornek.com', news: true, at: serverTimestamp() })); });

console.log('herkese açık okuma');
await t('sıralama (ilk 50) herkese açık', async () => { await assertSucceeds(getDocs(query(collection(db(null), 'users'), where('total', '>', 0), orderBy('total', 'desc'), limit(50)))); });
await t('günün ilk 50si herkese açık', async () => { await assertSucceeds(getDocs(query(collection(db(null), 'solves'), where('day', '==', TODAY), limit(50)))); });
await t('sınırsız çözüm listesi okunamaz', async () => { await assertFails(getDocs(collection(db(null), 'solves'))); });
await t('51 kayıtlık liste okunamaz', async () => { await assertFails(getDocs(query(collection(db(null), 'users'), limit(51)))); });
await t('ad listesi toplu okunamaz', async () => { await assertFails(getDocs(query(collection(db(null), 'names'), limit(10)))); });
await t('tek kayıt herkese açık', async () => { await assertSucceeds(getDoc(doc(db(null), 'users', 'alice'))); });

console.log('hesap silme');
s = await fresh();
await solve(s.a, 'alice', 'alice', '31', 100, 10);
await t('hesap kendi çözümlerini 50şer listeler', async () => { await assertSucceeds(getDocs(query(collection(s.a, 'solves'), where('uid', '==', 'alice'), limit(50)))); });
await t('hesap dururken ad silinemez', async () => { await assertFails(deleteDoc(doc(s.a, 'names', 'alice'))); });
await t('hesap dururken çözüm silinemez (tekrar puan alma)', async () => { await assertFails(deleteDoc(doc(s.a, 'solves', 'alice_31'))); });
await t('her şey birlikte silinir', async () => {
  const b = writeBatch(s.a);
  b.delete(doc(s.a, 'solves', 'alice_31')); b.delete(doc(s.a, 'names', 'alice')); b.delete(doc(s.a, 'private', 'alice')); b.delete(doc(s.a, 'users', 'alice'));
  await assertSucceeds(b.commit());
});
await t('silinen ad yeniden alınabilir', async () => { await assertSucceeds(register(db('yeni'), 'yeni', 'alice')); });
// istemci 400'erli partilerle siler: ilk partide hesap kayıtları, sonrakilerde kalan çözümler
await t('çok çözümlü hesap 400lük partilerle silinir', async () => {
  const c = db('carol'); await register(c, 'carol', 'carol');
  await env.withSecurityRulesDisabled(async x => {
    const f = x.firestore();
    for (let i = 0; i < 405; i += 100) { const b = writeBatch(f); for (let j = i; j < Math.min(i + 100, 405); j++) b.set(doc(f, 'solves', 'carol_' + j), { uid: 'carol', name: 'carol', case: String(j), score: 100, time: 10, day: null }); await b.commit(); }
  });
  const b1 = writeBatch(c);
  for (let j = 0; j < 400; j++) b1.delete(doc(c, 'solves', 'carol_' + j));
  b1.delete(doc(c, 'names', 'carol')); b1.delete(doc(c, 'private', 'carol')); b1.delete(doc(c, 'users', 'carol'));
  await assertSucceeds(b1.commit());
  const b2 = writeBatch(c);
  for (let j = 400; j < 405; j++) b2.delete(doc(c, 'solves', 'carol_' + j));
  await assertSucceeds(b2.commit());
});

await env.cleanup();
console.log(`\n${pass} geçti, ${fail} kaldı`);
process.exit(fail ? 1 : 0);
