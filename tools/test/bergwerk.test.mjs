// Bergwerk und Schmiede (Issue #5): nur im Endlosspiel, an Fels und Forschung gebunden; Förderung, Grubenholz, Ader, Vortrieb, Bergregal,
// Unglück und Rettung, Schmiede, Händler, Spielstände.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from './harness.mjs';

const BASE = { mode: 'endless', clock: 8, weather: 'clear', res: { taler: 2000, bretter: 800, proviant: 5000, heu: 400 },
  buildings: [{ type: 'almhaus', x: -8, z: -3, rot: 0 }, { type: 'wohnhuette', x: 9, z: -19, rot: 0 }, { type: 'wohnhuette', x: -22, z: -22, rot: 0 }],
  agents: [{ name: 'Vroni', look: 'vroni', x: -5, z: 6 }, { name: 'Sepp', look: 'sepp', x: -1, z: 5 }], knechte: 5, ration: 1 };
const LAND = { land: 'hochgebirge', size: 'gross' };
const spiel = (extra, seed) => { const g = boot(Object.assign({}, BASE, { map: LAND }, extra), seed || 1); g.Sim.events.random(false); return g; };
const platz = g => {
  let best = null;
  for (let z = -70; z <= 64; z += 3) for (let x = -70; x <= 56; x += 3) { if (!g.Sim.canPlace('bergwerk', x, z, 0).ok) continue; const d = Math.hypot(x + 8, z + 3); if (!best || d < best.d) best = { x, z, d }; }
  return best;
};
function mine(g, leute = 1) {
  g.S().forschung.r.schuerf = g.S().forschung.r.schuerf || 1; const p = platz(g); assert.ok(p, 'es gibt einen Platz am Fels');
  const b = g.Sim.place('bergwerk', p.x, p.z, 0, { free: true, instant: true }); g.Sim.setStaff(b.id, leute); g.run(3); return b;
}
const zufall = (g, v, fn) => { const r = Math.random; Math.random = () => v; try { return fn(); } finally { Math.random = r; } };

test('Bergwerk: braucht Schürfkunst, Fels und Abstand – mit Begründung', () => {
  const g = spiel(), { Sim } = g; assert.equal(platz(g), null, 'ohne Forschung kein Stollen');
  g.S().forschung.r.schuerf = 1; const p = platz(g); assert.ok(p); assert.match(Sim.canPlace('bergwerk', p.x, p.z, 0).note || '', /Güte/);
  const b = Sim.place('bergwerk', p.x, p.z, 0); assert.ok(b, 'regulär gebaut'); assert.ok(Sim.stein.site(p.x, p.z).q > 0.4);
  const why = new Set(); for (let z = -60; z <= 60; z += 4) for (let x = -60; x <= 56; x += 4) { const v = Sim.canPlace('bergwerk', x, z, 0); if (!v.ok) why.add(v.why); }
  assert.ok([...why].some(w => /Kein Fels in der Nähe/.test(w))); assert.ok([...why].some(w => /Zu nah am nächsten Bergwerk/.test(w)));
});

test('Bergwerk: in Missionen gesperrt, keine neuen Waren im Fenster', () => {
  const g = boot(Object.assign({}, BASE, { mode: 'tutorial', map: LAND })), S = g.S(); g.Sim.unlockAll();
  assert.equal(platz(g), null); for (const k of ['erz', 'glocke', 'silber', 'gold']) assert.equal(g.RES[k].when(S), false, k);
});

test('Knappe: fährt ein, trägt die Last zur Alm, verbraucht Grubenholz und die Ader', () => {
  const g = spiel(), S = g.S(), b = mine(g), a = g.Sim.crewOf(b)[0]; assert.ok(a);
  let drin = false, traegt = false; const holz = S.res.bretter, seen = new Set();
  assert.ok(g.run(600, () => { seen.add(a.status); if (g.Sim.imHaus(a)) drin = true; if (a.carry === 'erz') traegt = true; return S.res.erz >= 3; }) >= 0, [...seen].join(' | '));
  assert.ok(drin && traegt); assert.equal(S.res.bretter, holz - 1); assert.equal(g.Sim.bergwerk.info(b).ader, g.BALANCE.bergwerk.ader - 3); assert.equal(g.Sim.stat('produced.erz'), 3); assert.equal(a.carry, null);
});

test('Grubenholz: die Reserve bleibt liegen, Grubenzimmerung spart Holz', () => {
  const g = spiel(), S = g.S(); S.res.bretter = g.BALANCE.bergwerk.reserve; const b = mine(g);
  g.run(200); assert.equal(S.res.erz, 0); assert.equal(S.res.bretter, g.BALANCE.bergwerk.reserve); assert.ok(g.Sim.bergwerk.info(b).ohneHolz);
  S.res.bretter = 500; S.forschung.r = { schuerf: 1, zimmerung: 3 }; const a = g.Sim.crewOf(b)[0];
  for (let i = 0; i < 100; i++) { b.bw.ader = 90; g.Sim.X.ACTIONS.bwLast(a, { b: b.id }); }
  assert.ok(Math.abs(500 - S.res.bretter - 64) <= 1, 'statt 100 Brettern: ' + (500 - S.res.bretter));
});

test('Ader: erschöpft sich, der Vortrieb kostet je Strecke mehr und führt wieder auf Erz', () => {
  const g = spiel(), S = g.S(), B = g.Sim.bergwerk, b = mine(g, 2), voll = B.info(b).proTag;
  b.bw.ader = 1; g.Sim.X.ACTIONS.bwLast(g.Sim.crewOf(b)[0], { b: b.id }); assert.ok(B.info(b).taub); assert.ok(g.toasts.some(t => /erschöpft/.test(t))); assert.ok(B.info(b).proTag < voll * 0.6);
  const c = B.kosten(b), t = S.res.taler; assert.ok(B.vortrieb(b.id).ok); assert.equal(S.res.taler, t - c.taler); assert.match(B.vortrieb(b.id).why, /schon/);
  assert.ok(g.run(900, () => b.bw.tiefe === 1) >= 0); assert.ok(b.bw.ader >= g.BALANCE.bergwerk.ader - 6); assert.ok(B.kosten(b).taler > c.taler); assert.ok(B.risiko(b) > g.BALANCE.bergwerk.unglueck.je * g.Sim.diff('events'));
});

test('Silber und Gold nur mit Forschung; jedes zehnte Stück behält die Obrigkeit', () => {
  const g = spiel(), S = g.S(), b = mine(g), a = g.Sim.crewOf(b)[0], X = g.Sim.X, N = g.BALANCE.bergwerk.last;
  const last = v => { b.bw.ader = 90; zufall(g, v, () => X.ACTIONS.bwLast(a, { b: b.id })); const l = a.last; X.ACTIONS.bwAb(a); return l; };
  assert.deepEqual(last(0), { erz: N }); S.forschung.r = { schuerf: 3, silber: 3, gold: 1 };
  assert.deepEqual(last(0), { gold: N }); assert.deepEqual(last(0.1), { silber: N }); assert.deepEqual(last(0.9), { erz: N });
  S.res.silber = 0; S.bergregal.silber = 0; for (let i = 0; i < 10; i++) last(0.1); assert.equal(S.res.silber, 10 * N - Math.floor(10 * N / 10));
});

test('Unglück: ein Knappe ist eingeschlossen, Helfer graben ihn aus – verletzt, aber am Leben', () => {
  for (const art of ['einsturz', 'wasser', 'wetter']) {
    const g = spiel(), S = g.S(), b = mine(g, 2); assert.ok(g.run(300, () => g.Sim.crewOf(b).some(a => g.Sim.imHaus(a))) >= 0); const pop = S.agents.length;
    assert.ok(g.Sim.bergwerk.unglueck(b.id, art)); assert.equal(g.Sim.bergwerk.unglueck(b.id, art), false, 'nur eines zugleich');
    const a = g.Sim.getA(b.bw.un.opfer); assert.ok(a); g.run(3); assert.ok(g.Sim.imHaus(a)); assert.match(g.Sim.bergwerk.info(b).block, /geräumt/);
    assert.ok(S.agents.filter(q => q.duty && q.duty.k === 'bwHilfe').length >= 1, 'es kommt Hilfe');
    assert.ok(g.run(400, () => !b.bw.un) >= 0); assert.equal(S.agents.length, pop); assert.ok(a.hp > 0 && a.hp < 0.8, 'hp ' + a.hp); assert.ok(!S.agents.some(q => q.duty && /^bw/.test(q.duty.k)));
    assert.ok(g.toasts.some(t => /gerettet/.test(t)));
  }
});

test('Unglück: auch ohne Helfer, beim Abriss und nach dem Laden kommt jeder frei', () => {
  const g = spiel(), S = g.S(), b = mine(g); g.run(300, () => g.Sim.crewOf(b).some(a => g.Sim.imHaus(a))); g.Sim.bergwerk.unglueck(b.id); const id = b.bw.un.opfer;
  g.Sim.load(g.Sim.serialize());
  const b2 = g.S().buildings.find(q => q.type === 'bergwerk'); assert.equal(b2.bw.un.opfer, id); g.run(2); g.Sim.demolish(b2.id); assert.equal(g.Sim.getA(id).duty, null);
  const h = spiel({ knechte: 0 }), m = mine(h); assert.ok(h.Sim.bergwerk.unglueck(m.id)); assert.ok(h.run(1200, () => !m.bw.un) >= 0);
});

test('Zufall: Unglücke gibt es nur mit Zufallsereignissen, Wetterführung macht sie seltener', () => {
  const g = spiel(), S = g.S(), b = mine(g), a = g.Sim.crewOf(b)[0], X = g.Sim.X; b.bw.last = 50;
  zufall(g, 0, () => X.ACTIONS.bwLast(a, { b: b.id })); assert.equal(b.bw.un, null); const r = g.Sim.bergwerk.risiko(b);
  S.forschung.r = { schuerf: 1, wetterf: 3 }; assert.ok(Math.abs(g.Sim.bergwerk.risiko(b) / r - 0.58) < 1e-6);
  g.Sim.events.random(true); zufall(g, 0, () => X.ACTIONS.bwLast(a, { b: b.id })); assert.ok(b.bw.un && b.bw.un.opfer === a.id); assert.equal(a.last, null);
});

test('Schmiede: aus Erz und Holz wird Eisenzeug oder eine Kuhglocke; der Händler nimmt Glocken, ist aber bald satt', () => {
  const g = spiel(), S = g.S(), { Sim } = g; let q = null;
  for (let r = 14; r < 40 && !q; r += 3) for (let k = 0; k < 16 && !q; k++) q = Sim.place('schmiede', Math.round(-8 + Math.cos(k) * r), Math.round(-3 + Math.sin(k) * r), 0, { free: true, instant: true });
  assert.ok(q); g.run(120); assert.equal(S.res.eisen, 0, 'ohne Erz ruht sie'); S.res.erz = 4; const holz = S.res.bretter;
  assert.ok(g.run(400, () => S.res.eisen >= 1) >= 0); assert.ok(Sim.bergwerk.ware(q.id, 'glocke')); assert.equal(Sim.bergwerk.ware(q.id, 'gold'), false);
  assert.ok(g.run(400, () => S.res.glocke >= 1) >= 0); assert.equal(S.res.erz, 0); assert.equal(S.res.bretter, holz - 2);
  S.trader = { state: 'waiting', prices: { glocke: 11, silber: 22, gold: 60 }, x: 0, z: 0, t: 1e9 }; S.res.glocke = 30;
  assert.ok(Sim.sellValue('glocke', 30) < 30 * 11 * 0.75, 'die Menge drückt den Preis');
});

test('Händler: Preise für die neuen Waren gibt es erst mit Bergwerk oder Schmiede, für alle anderen immer', () => {
  for (const mit of [false, true]) {
    const g = spiel(), S = g.S(); if (mit) mine(g); S.nextMarket = S.day;
    assert.ok(g.run(1500, () => !!S.trader) >= 0, 'der Händler kommt'); const P = S.trader.prices;
    for (const k in g.BALANCE.prices) assert.equal(P[k] > 0, mit || !['glocke', 'silber', 'gold'].includes(k), k);
  }
});

test('Alte Spielstände: ohne Bergwerk geladen, danach baubar; kaputte Angaben werden bereinigt', () => {
  const g = spiel(), S = g.S(); delete S.bergregal; for (const k of ['erz', 'glocke', 'silber', 'gold']) delete S.res[k]; S.unlocked = S.unlocked.filter(t => t !== 'bergwerk' && t !== 'schmiede');
  g.Sim.load(g.Sim.serialize()); const N = g.S(); assert.deepEqual(N.bergregal, { silber: 0, gold: 0 }); assert.equal(N.res.erz, 0); assert.ok(N.unlocked.includes('bergwerk') && N.unlocked.includes('schmiede'));
  const b = mine(g); b.bw = { ader: 'x', tiefe: -1, un: { art: 'nix', rest: 5 } }; g.Sim.load(g.Sim.serialize()); const m = g.S().buildings.find(q => q.type === 'bergwerk').bw; assert.equal(m.ader, 0); assert.equal(m.un, null); g.run(30);
});
