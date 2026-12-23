# Nakupovalni seznam

Spletna aplikacija za iPhone. Shraniš recepte, izbereš, kaj boš kuhal, in aplikacija sestavine združi v en nakupovalni seznam, urejen po oddelkih trgovine.

- **Vnos recepta:** povezava do spletne strani, fotoaparat, slika iz galerije (tudi več hkrati), prilepljeno besedilo ali ročni vpis. Shranijo se samo ime, porcije in sestavine, brez postopka.
- **Urejanje sestavin:** pred shranjevanjem in kadarkoli pozneje v stolpcih količina, enota in sestavina popraviš, kar želiš; vrstico dodaš ali odstraniš.
- **Sestavine brez količine** (»cimet«, »malo mleka«, tudi »0 rum«) dobijo privzeto: ščepec za začimbe, žlica za tekočine in shrambo, šopek za zelišča, sicer 1 kos. Te količine se med recepti ne seštevajo: malo limonine lupinice v treh receptih je ena limona, malo mleka ob 2 dl mleka pa ne spremeni ničesar. Sok in lupinica se računata iz iste limone (45 ml soka na limono). »1 vrečka limonine lupinice« je svoj izdelek; pri limoni lahko izbereš »Lupinico kupujem v vrečki« in to velja za vse recepte. Pravila so v `DEF` in `DEF_CAT` v `app.js`.
- **Seštevanje:** »250 g moke« in »moka 100 g« postaneta »Moka 350 g«. Aplikacija razume slovenske sklone, decimalno vejico, ulomke (½, 1 1/2), razpone (2–3; upošteva večjo številko) ter enote od mg do žlic in ščepcev. Enote, ki jih ni mogoče pretvoriti, izpiše posebej (»250 g + 1 žlica«).
- **Porcije:** pri vsakem izbranem receptu nastaviš število porcij, količine se preračunajo.
- **V trgovini:** tapneš izdelek, ko je v košarici. Če pozneje dodaš recept in se količina poveča, se izdelek spet odpre.
- **Vedno imam doma:** sol, poper in podobno je na seznamu ločeno.
- **Vsi podatki samo na napravi** (localStorage), brez strežnika; ročni izvoz/uvoz kopije v Nastavitvah.
- Brez build koraka: čisti HTML, CSS in JS. Deluje tudi brez povezave (service worker).

## Struktura

| Datoteka | Namen |
|---|---|
| `index.html` | ogrodje strani |
| `style.css` | videz (svetla in temna tema) |
| `app.js` | vsa logika: pogledi, shramba, slovar živil, razčlenjevanje sestavin, uvoz |
| `ocr/` | branje besedila s slik (tesseract.js 7.0.0, tesseract.js-core 7.0.0, slovenski model `4.0.0_best_int`) |
| `sw.js` | predpomnilnik za delovanje brez povezave; ob spremembah povečaj `VERSION`, ob menjavi datotek v `ocr/` pa `OCR` |
| `vercel.json` | glave (kamera, predpomnjenje) |
| `bs-config.cjs` | lokalni razvoj: strežnik z osveževanjem in samodejnim `git pull` |

## Kako deluje uvoz

- **Povezava:** brskalnik tujih strani ne sme brati neposredno (CORS), zato gre **naslov strani** prek javnih bralnikov; po vrsti: neposredno, `r.jina.ai`, `allorigins.win`, `codetabs.com` (seznam `READERS` v `app.js`). Najprej se uporabijo podatki schema.org/Recipe, sicer se sestavine poiščejo v besedilu strani. Če branje ne uspe, kopiraj besedilo recepta in uporabi **Prilepi**.
- **Slika:** besedilo prebere Tesseract na napravi, slika je ne zapusti. Ob prvi uporabi se prenese približno 5 MB, potem deluje tudi brez povezave.
- **Neznana živila** pristanejo v oddelku »Drugo«. Oddelek spremeniš pri izdelku (gumb ⋯) in se zapomni. Nova živila dodaš v `DICT` v `app.js`.

## Lokalno (z avtomatskim osveževanjem)

```bash
npx --yes browser-sync start --config bs-config.cjs
```

V PowerShellu namesto `npx` napiši `npx.cmd`. Odpri http://localhost:5173.

`bs-config.cjs` streže datoteke brez predpomnjenja, vsakih 5 s naredi `git pull --ff-only` in ob vsaki spremembi osveži brskalnik (brez samodejnega pull-a: `NO_PULL=1`). Na `localhost` se service worker ne registrira (da ne predpomni starih datotek).

## Deploy na Vercel

1. Na vercel.com → **Add New… → Project** → uvozi ta GitHub repozitorij.
2. Framework preset: **Other**. Build command: prazno. Output directory: `.` (koren). Brez okoljskih spremenljivk.
3. Deploy. Vsak push na `main` se objavi samodejno.

## Na iPhonu

Odpri URL v Safariju → **Deli → Dodaj na začetni zaslon**. Tako aplikacija dela kot samostojna in iOS podatkov ne briše. Kljub temu občasno naredi varnostno kopijo (Nastavitve → Izvozi).

## Podatkovni model (localStorage, predpona `ns:`)

- `ns:recipes` – `{ [id]: {id, name, servings (ali null), lines:[vrstica sestavine], url, source:'roka'|'url'|'slika'|'besedilo', created, updated} }`. Sestavine so shranjene kot besedilo in se razčlenijo sproti; vrstica, ki se konča z dvopičjem, je podnaslov, vprašaj na začetku (`?1 ščepec cimet`) pa pomeni privzeto količino.
- `ns:plan` – `[{id (recept), n}]`; `n` je število porcij, pri receptu brez porcij pa večkratnik
- `ns:list` – `{extras:[{id, text}], done, removed, need}`; `done` in `removed` sta `{ [ključ živila]: {enota: količina ob oznaki} }`, `need` so živila iz »Vedno imam doma«, ki jih je tokrat treba kupiti. Sam seznam se vedno izračuna iz `plan` in `extras`.
- `ns:cats` – `{ [ključ živila]: oddelek }`, ročno izbrani oddelki
- `ns:settings` – `{pantry:[ime], lastExport, bag:{limona:true}}` (`bag`: lupinica se kupuje v vrečki)
- `ns:draft` – nedokončan recept, sestavine kot `rows:[{q, u, t, h, a, raw}]` (količina, enota, ime, podnaslov, privzeta količina) (obstane, če se aplikacija zapre)

Izvoz: `{app:'nakupovalni-seznam', v:1, exported, data}`.
