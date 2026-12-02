# App iOS di BusterCinema → TestFlight (senza Mac)

L'app iOS è un contenitore nativo (Capacitor) che apre il sito di BusterCinema a schermo intero:
stesse pagine, stesso login. Ogni aggiornamento del sito arriva subito anche nell'app; una nuova
build serve solo se cambi icona, nome, indirizzo del sito o impostazioni iOS.

La build si fa nel cloud con **Codemagic** (che ha i Mac) e viene caricata da sola su **TestFlight**.

## File del progetto

| File | A cosa serve |
|---|---|
| `mobile.config.json` | Bundle ID, nome dell'app e **indirizzo del sito** che l'app apre |
| `capacitor.config.ts` | Configurazione di Capacitor (legge `mobile.config.json`) |
| `ios/` | Progetto Xcode (icona, schermata di avvio, Info.plist) |
| `codemagic.yaml` | Build nel cloud e invio su TestFlight |
| `public/offline.html` | Pagina mostrata se il server non risponde |
| `scripts/ios-prepare.mjs` | Applica Bundle ID, nome e numero di build al progetto iOS |

## Cosa serve

1. **Apple Developer Program** (99 $/anno): https://developer.apple.com/programs/ — senza non si usa TestFlight.
2. Account gratuito **Codemagic**: https://codemagic.io (accesso con GitHub; il piano gratuito include minuti di build su Mac).
3. L'app **TestFlight** sull'iPhone (dall'App Store).

## 1. Indirizzo del sito

In `mobile.config.json` metti l'indirizzo con cui l'iPhone raggiunge il sito:

```json
{ "appId": "it.bustercinema.app", "appName": "BusterCinema", "siteUrl": "http://192.168.0.100:4000" }
```

- `http://192.168.0.100:4000` funziona **solo sulla rete di casa**.
- Per usarla ovunque (e per i tester esterni) serve un indirizzo pubblico **https**, es. `https://bustercinema.it`.
- Il Bundle ID (`appId`) deve essere uguale a quello registrato da Apple (passo 2).

## 2. Apple: Bundle ID e app

1. https://developer.apple.com/account → Certificates, IDs & Profiles → **Identifiers** → `+` → App IDs → App
   → Bundle ID **Explicit**: `it.bustercinema.app` → Continue → Register.
2. https://appstoreconnect.apple.com → App → `+` → **Nuova app**: piattaforma iOS, nome BusterCinema,
   lingua Italiano, Bundle ID quello appena creato, SKU `bustercinema`.
3. Nella pagina dell'app → Informazioni sull'app → copia l'**ID Apple** (un numero, es. `6740123456`).

## 3. Apple: chiave API per Codemagic

App Store Connect → Utenti e accesso → **Integrazioni** → App Store Connect API → `+`
→ nome `Codemagic`, accesso **App Manager** → Genera.
Scarica il file `.p8` (si scarica **una volta sola**) e annota **Issuer ID** e **Key ID**.

## 4. Codemagic

1. Accedi con GitHub e aggiungi il repository **BC-FE** (Add application → GitHub → BC-FE → tipo *Other*).
2. Team settings → **Integrations** → Developer Portal → Connect → nome **`BusterCinema`**
   (esattamente così: è il nome usato in `codemagic.yaml`), Issuer ID, Key ID e file `.p8`.
3. Chiave del certificato di distribuzione — sul server Ubuntu (o in Git Bash):
   ```bash
   ssh-keygen -t rsa -b 2048 -m PEM -f ios_distribution_key -q -N ""
   cat ios_distribution_key
   ```
   Conserva il file in un posto sicuro e **non metterlo in git**.
4. Nell'app su Codemagic → **Environment variables** → gruppo **`bustercinema_ios`**:
   - `CERTIFICATE_PRIVATE_KEY` = tutto il contenuto di `ios_distribution_key` (spunta **Secure**)
   - `APP_STORE_APPLE_ID` = l'ID Apple numerico del passo 2.3

## 5. Build e TestFlight

Su Codemagic → l'app → **Start new build** → workflow **iOS → TestFlight** → branch `main`.

In 10–20 minuti la build:
- compila il sito e il progetto iOS,
- crea (la prima volta) certificato e profilo di distribuzione,
- carica l'app su App Store Connect e la manda su TestFlight.

Il numero di build sale da solo a ogni build.

## 6. Installare sull'iPhone

1. App Store Connect → l'app → **TestFlight** → Test interni → `+` → crea un gruppo e aggiungi te stesso
   (il tuo Apple ID deve essere tra gli utenti di App Store Connect).
2. La prima volta Apple elabora la build (5–30 minuti) e può chiedere la conformità all'export:
   è già dichiarata nell'app (nessuna cifratura speciale).
3. Sull'iPhone apri **TestFlight**: compare BusterCinema → **Installa**.

Le build di TestFlight durano 90 giorni; per una nuova versione basta un'altra build su Codemagic.

## Note

- I test **interni** (fino a 100 persone del tuo account) non passano dalla revisione di Apple.
  I test **esterni** (link pubblico) richiedono la revisione beta e un sito **https**.
- Finché il sito è in `http` sulla rete di casa, l'iPhone deve essere collegato al Wi-Fi di casa;
  al primo avvio iOS chiede il permesso di accedere alla **rete locale**: rispondi *Consenti*.
- Se cambi `mobile.config.json`, icona o schermata di avvio, fai il push e una nuova build.
