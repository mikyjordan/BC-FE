/**
 * App iOS (Capacitor). L'app è un contenitore nativo che apre il sito di BusterCinema a schermo
 * intero: stesse pagine, stesso login, nessuna logica duplicata. Ogni aggiornamento del sito
 * arriva subito anche nell'app, senza pubblicare una nuova versione.
 *
 * Si configura in mobile.config.json:
 *   appId    → identificativo dell'app (Bundle ID), lo stesso registrato su developer.apple.com
 *   appName  → nome sotto l'icona
 *   siteUrl  → indirizzo del sito che l'app apre (es. https://bustercinema.it)
 */
import { readFileSync } from 'node:fs';
import type { CapacitorConfig } from '@capacitor/cli';

const mobile = JSON.parse(readFileSync(new URL('./mobile.config.json', import.meta.url), 'utf8')) as {
  appId: string;
  appName: string;
  siteUrl: string;
};
const site = new URL(mobile.siteUrl);

const config: CapacitorConfig = {
  appId: mobile.appId,
  appName: mobile.appName,
  // Copia locale del sito: si vede solo se il server non risponde (vedi public/offline.html).
  webDir: 'build',
  server: {
    url: site.origin,
    // http consentito solo se il sito non è ancora in https (es. rete di casa)
    cleartext: site.protocol === 'http:',
    allowNavigation: [site.host],
    errorPath: 'offline.html',
  },
  ios: {
    // Il sito gestisce da solo le zone sicure dell'iPhone (notch, barra in basso).
    contentInset: 'never',
    backgroundColor: '#351789',
    limitsNavigationsToAppBoundDomains: false,
  },
};

export default config;
