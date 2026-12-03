// cases.js ve daily.js içeriğini JSON'a çevirir (iOS uygulamasının paketi için).
// Kullanım: node tools/export-json.js [çıktı klasörü]
//   varsayılan çıktı: ../kor-nokta-ios/KorNokta/Content  ->  cases.json, daily.json
// Vaka dosyalarına dokunmaz; yalnızca okur.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');

function load(file, name) {
  const w = {};
  new Function('window', fs.readFileSync(path.join(ROOT, file), 'utf8'))(w);
  if (!w[name]) throw new Error(`${file} içinde window.${name} bulunamadı`);
  return w[name];
}

const cases = load('cases.js', 'KN_CASES');
const daily = load('daily.js', 'KN_DAILY');

if (require.main === module) {
  const out = path.resolve(process.argv[2] || path.join(ROOT, '..', 'kor-nokta-ios', 'KorNokta', 'Content'));
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'cases.json'), JSON.stringify(cases) + '\n');
  fs.writeFileSync(path.join(out, 'daily.json'), JSON.stringify(daily) + '\n');
  console.log(`${cases.length} vaka ve ${daily.cases.length} gün (başlangıç ${daily.start}) -> ${out}`);
}

module.exports = { load, cases, daily };
