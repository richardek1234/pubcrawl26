# Pub Crawl

Webová appka pre teamy na pubcrawle: team zadá svoje heslo a uvidí svoje úlohy a body.
Jednorazové úlohy majú okrúhly checkbox, opakovateľné majú počítadlo − / +.

Pri prvom prihlásení sa team musí dohodnúť na názve: prvý, kto zadá heslo, vyplní názov
a potvrdí ho. Od tej chvíle ho vidia všetci, ktorí zadajú rovnaké heslo. Neskôr sa dá
zmeniť cez ikonu ceruzky (znova s potvrdením).

Postup sa ukladá do **Firebase Firestore**, takže ho vidia všetky mobily v teame naraz.

Je to čisto statická stránka (HTML, CSS a JS bez buildu), takže beží na localhoste
aj na GitHub Pages.

## Štruktúra

```
index.html              – stránka (prihlásenie + úlohy)
css/style.css           – vzhľad
js/app.js               – logika (prihlásenie, body, vykreslenie)
js/store.js             – ukladanie postupu (Firebase alebo localStorage)
js/map.js               – mapa trasy teamu (Leaflet + OpenStreetMap)
js/hash.js              – hashovanie hesiel
js/firebase-config.js   – ⭐ sem vložíš údaje z Firebase
data/config.js          – ⭐ sem patria úlohy a teamy
firestore.rules         – bezpečnostné pravidlá pre Firestore
tools/hash.html         – generátor hashov hesiel pre organizátorov
tools/reset_event.py    – reset databázy pred eventom (zmaže postup aj názvy teamov)
```

## Spustenie na localhoste

```bash
python -m http.server 8000
```

Potom otvor http://localhost:8000. Heslá teamov má organizátor (v repozitári sú len ich hashe).

Kým nie je vyplnený `js/firebase-config.js`, appka beží v **lokálnom režime** a postup
sa ukladá len v prehliadači. V pätičke stránky je vtedy napísané „Uložené len v tomto zariadení“.

## Zapnutie Firebase

1. Na https://console.firebase.google.com vytvor nový projekt (Google Analytics netreba).
2. Choď do **Build → Firestore Database → Create database**, zvoľ lokalitu `eur3`
   alebo `europe-west` a režim *production mode*.
3. V záložke **Firestore → Rules** prepíš obsah súborom `firestore.rules` a daj **Publish**.
4. V **Project settings (⚙) → General → Your apps → Web `</>`** zaregistruj appku
   (Hosting netreba).
5. Skopírovaný objekt `firebaseConfig` vlož do `js/firebase-config.js`
   namiesto `null`, do premennej `window.FIREBASE_CONFIG`.

Údaje z Firebase configu nie sú tajné a môžu byť verejne na GitHube.

### Ako je to zabezpečené

Postup teamu je v dokumente `events/{eventId}/progress/{kľúč}`, kde kľúč je SHA-256
z hesla teamu. Je to iný hash než ten v `data/config.js`, takže sa nedá odvodiť
z verejných súborov. Pravidlá zakazujú výpis kolekcie, takže kto nepozná heslo,
nevie postup teamu ani nájsť, ani prepísať. Na pubcrawl to stačí.

Ak zmeníš `eventId` v `data/config.js`, začne sa s čistou tabuľou.

## Reset pred začiatkom eventu

Po testovaní zmažeš všetky dáta (postup aj názvy teamov) a odhlásiš všetky zariadenia jedným príkazom:

```bash
python tools/reset_event.py
```

Skript najprv vypíše, čo je v databáze, a vypýta si potvrdenie (napíšeš `reset`).
Ďalšie možnosti:
- `--dry-run` – len ukáže stav, nič nezmaže (hodí sa aj ako rýchly prehľad teamov)
- `--yes` – zmaže bez potvrdenia
- `--all` – zmaže dáta všetkých eventov, aj testovacie

Všetci sa po resete vrátia na obrazovku s heslom: otvorené appky hneď a vypnuté telefóny
pri ďalšom otvorení stránky. (Skript zapíše nový „reset kód“ do `meta/reset`; appka si ho
pamätá z prihlásenia a keď sa zmení, odhlási sa.)

**Jednorazová príprava:**
1. Nainštaluj knižnicu: `pip install firebase-admin`
2. V Firebase konzole choď do **⚙ Project settings → Service accounts →
   Generate new private key**.
3. Stiahnutý súbor ulož ako `tools/service-account.json`.
   Je v `.gitignore`. **Nikdy ho nedávaj na GitHub ani nikomu neposielaj**,
   dáva plný prístup k databáze.

## Body ostatných teamov

V hornej lište appky sú body ostatných teamov (obnovujú sa raz za minútu). Každá appka
pri zmene zapíše meno a súčet bodov svojho teamu do verejnej kolekcie
`events/{eventId}/scores`. Je to len orientačný údaj: bez prihlasovania ho technicky zdatný
účastník vie prepísať. Skutočný postup teamu je chránený heslom v `progress`.

## Mapa a trasy

Appka má dve sekcie: **Mapa** (otvorí sa pri prvom vstupe) a **Úlohy**.
Na mape sú očíslované bary v poradí trasy daného teamu. Pri každom bare je tlačidlo
**Navigovať**, ktoré otvorí pešiu navigáciu v Google Maps, a pod mapou je tlačidlo
**Celá trasa v Google Maps**. Netreba na to žiadny Google API kľúč.

1. Bary zapíš do `bars` v `data/config.js`: id, názov, adresu a súradnice. Súradnice zistíš
   v Google Maps tak, že klikneš pravým (na mobile podržíš prst) na miesto a klikneš na čísla.
2. Každému teamu nastav poradie barov v `route`, napríklad `["bar-c", "bar-a", "bar-b"]`.

Tlačidlo „moja poloha“ na mape funguje len cez https (GitHub Pages) alebo na localhoste.

## Pridanie úloh a teamov

1. Otvor `data/config.js`, v poli `tasks` sú popísané všetky polia úloh.
2. Heslá teamov vygeneruj cez `http://localhost:8000/tools/hash.html` a vygenerovaný
   blok vlož do poľa `teams`. Heslo v čitateľnej podobe do configu nepíš.
3. **Heslá teamov po začiatku eventu nemeň**, inak team príde o svoj postup
   (kľúč dokumentu sa odvodzuje z hesla).

## Nasadenie na GitHub Pages

1. Vytvor repo a pushni doň obsah tohto priečinka.
2. V repe choď do **Settings → Pages → Source: Deploy from a branch** a vyber `main` / `root`.
3. O chvíľu bude stránka na `https://<user>.github.io/<repo>/`.

## Čo ďalej

- Organizátorská stránka s rebríčkom teamov (vie prečítať postup všetkých teamov,
  keď pozná ich heslá).
