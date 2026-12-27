// Forschung (2o_forschung.js): Höchstmaß, Tore, Synergien, Kosten, Arbeit in der Schreibstube, Verlernen, Wirkungen, Spielstand
import test from 'node:test';
import assert from 'node:assert/strict';
import { boot, ALM } from './harness.mjs';

const endlos = (seed = 1, extra) => boot(Object.assign({}, ALM, { mode: 'endless', res: { taler: 5000, bretter: 900, proviant: 900, milch: 400, kaese: 200, bergkaese: 100, sirup: 50, holunder: 90, munition: 90, heu: 200 } }, extra), seed);
const setze = (g, r) => { g.S().forschung.r = r; };
const nah = (a, b, t) => assert.ok(Math.abs(a - b) < 1e-9, `${t || ''} ${a} statt ${b}`);
const ueberfluss = g => { for (const k of Object.keys(g.S().res)) g.S().res[k] = Math.max(g.S().res[k], 500); g.S().res.taler = 9999; };

test('Forschung: Datensatz stimmig – jeder Zweig 16 Ränge, Tore erreichbar, Waren und Synergien bekannt, Obergrenze nie unter der Summe ohne Synergien', () => {
  const g = endlos(), F = g.BALANCE.forschung, L = F.liste;
  assert.equal(Object.values(L).reduce((n, d) => n + d.max, 0), 16 * Object.keys(F.zweige).length); assert.ok(F.max < 2 * 16, 'zwei volle Zweige gehen nicht');
  for (const z in F.zweige) {
    const l = Object.values(L).filter(d => d.zweig === z); assert.equal(l.reduce((n, d) => n + d.max, 0), 16, z);
    for (const reihe of [2, 3, 4]) assert.ok(l.filter(d => d.reihe < reihe).reduce((n, d) => n + d.max, 0) >= F.tore[reihe], `${z}: Reihe ${reihe} ist erreichbar`);
    assert.equal(new Set(l.map(d => d.reihe + ':' + d.spalte)).size, l.length, 'jeder Platz im Baum nur einmal');
  }
  for (const id in L) {
    for (const k in L[id].waren) assert.ok(g.RES[k], `${id}: ${k}`);
    for (const k in L[id].syn || {}) assert.ok(L[k] && k !== id, `${id}: ${k}`);
    assert.ok(L[id].je * L[id].max <= L[id].cap, id);
  }
});

test('Forschung: ohne Ränge und außerhalb des Endlosspiels bleibt alles neutral', () => {
  const g = endlos(), R = g.Sim.forschung, alles = Object.fromEntries(Object.keys(g.BALANCE.forschung.liste).map(k => [k, g.BALANCE.forschung.liste[k].max]));
  const neutral = () => { for (const k of ['milch', 'reife', 'bau', 'wege', 'preis', 'kaese', 'treffer', 'heilung', 'wand', 'schaden', 'erz', 'grubenholz', 'schmiede', 'unglueck', 'gibtsnicht']) assert.equal(R.faktor(k), 1, k);
    for (const k of ['hay', 'heat', 'spoil', 'berg', 'raids']) assert.equal(R.diff(k), 1, k); for (const k of ['cows', 'comfort', 'haupt', 'gewitter', 'silber', 'gold']) assert.equal(R.plus(k), 0, k); };
  neutral();
  setze(g, alles); assert.ok(R.faktor('milch') > 1);
  g.S().mode = 'tutorial'; neutral(); assert.match(R.block('kraeuter'), /Endlosspiel/); assert.equal(R.start('kraeuter').ok, false);
});

test('Forschung: ein Rang braucht Schreibstube, Schulmeister, Zeit und Waren', () => {
  const g = endlos(), R = g.Sim.forschung, S = g.S();
  assert.match(R.block('kraeuter'), /Schreibstube/);
  const b = g.put('schreibstube', 0, 30); assert.equal(R.block('kraeuter'), '');
  const t0 = S.res.taler, m0 = S.res.milch, c = R.kosten('kraeuter');
  assert.ok(R.start('kraeuter').ok); assert.equal(S.res.taler, t0 - c.taler); assert.equal(S.res.milch, m0 - c.milch);
  assert.match(R.block('keller'), /schon geforscht/); assert.equal(R.frei(), 23);
  g.Sim.setStaff(b.id, 0); g.run(20); const rest = R.lauf().rest; g.run(40); assert.equal(R.lauf().rest, rest, 'ohne Schulmeister geht nichts voran'); assert.ok(R.lauf().ruht);
  g.Sim.setStaff(b.id, 1);
  assert.ok(g.run(3000, () => R.rang('kraeuter') === 1) > 100, 'erforscht, aber nicht im Nu');
  assert.equal(R.lauf(), null); assert.ok(g.toasts.some(t => /Kräuterwiese, Rang 1 von 3/.test(t)));
  assert.ok(R.kosten('kraeuter').taler > c.taler && R.dauer('kraeuter') > R.dauer('kraeuter', 0), 'der nächste Rang ist teurer und dauert länger');
});

test('Forschung: Abbrechen erstattet alles', () => {
  const g = endlos(), R = g.Sim.forschung, S = g.S(); g.put('schreibstube', 0, 30);
  const vor = Object.assign({}, S.res); R.start('keller'); assert.ok(R.abbrechen()); assert.deepEqual(S.res, vor); assert.equal(R.abbrechen(), false); assert.equal(R.frei(), 24);
});

test('Forschung: tiefere Reihen öffnen erst mit genug Rängen im selben Zweig', () => {
  const g = endlos(), R = g.Sim.forschung; g.put('schreibstube', 0, 30); ueberfluss(g);
  assert.match(R.block('heu'), /noch 3 Ränge/); setze(g, { zimmer: 3, ofen: 3 }); assert.match(R.block('heu'), /noch 3 Ränge/, 'fremde Zweige zählen nicht');
  setze(g, { kraeuter: 2 }); assert.match(R.block('heu'), /einen Rang/); setze(g, { kraeuter: 3 }); assert.equal(R.block('heu'), '');
  setze(g, { kraeuter: 3, keller: 2 }); assert.notEqual(R.block('zucht'), ''); setze(g, { kraeuter: 3, keller: 3 }); assert.equal(R.block('zucht'), '');
  setze(g, { kraeuter: 3, keller: 3, heu: 3 }); assert.notEqual(R.block('siegel'), ''); setze(g, { kraeuter: 3, keller: 3, heu: 3, rauch: 1 }); assert.equal(R.block('siegel'), '');
});

test('Forschung: bei 24 Rängen ist Schluss – ein ganzer Zweig und ein halber, mehr nicht', () => {
  const g = endlos(), R = g.Sim.forschung; g.put('schreibstube', 0, 30); ueberfluss(g);
  setze(g, { kraeuter: 3, keller: 3, heu: 3, rauch: 3, zucht: 3, siegel: 1, zimmer: 3, ofen: 3, wege: 1 });
  assert.equal(R.vergeben(), 23); assert.equal(R.block('wege'), ''); assert.ok(R.start('wege').ok); assert.equal(R.frei(), 0);
  assert.ok(g.run(6000, () => R.rang('wege') === 2) >= 0); assert.equal(R.vergeben(), 24);
  for (const f of R.list()) if (f.rang < f.max) assert.notEqual(f.block, '', f.id);
  assert.match(R.block('wege'), /24 Ränge sind vergeben/);
});

test('Forschung: Synergien stärken nur, was selbst einen Rang hat, und enden an der Obergrenze', () => {
  const g = endlos(), R = g.Sim.forschung;
  setze(g, { zimmer: 3 }); assert.equal(R.wert('pfosten'), 0); assert.equal(R.faktor('wand'), 1);
  setze(g, { zimmer: 3, pfosten: 1 }); assert.equal(R.wert('pfosten'), 16); nah(R.faktor('wand'), 1 / 1.16);
  setze(g, { kraeuter: 3, zucht: 3, heu: 3 }); assert.equal(R.wert('kraeuter'), 15); assert.equal(R.wert('heu'), 21); nah(R.diff('hay'), 0.79);
  for (const f of R.list()) assert.ok(f.wert <= f.cap, f.id);
  assert.deepEqual(R.list().find(f => f.id === 'zimmer').staerkt.sort(), ['pfosten', 'wege', 'zimmerung']);
});

test('Forschung: Verlernen je Zweig oder ganz, gegen Gebühr; Waren bleiben weg, der laufende Rang wird erstattet', () => {
  const g = endlos(), R = g.Sim.forschung, S = g.S();
  setze(g, { kraeuter: 2, zimmer: 3 }); assert.match(R.verlernen('stall').why, /Schreibstube/); g.put('schreibstube', 0, 30);
  assert.match(R.verlernen('wehr').why, /nichts erforscht/);
  const t = S.res.taler, m = S.res.milch; R.start('kraeuter');
  assert.deepEqual(R.verlernen('stall'), { ok: true, why: '', n: 2 }); assert.equal(S.res.taler, t - 2 * g.BALANCE.forschung.gebuehr); assert.equal(S.res.milch, m); assert.equal(R.lauf(), null);
  assert.equal(R.rang('kraeuter'), 0); assert.equal(R.rang('zimmer'), 3); assert.equal(R.frei(), 21);
  S.res.taler = 5; assert.match(R.verlernen().why, /Zu wenig Taler/); S.res.taler = 100; assert.ok(R.verlernen().ok); assert.equal(R.frei(), 24); assert.equal(S.res.taler, 100 - 18);
});

test('Forschung: Große Alm hebt die Grenze um zwei, nach dem Verlernen bleibt das Gebaute stehen', () => {
  const g = endlos(), R = g.Sim.forschung, a = () => g.Sim.almen.list()[0], n = g.BALANCE.alm.main; g.put('schreibstube', 0, 30);
  assert.equal(a().mainMax, n); const main = a().main; setze(g, { gross: 1 }); assert.equal(a().mainMax, n + 2);
  assert.equal(a().main, main, 'die Schreibstube zählt nicht als Hauptgebäude');
  while (a().main < n + 2) g.put('kaesekeller', 0, 0);
  assert.ok(a().full); const zahl = g.S().buildings.length; assert.ok(R.verlernen().ok); assert.equal(g.S().buildings.length, zahl); assert.equal(a().mainMax, n); assert.ok(a().full);
});

test('Forschung: Zuchtbuch macht Platz für mehr Kühe; nach dem Verlernen bleiben sie im Stall', () => {
  const g = endlos(), R = g.Sim.forschung, S = g.S(), st = S.buildings.find(b => b.type === 'stall'); g.put('schreibstube', 0, 30);
  assert.equal(g.Sim.prop(st, 'cows'), 6); setze(g, { zucht: 2 }); assert.equal(g.Sim.prop(st, 'cows'), 8);
  g.Sim.spawnTrader(); S.trader.state = 'waiting';
  while (!g.Sim.cowBlock(st.id)) g.Sim.buyCow(st.id);
  assert.equal(S.cows.filter(c => c.stall === st.id).length, 8); R.verlernen(); g.run(5);
  assert.equal(S.cows.filter(c => c.stall === st.id).length, 8); assert.match(g.Sim.cowBlock(st.id), /voll/);
});

test('Forschung: Wirkungen kommen in der Spiellogik an (Preis, Bauzeit, Wohnlichkeit, Reife, Palisade, Gewitter)', () => {
  const g = endlos(), S = g.S(); g.Sim.spawnTrader(); S.trader.state = 'waiting'; S.trader.prices.bergkaese = 20; S.trader.prices.fell = 10; S.res.fell = 3; S.markt = {}; S.marktRest = 0;
  assert.equal(g.Sim.priceNow('bergkaese'), 20); setze(g, { markt: 3, siegel: 1 }); nah(g.Sim.priceNow('bergkaese'), 20 * 1.09 * 1.15); nah(g.Sim.priceNow('fell'), 10.9);
  const t = S.res.taler; g.Sim.sell('fell', 1); assert.equal(S.res.taler, t + 10); g.Sim.sell('fell', 1); assert.equal(S.res.taler, t + 21, 'Bruchteile gehen in den nächsten Verkauf'); assert.ok(Number.isInteger(S.res.taler));
  const h = S.buildings.find(b => b.type === 'wohnhuette'), c = (setze(g, {}), g.Sim.comfortOf(h)); setze(g, { stube: 3, ofen: 3 }); assert.equal(g.Sim.comfortOf(h), c + 15); nah(g.Sim.diff('heat') / (setze(g, {}), g.Sim.diff('heat')), 0.82);
  const bau = r => { setze(g, r); const p = g.findSpot('wohnhuette', 0, 40), b = g.Sim.place('wohnhuette', p[0], p[1], 0, { free: true }); delete b.rod; const z = g.run(60, () => b.prog >= 1); g.Sim.demolish(b.id); return z; };
  const ohne = bau({}), mit = bau({ zimmer: 3 }); assert.ok(Math.abs(ohne / mit - 1.24) < 0.03, `${ohne} / ${mit}`);
  setze(g, {}); const w = g.put('palisade', 30, 40); g.Sim.damage(w.id, 0.2, 'test'); const d1 = 1 - g.Sim.hpOf(w); w.hp = 1; setze(g, { pfosten: 3 }); g.Sim.damage(w.id, 0.2, 'test'); nah((1 - g.Sim.hpOf(w)) * 1.3, d1);
});

test('Forschung: Spielstand – alte Stände beginnen leer, Unsinn wird aufgeräumt, ein laufender Rang läuft weiter', () => {
  const g = endlos(), S0 = g.S(); g.put('schreibstube', 0, 30); setze(g, { kraeuter: 2 }); g.Sim.forschung.start('kraeuter');
  const json = g.Sim.serialize(); g.Sim.load(json); assert.equal(g.Sim.forschung.rang('kraeuter'), 2); assert.equal(g.Sim.forschung.lauf().id, 'kraeuter');
  const o = JSON.parse(json), s = o.S || o; delete s.forschung; g.Sim.load(JSON.stringify(o)); assert.equal(g.Sim.forschung.vergeben(), 0); assert.equal(g.Sim.forschung.frei(), 24);
  s.forschung = { r: { kraeuter: 99, gibtsnicht: 3, keller: -2, heu: 'x', zimmer: 3, ofen: 3, wege: 3, stube: 3, markt: 3, scheibe: 3, wetter: 3, pfosten: 3 }, run: { id: 'weg', rest: 5, all: 9 } };
  g.Sim.load(JSON.stringify(o)); const S = g.S(); assert.equal(S.forschung.r.kraeuter, 3); assert.equal(S.forschung.r.gibtsnicht, undefined); assert.equal(g.Sim.forschung.vergeben(), 24); assert.equal(S.forschung.run, null); assert.ok(S0);
});

test('Forschung: nur eine Schreibstube, als Haus oder Einbau; in Missionen nicht baubar', () => {
  const g = endlos(), S = g.S(), alm = S.buildings.find(b => b.type === 'almhaus');
  const e = g.Sim.addAnnex(alm.id, 'schreibstube'); assert.ok(e); assert.match(g.Sim.annexBlock(alm.id, 'schreibstube'), /Eine genügt/); g.run(12);
  const p = [0, 30]; assert.match(g.Sim.canPlace('schreibstube', p[0], p[1], 0).why, /Eine Schreibstube genügt/);
  assert.ok(g.Sim.forschung.start('zimmer').ok); assert.ok(g.run(4000, () => g.Sim.forschung.rang('zimmer') === 1) >= 0, 'auch im Almhaus wird geforscht');
  const m = boot(null, 1); assert.ok(!m.S().unlocked.includes('schreibstube'));
});
