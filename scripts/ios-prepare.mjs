/**
 * Prepara il progetto iOS con i valori di mobile.config.json (Bundle ID e nome dell'app)
 * e il numero di build. Usato da "npm run ios:sync" e dalla build su Codemagic.
 *
 *   node scripts/ios-prepare.mjs [numeroBuild]
 */
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const mobile = JSON.parse(readFileSync(new URL('mobile.config.json', root), 'utf8'));
const build = process.argv[2];

if (!/^[A-Za-z0-9.-]+$/.test(mobile.appId)) throw new Error(`appId non valido in mobile.config.json: ${mobile.appId}`);
new URL(mobile.siteUrl); // errore chiaro se l'indirizzo non è valido

const pbxPath = new URL('ios/App/App.xcodeproj/project.pbxproj', root);
let pbx = readFileSync(pbxPath, 'utf8');
pbx = pbx.replace(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${mobile.appId};`);
if (build) {
  if (!/^\d+$/.test(build)) throw new Error(`Numero di build non valido: ${build}`);
  pbx = pbx.replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${build};`);
}
writeFileSync(pbxPath, pbx);

const plistPath = new URL('ios/App/App/Info.plist', root);
const plist = readFileSync(plistPath, 'utf8').replace(
  /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/,
  `$1${mobile.appName.replace(/[<&>]/g, '')}$2`,
);
writeFileSync(plistPath, plist);

console.log(`iOS: ${mobile.appName} (${mobile.appId}) → ${mobile.siteUrl}${build ? `, build ${build}` : ''}`);
