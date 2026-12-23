/* Nakupovalni seznam – vsi podatki ostanejo v brskalniku (localStorage). */
(() => {
'use strict';

const CATS = {
  zel: 'Sadje in zelenjava', meso: 'Meso in ribe', mleko: 'Mlečno in jajca', kruh: 'Kruh in pecivo', shr: 'Shramba',
  zac: 'Začimbe in peka', zam: 'Zamrznjeno', pij: 'Pijače', drugo: 'Drugo'
};
const PANTRY0 = ['voda', 'sol', 'poper'];

const svg = (d, s = 20, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  back: svg('<path d="M15 18l-6-6 6-6"/>', 18),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 20, 2.2),
  plusL: svg('<path d="M12 5v14M5 12h14"/>', 28, 2.4),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 20, 2.6),
  tick: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 15, 3.4),
  book: svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21a2 2 0 0 0 2 0h13M8 8h7M8 12h5"/>', 24),
  list: svg('<path d="M10 6h10M10 12h10M10 18h10M3.5 6l1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>', 24),
  cam: svg('<path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/>'),
  pic: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M4 18l5-5 4 4 3-3 4 4"/>'),
  paste: svg('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4a3 3 0 0 1 6 0v2H9zM9 11h6M9 15h4"/>'),
  pen: svg('<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>'),
  share: svg('<path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/>', 18),
  more: svg('<path d="M5 12h.01M12 12h.01M19 12h.01"/>', 20, 3),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>', 18),
  gear: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>', 18)
};

/* ---------- pomožne ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NF = {};
const fmt = (v, d = 1) => { if (v == null || !isFinite(v)) return '–'; NF[d] = NF[d] || new Intl.NumberFormat('sl-SI', {maximumFractionDigits: d}); return NF[d].format(v); };
const num = s => {
  if (typeof s === 'number') return isFinite(s) ? s : null;
  let t = String(s ?? '').trim().replace(/\s/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t); return isFinite(n) ? n : null;
};
const inVal = v => v == null ? '' : String(Math.round(v * 100) / 100).replace('.', ',');
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// slovenska množina: oblike za 1, 2, 3–4, 5+
const plIdx = n => { const r = n % 100; return r === 1 ? 0 : r === 2 ? 1 : r === 3 || r === 4 ? 2 : 3; };
const pl = (n, f) => `${n} ${f[plIdx(n)]}`;
const F_ING = ['sestavina', 'sestavini', 'sestavine', 'sestavin'], F_PORC = ['porcija', 'porciji', 'porcije', 'porcij'], F_REC = ['recept', 'recepta', 'recepti', 'receptov'];
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const httpUrl = u => { try { const x = new URL(/^[a-z][a-z0-9+.-]*:/i.test(u) ? u : 'https://' + u); x.hash = ''; return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href : null; } catch (e) { return null; } };

let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3600); }
function busy(t) { $('#busyT').textContent = t || ''; $('#busy').classList.toggle('on', !!t); }

/* ---------- shramba (samo ta naprava) ---------- */
const LS = {
  get(k, d) { try { const v = localStorage.getItem('ns:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ns:' + k, JSON.stringify(v)); return true; } catch (e) { toast('Shranjevanje ni uspelo – v brskalniku je zmanjkalo prostora'); return false; } },
  del(k) { try { localStorage.removeItem('ns:' + k); } catch (e) {} },
  keys() { const o = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('ns:')) o.push(k); } } catch (e) {} return o; }
};

/* ---------- slovar živil ----------
   Zapis: ime[:spol][=sopomenka|sopomenka]. Spol: f, m, n, fp, mp, np; privzeto po končnici
   (-a f, -o/-e n, -i mp, sicer m); x = se ne sklanja (tuja beseda). */
const DICT = {
  zel: `čebula,mlada čebula,šalotka,česen,por,krompir,sladki krompir=batata,korenje=korenček|koren,paradižnik,češnjev paradižnik=češnjevec,paprika,feferon,čili,kumara=kumarica,bučka,buča,hokaido buča=hokaido,jajčevec=melancan,cvetača,brokoli,zelje,kislo zelje,ohrovt,brstični ohrovt,blitva,špinača,solata,rukola,motovilec,radič,redkvica,rdeča pesa=pesa,repa,kisla repa,kolerabica,zelena,gomoljna zelena,stebelna zelena,koromač,beluši:mp=šparglji,artičoka,avokado:m,gobe:fp=gobice,šampinjoni=šampinjon,jurčki=jurček,ingver,limona=limonin sok|limonina lupina|sok limone|lupina limone|lupinica limone|limonina lupinica|naribana lupina limone,limeta=limetin sok|sok limete|limetina lupinica|limetina lupina|lupinica limete|lupina limete,pomaranča=pomarančna lupina|pomarančna lupinica|lupina pomaranče|lupinica pomaranče|naribana lupina pomaranče,mandarina,grenivka,jabolka:np=jabolko,hruške:fp=hruška,banane:fp=banana,jagode:fp=jagoda,borovnice:fp=borovnica,maline:fp=malina,robide:fp=robida,češnje:fp=češnja,višnje:fp=višnja,slive:fp=sliva,marelice:fp=marelica,breskve:fp=breskev|breskva,nektarine:fp=nektarina,grozdje,lubenica,melona,ananas,mango:m,kivi:m,granatno jabolko,sadje,zelenjava,jušna zelenjava,peteršilj=svež peteršilj,drobnjak,koper=svež koper,koriander,meta,bazilika=sveža bazilika|listi bazilike,žajbelj,stročji fižol,koruzni storž,pehtran,kalčki`,
  meso: `mleto meso=mešano mleto meso,goveje mleto meso=mleto goveje meso,svinjsko mleto meso=mleto svinjsko meso,goveje meso=govedina,svinjsko meso=svinjina,meso,piščanec=piščančje meso,piščančje prsi:fp=piščančji file|piščančji fileji|piščančje prsi brez kosti,piščančja bedra:np=piščančja stegna,piščančja krila:np=piščančja krilca,puranje prsi:fp=puranji file,puranje meso=puran,svinjski file=svinjska ribica,svinjska ribica:f,svinjska rebra:np,svinjski vrat,zrezki=zrezek,teletina=telečje meso,jagnjetina=jagnječje meso,raca,slanina,panceta,šunka=kuhana šunka,pršut,salama,klobasa,kranjska klobasa,hrenovke:fp=hrenovka,čevapčiči,jetra:np=jetrca,kosti:fp=jušne kosti,losos=file lososa|lososov file|lososovi fileji,postrv:f,oslič,brancin,orada,trska,bakala:m,ribe:fp=riba,kozice:fp=kozica|škampi|gamberi,lignji,klapavice:fp=školjke`,
  mleko: `jajca:np=jajce,rumenjaki=rumenjak|rumenjaki jajc|jajčni rumenjak,beljaki=beljak|beljaki jajc|jajčni beljak,mleko,maslo,margarina,smetana,kisla smetana,mileram:m=milerama,sladka smetana=smetana za stepanje|smetana za stepenje|sladka smetana za stepanje,smetana za kuhanje,jogurt,grški jogurt,navadni jogurt,skuta,sir,parmezan=parmezanov sir,mocarela=mozzarella|mozarela,mladi sir,feta:f=feta sir,sirni namaz,kremni sir,maskarpone:m=mascarpone|mascarponeja,rikota=ricotta,gauda=gouda,ementalec,edamec,gorgonzola,kozji sir,pinjenec,kefir,tofu:m`,
  kruh: `kruh,toast=toast kruh,bel kruh,žemlja,štruca,bageta,tortilje:fp=tortilja|tortilla|tortile,čapati:m,hlebček=pita kruh,žemljice za burger:fp=bombetke,drobtine:fp=krušne drobtine,piškoti=piškot,maslenti piškoti,otroški piškoti,biskvit,krekerji`,
  shr: `moka,gladka moka=bela gladka moka|gladka bela moka|gladka pšenična moka|pšenična gladka moka,ostra moka,pšenična moka,polnozrnata moka,koruzna moka,sladkor,sladkor v prahu=mleti sladkor,rjavi sladkor,trsni sladkor,med,javorjev sirup,riž,riž za rižoto,testenine:fp,špageti=špaget,makaroni=makaron,rezanci=rezanec,jušni rezanci,široki rezanci,lazanja=listi za lazanjo|testo za lazanjo,njoki,polenta,koruzni zdrob,pšenični zdrob=zdrob|gres,kuskus,bulgur,kvinoja,ješprenj,ajdova kaša,prosena kaša,kaša,leča,fižol,čičerika,koruza,grah,olje=rastlinsko olje|jedilno olje,sončnično olje,oljčno olje=olivno olje|ekstra deviško oljčno olje|ekstra deviško olivno olje|deviško olivno olje|deviško oljčno olje,bučno olje,repično olje,sezamovo olje,kokosovo olje,kis,jabolčni kis,vinski kis,balzamični kis=balzamiko|aceto balsamico,sojina omaka,ribja omaka,worcester omaka:f=worcestrska omaka,paradižnikova mezga=paradižnikov koncentrat|paradižnikova pasta|mezga,paradižnikova omaka,pelati=pelat|pelirani paradižnik|paradižnik v pločevinki|paradižnik iz pločevinke,pasirani paradižnik=passata|paradižnikova pasata|pasata,sušeni paradižnik=suhi paradižnik,kokosovo mleko,kokosova moka=kokos,ovseni kosmiči=kosmiči,orehi=oreh|orehova jedrca|mleti orehi,lešniki=lešnik,mandlji=mandelj|mleti mandlji,indijski oreščki,arašidi=arašid,arašidovo maslo,pistacije:fp=pistacija,pinjole:fp=pinjola,sezam=sezamova semena,sončnična semena:np,bučna semena:np=bučnice,laneno seme,chia semena:np,rozine:fp=rozina,suhe slive:fp,brusnice:fp=brusnica,marmelada,marelična marmelada,tuna,olive:fp=oliva,kapre:fp=kapra,kisle kumarice:fp,majoneza,gorčica,kečap,ajvar,jušna osnova=jušni fond|zelenjavna osnova|zelenjavna jušna osnova|goveja jušna osnova|kokošja jušna osnova,jušna kocka,juha=goveja juha,čokolada,jedilna čokolada=čokolada za kuhanje,temna čokolada,mlečna čokolada,bela čokolada,nutela=nutella,curry pasta`,
  zac: `sol:f=morska sol|kuhinjska sol,poper=črni poper|mleti poper|mleti črni poper|sveže mleti poper|sveže mlet črni poper|črni mleti poper,mleta paprika=rdeča mleta paprika|sladka paprika|paprika v prahu|mleta rdeča paprika|mleta sladka paprika,cimet=mleti cimet,muškatni orešček=muškat,kumina,rimska kumina,kurkuma,kari:m=curry|curry v prahu|kari v prahu,origano:m,timijan,rožmarin,majaron,lovor=lovorov list|lovorjev list|lovorovi listi|lovorjevi listi|list lovorja,klinčki=nageljnove žbice|klinček,kardamom,žafran,česen v prahu,čebula v prahu,čili v prahu=čilijevi kosmiči|čili kosmiči,vegeta,začimbe:fp=začimba,pecilni prašek,soda bikarbona:f,kvas,suhi kvas,sveži kvas,vanilin sladkor=vanilijev sladkor|vaniljev sladkor,vanilija=vanilijev ekstrakt|vaniljev ekstrakt|vanilijeva aroma,vanilijev strok,vaniljeva pasta=bam vaniljeva pasta|vanilijeva pasta,preliv za torte=preliv za torto,vanilijev puding=puding|vaniljev puding|puding vanilija|prašek za vanilijev puding|vanilin puding,želatina,kakav=kakav v prahu,jedilni škrob=škrob|koruzni škrob|gustin,rum,mak=mleti mak,barva za živila,papir za peko`,
  zam: `listnato testo,vlečeno testo,krhko testo,testo,testo za pico,zamrznjen grah,zamrznjena zelenjava,zamrznjena špinača,sladoled,led,gozdni sadeži=mešani gozdni sadeži|zamrznjeni gozdni sadeži|zmrznjeni gozdni sadeži`,
  pij: `voda=hladna voda|mrzla voda|ledena voda|topla voda|vrela voda|mlačna voda|vroča voda,mineralna voda,gazirana voda,belo vino,rdeče vino,vino,pivo,sok,pomarančni sok=sok pomaranče,jabolčni sok,kava,čaj,konjak`
};
const DICT_EN = {
  zel: 'onion,red onion,garlic,potato,carrot,tomato,bell pepper,cucumber,zucchini,eggplant,cauliflower,broccoli,cabbage,spinach,lettuce,celery,mushroom,ginger,lemon,lemon juice,lime,lime juice,orange,apple,banana,strawberry,blueberry,avocado,parsley,cilantro,basil,mint,scallion,green onion,spring onion',
  meso: 'chicken breast,chicken thigh,chicken,beef,ground beef,pork,bacon,ham,sausage,salmon,shrimp,fish,turkey',
  mleko: 'egg,egg yolk,egg white,milk,butter,heavy cream,sour cream,cream,yogurt,cheese,cheddar cheese,cream cheese,parmesan cheese,buttermilk',
  kruh: 'bread,breadcrumb,tortilla wrap',
  shr: 'flour,all-purpose flour,sugar,brown sugar,powdered sugar,honey,maple syrup,rice,pasta,spaghetti,noodle,olive oil,vegetable oil,oil,vinegar,soy sauce,tomato paste,tomato sauce,crushed tomato,coconut milk,rolled oat,oat,walnut,almond,peanut butter,chocolate,chocolate chip,lentil,chickpea,bean,black bean,chicken broth,chicken stock,vegetable broth,mustard,mayonnaise,ketchup',
  zac: 'salt,pepper,black pepper,paprika,cinnamon,cumin,oregano,thyme,rosemary,bay leaf,nutmeg,chili powder,garlic powder,baking powder,baking soda,yeast,vanilla extract,vanilla,cornstarch,cocoa powder',
  pij: 'water,white wine,red wine,beer,coffee'
};

const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
/* Grobo krnjenje, da se ujamejo skloni: moka/moke/moko, jajca/jajc, česen/česna, sladkor/sladkorja */
function stem(w) {
  let s = plain(w).replace(/[^a-z0-9%-]/g, '');
  const m = s.match(/(ega|ama|ami|imi|ih|im|om|em|ov|ev|ah|a|e|i|o|u)$/);
  if (m && s.length - m[0].length >= 3) s = s.slice(0, -m[0].length);
  if (/(ov|ev)$/.test(s) && s.length >= 6) s = s.slice(0, -2); // svojilni pridevnik: vanilijev/vanilijevega
  if (/rj$/.test(s)) s = s.slice(0, -1);
  if (/ij$/.test(s) && s.length >= 5) s = s.slice(0, -2);
  return s.replace(/([bcdfghjklmnprstvz])e([bcdfghjklmnprstvzj])$/, '$1$2');
}
const LEX = new Map();
const KIND = d => { const w = d.split(' ').find((x, i, a) => i === a.length - 1 || /^(v|za|iz|na)$/.test(a[i + 1])); return /a$/.test(w) ? 'f' : /[oe]$/.test(w) ? 'n' : /i$/.test(w) ? 'mp' : 'm'; };
for (const [cat, txt] of Object.entries(DICT)) for (const ent of txt.split(',')) {
  const [h, al] = ent.trim().split('='), [d, g] = h.split(':');
  const o = {d, g: g || KIND(d), cat, k: d.split(' ').map(stem).join(' ')};
  for (const v of [d, ...(al ? al.split('|') : [])]) { const k = v.split(' ').map(stem).join(' '); if (v === d || !LEX.has(k)) LEX.set(k, o); }
}
for (const [cat, txt] of Object.entries(DICT_EN)) for (const d of txt.split(',')) {
  const k = d.split(' ').map(stem).join(' '); if (!LEX.has(k)) LEX.set(k, {d, g: 'x', cat, k});
}
function lex(words) {
  const k = words.map(stem).join(' ');
  if (LEX.has(k)) return LEX.get(k);
  if (/s$/i.test(words[words.length - 1])) { // angleška množina
    const base = words.slice(0, -1).map(stem), w = words[words.length - 1];
    for (const c of [w.slice(0, -1), w.replace(/es$/i, ''), w.replace(/ies$/i, 'y')]) { const h = LEX.get([...base, stem(c)].join(' ')); if (h && h.g === 'x') return h; }
  }
  return null;
}
const INVAR = new Set(['ekstra', 'extra', 'bio', 'eko', 'mini', 'baby', 'light', 'basmati', 'jasmin', 'arborio', 'instant', 'dijonska']);
/* Pridevnik iz poljubnega sklona v imenovalnik, usklajen s samostalnikom: »kisle« + smetana → »kisla« */
function agree(w, g) {
  const lw = w.toLowerCase();
  if (g === 'x' || lw.length <= 3 && !/^(bel|suh)$/.test(lw) || INVAR.has(lw) || !/^\p{Ll}+$/u.test(lw)) return lw;
  let b = lw.replace(/(ega|imi|ih|im|a|e|i|o)$/, '');
  if (b.length < 3) b = lw;
  if (g !== 'm') b = b.replace(/(d|h)ek$/, '$1k').replace(/isel$/, 'isl');
  const soft = /[cčšžj]$/.test(b);
  if (g === 'm') return /(ov|ev|in)$/.test(b) && b.length > 4 ? b : b.replace(/(d|h)ek$/, '$1k').replace(/isel$/, 'isl') + 'i';
  return b + ({f: 'a', fp: 'e', mp: 'i', np: 'a', n: soft ? 'e' : 'o'}[g] || '');
}
const PREP = new Set(['v', 'na', 'z', 's', 'iz', 'za', 'brez', 'od', 'with', 'in', 'for', 'ali', 'or']);
function canon(name) {
  const words = name.split(/\s+/).filter(Boolean);
  if (!words.length) return {key: '', name: '', noun: '', cat: 'drugo', known: false};
  let end = words.findIndex((w, i) => i > 0 && PREP.has(w.toLowerCase())); if (end < 0) end = words.length;
  for (let i = 0; i < end; i++) for (let n = Math.min(4, words.length - i); n > 0; n--) {
    const win = words.slice(i, i + n), h = lex(win);
    if (!h) continue;
    // »paradižnikov sok«, »vanilijev sladkor«: svojilni pridevnik ni glavni samostalnik
    if (n === 1 && i + 1 < end && (/.{3}(ov|ev)(a|o|e|i|ega|ih|im)$/i.test(win[0]) || /(ov|ev)$/i.test(win[0]) && lex([words[i + 1]]))) continue;
    const pre = words.slice(0, i), post = words.slice(i + n);
    return {
      key: [...pre.map(stem).sort(), h.k, ...post.map(stem)].join(' '),
      name: cap([...pre.map(w => agree(w, h.g)), h.d, ...post].join(' ')), noun: h.d, cat: h.cat, known: true
    };
  }
  return {key: words.map(stem).join(' '), name: cap(name), noun: 'žž' + name, cat: 'drugo', known: false};
}

/* ---------- razčlenjevanje sestavin ---------- */
const METRIC = [
  [/^(mg|miligram\w*)$/, 'g', .001, 'mg'], [/^(g|gr|gram|grama?|grami|gramov|grams?)$/, 'g', 1, 'g'], [/^(dag|dkg|dekagram\w*|deka?)$/, 'g', 10, 'dag'],
  [/^(kg|kile?|kila|kilogram\w*|kilograms?)$/, 'g', 1000, 'kg'], [/^(oz|ounces?)$/, 'g', 28.35, 'oz'], [/^(lbs?|pounds?)$/, 'g', 453.6, 'lb'],
  [/^(ml|mililit\w*|milliliters?)$/, 'ml', 1, 'ml'], [/^(cl|centilit\w*)$/, 'ml', 10, 'cl'], [/^(dl|dcl|decilit\w*|deci)$/, 'ml', 100, 'dl'], [/^(l|liter|litra|litri|litrov|litre|liters?)$/, 'ml', 1000, 'l']
];
// oblike: 1, 2, 3–4, 5+, ulomek
const UNITS = [
  ['zlica', /^(zlic[aieo]?|zl|jz|tbsps?|tablespoons?)$/, 'žlica,žlici,žlice,žlic,žlice'],
  ['zlicka', /^(zlick?[aieo]|zlick|cz|kz|tsps?|teaspoons?)$/, 'žlička,žlički,žličke,žličk,žličke'],
  ['skodelica', /^(skodelic[aieo]?|skod|cups?)$/, 'skodelica,skodelici,skodelice,skodelic,skodelice'],
  ['scepec', /^(scep|scepec|scepc[aiu]|scepcev|pinch|pinches)$/, 'ščepec,ščepca,ščepci,ščepcev,ščepca'],
  ['strok', /^(strok(a|i|ov|e)?|cloves?)$/, 'strok,stroka,stroki,strokov,stroka'],
  ['sopek', /^(sop|sopek|sopk(a|i|ov)|bunch|bunches)$/, 'šopek,šopka,šopki,šopkov,šopka'],
  ['vejica', /^(vejic[aieo]?|sprigs?)$/, 'vejica,vejici,vejice,vejic,vejice'],
  ['list', /^(list(a|i|ov|e|ic|ica|ici|icev)?)$/, 'list,lista,listi,listov,lista'],
  ['rezina', /^(rezin[aieo]?|slices?)$/, 'rezina,rezini,rezine,rezin,rezine'],
  ['plocevinka', /^(plocevink[aieo]?|konzerv[aieo]?|cans?|tins?)$/, 'pločevinka,pločevinki,pločevinke,pločevink,pločevinke'],
  ['vrecka', /^(vreck[aieo]?|vrecic[aieo]?)$/, 'vrečka,vrečki,vrečke,vrečk,vrečke'],
  ['zavitek', /^(zavit(ek|ka|ki|kov)|zavojck?[aei]?\w*|paket(a|i|ov)?|pakiranj[aei]?|packages?|packs?|packets?)$/, 'zavitek,zavitka,zavitki,zavitkov,zavitka'],
  ['steklenica', /^(steklenic[aieo]?|steklenick[aieo]?|bottles?)$/, 'steklenica,steklenici,steklenice,steklenic,steklenice'],
  ['kozarec', /^(kozar(ec|ca|ci|cev)|kozarc(a|i|ev)|jars?)$/, 'kozarec,kozarca,kozarci,kozarcev,kozarca'],
  ['loncek', /^(loncek|lonck(a|i|ov))$/, 'lonček,lončka,lončki,lončkov,lončka'],
  ['kocka', /^(kock[aieo]?)$/, 'kocka,kocki,kocke,kock,kocke'],
  ['tablica', /^(tablic[aieo]?)$/, 'tablica,tablici,tablice,tablic,tablice'],
  ['glava', /^(glav[aieo]?|glavic[aieo]?|heads?)$/, 'glava,glavi,glave,glav,glave'],
  ['kos', /^(kos(a|i|ov)?|kom|komad(a|i|ov)?|pcs?|pieces?)$/, 'kos,kosa,kosi,kosov,kosa'],
  ['pest', /^(pest(i)?|handfuls?)$/, 'pest,pesti,pesti,pesti,pesti'],
  ['steblo', /^(stebl(o|a|i)|stebel|stalks?)$/, 'steblo,stebli,stebla,stebel,stebla'],
  ['gomolj', /^(gomolj(a|i|ev)?)$/, 'gomolj,gomolja,gomolji,gomoljev,gomolja'],
  ['kapljica', /^(kapljic[aieo]?|kaplj[aieo]|drops?)$/, 'kapljica,kapljici,kapljice,kapljic,kapljice']
].map(([k, re, f]) => ({k, re, f: f.split(',')}));
const UF = Object.fromEntries(UNITS.map(u => [u.k, u.f]));
const UADJ = /^(zvrhan|poravnan|jusn|jediln|cajn|kavn|velik|majhn|mal|poln|zavrhan)(a|e|i|o|ih|ega)?$/;
const SMALL = /^(cajn|kavn|mal|majhn)/;
const FR = {'½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8', '⅕': '1/5'};
const WNUM = {pol: .5, polovica: .5, polovico: .5, cetrt: .25, cetrtina: .25, en: 1, ena: 1, eno: 1, ene: 1, enega: 1, dva: 2, dve: 2, tri: 3, trije: 3, stiri: 4, stirje: 4, pet: 5, sest: 6, sedem: 7, osem: 8, devet: 9, deset: 10, ducat: 12};
const N_SRC = '\\d+\\s+\\d+\\s*\\/\\s*\\d+|\\d+\\s*\\/\\s*\\d+|\\d+(?:[.,]\\d+)*';
const one = s => { const m = s.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/); return m ? (+m[3] ? (+(m[1] || 0)) + m[2] / m[3] : null) : num(s); };

function takeQty(s) {
  let m = s.match(new RegExp(`^(${N_SRC})(?!\\s*%)(?![\\d.,]*\\d)`)), v, lo = null, rest;
  if (m) { v = one(m[1]); rest = s.slice(m[0].length); }
  else {
    m = s.match(/^(\p{L}+)(?=\s)/u); const w = m && WNUM[plain(m[1])];
    if (w == null) return null;
    v = w; rest = s.slice(m[0].length);
  }
  if (v == null) return null;
  if ((m = rest.match(/^\s*in\s+(pol|1\/2)(?=\s)/i))) { v += .5; rest = rest.slice(m[0].length); }
  if ((m = rest.match(new RegExp(`^\\s*(?:-|–|—|do\\s|to\\s|ali\\s|oz\\.?\\s)\\s*(${N_SRC})(?!\\s*%)`, 'i')))) { const b = one(m[1]); if (b != null && b > v) { lo = v; v = b; } rest = rest.slice(m[0].length); }
  if ((m = rest.match(new RegExp(`^\\s*[x×]\\s*(${N_SRC})`, 'i')))) { v *= one(m[1]) || 1; lo = null; rest = rest.slice(m[0].length); }
  else if ((m = rest.match(/^\s*[x×](?=\s)/i))) rest = rest.slice(m[0].length);
  return v > 0 ? {v, lo, rest: rest.trim()} : null;
}
function unitOf(tok) {
  const t = tok.replace(/[.,;:]+$/, ''), p = plain(t);
  for (const [re, base, f, lab] of METRIC) if (re.test(p)) return {base, f, lab};
  if (t === 'I') return {base: 'ml', f: 1000, lab: 'l'}; // OCR: l ↔ I
  if (/^žlič\.?$/i.test(tok)) return {base: 'zlicka', f: 1};
  const u = UNITS.find(x => x.re.test(p)); return u ? {base: u.k === 'kos' ? '' : u.k, f: 1} : null;
}
function takeUnit(s) {
  const t = s.split(/\s+/); let i = 0, small = false;
  while (i < 2 && t[i + 1] && UADJ.test(plain(t[i]))) { small = small || SMALL.test(plain(t[i])); i++; }
  let u = t[i] ? unitOf(t[i]) : null;
  if (!u && i) { i = 0; u = unitOf(t[0]); }
  if (!u) return null;
  if (small && u.base === 'zlica') u = {base: 'zlicka', f: 1};
  return {u, rest: t.slice(i + 1).join(' ')};
}
const DONEW = /^(drobno|fino|grobo|tanko|na\s?drobno|sesekljan|nasekljan|narezan|zrezan|nariban|naribn|olupljen|stopljen|raztopljen|zmehcan|stepen|opran|ociscen|pretlacen|strt|zdrobljen|razzvrkljan|ohlajen|segret|mlacn|topl|hladn|presejan|odcejen|nastrgan|izkoscicen|razpolovljen|velik|majhn|manjs|vecj|srednj|srednje|debel|drobn|zrel|chopped|minced|diced|sliced|grated|melted|softened|peeled|beaten|large|medium|small|finely|roughly|freshly)(a|e|i|o|ega|ih|im)?$/;
const VAGUE = /\s*,?\s*\b(po okusu|po želji|po potrebi|to taste|as needed|optional|neobvezno|za (?:okras|posip|peko|cvrtje|namastitev|namazanje|premaz|serviranje|postrežbo|dekoracijo)(?:\s+\p{L}+)?|sobne temperature)(?=$|[\s,.;)])/giu;
const HEAD = /^(za|for)\s+[^\d,:]{3,28}$/i;

function parseLine(raw) {
  let s = String(raw).replace(/[½¼¾⅓⅔⅛⅜⅝⅞⅕]/g, (c, i, a) => (i && /\d/.test(a[i - 1]) ? ' ' : '') + FR[c]).replace(/⁄/g, '/').replace(/\u00a0/g, ' ')
    .replace(/^[\s•·*▢□☐✓✔○●◦‣▪►+–—-]+/, '').replace(/\s+/g, ' ').replace(/[\s;.]+$/, '').trim();
  const out = {raw: String(raw).trim(), text: s, qty: null, lo: null, unit: '', f: 1, lab: '', name: '', note: '', extra: '', head: false, approx: false};
  if (!s) return null;
  // »?1 ščepec cimet«: količino je dodala aplikacija, recept je ne navaja
  if (/^\?\s*\d/.test(s)) { out.approx = true; s = s.slice(1).trim(); }
  if (/:$/.test(s) || HEAD.test(s)) { out.head = true; out.name = cap(s.replace(/:$/, '')); return out; }
  const notes = [];
  s = s.replace(/^(za [^:\d]{2,25}):\s*/i, (_, a) => { notes.push(a); return ''; });
  s = s.replace(VAGUE, (_, a) => { notes.push(a); return ' '; }).replace(/\(([^)]*)\)?/g, (_, a) => { if (a.trim()) notes.push(a.trim()); return ' '; }).replace(/\s+/g, ' ').trim();
  s = s.replace(/^0+(?:[.,]0+)?\s+(?=\p{L})/u, ''); // nekatere strani pred sestavino brez količine zapišejo 0
  s = s.replace(/^(približno|pribl\.|cca\.?|ca\.?|okoli|okrog|vsaj|največ|about|approx\.?|~|≈)\s*(?=[\d\p{L}])/iu, '').replace(/^(malo|nekaj|par|some|a few)\s+(?=\p{L})/iu, (_, a) => { notes.push(a.toLowerCase()); return ''; });
  // »sok 1 limone«, »lupina ene pomaranče«
  s = s.replace(/^((?:naribana\s+)?(?:sok|lupin(?:ic)?a))\s+(\S+)\s+((?:limon|limet|pomaran)\p{L}*)$/iu, (m, a, b, c) => { if (!takeQty(b + ' ' + c)) return m; notes.push(a.toLowerCase()); return b + ' ' + c; });
  if (/jajc/i.test(s)) s = s.replace(/\s*(?:\bvelikosti\s+(?:XL|S|M|L)\b|(?<=\s)(?:XL|S|M|L)(?:\s+velikosti)?(?=$|[\s,]))/g, m => { notes.push(m.trim()); return ''; });
  let q = takeQty(s), u = null, body = s;
  if (q) { const t = takeUnit(q.rest); if (t && t.rest) { u = t.u; body = t.rest; } else if (t && t.u.f !== 1 || t && /^(g|ml)$/.test(t.u.base)) { u = t.u; body = ''; } else body = q.rest; }
  else {
    // količina na koncu: »moka 200 g«, »Mleko: 2 dl«
    const m = s.match(/^(\p{L}[^\d]*?)\s*[:–—-]?\s*(\d.*)$/u), tq = m && takeQty(m[2]);
    if (tq) {
      const t = tq.rest ? takeUnit(tq.rest) : null;
      if (t && !t.rest || !tq.rest && tq.v < 50 && !/\b(tip|type|št|t|no)\.?$/i.test(m[1])) { q = tq; u = t && t.u; body = m[1]; }
    }
    if (!q) { // »ščepec soli« brez števila
      const t = takeUnit(s); if (t && t.rest && t.u.f === 1 && !/^(g|ml)$/.test(t.u.base) && !lex(s.split(' ').slice(0, 2))) { q = {v: 1, lo: null}; u = t.u; body = t.rest; }
    }
  }
  // »kisla smetana (0,5 l)« in »sladkor po okusu (jaz dam 10 žlic)«: količina je v oklepaju
  if (!q || !u) for (let i = 0; i < notes.length; i++) {
    const m = notes[i].match(new RegExp(`(?:^|\\s)((?:${N_SRC})\\s*\\p{L}+)\\.?$`, 'u')), k = m && takeQty(m[1]), t = k && takeUnit(k.rest);
    if (!t || t.rest || q && !(/^(g|ml)$/.test(t.u.base) && m[0].trim() === notes[i])) continue;
    q = {v: k.v * (q ? q.v : 1), lo: null}; u = t.u; notes.splice(i, 1); break;
  }
  if (q) { out.qty = q.v; out.lo = q.lo; }
  if (u) { out.unit = u.base; out.f = u.f; out.lab = u.lab || ''; }
  body = body.replace(/^(of|od)\s+/i, '');
  if (u && u.lab) body = body.replace(/^(zavitek|zavitka|vrečka|vrečke|vrečko|paket|konzerva|pločevinka)\s+(?=\p{L})/iu, ''); // »10 g zavitek vanilijevega sladkorja«
  out.text = body.trim(); out.extra = notes.join(', ');
  // vse za prvo vejico, »ali …« in »na kocke …« je opomba
  body = body.replace(/\s*(?:,(?!\d)|;|\s[–—-]\s)\s*(.*)$/, (_, a) => { if (a) notes.push(a); return ''; })
    .replace(/\s+((?:ali|oz\.|oziroma|or)\s.*)$/i, (_, a) => { notes.push(a); return ''; })
    .replace(/\s+(na (?:kock|rezin|list|trak|krhlj|kolobar|drobno|koščk|palčk)\p{L}*.*)$/iu, (_, a) => { notes.push(a); return ''; });
  const w = body.split(/\s+/).filter(Boolean), keep = w.filter((x, i) => !(DONEW.test(plain(x)) && !(i + 1 < w.length && /^stiskan/.test(plain(w[i + 1])))) && !(/^sveže$/i.test(x) && /^(mlet|stisn|iztisn|nariban)/.test(plain(w[i + 1] || ''))) && !/^(sveže)?(iztisnjen|stisnjen)/i.test(x));
  if (keep.length) { const d = w.filter(x => !keep.includes(x)); if (d.length) notes.unshift(d.join(' ')); body = keep.join(' '); }
  out.name = body.trim(); out.note = notes.join(', ');
  if (!out.name) { out.name = out.text || String(raw).trim(); }
  return out;
}
/* Ena vrstica lahko pomeni več živil: »sol, poper«, »sol in poper« */
function parseMulti(raw) {
  const p = parseLine(raw); if (!p) return [];
  if (!p.head && p.qty == null && !/\d/.test(raw)) {
    const parts = String(raw).replace(VAGUE, '').replace(/^[\s•*–-]+/, '').split(/\s*,\s*|\s+(?:in|ter|and)\s+/i).map(x => x.trim()).filter(Boolean);
    if (parts.length > 1 && parts.every(x => canon(x).known)) return parts.map(x => ({...parseLine(x), raw: String(raw).trim()}));
  }
  return [p];
}

const FRAC = [[0, ''], [.25, '¼'], [1/3, '⅓'], [.5, '½'], [2/3, '⅔'], [.75, '¾'], [1, '']];
function fq(v) {
  const i = Math.floor(v + .02), r = v - i, h = FRAC.find(([x]) => Math.abs(r - x) < .02);
  return h && (i || h[1]) ? (i ? fmt(i, 0) : '') + h[1] : fmt(v, v < 1 ? 2 : 1);
}
function fAmt(unit, v) {
  if (unit === 'g') return v >= 1000 ? fmt(v / 1000, 2) + ' kg' : fmt(v, v < 10 ? 1 : 0) + ' g';
  if (unit === 'ml') return v >= 1000 ? fmt(v / 1000, 2) + ' l' : fmt(v, v < 10 ? 1 : 0) + ' ml';
  if (!unit) return fq(v);
  const whole = Math.abs(v - Math.round(v)) < .02;
  return fq(v) + ' ' + UF[unit][whole ? plIdx(Math.round(v)) : 4];
}
/* Količina v receptu ostane v zapisani enoti (dag, dl …): q = število, u = oznaka enote, l = izpis enote */
const uLabel = (u, v) => UF[u] ? UF[u][v == null || Math.abs(v - Math.round(v)) < .02 ? plIdx(Math.round(v ?? 1)) : 4] : u;
function amtParts(p, k) {
  if (p.qty == null) return {q: '', u: 'kos', l: ''};
  let lo = p.lo != null ? p.lo * k : null, v = p.qty * k, u = p.lab || p.unit || 'kos';
  if (u === 'g' && v >= 1000) { u = 'kg'; v /= 1000; lo = lo && lo / 1000; }
  const f = p.lab ? x => fmt(x, x < 10 ? 2 : x < 100 ? 1 : 0) : fq;
  return {q: (lo != null ? f(lo) + '–' : '') + f(v), u, l: uLabel(u, v)};
}
const lineAmt = (p, k) => { const a = amtParts(p, k); return a.q && a.q + (a.u === 'kos' ? '' : ' ' + a.l); };

/* Privzeta količina, kadar je recept ne navaja (»cimet«, »malo mleka«) */
const DEF = [
  [/^(sladkor v prahu)$/, 'zlica'], [/^(lovor)$/, 'list'], [/^(rum|kakav|jedilni skrob|mak)$/, 'zlica'], [/^(pecilni prasek|soda bikarbona|mleta paprika|vegeta)$/, 'zlicka'],
  [/^(kvas|suhi kvas|vanilin sladkor|vanilijev puding|zelatina)$/, 'vrecka'], [/^(barva za zivila)$/, 'kapljica'], [/^(papir za peko|vanilijev strok|jajca|rumenjaki|beljaki|mocarela)$/, 'kos'],
  [/^(petersilj|drobnjak|koper|koriander|meta|bazilika|zajbelj|pehtran)$/, 'sopek'], [/^(cesen)$/, 'strok'],
  [/(testenine|spageti|makaroni|rezanci|riz|njoki|lazanja|polenta|kuskus|bulgur|kvinoja|kasa|juha)$/, 'zavitek'], [/(jusna kocka|cokolada|kumarice|slive)$/, 'kos']
];
const DEF_CAT = {zac: 'scepec', mleko: 'zlica', shr: 'zlica', pij: 'dl'};
function defUnit(name) { const c = canon(name), n = plain(c.known ? c.noun : name), h = DEF.find(([re]) => re.test(n)); return h ? h[1] : c.known && DEF_CAT[c.cat] || 'kos'; }

/* Vrstica za urejanje: q = količina, u = enota, t = ime, h = podnaslov, a = privzeta količina; raw ostane nespremenjen, dokler vrstice ne popraviš */
function toRows(lines) {
  return lines.flatMap(l => {
    const P = parseMulti(l);
    return P.map(p => {
      if (p.head) return {h: true, q: '', u: '', t: p.raw.replace(/^[\s•·*–—-]+/, ''), raw: p.raw};
      const note = p.extra.split(', ').filter(x => x && (p.qty != null || !/^(malo|nekaj|par|po okusu|po želji|po potrebi)$/i.test(x))).join(', '), t = p.text + (note ? ` (${note})` : '');
      if (p.qty == null) return {q: '1', u: defUnit(p.name), t, a: true, raw: null};
      const a = amtParts(p, 1); return {q: a.q, u: a.u, t, a: p.approx, raw: P.length === 1 ? p.raw : null};
    });
  });
}
const rowQty = q => { const p = parseLine(q + ' x'); return p && p.qty != null ? p : null; };
function rowLine(x) {
  if (x.raw != null) return x.raw;
  const q = rowQty(x.q); if (x.h || !q) return x.t.trim();
  return `${x.a ? '?' : ''}${x.q.trim()} ${x.u === 'kos' ? '' : uLabel(x.u, q.qty)} ${x.t}`.replace(/\s+/g, ' ').trim();
}
const newRow = () => ({q: '', u: 'kos', t: '', a: false, raw: null});
/* Vsaka sestavina dobi količino; podnaslovi ostanejo */
const fillLines = lines => toRows(lines).map(rowLine).filter(Boolean);

/* ---------- recept iz besedila (prilepljeno, OCR, spletna stran) ---------- */
const H_ING = /^(sestavine|potrebujemo|potrebujete|potrebuješ|kaj potrebujemo|ingredients)\b[^.]{0,40}$/i;
const H_STEP = /^(postopek|priprava|navodila|navodilo|način priprave|potek priprave|kako pripravimo|directions|instructions|method|preparation|koraki)(\s+\p{L}+){0,6}\s*:?$/iu;
const H_STEP_IN = /^(postopek|priprava|navodila|način priprave|directions|instructions|method)\s*:\s*(?=\p{L})(?!.{0,25}\bmin)/iu;
const H_END = /^(komentar|podobn|sorodn|preberi|preberite|povezan|related|comments|oglas|več receptov|avtor|vir:|deli\b|natisni|hranilne vrednosti|nutrition|energijska)/i;
const NOISE = /(nakupovaln|natisni|shrani recept|oglas|advertis|print|dodaj na|kopiraj|cookie|piškotk(i|e|ov) (na|za|up)|prijav|facebook|pinterest|whatsapp)/i;
const SERV = /(\d+)\s*(?:[-–]\s*(\d+)\s*)?(oseb|osebe|osebi|osebo|porcij|kos(?:ov|e)|servings?|people)|(?:servings|serves|yield|porcij\w*|število oseb)\s*:?\s*(\d+)/i;
const TIME = /\b(\d+\s*(min|ur[aeio]?\b|h\b)|čas priprave|zahtevnost|težavnost)/i;

const isStepNo = l => /^\d{1,2}\s*[.)]\s+\p{Lu}/u.test(l) || /^(korak|step)\s*\d/i.test(l);
// »1 dl mleka zmešamo s pudingom« je korak, ne sestavina
const VERB = /(?:^|\s)(?!krem)\p{L}{2,}(?:amo|emo|imo)(?=$|[\s,.;])/iu;
function isIngr(l) {
  if (l.length > 95 || VERB.test(l) || isStepNo(l) || TIME.test(l) || SERV.test(l) || /[!?]$/.test(l)) return false;
  const p = parseLine(l); return !!p && !p.head && p.qty != null && /\p{L}/u.test(p.name) && p.name.split(' ').length < 9;
}
const isShortFood = l => l.length <= 45 && !/[.!?]$/.test(l) && !/\d/.test(l) && parseMulti(l).every(p => p.head || canon(p.name).known);
function servFrom(t) { const m = String(t || '').match(SERV); if (m) return +(m[2] || m[1] || m[4]); const n = String(t || '').match(/^\s*(\d{1,3})\s*$/); return n ? +n[1] : null; }

function cleanLines(text) {
  const src = String(text).replace(/\r/g, '').replace(/\u00ad/g, '').split('\n')
    .map(l => l.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#{1,6}\s*/, '').replace(/\*\*|__/g, '').replace(/^\|/, '').replace(/\s*\|\s*/g, ' ').replace(/[\s\u00a0]+/g, ' ').replace(/^[•·*▢□☐✓✔○●◦‣▪►–—-]+\s*/, '').trim());
  const out = [];
  for (let i = 0; i < src.length; i++) {
    let l = src[i]; if (!l || /^[^\p{L}\d½¼¾⅓⅔]+$/u.test(l)) continue;
    // količina in ime v ločenih vrsticah (tabele na spletnih straneh)
    if (/^[\d½¼¾⅓⅔]/.test(l) && l.length < 16 && !isStepNo(l)) {
      const p = parseLine(l), bare = p && p.qty != null && (!/\p{L}/u.test(l) || (p.unit && !p.text) || unitOf(p.text));
      let j = i + 1; while (j < src.length && !src[j]) j++;
      if (bare && j < src.length && /^\p{L}/u.test(src[j]) && src[j].length < 60 && !H_STEP.test(src[j])) { l = l + ' ' + src[j]; i = j; }
    }
    out.push(l);
  }
  return out;
}
function parseText(text) {
  const L = cleanLines(text), r = {name: '', servings: null, lines: []};
  if (!L.length) return r;
  const heads = L.map((l, i) => H_ING.test(l) ? i : -1).filter(i => i >= 0);
  let best = null;
  for (const h of heads) {
    const got = []; let i = h + 1, bad = 0;
    for (; i < L.length; i++) {
      const l = L[i];
      if (H_STEP.test(l) || H_STEP_IN.test(l) || H_END.test(l) || (H_ING.test(l) && got.length > 1)) break;
      if (NOISE.test(l) || TIME.test(l) || (SERV.test(l) && !isIngr(l) && l.length < 40)) continue;
      if (isStepNo(l) || l.length > 110 || (l.length > 55 && /\.$/.test(l) && !isIngr(l))) break;
      if (isIngr(l)) bad = 0; else if (!isShortFood(l) && !/:$/.test(l) && ++bad > 3) { got.splice(-3); i -= 3; break; }
      got.push(l);
    }
    const score = got.filter(isIngr).length;
    if (got.length && (!best || score > best.score)) best = {h, end: i, got, score};
  }
  if (best && (best.score || heads.length === 1)) { r.lines = best.got; }
  else {
    // brez naslova »Sestavine«: strnjen sklop vrstic s količinami
    const idx = L.map((l, i) => isIngr(l) ? i : -1).filter(i => i >= 0);
    let run = [], top = [];
    for (const i of idx) { if (run.length && i - run[run.length - 1] > 4) run = []; run.push(i); if (run.length > top.length) top = run.slice(); }
    if (top.length) {
      let a = top[0], b = top[top.length - 1];
      while (a > 1 && isShortFood(L[a - 1])) a--;
      while (b + 1 < L.length && isShortFood(L[b + 1])) b++;
      best = {h: a, end: b + 1};
      r.lines = L.slice(a, b + 1).filter(l => !H_STEP.test(l) && !NOISE.test(l) && !TIME.test(l));
    }
  }
  // recept z več sklopi (testo, krema, preliv …), vsak s svojimi sestavinami in postopkom
  let start = best ? best.h : L.length;
  if (best) {
    const key = l => plain(l).replace(/[^a-z0-9]/g, ''), seen = new Set(r.lines.map(key)), okGap = l => isShortFood(l) || (/:$/.test(l) && l.length < 50 && !H_STEP.test(l));
    const head = i => { const l = L[i]; return i > 0 && l.length < 50 && !H_STEP.test(l) && !NOISE.test(l) && !TIME.test(l) && !SERV.test(l) && !/\d/.test(l) && (/:$/.test(l) || !/[.,!?]$/.test(l) && l.split(' ').length < 5 && /^\p{Lu}/u.test(l)); };
    const runs = [];
    for (let i = 0; i < L.length; i++) {
      if (i >= best.h && i < best.end || !isIngr(L[i])) continue;
      const u = runs[runs.length - 1], gap = u && L.slice(u.b + 1, i);
      if (u && !(u.b < best.h && i >= best.end) && gap.length < 4 && gap.every(okGap)) u.b = i; else runs.push({a: i, b: i});
    }
    const before = [], after = [];
    for (const u of runs) {
      const pre = u.b < best.h, between = pre ? L.slice(u.b + 1, best.h) : L.slice(best.end, u.a);
      if (between.some(l => H_END.test(l))) continue;
      while (u.b + 1 < L.length && u.b + 1 !== best.h && !/:$/.test(L[u.b + 1]) && !H_STEP.test(L[u.b + 1]) && isShortFood(L[u.b + 1]) && !(u.b + 2 < L.length && isIngr(L[u.b + 2]))) u.b++;
      while (u.a > 1 && u.a - 1 !== best.end - 1 && isShortFood(L[u.a - 1]) && !/:$/.test(L[u.a - 1])) u.a--;
      const h = head(u.a - 1) && (u.a - 1 >= best.end || pre && /:$/.test(L[u.a - 1])), got = L.slice(u.a, u.b + 1);
      if (got.filter(isIngr).length < 2 && !h || got.every(l => seen.has(key(l)))) continue; // ponovljen seznam (npr. različica za tisk)
      got.forEach(l => seen.add(key(l)));
      (pre ? before : after).push(...(h ? [L[u.a - 1].replace(/:?$/, ':')] : []), ...got);
      if (pre) start = Math.min(start, u.a - (h ? 1 : 0));
    }
    const sub = l => l.replace(/^(?:sestavine|potrebujemo)\s+za\s+(?=\D)(.+?):?$/iu, 'Za $1:'), own = sub(L[best.h]);
    r.lines = [...before, ...(own !== L[best.h] && (before.length || after.length) ? [own] : []), ...r.lines, ...after].map(sub);
  }
  r.name = (L.slice(0, start).find(l => /\p{L}{3}/u.test(l) && !SERV.test(l) && !TIME.test(l) && !H_STEP.test(l) && !NOISE.test(l) && !isIngr(l) && l.length < 90) || '').replace(/[:.]$/, '');
  if (r.name === r.name.toUpperCase()) r.name = cap(r.name.toLowerCase());
  for (const l of L.slice(0, best ? best.end : L.length)) { const s = SERV.test(l) && !isIngr(l) && servFrom(l); if (s) { r.servings = s; break; } }
  return r;
}

/* ---------- uvoz s spletne strani ----------
   Brskalnik tuje strani ne sme brati neposredno (CORS), zato gre naslov strani prek javnih bralnikov. */
const unhtml = s => { const d = new DOMParser().parseFromString(String(s ?? '').replace(/<(br|\/p|\/li|\/div)[^>]*>/gi, '\n'), 'text/html'); return (d.body.textContent || '').replace(/[ \t\u00a0]+/g, ' ').trim(); };
function findRecipe(o, depth = 0) {
  if (!o || typeof o !== 'object' || depth > 8) return null;
  if (Array.isArray(o)) { for (const x of o) { const r = findRecipe(x, depth + 1); if (r) return r; } return null; }
  if ([].concat(o['@type'] || []).some(t => /(^|\/)Recipe$/i.test(t)) && (o.recipeIngredient || o.ingredients)) return o;
  for (const k of ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement', 'item']) { const r = findRecipe(o[k], depth + 1); if (r) return r; }
  return null;
}
const BLOCK = new Set('P,DIV,LI,UL,OL,H1,H2,H3,H4,H5,H6,TR,TABLE,SECTION,ARTICLE,BR,DT,DD,DL,HEADER,MAIN,FIGCAPTION,LABEL,BLOCKQUOTE'.split(','));
function domText(el) {
  let o = '';
  for (const n of el.childNodes) {
    if (n.nodeType === 3) o += n.nodeValue.replace(/\s+/g, ' ');
    else if (n.nodeType === 1) {
      if (/^(SCRIPT|STYLE|NOSCRIPT|NAV|FOOTER|ASIDE|SVG|IFRAME|FORM|BUTTON|SELECT|TEMPLATE)$/i.test(n.tagName)) continue;
      const b = BLOCK.has(n.tagName); o += (b ? '\n' : /^(TD|TH|SPAN)$/.test(n.tagName) ? ' ' : '') + domText(n) + (b ? '\n' : ' ');
    }
  }
  return o;
}
function parseHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const meta = q => { const e = doc.querySelector(q); return e ? (e.getAttribute('content') || e.textContent || '').trim() : ''; };
  for (const s of doc.querySelectorAll('script[type*="ld+json"]')) {
    let j; try { j = JSON.parse(s.textContent.replace(/[\u0000-\u001f]+/g, ' ').replace(/^\s*<!--|-->\s*$/g, '')); } catch (e) { continue; }
    const r = findRecipe(j);
    if (r) {
      const lines = [].concat(r.recipeIngredient || r.ingredients).flatMap(x => unhtml(x).split('\n')).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
      if (lines.length) return {name: unhtml(r.name) || meta('h1'), servings: [].concat(r.recipeYield || []).map(y => servFrom(y) || (String(y).match(/\d+/) || [])[0]).map(Number).find(n => n > 0 && n < 200) || null, lines};
    }
  }
  const micro = [...doc.querySelectorAll('[itemprop="recipeIngredient"],[itemprop="ingredients"]')].map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const r = parseText(domText(doc.body));
  const title = meta('h1') || meta('meta[property="og:title"]') || meta('title').split(/\s[|–-]\s/)[0];
  if (title) r.name = title.replace(/\s+/g, ' ');
  if (micro.length > 1) r.lines = micro;
  const y = meta('[itemprop="recipeYield"]'); if (y && servFrom(y)) r.servings = servFrom(y);
  return r;
}
const READERS = [
  {n: 'neposredno', ms: 6000, req: u => [u, {credentials: 'omit'}]},
  {n: 'r.jina.ai', ms: 25000, req: u => ['https://r.jina.ai/' + u, {headers: {'X-Return-Format': 'html'}}]},
  {n: 'allorigins.win', ms: 15000, req: u => ['https://api.allorigins.win/raw?url=' + encodeURIComponent(u), {}]},
  {n: 'codetabs.com', ms: 15000, req: u => ['https://api.codetabs.com/v1/proxy/?quest=' + encodeURIComponent(u), {}]},
  {n: 'r.jina.ai (besedilo)', ms: 25000, req: u => ['https://r.jina.ai/' + u, {}]}
];
async function fetchRecipe(url) {
  let reached = false;
  for (const R of READERS) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), R.ms);
    try {
      const [u, o] = R.req(url), r = await fetch(u, {...o, signal: ac.signal, referrerPolicy: 'no-referrer'});
      if (!r.ok) throw new Error('http ' + r.status);
      const body = await r.text(); reached = true;
      const rec = /<(html|body|div|script)[\s>]/i.test(body) ? parseHtml(body) : parseText(body.replace(/^(Title|URL Source|Published Time):.*$/gm, (l, k) => k === 'Title' ? l.slice(6) : '').replace(/^Markdown Content:$/m, ''));
      if (rec.lines.filter(l => { const p = parseLine(l); return p && !p.head; }).length >= 2) return rec;
    } catch (e) { console.info('[uvoz]', R.n, String(e && e.message || e)); }
    finally { clearTimeout(t); }
  }
  throw new Error(reached ? 'noRecipe' : 'unreachable');
}

/* ---------- branje besedila s slike (Tesseract, na napravi) ---------- */
let ocrP = null, ocrMsg = null;
const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { s.remove(); rej(new Error('script')); }; document.head.appendChild(s); });
function ocrWorker() {
  if (!ocrP) ocrP = (async () => {
    if (!window.Tesseract) await loadScript('/ocr/tesseract.min.js');
    const at = f => new URL('/ocr/' + f, location.href).href;
    const w = await Tesseract.createWorker('slv', 1, {
      workerPath: at('worker.min.js'), corePath: at('tesseract-core-simd-lstm.wasm.js'), langPath: at('').replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none',
      logger: m => ocrMsg && ocrMsg(m), errorHandler: e => console.warn('ocr', e)
    });
    await w.setParameters({tessedit_pageseg_mode: '3', user_defined_dpi: '300'});
    return w;
  })().catch(e => { ocrP = null; throw e; });
  return ocrP;
}
async function loadImage(file) {
  try { return await createImageBitmap(file); }
  catch (e) { return new Promise((res, rej) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); res(i); }; i.onerror = rej; i.src = u; }); }
}
/* Sivine in izravnava osvetlitve (senca na strani knjige), da OCR bolje loči črke od papirja */
function prepImage(img) {
  const s = Math.min(2, 2400 / Math.max(img.width, img.height)), W = Math.round(img.width * s), H = Math.round(img.height * s);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const c = mk(W, H), x = c.getContext('2d', {willReadFrequently: true});
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H);
  const sm = mk(Math.max(1, W >> 5), Math.max(1, H >> 5)), sx = sm.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, sm.width, sm.height);
  const bg = mk(W, H), bx = bg.getContext('2d', {willReadFrequently: true}); bx.imageSmoothingQuality = 'high'; bx.drawImage(sm, 0, 0, W, H);
  const a = x.getImageData(0, 0, W, H), b = bx.getImageData(0, 0, W, H).data, d = a.data;
  let dark = 0; for (let i = 0; i < b.length; i += 4096) dark += b[i] + b[i+1] + b[i+2] < 300 ? 1 : -1;
  const inv = dark > 0; // svetlo besedilo na temnem (posnetek zaslona v temnem načinu)
  for (let i = 0; i < d.length; i += 4) {
    let v = d[i] * .3 + d[i+1] * .59 + d[i+2] * .11, g = b[i] * .3 + b[i+1] * .59 + b[i+2] * .11;
    if (inv) { v = 255 - v; g = 255 - g; }
    v = Math.min(255, v / Math.max(g, 20) * 235); d[i] = d[i+1] = d[i+2] = v; d[i+3] = 255;
  }
  x.putImageData(a, 0, 0); return c;
}
const fixOcr = t => t.replace(/[|]/g, 'l').replace(/(\d)\s?%(?=\s+(kg|g|dag|l|dl|žl\p{L}*|skod\p{L}*)\s)/giu, '$1½').replace(/(\d)\s?[?*'"]\s?C\b/g, '$1 °C').replace(/(\d)\s*[gq9](?=\s\p{Ll}{3})/gu, (m, a) => /9$/.test(m) ? m : a + ' g').replace(/(\d)\s*(?:I|1)(?=\s+(mlek|vod|smetan|juh|vin)\p{L}*)/giu, (m, a) => /1$/.test(m) ? m : a + ' l').replace(/\bdI\b/g, 'dl').replace(/\bmI\b/g, 'ml');
async function readImages(files) {
  const out = [];
  for (let i = 0; i < files.length; i++) {
    const pre = files.length > 1 ? `Slika ${i + 1}/${files.length}: ` : '';
    ocrMsg = m => { if (m.status === 'recognizing text') busy(`${pre}berem besedilo … ${Math.round(m.progress * 100)} %`); };
    busy(ocrP ? pre + 'pripravljam sliko …' : 'Nalagam bralnik besedila (prvič ~5 MB) …');
    const w = await ocrWorker();
    const c = prepImage(await loadImage(files[i]));
    const {data} = await w.recognize(c); out.push(data.text); c.width = c.height = 0;
  }
  ocrMsg = null; return fixOcr(out.join('\n'));
}

/* ---------- stanje ---------- */
const S = {
  view: 'loading', recipes: {}, plan: [], list: null, settings: {}, cats: {},
  draft: null, cur: null, curBase: null, item: null, q: '', url: '', paste: null, err: '', importData: null, persisted: null, arm: false, back: 'recipes'
};
const EMPTY = () => ({extras: [], done: {}, removed: {}, need: {}});
const save = k => LS.set(k, S[k]);
const saveDraft = () => S.draft ? LS.set('draft', S.draft) : LS.del('draft');
const base = r => r.servings || 1;
const planOf = id => S.plan.find(p => p.id === id);
const factor = p => p.n / base(S.recipes[p.id]);
const foods = r => r.lines.flatMap(parseMulti).filter(p => !p.head);
const nLabel = (r, n) => r.servings ? pl(n, F_PORC) : `${fmt(n)}×`;

/* ---------- nakupovalni seznam: vedno izračunan iz receptov in ročnih vnosov ---------- */
// lupinica v vrečki je svoj izdelek pri peki, ne limona
const BAG = {limona: 'Limonina lupinica', limeta: 'Limetina lupinica', pomaranča: 'Pomarančna lupinica'};
const bagItem = n => ({key: 'vrecka ' + stem(BAG[n]), name: BAG[n], noun: BAG[n], cat: 'zac', known: true, bag: n});
const keyOf = x => { const n = Object.keys(BAG).find(k => plain(BAG[k]) === plain(x.trim())); return n ? bagItem(n).key : canon(x).key; };
function pantryKeys() { return new Set(S.settings.pantry.map(keyOf)); }
const covers = (was, now) => !!was && Object.keys(now).every(u => (was[u] || 0) + 1e-6 >= now[u]);
/* Agrumi se kupijo v kosih, ista limona pa da sok in lupinico. Število = ml soka na kos. */
const CITRUS = {limona: 45, limeta: 30, pomaranča: 80};
const ML = {ml: 1, zlica: 15, zlicka: 5, skodelica: 240};
/* Lupinica: 'bag' v vrečki, 'peel' lupina določenega števila sadežev, 'few' malo oziroma po žličkah */
function zest(p, c) {
  const t = plain(p.name + ' ' + p.note); if (!CITRUS[c.noun] || !/lupin/.test(t) || /sok/.test(t)) return null;
  return p.qty != null && /^(vrecka|zavitek)$/.test(p.unit) ? 'bag' : p.qty == null || p.approx || p.unit || p.qty === 1 && /n[aeo]?(ga)? lupin/.test(plain(p.name)) ? 'few' : 'peel';
}
function buildList() {
  const M = new Map(), pan = pantryKeys(), all = [];
  const add = (p, k, src) => {
    let c = canon(p.name); if (!c.key) return;
    const z = zest(p, c); if (z && (z === 'bag' || z === 'few' && bags.has(c.noun))) c = bagItem(c.noun);
    let it = M.get(c.key); if (!it) M.set(c.key, it = {...c, cat: CATS[S.cats[c.key]] ? S.cats[c.key] : c.cat, amt: {}, few: {}, peel: 0, src: []});
    const few = (u, v) => { it.few[u] = Math.max(it.few[u] || 0, v); }, sum = (u, v) => { it.amt[u] = (it.amt[u] || 0) + v; };
    if (z === 'few') it.zest = c.noun;
    if (c.bag) { if (z === 'bag') sum(p.unit, p.qty * k); else few('vrecka', 1); }
    else if (p.qty != null) {
      const v = p.qty * p.f * k, ml = CITRUS[c.noun];
      if (z === 'few') few('', 1);
      else if (z) it.peel += v;
      else if (p.approx) few(p.unit, p.qty * p.f);
      else if (ml && p.unit && /sok/.test(plain(p.name + ' ' + p.note))) { if (ML[p.unit]) sum('', v * ML[p.unit] / ml); else few('', 1); }
      else sum(p.unit, v);
    }
    it.src.push({...src, amt: lineAmt(p, p.approx ? 1 : k), text: p.text, note: [p.extra, p.approx ? 'recept ne navaja količine' : ''].filter(Boolean).join(', ')});
  };
  for (const pn of S.plan) { const r = S.recipes[pn.id]; if (r) for (const p of foods(r)) all.push([p, factor(pn), {rid: r.id, from: r.name}]); }
  for (const x of S.list.extras) for (const p of parseMulti(x.text)) if (!p.head) all.push([p, 1, {xid: x.id, from: 'Ročno dodano'}]);
  // če je vrečka že na seznamu, doma ali izbrana, je dovolj tudi za »malo lupinice«
  const bags = new Set(Object.keys(BAG).filter(n => S.settings.bag[n] || pan.has(bagItem(n).key)));
  for (const [p] of all) { const c = canon(p.name); if (zest(p, c) === 'bag') bags.add(c.noun); }
  for (const a of all) add(...a);
  const L = [...M.values()];
  for (const it of L) {
    if (it.peel && !it.amt.g) it.amt[''] = Math.max(it.amt[''] || 0, it.peel);
    if (!Object.keys(it.amt).length) it.amt = it.few; // »malo« se ne sešteva in ne poveča že znane količine
    it.done = covers(S.list.done[it.key], it.amt);
    it.removed = covers(S.list.removed[it.key], it.amt);
    it.home = pan.has(it.key) && !S.list.need[it.key] && !it.src.some(s => s.xid);
  }
  return L.sort((a, b) => a.noun.localeCompare(b.noun, 'sl') || a.name.localeCompare(b.name, 'sl'));
}
// kar se kupi v kosih, se zaokroži navzgor (3¾ jajca → 4)
const PIECE = new Set(['', 'kos', 'plocevinka', 'zavitek', 'vrecka', 'steklenica', 'kozarec', 'loncek', 'tablica', 'glava', 'sopek']);
const amtStr = it => ['g', 'ml', '', ...UNITS.map(u => u.k)].filter(u => it.amt[u]).map((u, i, a) => fAmt(u || (a.length > 1 ? 'kos' : ''), PIECE.has(u) ? Math.ceil(it.amt[u] - .05) : it.amt[u])).join(' + ');
const toBuy = L => L.filter(i => !i.removed && !i.home);

/* ---------- ročna kopija (izvoz/uvoz .json) ---------- */
function snapshot() {
  const data = {};
  for (const k of LS.keys()) { try { data[k] = JSON.parse(localStorage.getItem(k)); } catch (e) {} }
  return {app: 'nakupovalni-seznam', v: 1, exported: new Date().toISOString(), data};
}
function applySnapshot(snap) {
  const old = LS.keys().map(k => [k, localStorage.getItem(k)]);
  try {
    for (const [k] of old) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(snap.data || {})) if (k.startsWith('ns:')) localStorage.setItem(k, JSON.stringify(v));
  } catch (e) { for (const k of LS.keys()) localStorage.removeItem(k); for (const [k, v] of old) localStorage.setItem(k, v); loadAll(); return false; }
  loadAll(); return true;
}

/* ---------- pogledi ---------- */
const head = (t, back, extra = '') => `<div class="row">${back ? `<button class="icon" data-act="go" data-v="${back}" aria-label="Nazaj">${IC.back}</button>` : ''}<h1 class="grow"${back ? ' style="font-size:22px"' : ''}>${esc(t)}</h1>${extra}</div>`;
function nav(on) {
  const n = toBuy(buildList()).filter(i => !i.done).length;
  return `<nav class="bn"><button class="${on === 'recipes' ? 'on' : ''}" data-act="go" data-v="recipes"${on === 'recipes' ? ' aria-current="page"' : ''}>${IC.book}<span>Recepti</span></button>
  <button class="fab" data-act="add" aria-label="Dodaj recept">${IC.plusL}</button>
  <button class="${on === 'list' ? 'on' : ''}" data-act="go" data-v="list"${on === 'list' ? ' aria-current="page"' : ''}>${IC.list}${n ? `<span class="badge num">${n}<span class="vh"> za kupiti</span></span>` : ''}<span>Seznam</span></button></nav>`;
}
const stepper = (act, id, r, n) => `<span class="step"><button data-act="${act}" data-v="${esc(id)}|-1" aria-label="Manj porcij">−</button><span class="v num">${r.servings ? fmt(n) : fmt(n) + '×'}</span><button data-act="${act}" data-v="${esc(id)}|1" aria-label="Več porcij">+</button></span>`;

function recipeRows() {
  const q = plain(S.q.trim()), all = Object.values(S.recipes);
  const L = all.filter(r => !q || plain(r.name + ' ' + r.lines.join(' ')).includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'sl'));
  if (!L.length) return `<p class="sub" style="padding:14px 0">Ni zadetkov za »${esc(S.q)}«.</p>`;
  return L.map(r => { const p = planOf(r.id);
    return `<div class="rc"><button class="t" data-act="open" data-v="${r.id}"><b>${esc(r.name)}</b><span class="sub">${pl(foods(r).length, F_ING)}${r.servings ? ' · ' + pl(r.servings, F_PORC) : ''}</span></button>
    <button class="icon${p ? ' on' : ''}" data-act="toggle" data-v="${r.id}" aria-pressed="${!!p}" aria-label="${p ? 'Odstrani s seznama' : 'Dodaj na seznam'}: ${esc(r.name)}">${p ? IC.check : IC.plus}</button></div>`; }).join('');
}
const planCard = () => S.plan.length ? `<div class="card" style="padding:12px 16px"><div class="list">${S.plan.map(p => { const r = S.recipes[p.id]; return `<div class="rc"><button class="t" data-act="open" data-v="${r.id}"><b style="font-size:15px">${esc(r.name)}</b><span class="sub">${r.servings ? 'porcije' : 'količina'}</span></button>${stepper('planN', r.id, r, p.n)}<button class="icon bare" data-act="toggle" data-v="${r.id}" aria-label="Odstrani s seznama: ${esc(r.name)}">${IC.x}</button></div>`; }).join('')}</div></div>` : '';

function vRecipes() {
  const n = Object.keys(S.recipes).length;
  return `<div class="wrap">${head('Recepti', '', `<button class="icon" data-act="go" data-v="settings" aria-label="Nastavitve">${IC.gear}</button>`)}
  ${n ? `${n > 5 || S.q ? `<input type="search" id="q" placeholder="Išči po imenu ali sestavini" value="${esc(S.q)}" aria-label="Išči recepte" autocomplete="off">` : ''}
  <p class="sub">S plusom dodaš recept na nakupovalni seznam. Enake sestavine se seštejejo.</p>
  <div class="card list" id="rows" style="padding:4px 14px 4px 16px">${recipeRows()}</div>
  ${S.plan.length ? `<button class="btn" data-act="go" data-v="list">Odpri seznam · ${pl(S.plan.length, F_REC)}</button>` : ''}`
  : `<div class="card empty">${IC.book}<strong>Dodaj prvi recept</strong><span>Prilepi povezavo, slikaj stran iz kuharice ali ga vpiši. Iz izbranih receptov nastane nakupovalni seznam.</span><button class="btn" data-act="add">Dodaj recept</button></div>`}
  </div>${nav('recipes')}`;
}

function vAdd() {
  const d = S.draft;
  return `<div class="wrap">${head('Dodaj recept', 'recipes')}
  ${d ? `<div class="note"><div>Nedokončan recept${d.name ? ` <strong>${esc(d.name)}</strong>` : ''} še ni shranjen.</div><div class="row" style="margin-top:8px"><button class="btn small" data-act="go" data-v="edit">Nadaljuj</button><button class="btn ghost small" data-act="dropDraft">Zavrzi</button></div></div>` : ''}
  <div class="card col"><label class="f" for="url" style="margin:0">Povezava do recepta</label>
    <input type="url" id="url" inputmode="url" placeholder="https://…" value="${esc(S.url)}" autocomplete="off" autocapitalize="off" spellcheck="false">
    <button class="btn" data-act="urlGo">Uvozi s strani</button>
    ${S.err ? `<div class="note w">${esc(S.err)}</div>` : ''}
    <p class="sub">Naslov strani se za branje pošlje javni storitvi (r.jina.ai ali podobni).</p></div>
  <div class="card col"><span class="f" style="margin:0">Slika recepta</span>
    <div class="row"><label for="fCam" class="btn ghost" role="button" tabindex="0">${IC.cam} Slikaj</label><label for="fPic" class="btn ghost" role="button" tabindex="0">${IC.pic} Izberi</label></div>
    <p class="sub">Besedilo se prebere na telefonu, slika ga ne zapusti. Slikaj naravnost in od blizu.</p></div>
  <div class="card col"><span class="f" style="margin:0">Besedilo</span>
    ${S.paste != null ? `<textarea id="paste" rows="7" placeholder="Prilepi recept: ime in sestavine" aria-label="Besedilo recepta">${esc(S.paste)}</textarea><button class="btn" data-act="pasteGo">Prepoznaj recept</button>`
    : `<div class="row"><button class="btn ghost" data-act="paste">${IC.paste} Prilepi</button><button class="btn ghost" data-act="manual">${IC.pen} Vpiši</button></div>`}</div>
  </div>${nav('')}`;
}

const ingGrid = L => `<div class="ing">${L.map((p, i) => { const e = i === L.length - 1 ? ' last' : ''; return p.head ? `<div class="hd">${esc(p.name)}</div>` : `<div class="q num${e}">${esc(p.q)}</div><div class="u${e}">${esc(p.l)}</div><div class="${e}">${esc(p.t)}${p.n ? ` <span class="sub">${esc(p.n)}</span>` : ''}</div>`; }).join('')}</div>`;
const UOPT = ['kos', 'g', 'dag', 'kg', 'ml', 'dl', 'l', ...UNITS.map(u => u.k).filter(k => k !== 'kos')];
const uOpts = x => { const q = rowQty(x.q), v = q ? q.qty : 1; return (UOPT.includes(x.u) ? UOPT : [x.u, ...UOPT]).map(u => `<option value="${u}"${u === x.u ? ' selected' : ''}>${uLabel(u, v)}</option>`).join(''); };
const rowHtml = (x, i) => `<div class="er${x.h ? ' h' : ''}">${x.h ? '' : `<input type="text" inputmode="decimal" class="num eq" data-i="${i}" value="${esc(x.q)}" placeholder="0" aria-label="Količina" autocomplete="off"><select class="eu" data-i="${i}" aria-label="Enota">${uOpts(x)}</select>`}<textarea class="et" data-i="${i}" rows="1" placeholder="sestavina" aria-label="${x.h ? 'Podnaslov' : 'Sestavina'}" autocapitalize="off" enterkeyhint="next">${esc(x.t)}</textarea><button class="icon bare" data-act="delRow" data-v="${i}" aria-label="Odstrani sestavino${x.t ? ': ' + esc(x.t) : ''}">${IC.x}</button></div>`;
function vEdit() {
  const d = S.draft; if (!d) return vAdd();
  return `<div class="wrap">${head(d.id ? 'Uredi recept' : 'Nov recept', d.id ? 'recipe' : 'add')}
  ${d.warn ? `<div class="note">${esc(d.warn)}</div>` : ''}
  <div><label class="f" for="dname">Ime</label><input type="text" id="dname" value="${esc(d.name)}" placeholder="npr. Palačinke" autocomplete="off"></div>
  <div style="max-width:160px"><label class="f" for="dserv">Število porcij</label><input type="text" id="dserv" inputmode="decimal" class="num" value="${esc(d.servings)}" placeholder="ni znano" autocomplete="off"></div>
  <div><span class="f">Sestavine</span><div class="card list rows"><div class="er eh" aria-hidden="true"><span>Količina</span><span>Enota</span><span>Sestavina</span></div>${d.rows.map(rowHtml).join('')}<button class="addrow" data-act="addRow">${IC.plus} Dodaj sestavino</button></div></div>
  <button class="btn" data-act="saveRecipe">Shrani recept</button>
  ${d.id ? `<button class="btn danger${S.arm ? ' arm' : ''}" data-act="delRecipe">${S.arm ? 'Res izbrišem recept?' : 'Izbriši recept'}</button>` : ''}
  </div>`;
}

function vRecipe() {
  const r = S.recipes[S.cur]; if (!r) return vRecipes();
  const p = planOf(r.id), n = p ? p.n : S.curBase || base(r), k = n / base(r);
  const L = r.lines.map(parseLine).filter(Boolean).map(x => x.head ? x : {...amtParts(x, x.approx ? 1 : k), t: x.text, n: x.extra});
  return `<div class="wrap">${head(r.name, S.back, `<button class="icon" data-act="edit" aria-label="Uredi recept">${IC.pen}</button>`)}
  ${r.url ? `<a class="sub" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(host(r.url))}</a>` : ''}
  <div class="card"><div class="row between"><h2 style="margin:0">Sestavine</h2><div class="row"><span class="sub">${r.servings ? 'porcije' : 'količina'}</span>${stepper(p ? 'planN' : 'curN', r.id, r, n)}</div></div>${ingGrid(L)}<button class="addrow" data-act="edit">${IC.pen} Uredi sestavine</button></div>
  <button class="btn${p ? ' ghost' : ''}" data-act="toggle" data-v="${r.id}">${p ? IC.check + ' Na seznamu – odstrani' : `Dodaj na seznam · ${nLabel(r, n)}`}</button>
  </div>${nav('')}`;
}

function ring(done, all) {
  const R = 22, C = 2 * Math.PI * R;
  return `<div class="ring" role="img" aria-label="Kupljeno ${done} od ${all}"><svg width="56" height="56" viewBox="0 0 56 56"><circle cx="28" cy="28" r="${R}" fill="none" stroke="var(--line)" stroke-width="6"/>${done ? `<circle cx="28" cy="28" r="${R}" fill="none" stroke="var(--ok)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(C * done / all).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 28 28)"/>` : ''}</svg><div class="c num" aria-hidden="true">${done}/${all}</div></div>`;
}
const itemRow = it => `<div class="it${it.done ? ' done' : ''}"><button class="ck" data-act="check" data-v="${esc(it.key)}" role="checkbox" aria-checked="${it.done}"><span class="box">${IC.tick}</span><span class="n">${esc(it.name)}</span><span class="a num">${esc(amtStr(it))}</span></button><button class="icon bare" data-act="item" data-v="${esc(it.key)}" aria-label="Podrobnosti: ${esc(it.name)}">${IC.more}</button></div>`;
function vList() {
  const L = buildList(), buy = toBuy(L), open = buy.filter(i => !i.done), done = buy.filter(i => i.done), home = L.filter(i => i.home && !i.removed), rem = L.filter(i => i.removed);
  const cats = Object.keys(CATS).map(c => [c, open.filter(i => i.cat === c)]).filter(([, a]) => a.length);
  return `<div class="wrap"><div class="row"><div class="grow"><h1>Nakupovalni seznam</h1>${buy.length ? `<p class="sub">${open.length ? 'Tapni, ko je v košarici.' : 'Vse je v košarici.'}</p>` : ''}</div>${buy.length ? ring(done.length, buy.length) : ''}</div>
  <div class="row"><input type="text" id="extra" placeholder="Dodaj še kaj, npr. 2 l mleka" aria-label="Dodaj izdelek" autocomplete="off" enterkeyhint="done"><button class="icon" data-act="addExtra" aria-label="Dodaj izdelek">${IC.plus}</button></div>
  ${!L.length ? `<div class="card empty">${IC.list}<strong>Seznam je prazen</strong><span>Izberi recepte in sestavine se seštejejo tukaj.</span><button class="btn" data-act="${Object.keys(S.recipes).length ? 'go' : 'add'}" data-v="recipes">${Object.keys(S.recipes).length ? 'Izberi recepte' : 'Dodaj recept'}</button></div>` : ''}
  ${cats.map(([c, a]) => `<h2 class="cat">${CATS[c]}</h2><div class="card list items">${a.map(itemRow).join('')}</div>`).join('')}
  ${done.length ? `<h2 class="cat">V košarici</h2><div class="card list items">${done.map(itemRow).join('')}</div>` : ''}
  ${home.length ? `<h2 class="cat">Imaš doma</h2><div class="card list items">${home.map(i => `<div class="it"><button class="ck" data-act="item" data-v="${esc(i.key)}"><span class="n">${esc(i.name)}</span><span class="a num">${esc(amtStr(i))}</span></button><button class="btn ghost small" data-act="need" data-v="${esc(i.key)}" aria-label="Kupi: ${esc(i.name)}">Kupi</button></div>`).join('')}</div>` : ''}
  ${S.plan.length ? `<h2 class="cat">${pl(S.plan.length, F_REC)} na seznamu</h2>${planCard()}` : ''}
  ${L.length ? `<div class="row"><button class="btn ghost" data-act="share">${IC.share} Deli seznam</button><button class="btn danger${S.arm ? ' arm' : ''}" data-act="finish">${S.arm ? 'Res izpraznim?' : 'Izprazni seznam'}</button></div>` : ''}
  ${rem.length ? `<button class="btn ghost" data-act="restore">Povrni odstranjeno (${rem.length})</button>` : ''}
  </div>${nav('list')}`;
}

function vItem() {
  const it = buildList().find(i => i.key === S.item); if (!it) return vList();
  const inPan = pantryKeys().has(it.key);
  return `<div class="wrap">${head(it.name, 'list')}
  ${amtStr(it) ? `<div class="num" style="font-size:26px;font-weight:700">${esc(amtStr(it))}</div>` : ''}
  <div class="card" style="padding:6px 16px"><div class="list">${it.src.map(s => `<div style="padding:10px 0"><div style="font-weight:500">${esc([s.amt, s.text].filter(Boolean).join(' '))}</div><div class="sub">${esc([s.from, s.note].filter(Boolean).join(' · '))}</div></div>`).join('')}</div></div>
  <div><span class="f">Oddelek v trgovini</span><div class="chips">${Object.entries(CATS).map(([k, v]) => `<button class="chip${it.cat === k ? ' on' : ''}" data-act="setCat" data-v="${k}" aria-pressed="${it.cat === k}">${v}</button>`).join('')}</div></div>
  ${it.bag ? (S.settings.bag[it.bag] ? `<button class="btn ghost" data-act="bag" data-v="${it.bag}">Raje sveža ${it.bag}</button>` : '') : it.zest ? `<button class="btn ghost" data-act="bag" data-v="${it.zest}">Lupinico kupujem v vrečki</button>` : ''}
  <button class="btn ghost" data-act="pantry">${inPan ? 'Ni več vedno doma' : 'To imam vedno doma'}</button>
  <button class="btn danger" data-act="removeItem">Odstrani s tega seznama</button>
  </div>`;
}

function vSettings() {
  const last = S.settings.lastExport ? new Date(S.settings.lastExport).toLocaleDateString('sl-SI') : 'še nikoli';
  return `<div class="wrap">${head('Nastavitve', 'recipes')}
  <div class="card col"><h2 style="margin:0">Vedno imam doma</h2>
    <label class="sub" for="pan">Te sestavine so na seznamu ločene in jih ni treba kupiti. Vsaka v svojo vrstico.</label>
    <textarea id="pan" rows="4" autocapitalize="off">${esc(S.settings.pantry.join('\n'))}</textarea></div>
  <div class="card col"><h2 style="margin:0">Varnostna kopija</h2>
    <div class="sub">Vsi podatki so samo na tej napravi: <span class="num">${pl(Object.keys(S.recipes).length, F_REC)}</span>. Zadnji izvoz: ${esc(last)}.</div>
    ${S.persisted === false ? '<div class="note w">Aplikacijo odpiraj z ikone na začetnem zaslonu, ne iz Safarija – tam iOS podatke prej pobriše.</div>' : ''}
    <button class="btn ghost" data-act="export">Izvozi kopijo (.json)</button>
    <label for="fImport" class="btn ghost" role="button" tabindex="0">Uvozi kopijo</label>
    ${S.importData ? `<div class="note w">Uvoz bo <strong>zamenjal</strong> vse trenutne podatke s kopijo z dne ${esc(S.importData.date)}.</div><div class="row"><button class="btn danger" data-act="importGo">Zamenjaj podatke</button><button class="btn ghost" data-act="importCancel">Prekliči</button></div>` : ''}
  </div>
  <p class="sub">Branje slik: <a href="https://github.com/naptha/tesseract.js" target="_blank" rel="noopener">Tesseract.js</a> (Apache 2.0), teče na napravi.</p>
  </div>`;
}

const VIEWS = {recipes: vRecipes, add: vAdd, edit: vEdit, recipe: vRecipe, list: vList, item: vItem, settings: vSettings};
const grow = el => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; };
function render() {
  const v = VIEWS[S.view];
  $('#app').innerHTML = v ? v() : '<div class="wrap"><p class="sub">Nalagam …</p></div>';
  document.querySelectorAll('textarea').forEach(grow);
}
function go(v) { S.view = v; S.arm = false; render(); window.scrollTo(0, 0); }

/* ---------- dejanja ---------- */
function newDraft(o, warn = '') {
  S.draft = {name: (o.name || '').slice(0, 120), servings: o.servings ? String(o.servings) : '', rows: o.lines && o.lines.length ? toRows(o.lines) : [newRow()], url: o.url || '', source: o.source || 'roka', warn};
  saveDraft(); S.err = ''; go('edit');
}
function fromText(text, source, extra = {}) {
  const r = parseText(text);
  const ok = r.lines.length > 0;
  if (!ok) r.lines = cleanLines(text).filter(l => l !== r.name && l.length <= 60).slice(0, 40);
  newDraft({...r, ...extra, source}, !ok ? 'Sestavin nisem zanesljivo prepoznal. Popravi vrstice in odstrani, kar ne sodi zraven.' : source === 'slika' ? 'Preveri količine – pri branju s slike se lahko zmoti kakšna številka.' : '');
}
async function photos(input) {
  const files = [...input.files]; input.value = ''; if (!files.length) return;
  let t = '';
  try { t = await readImages(files); }
  catch (e) { console.warn(e); busy(); toast(navigator.onLine === false ? 'Bralnik besedila se mora prvič naložiti s spleta.' : 'Slike ni bilo mogoče prebrati.'); return; }
  busy();
  if (t.replace(/[^\p{L}]/gu, '').length < 8) { toast('Na sliki nisem našel besedila. Slikaj bližje in ob boljši svetlobi.'); return; }
  fromText(t, 'slika');
}
function setPlan(id, n) {
  const p = planOf(id); if (n > 0) { if (p) p.n = n; else S.plan.push({id, n}); } else S.plan = S.plan.filter(x => x.id !== id);
  save('plan');
}
const stepN = (r, n, d) => r.servings ? Math.max(1, Math.min(99, Math.round(n) + d)) : Math.max(.5, Math.min(20, n + d * .5));
const listItem = k => buildList().find(i => i.key === k);

const A = {
  go: v => { if (v === 'recipe' && !S.recipes[S.cur]) v = 'recipes'; if (S.view === 'edit' && v === 'recipe') { S.draft = null; saveDraft(); } go(v); },
  add: () => { S.err = ''; S.paste = null; go('add'); },
  open: v => { S.cur = v; S.curBase = null; S.back = S.view === 'list' ? 'list' : 'recipes'; go('recipe'); },
  toggle: v => { const r = S.recipes[v], p = planOf(v); if (!r) return; setPlan(v, p ? 0 : (S.view === 'recipe' && S.curBase) || base(r)); toast(p ? 'Odstranjeno s seznama' : 'Dodano na seznam'); render(); },
  planN: v => { const [id, d] = v.split('|'); setPlan(id, stepN(S.recipes[id], planOf(id).n, +d)); render(); },
  curN: v => { const [id, d] = v.split('|'), r = S.recipes[id]; S.curBase = stepN(r, S.curBase || base(r), +d); render(); },

  urlGo: async () => {
    const u = httpUrl($('#url').value.trim()); S.url = $('#url').value.trim();
    if (!u) { toast('Vpiši veljaven naslov strani'); return; }
    const dup = Object.values(S.recipes).find(r => r.url === u);
    if (dup) { S.url = ''; S.cur = dup.id; S.curBase = null; S.back = 'recipes'; go('recipe'); toast('Ta recept že imaš'); return; }
    busy('Berem recept s strani …'); let r = null, why = '';
    try { r = await fetchRecipe(u); } catch (e) { why = e.message; }
    busy();
    if (r) { S.url = ''; newDraft({...r, url: u, source: 'url'}); return; }
    S.err = why === 'noRecipe' ? 'Na strani nisem našel sestavin. Odpri jo v Safariju, kopiraj besedilo recepta in ga prilepi spodaj.' : 'Strani ni bilo mogoče prebrati. Preveri povezavo ali kopiraj besedilo recepta in ga prilepi spodaj.';
    render();
  },
  paste: async () => {
    let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) {}
    S.paste = t || ''; render(); const el = $('#paste'); if (el && !t) el.focus();
  },
  pasteGo: () => {
    const t = $('#paste').value.trim(); if (!t) { toast('Prilepi besedilo recepta'); return; }
    if (!/\s/.test(t) && httpUrl(t)) { S.paste = null; S.url = t; render(); A.urlGo(); return; }
    S.paste = null; fromText(t, 'besedilo', S.err && httpUrl(S.url) ? {url: httpUrl(S.url)} : {}); S.url = '';
  },
  manual: () => newDraft({}),
  dropDraft: () => { S.draft = null; saveDraft(); render(); },
  edit: () => { const r = S.recipes[S.cur]; S.draft = {id: r.id, name: r.name, servings: r.servings ? inVal(r.servings) : '', rows: toRows(r.lines), url: r.url || '', source: r.source, warn: ''}; saveDraft(); go('edit'); },
  saveRecipe: () => {
    const d = S.draft, name = d.name.trim(), lines = fillLines(d.rows.map(rowLine)), sv = num(d.servings);
    if (!name) { toast('Vpiši ime recepta'); $('#dname').focus(); return; }
    const no = d.rows.findIndex(x => x.q.trim() && !x.t.trim()), bad = d.rows.findIndex(x => !x.h && x.t.trim() && x.q.trim() && !/^[0,. ]+$/.test(x.q) && !rowQty(x.q));
    if (no >= 0) { toast('Pri eni od količin manjka ime sestavine'); $(`.et[data-i="${no}"]`).focus(); return; }
    if (bad >= 0) { toast('Količina mora biti število, npr. 1,5'); $(`.eq[data-i="${bad}"]`).focus(); return; }
    if (!lines.some(l => { const p = parseLine(l); return p && !p.head; })) { toast('Vpiši vsaj eno sestavino'); return; }
    const old = d.id && S.recipes[d.id], id = old ? old.id : 'r' + uid(), now = Date.now();
    const r = {id, name: name.slice(0, 120), servings: sv > 0 ? Math.min(99, Math.max(1, Math.round(sv))) : null, lines, url: d.url || '', source: d.source || 'roka', created: old ? old.created : now, updated: now};
    const p = planOf(id); if (p && old) { p.n = Math.max(r.servings ? 1 : .5, r.servings ? Math.round(p.n / base(old) * base(r)) : p.n / base(old)); save('plan'); }
    S.recipes[id] = r; if (!save('recipes')) return;
    S.draft = null; saveDraft(); S.cur = id; S.curBase = null; S.back = 'recipes'; go('recipe'); toast('Recept shranjen');
  },
  addRow: () => { S.draft.rows.push(newRow()); saveDraft(); render(); $(`.eq[data-i="${S.draft.rows.length - 1}"]`).focus(); },
  delRow: v => { S.draft.rows.splice(+v, 1); if (!S.draft.rows.length) S.draft.rows.push(newRow()); saveDraft(); render(); },
  delRecipe: () => { if (!S.arm) { S.arm = true; render(); window.scrollTo(0, document.body.scrollHeight); return; } const id = S.draft.id; delete S.recipes[id]; save('recipes'); setPlan(id, 0); S.draft = null; saveDraft(); go('recipes'); toast('Recept izbrisan'); },

  check: v => { const it = listItem(v); if (!it) return; if (it.done) delete S.list.done[v]; else S.list.done[v] = {...it.amt}; save('list'); if (navigator.vibrate) navigator.vibrate(15); render(); },
  addExtra: () => {
    const el = $('#extra'), t = el.value.trim(); if (!t) { el.focus(); return; }
    S.list.extras.push({id: uid(), text: t.slice(0, 120)});
    for (const p of parseMulti(t)) { const k = canon(p.name).key; delete S.list.removed[k]; delete S.list.done[k]; }
    save('list'); render(); $('#extra').focus();
  },
  item: v => { S.item = v; go('item'); },
  need: v => { S.list.need[v] = 1; save('list'); render(); },
  setCat: v => { S.cats[S.item] = v; save('cats'); render(); },
  pantry: () => {
    const it = listItem(S.item); if (!it) return;
    if (pantryKeys().has(it.key)) S.settings.pantry = S.settings.pantry.filter(x => keyOf(x) !== it.key);
    else { S.settings.pantry.push(it.name.toLowerCase()); delete S.list.need[it.key]; }
    save('settings'); save('list'); go('list');
  },
  bag: v => { S.settings.bag = {...S.settings.bag, [v]: !S.settings.bag[v]}; save('settings'); go('list'); toast(S.settings.bag[v] ? 'Zapomnjeno: lupinica v vrečki' : `Zapomnjeno: sveža ${v}`); },
  removeItem: () => {
    const it = listItem(S.item); if (!it) return;
    const x = new Set(it.src.map(s => s.xid).filter(Boolean)); S.list.extras = S.list.extras.filter(e => !x.has(e.id));
    if (it.src.some(s => s.rid)) S.list.removed[it.key] = {...it.amt};
    delete S.list.done[it.key]; save('list'); go('list'); toast('Odstranjeno');
  },
  restore: () => { S.list.removed = {}; save('list'); render(); },
  finish: () => { if (!S.arm) { S.arm = true; render(); return; } S.plan = []; S.list = EMPTY(); save('plan'); save('list'); go('list'); toast('Seznam je prazen'); },
  share: async () => {
    const open = toBuy(buildList()).filter(i => !i.done); if (!open.length) { toast('Ni več ničesar za kupiti'); return; }
    const t = Object.keys(CATS).map(c => [c, open.filter(i => i.cat === c)]).filter(([, a]) => a.length).map(([c, a]) => CATS[c].toUpperCase() + '\n' + a.map(i => '- ' + i.name + (amtStr(i) ? ': ' + amtStr(i) : '')).join('\n')).join('\n\n');
    if (navigator.share) { try { await navigator.share({text: t}); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(t); toast('Seznam je kopiran'); } catch (e) { toast('Deljenje v tem brskalniku ni mogoče'); }
  },

  export: () => {
    S.settings.lastExport = Date.now(); save('settings');
    const blob = new Blob([JSON.stringify(snapshot(), null, 1)], {type: 'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `nakupovalni-seznam-${today()}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    render();
  },
  importGo: () => { const d = S.importData; if (!d) return; const ok = applySnapshot({data: d.data}); S.importData = null; toast(ok ? 'Kopija uvožena' : 'Uvoz ni uspel, podatki so nespremenjeni'); go('recipes'); },
  importCancel: () => { S.importData = null; render(); }
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const f = A[t.dataset.act]; if (f) { e.preventDefault(); f(t.dataset.v); }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('label[role=button]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Enter' && e.target.id === 'url') A.urlGo();
  if (e.key === 'Enter' && e.target.id === 'extra') A.addExtra();
  if (e.key === 'Enter' && e.target.matches('.eq,.et')) { // količina → ime → naslednja vrstica
    e.preventDefault(); const i = +e.target.dataset.i, nx = $(`.eq[data-i="${i + 1}"]`) || $(`.et[data-i="${i + 1}"]`);
    if (e.target.matches('.eq')) $(`.et[data-i="${i}"]`).focus();
    else if (nx) nx.focus(); else if (e.target.value.trim()) A.addRow();
  }
});
document.addEventListener('input', e => {
  const el = e.target, id = el.id;
  if (el.tagName === 'TEXTAREA') grow(el);
  if (id === 'q') { S.q = el.value; $('#rows').innerHTML = recipeRows(); }
  else if (id === 'url') S.url = el.value;
  else if (id === 'paste') S.paste = el.value;
  else if (id === 'pan') { S.settings.pantry = el.value.split('\n').map(x => x.trim()).filter(Boolean); save('settings'); }
  else if (S.draft && ['dname', 'dserv'].includes(id)) {
    S.draft[{dname: 'name', dserv: 'servings'}[id]] = el.value; saveDraft();
  } else if (S.draft && el.matches('.eq,.et')) {
    const x = S.draft.rows[+el.dataset.i]; x[el.matches('.eq') ? 'q' : 't'] = el.value.replace(/\n/g, ' '); x.raw = null; if (el.matches('.eq')) x.a = false; saveDraft();
    if (el.matches('.eq')) $(`.eu[data-i="${el.dataset.i}"]`).innerHTML = uOpts(x);
  }
});
document.addEventListener('focusin', e => { if (e.target.matches('.eq')) e.target.select(); });
document.addEventListener('change', e => {
  const el = e.target; if (!S.draft || !el.matches('.eq,.eu,.et')) return;
  const i = +el.dataset.i, x = S.draft.rows[i]; if (!x || x.h) return;
  const put = o => { Object.assign(x, o); const q = $(`.eq[data-i="${i}"]`), t = $(`.et[data-i="${i}"]`); q.value = x.q; t.value = x.t; grow(t); $(`.eu[data-i="${i}"]`).innerHTML = uOpts(x); };
  if (el.matches('.eu')) { x.u = el.value; x.a = false; x.raw = null; }
  else if (el.matches('.eq')) { const p = parseLine(x.q + ' x'); if (p && p.qty != null && p.unit) { const a = amtParts(p, 1); put({q: a.q, u: a.u}); } } // »150 g« v polju za količino
  else if (!x.q.trim() && x.t.trim()) { const [n, more] = toRows([x.t]); if (n && !n.h && !more) put({...n, raw: null}); } // »250 g riža« v polju za ime ali ime brez količine
  saveDraft();
});
$('#fCam').addEventListener('change', e => photos(e.target));
$('#fPic').addEventListener('change', e => photos(e.target));
$('#fImport').addEventListener('change', async e => {
  const file = e.target.files && e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
    const j = JSON.parse(await file.text());
    if (!j || j.app !== 'nakupovalni-seznam' || !j.data || typeof j.data !== 'object') throw 0;
    S.importData = {data: j.data, date: new Date(j.exported).toLocaleDateString('sl-SI')}; render();
  } catch (err) { toast('To ni veljavna kopija Nakupovalnega seznama.'); }
});

const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
function loadAll() {
  S.recipes = {};
  for (const [id, r] of Object.entries(obj(LS.get('recipes', {})))) if (r && r.name && Array.isArray(r.lines) && /^[\w-]+$/.test(id)) { const {steps, ...o} = r; S.recipes[id] = {...o, id, name: String(r.name), lines: fillLines(r.lines.map(String)), servings: +r.servings > 0 ? +r.servings : null, url: r.url && httpUrl(String(r.url)) || ''}; }
  const pn = LS.get('plan', []); S.plan = (Array.isArray(pn) ? pn : []).filter(p => p && S.recipes[p.id] && +p.n > 0).map(p => ({id: p.id, n: +p.n}));
  const l = obj(LS.get('list', {})); S.list = {extras: (Array.isArray(l.extras) ? l.extras : []).filter(x => x && x.text), done: obj(l.done), removed: obj(l.removed), need: obj(l.need)};
  const st = obj(LS.get('settings', {})); S.settings = {pantry: Array.isArray(st.pantry) ? st.pantry.map(String) : [...PANTRY0], lastExport: st.lastExport || null, bag: obj(st.bag)};
  S.cats = obj(LS.get('cats', {}));
  const d = LS.get('draft', null); S.draft = d && Array.isArray(d.rows) ? {name: '', servings: '', url: '', warn: '', ...d, rows: d.rows.flatMap(x => x.u != null ? [x] : toRows([x.raw ?? x.q + ' ' + x.t]))} : d && typeof d.lines === 'string' ? {id: d.id, name: d.name || '', servings: d.servings || '', url: d.url || '', source: d.source, warn: '', rows: toRows(d.lines.split('\n'))} : null;
}

loadAll();
S.view = toBuy(buildList()).some(i => !i.done) ? 'list' : 'recipes'; render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(v => { S.persisted = v; }).catch(() => {});
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname) || location.hostname.endsWith('.local');
if ('serviceWorker' in navigator) {
  if (isLocal) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
  else window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
})();
