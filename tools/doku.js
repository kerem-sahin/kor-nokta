// Riso doku görsellerini üretir (döşenebilir PNG). Bağımlılık yok.
// Kullanım: node tools/doku.js  →  doku/*.png
// Görseller mask-image olarak kullanılır: yalnız alfa kanalı önemlidir (beyaz + alfa).
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const OUT = path.join(__dirname, '..', 'doku');

// ---- PNG yazıcı ----
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = b => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
function png(file, W, H, alpha) { // alpha: Float32Array 0..1, beyaz piksel
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 4 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const o = y * (W * 4 + 1) + 1 + x * 4, a = Math.round(Math.max(0, Math.min(1, alpha[y * W + x])) * 255);
      raw[o] = raw[o + 1] = raw[o + 2] = 255; raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
  const buf = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(path.join(OUT, file), buf);
  let s = 0; for (const v of alpha) s += v;
  console.log(file.padEnd(16), `${W}×${H}`, `${(buf.length / 1024).toFixed(0)} KB`, `ortalama kaplama %${(100 * s / alpha.length).toFixed(1)}`);
}

// ---- döşenebilir gürültü ----
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const sm = t => t * t * (3 - 2 * t);
function valueNoise(W, H, cell, rnd) { // W ve H, cell'in katı olmalı → kenarlar birleşir
  const gx = W / cell, gy = H / cell, g = new Float32Array(gx * gy).map(rnd), out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
    const v = (i, j) => g[((j % gy) * gx) + (i % gx)];
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * tx, b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * tx;
    out[y * W + x] = a + (b - a) * ty;
  }
  return out;
}
function blur(W, H, a, r) { // döşenebilir kutu bulanıklığı
  const t = new Float32Array(W * H), o = new Float32Array(W * H), n = 2 * r + 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -r; k <= r; k++) s += a[y * W + ((x + k + W) % W)]; t[y * W + x] = s / n; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[((y + k + H) % H) * W + x]; o[y * W + x] = s / n; }
  return o;
}
const ss = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

// ---- 1. mürekkep tanesi ----
// Gerçek riso: dolu alanda küçük kâğıt beyazı benekler; benek yoğunluğu lekeler halinde değişir.
function grain(file, seed, holes, soft, tone) { // holes: kâğıdın görüneceği oran; tone: mürekkep yoğunluğu dalgalanması
  const W = 512, H = 512, rnd = mulberry32(seed);
  const blot = valueNoise(W, H, 128, rnd), blot2 = valueNoise(W, H, 32, rnd);
  const white = new Float32Array(W * H).map(rnd);
  const fine = blur(W, H, white, 1);               // ~3 px'lik tane
  const score = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) score[i] = fine[i] * 0.7 + white[i] * 0.3 + (blot[i] * 0.7 + blot2[i] * 0.3 - 0.5) * 0.22; // lekeli yoğunluk
  const thr = Float32Array.from(score).sort()[Math.floor(W * H * (1 - holes))];
  png(file, W, H, score.map((n, i) => (1 - ss(thr - soft, thr + soft, n)) * (1 - tone * ss(0.35, 0.75, blot[i] * 0.8 + blot2[i] * 0.2)))); // pastel: mürekkep yer yer incelir
}

// ---- 2. raster (yarım ton) ----
// 45° ızgara; nokta kenarları mürekkep yayılması gibi hafif düzensiz.
function halftone(file, seed, cover) {
  const a = 6, W = 240, H = 240, rnd = mulberry32(seed); // kafes vektörleri (a,a),(a,-a): 240, 2a'nın katı → döşenir
  const edge = blur(W, H, new Float32Array(W * H).map(rnd), 1);
  const r = Math.sqrt(cover * 2 * a * a / Math.PI);       // hücre alanı 2a²
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // en yakın kafes noktası: u=(x+y)/2a, v=(x-y)/2a döndürülmüş koordinat
    const u = (x + y) / (2 * a), v = (x - y) / (2 * a), ru = Math.round(u), rv = Math.round(v);
    const cx = (ru + rv) * a, cy = (ru - rv) * a, d = Math.hypot(x - cx, y - cy);
    const rr = r + (edge[y * W + x] - 0.5) * 1.6;
    out[y * W + x] = 1 - ss(rr - 0.7, rr + 0.7, d);
  }
  png(file, W, H, out);
}

// ---- 3. kâğıt lifi ----
// Neredeyse görünmez: düşük alfa, yatay uzamış lifler. Koyu mürekkep olarak üstüne konur.
function paper(file, seed) {
  const W = 256, H = 256, rnd = mulberry32(seed);
  const n1 = valueNoise(W, H, 64, rnd), n2 = valueNoise(W, H, 8, rnd), w = new Float32Array(W * H).map(rnd);
  const out = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) out[i] = (n1[i] * 0.35 + n2[i] * 0.35 + w[i] * 0.3) * 0.09;
  png(file, W, H, out);
}

fs.mkdirSync(OUT, { recursive: true });
grain('tane.png', 7, 0.08, 0.03, 0.16);         // başlık, damga, büyük alanlar
grain('tane-hafif.png', 11, 0.035, 0.025, 0.07);  // tahta taşları
halftone('raster-30.png', 3, 0.30);
halftone('raster-55.png', 5, 0.55);
paper('kagit.png', 19);
