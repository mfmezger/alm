// Meldungen #32–#34 (Logikteil): Kühe laufen nicht durcheinander und nicht durch Leute, Brücken werden nur über ihre Enden betreten,
// und am Kessel wird am Kessel gerührt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boot, ALM } from './harness.mjs';

const achse = (c, x, z) => { const s = Math.sin(c.hd), k = Math.cos(c.hd), t = Math.max(-0.65, Math.min(0.65, (x - c.x) * s + (z - c.z) * k)); return [c.x + s * t, c.z + k * t]; };
const kuhKuh = (a, b) => { let p = achse(a, b.x, b.z); const q = achse(b, p[0], p[1]); p = achse(a, q[0], q[1]); return Math.hypot(p[0] - q[0], p[1] - q[1]); };

test('Kühe gehen umeinander und um Leute herum, die Milch kommt trotzdem', () => {
  const g = boot({ ...ALM, clock: 7 }), S = g.S(); g.run(20);
  let kk = 0, n = 0, km = 0, m = 0;
  for (let t = 0; t < 400; t += 0.1) {
    for (let i = 0; i < 3; i++) g.Sim.update(1 / 30);
    const K = S.cows.filter(c => c.state !== 'inStall');
    for (let i = 0; i < K.length; i++) {
      for (let j = 0; j < i; j++) { n++; if (kuhKuh(K[i], K[j]) < 0.45) kk++; }
      for (const a of S.agents) if (!a.asleep) { m++; const p = achse(K[i], a.x, a.z); if (Math.hypot(p[0] - a.x, p[1] - a.z) < 0.4) km++; }
    }
  }
  assert.ok(n > 3000 && m > 3000);
  assert.ok(kk / n < 0.002, `Kühe ineinander: ${kk} von ${n}`); assert.ok(km / m < 0.002, `Leute in Kühen: ${km} von ${m}`);
  assert.ok(g.Sim.stat('produced.milch') >= 10, `Milch: ${g.Sim.stat('produced.milch')}`);
});

test('Zwei Kühe laufen frontal aufeinander zu: Sie kommen aneinander vorbei', () => {
  const g = boot({ ...ALM, clock: 10 }), S = g.S(), [a, b] = S.cows, w = S.buildings.find(q => q.type === 'weide');
  g.run(2); for (const c of S.cows.slice(2)) c.state = 'inStall'; for (const a of S.agents) { a.plan = [g.Sim.X.wait(99, '')]; }
  Object.assign(a, { x: w.x - 4, z: w.z, hd: Math.PI / 2, state: 'graze', moving: true, path: [[w.x + 2.5, w.z]], pi: 0, t: 99, milk: 0 }); Object.assign(b, { x: w.x + 2.5, z: w.z, hd: -Math.PI / 2, state: 'graze', moving: true, path: [[w.x - 4, w.z]], pi: 0, t: 99, milk: 0 });
  let min = 9; assert.ok(g.run(20, () => { min = Math.min(min, kuhKuh(a, b)); return !a.moving && !b.moving; }) >= 0, 'beide kommen an');
  assert.ok(min > 0.5, `kleinster Abstand ${min.toFixed(2)}`); assert.ok(a.x > w.x + 1.5 && b.x < w.x - 3, 'am Ziel');
});

test('Brücke: Betreten und Verlassen nur über die Enden, auch wer vom Ufer daneben kommt; Gäste nehmen eine neue Brücke gleich', () => {
  const g = boot({ ...ALM, res: { taler: 500, bretter: 500, proviant: 900 } }), T = g.Terrain, L = 7;
  const br = g.put('bruecke', T.streamX(0), 0); g.run(0.2);
  const lok = (x, z) => { const a = br.rot * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), dx = x - br.x, dz = z - br.z; return [dx * c - dz * s, dx * s + dz * c]; };
  const welt = (x, z) => g.Sim.localToWorld(br, x, z);
  let n = 0;
  for (const [ax, az] of [[-5, 6], [-6.5, -7], [-14, 3], [-20, -12], [-9, 0]]) for (const [bx, bz] of [[5, 7], [4.5, -6], [15, -3], [22, 14], [9, 0]]) for (const um of [0, 1]) {
    const A = welt(ax, az), B = welt(bx, bz), [P, Q] = um ? [B, A] : [A, B]; if (g.Sim.X.blocked(...P) || g.Sim.X.blocked(...Q)) continue;
    const e = { x: P[0], z: P[1], pi: 0 }, path = g.Sim.findPath(P[0], P[1], Q[0], Q[1]); let war = lok(e.x, e.z), auf = 0;
    for (let i = 0; i < 3000 && !g.Sim.X.follow(e, path, 3.6, 1 / 30); i++) {
      const l = lok(e.x, e.z), da = q => Math.abs(q[0]) < L && Math.abs(q[1]) < 1.7;
      if (da(l) !== da(war)) assert.ok(Math.abs(Math.abs(l[0]) - L) < 0.4, `über das Geländer bei ${l.map(v => v.toFixed(1))} auf dem Weg ${[ax, az, bx, bz, um]}`);
      if (da(l)) auf++; else assert.ok(!T.isWater(e.x, e.z), 'nicht durchs Wasser');
      war = l;
    }
    assert.ok(auf > 20, 'führt über den Belag'); n++;
  }
  assert.ok(n > 30, `${n} Wege`);
  // Rampe: der Belag beginnt ohne Stufe
  const h = x => { const w = welt(x, 0); return (g.Sim.almen.deckY(...w) ?? T.h(...w)); };
  for (let x = -9; x < 9; x += 0.1) assert.ok(Math.abs(h(x + 0.1) - h(x)) < 0.12, `Stufe bei ${x.toFixed(1)}`);
});

test('Gerührt wird am Kessel: Platz vor dem Kessel, bei Einbauten am Anbau', () => {
  const g = boot(ALM), S = g.S(), X = g.Sim.X;
  for (const t of ['sennerei', 'sudhuette']) for (const lvl of [0, 1]) {
    const b = S.buildings.find(q => q.type === t); b.lvl = lvl; const r = X.ruehrplatz(b), d = Math.hypot(r.x - r.kx, r.z - r.kz), tuer = g.Sim.doorOf(b);
    assert.ok(d > 0.8 && d < 1.3, `${t} ${lvl}: ${d.toFixed(2)} m vor dem Kessel`); assert.ok(Math.hypot(r.x - tuer[0], r.z - tuer[1]) < 4.5);
  }
  const haus = S.buildings.find(q => q.type === 'almhaus'), an = { id: 9999, type: 'sennerei', host: haus.id, prog: 1, x: haus.x, z: haus.z, rot: 0 }; S.buildings.push(an);
  const r = X.ruehrplatz(an), l = X.toLocal(haus, r.x, r.z), k = X.toLocal(haus, r.kx, r.kz); S.buildings.pop();
  assert.ok(l[0] > k[0] && k[0] > 4.8 && Math.hypot(l[0] - k[0], l[1] - k[1]) < 1.3, `Einbau an der Seitenwand: ${l} vor ${k}`);
  assert.equal(X.ruehrplatz(S.buildings.find(q => q.type === 'stall')), null); assert.equal(X.ruehrplatz(null), null);
});
