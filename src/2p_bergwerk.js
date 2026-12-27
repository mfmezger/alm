// ---------------------------------------------------------------------------
// BERGWERK (Logik) – Stollen am Fels, Knappen, Erz und Edelmetall, dazu die Schmiede. Nur im Endlosspiel, verzahnt mit der Forschung (2o_forschung.js,
// Zweig „Bergbau“): Ohne einen Rang „Schürfkunst“ kein neuer Stollen, ohne „Silbergang“ kein Silber, ohne „Goldader“ kein Gold.
//
// Ablauf: Ein Knappe fährt ein (er ist dann nicht zu sehen), bricht eine Last (BALANCE.bergwerk.last Stück) und trägt sie zum nächsten Almmittelpunkt.
//   Jede Last verbraucht Grubenholz (Bretter); eine Reserve für eine neue Holzfällerhütte bleibt unangetastet.
//   Die Ader ist begrenzt: Ist sie erschöpft, kommt nur noch ein Bruchteil, bis der Stollen gegen Bretter und Taler weiter vorgetrieben wird. Jede
//   Strecke kostet mehr und macht den Berg unruhiger.
//   Von Silber und Gold behält die Obrigkeit jedes zehnte Stück (Bergregal).
// Unglück (Einsturz, Wasser, schlagende Wetter): Der Knappe ist eingeschlossen, Helfer laufen von selbst herbei und graben ihn aus. Er kommt immer
//   verletzt, aber lebend heraus; bis der Stollen geräumt ist, steht der Betrieb. Eine Statistik zum Nachlesen: bergwerk.unglueck.
// Schmiede: 2 Eisenerz und 1 Brett werden zu Eisenzeug (für Steige und Gipfelkreuz) oder zu einer Kuhglocke (Handelsware).
// Der Händler verkauft Eisenzeug weiter wie bisher; die Kampagnen kennen weder Bergwerk noch Schmiede.
//
// Öffentliche API  Sim.bergwerk
//   da()                       steht im Endlosspiel ein Bergwerk oder eine Schmiede? (danach richten sich Vorratsfenster und Händler)
//   info(b)                    { ader, voll, tiefe, taub, vor (Rest des Vortriebs), un, proTag, silber, gold, kosten (nächste Strecke), block }
//   vortrieb(id)               nächste Strecke beauftragen → { ok, why }
//   unglueck(id, art?)         Unglück auslösen (art: 'einsturz' | 'wasser' | 'wetter')
//   ware(id, 'eisen' | 'glocke')   was die Schmiede macht
// Zustand: b.bw = { ader, tiefe, last (Anzahl), holz (angebrochenes Brett), vor, un: { art, rest, all, opfer } | null }, b.ware, S.bergregal = { silber, gold }
// Bus: bergwerk:unglueck (b, art, opfer) · bergwerk:gerettet (b, a) · bergwerk:taub (b) · bergwerk:vortrieb (b, tiefe)
// ---------------------------------------------------------------------------
const BERGWARE = S => (!!Sim.bergwerk && Sim.bergwerk.da()) || !!S;
RES.erz = { name: 'Eisenerz', group: 'rohstoff', use: 'Wird in der Schmiede zu Eisenzeug oder Kuhglocken.', from: 'Bergwerk.' };
RES.glocke = { name: 'Kuhglocken', group: 'handel', use: 'Handelsware.', from: 'Schmiede (aus Eisenerz).' };
RES.silber = { name: 'Silber', group: 'handel', use: 'Wertvolle Handelsware – auch Diebe wissen das.', from: 'Bergwerk (Forschung „Silbergang“).' };
RES.gold = { name: 'Gold', group: 'handel', use: 'Das Kostbarste, was der Berg hergibt – auch Diebe wissen das.', from: 'Bergwerk (Forschung „Goldader“).' };
RES.eisen.from = 'Händler; im Endlosspiel auch aus der Schmiede';
for (const k of ['erz', 'glocke', 'silber', 'gold']) { RES_ORDER.push(k); RES[k].when = RES[k].markt = S => BERGWARE(S.res[k] > 0); }   // markt: vorher hat die Ware beim Händler gar keinen Preis – Missionen bleiben unberührt
Object.assign(BALANCE.prices, { glocke: 11, silber: 22, gold: 60 });
Object.assign(BALANCE.satt, { glocke: { n: 10, min: 0.4 }, silber: { n: 8, min: 0.5 }, gold: { n: 3, min: 0.6 } });

BUILDINGS.bergwerk = { name: 'Bergwerk', size: [7, 6], h: 4, cost: { bretter: 24, taler: 60 }, buildTime: 18, worker: 'Knappe', look: 'knecht', maxWorkers: 3,
  small: true, remote: true, cat: 'handwerk', noSnow: true,
  desc: 'Ein Stollen in den Fels: Knappen fördern Eisenerz, mit der richtigen Forschung auch Silber und Gold. Braucht die Forschung „Schürfkunst“, Fels oder Geröll in der Nähe, laufend Bretter als Grubenholz – und Mut, denn der Berg arbeitet.' };
BUILDINGS.schmiede = { name: 'Schmiede', size: [7, 6], h: 5, cost: { bretter: 16, taler: 25 }, buildTime: 12, worker: 'Schmied', look: 'knecht', maxWorkers: 2, small: true, cat: 'handwerk',
  desc: 'Esse, Amboss und Blasebalg: Aus Eisenerz und etwas Holz wird Eisenzeug für Steige und Gipfelkreuz – oder Kuhglocken, die der Händler gern nimmt.' };
BUILD_ORDER.push('bergwerk', 'schmiede');
Leute.FRAU.bergwerk = 'Knappin'; Leute.FRAU.schmiede = 'Schmiedin';

BALANCE.bergwerk = {
  abstand: 40,                                  // Mindestabstand zweier Stollen
  last: 3, zeit: 62, guete: [0.7, 1],           // Stück je Last, Sekunden je Last bei Güte 1; Güte des Standorts von – bis
  holz: 1, reserve: 10,                         // Bretter je Last (Grubenholz); so viele Bretter bleiben immer liegen
  ader: 90, taub: 0.3,                          // Stück je Strecke; Fördertempo, wenn die Ader erschöpft ist
  strecke: { bretter: 12, taler: 20, mehr: 0.5, zeit: 120 },   // Vortrieb: Kosten der ersten Strecke, Aufschlag je weitere, Arbeitszeit
  regal: 10,                                    // jedes wievielte Stück Silber/Gold die Obrigkeit behält
  unglueck: { je: 0.012, tiefe: 0.35, max: 0.035, ruhe: 8, raeumen: 110, schaden: 0.35, helfer: 3, allein: 0.2 },   // Risiko je Last, Zuschlag je Strecke; ruhe = Lasten ohne Unglück nach Bau und Bergung;
                                                // raeumen = Arbeit (s) bis zum Verschütteten, allein = Fortschritt je Sekunde, auch wenn niemand helfen kann
  schmiede: { erz: 2, bretter: 1, zeit: 30 },
};

Sim.bergwerk = (() => {
  const X = Sim.X, C = BALANCE.bergwerk, U = C.unglueck, WARE = { eisen: 1, glocke: 1 };
  const toast = (t, k) => { if (Sim.S.mode !== 'menu') Bus.emit('toast', t, k); };
  const endlos = () => !!Sim.S && Sim.S.mode === 'endless';
  const minen = () => Sim.S.buildings.filter(b => b.type === 'bergwerk');
  const da = () => endlos() && Sim.S.buildings.some(b => b.type === 'bergwerk' || b.type === 'schmiede');
  const F = () => Sim.forschung, plus = X.plus, faktor = X.faktor;
  const bw = b => b.bw || (b.bw = { ader: C.ader, tiefe: 0, last: 0, holz: 0, vor: 0, un: null });

  // ------------------------------- Standort --------------------------------
  const fels = (x, z) => { const s = Sim.stein.site(x, z); return s.art === 'geroell' || s.art === 'fels' ? s : null; };
  const guete = b => { const s = fels(b.x, b.z); return s ? lerp(C.guete[0], C.guete[1], clamp((s.q - 0.45) / 0.55, 0, 1)) : C.guete[0]; };
  Sim.hooks.canPlace.push((type, x, z) => {
    if (type !== 'bergwerk') return undefined;
    if (!endlos()) return 'Ein Bergwerk gibt es nur im Endlosspiel';
    if (!F().rang('schuerf')) return 'Erst die „Schürfkunst“ erforschen (Schreibstube, Zweig Bergbau)';
    for (const b of minen()) if (dist2(b.x, b.z, x, z) < C.abstand) return 'Zu nah am nächsten Bergwerk – beide grüben an derselben Ader';
    return fels(x, z) ? undefined : 'Kein Fels in der Nähe – ein Stollen braucht Felsblöcke oder Geröll';
  });
  Sim.hooks.placeNote.push((type, x, z) => type === 'bergwerk' && fels(x, z) ? `Fels in der Nähe: gute Stelle für einen Stollen (Güte ${Math.round(guete({ x, z }) * 100)} %)` : undefined);

  // -------------------------------- Knappen --------------------------------
  const tempo = b => guete(b) * faktor('erz') * (bw(b).ader > 0 ? 1 : C.taub);
  const vorrat = n => Math.floor(Sim.S.res.bretter || 0) >= n + C.reserve;
  const innen = (b, t, s) => X.anim('work', t, s, { busy: b.id, drin: b.id, fx: b.x, fz: b.z, snd: 'pickel' });   // drin: im Stollen, nicht zu sehen
  X.GEWITTER.bergwerk = { ruht: (a, b) => !bw(b).un };   // getragen wird bei Gewitter nicht, gerettet schon
  X.GEWITTER.schmiede = { drin: true };
  X.PLANNERS.bergwerk = (a, b) => {
    const m = bw(b), d = Sim.doorOf(b), hin = dist2(a.x, a.z, d[0], d[1]) > 2 ? [X.go(d[0], d[1], 'Geht zum Bergwerk')] : [];
    if (m.un) return hin.concat([X.anim('chop', 6, 'Räumt den Stollen frei', { busy: b.id, fx: b.x, fz: b.z, snd: 'pickel' }), X.act('bwRaeum', { b: b.id, n: 6 })]);
    if (m.vor > 0) return hin.concat([innen(b, 10, 'Treibt den Stollen vor'), X.act('bwVor', { b: b.id, n: 10 })]);
    if (!vorrat(1)) return hin.length ? hin : [X.wait(4, 'Wartet auf Grubenholz')];
    const h = X.depot(b.x, b.z), e = h ? Sim.doorOf(h) : d;
    return hin.concat([innen(b, C.zeit / tempo(b), m.ader > 0 ? 'Bricht Erz im Stollen' : 'Sucht Erz im tauben Gestein'), X.act('bwLast', { b: b.id }), X.go(e[0], e[1], 'Trägt Erz zur Alm'), X.act('bwAb')]);
  };
  X.ACTIONS.bwVor = (a, st) => {
    const b = Sim.getB(st.b), m = b && bw(b); if (!m || !(m.vor > 0)) return;
    m.vor -= st.n * faktor('erz'); if (m.vor > 0) return;
    m.vor = 0; m.tiefe++; m.ader = Math.max(0, m.ader) + C.ader;
    toast(`Der Stollen ist vorgetrieben: Strecke ${m.tiefe + 1} führt wieder Erz.`, 'good'); Bus.emit('bergwerk:vortrieb', b, m.tiefe);
  };
  // Eine Last ist gebrochen: Grubenholz abziehen, Stücke auslosen – und vielleicht rührt sich der Berg
  X.ACTIONS.bwLast = (a, st) => {
    const S = Sim.S, b = Sim.getB(st.b); if (!b) { a.plan = []; return; }
    const m = bw(b); if (m.un) { a.plan = []; return; }   // inzwischen ist etwas passiert
    m.holz += C.holz * faktor('grubenholz'); const n = Math.min(Math.floor(m.holz + 1e-9), Math.max(0, Math.floor(S.res.bretter))); m.holz -= Math.floor(m.holz + 1e-9); S.res.bretter -= n; Sim.addStat('bergwerk.holz', n);
    const l = {}, ag = plus('silber') / 100, au = plus('gold') / 100;
    for (let i = 0; i < C.last; i++) { const z = Math.random(), k = z < au ? 'gold' : z < au + ag ? 'silber' : 'erz'; l[k] = (l[k] || 0) + 1; }
    a.last = l; a.carry = 'erz'; m.last++;
    const vorher = m.ader; m.ader = Math.max(0, m.ader - C.last);
    if (vorher > 0 && !m.ader) { toast(`Die Ader im ${Sim.prop(b, 'name')} ist erschöpft – treib den Stollen weiter vor.`, 'warn'); Bus.emit('bergwerk:taub', b); }
    if (!(S.ev && S.ev.off) && m.last > U.ruhe && Math.random() < risiko(b)) { a.last = null; a.carry = null; unglueck(b.id, null, a); }
  };
  X.ACTIONS.bwAb = a => {
    const S = Sim.S, l = a.last || {}, R = S.bergregal; a.last = null; a.carry = null;
    for (const k in l) {
      let n = l[k];
      if (R[k] !== undefined) for (let i = 0; i < l[k]; i++) if (++R[k] >= C.regal) { R[k] = 0; n--; Sim.addStat('bergwerk.regal', 1); if (!R.gesagt) { R.gesagt = true; toast(`Jedes ${C.regal}. Stück Edelmetall gehört der Obrigkeit – so will es das Bergregal.`); } }
      if (!n) continue;
      S.res[k] = (S.res[k] || 0) + n; Sim.addStat('produced.' + k, n); Bus.emit('produced', k, n, a);
    }
  };

  // -------------------------------- Vortrieb -------------------------------
  const kosten = b => { const s = C.strecke, k = 1 + s.mehr * bw(b).tiefe; return { bretter: Math.round(s.bretter * k), taler: Math.round(s.taler * k) }; };
  function block(b) {
    const m = bw(b), c = kosten(b);
    return b.prog < 1 ? 'Das Bergwerk ist noch im Bau' : m.un ? 'Erst muss der Stollen geräumt werden' : m.vor > 0 ? 'Der Stollen wird schon vorgetrieben' : Object.keys(c).every(k => (Sim.S.res[k] || 0) >= c[k]) ? '' : 'Zu wenig Bretter oder Taler';
  }
  function vortrieb(id) {
    const b = Sim.getB(id); if (!b || b.type !== 'bergwerk') return { ok: false, why: 'Das gibt es nicht.' };
    const why = block(b); if (why) return { ok: false, why };
    const c = kosten(b); for (const k in c) Sim.S.res[k] -= c[k];
    bw(b).vor = C.strecke.zeit; return { ok: true, why: '' };
  }

  // -------------------------------- Unglück --------------------------------
  const risiko = b => Math.min(U.max, U.je * (1 + U.tiefe * bw(b).tiefe)) * Sim.diff('events') * faktor('unglueck');
  const TEXT = { einsturz: 'Der Stollen ist eingestürzt!', wasser: 'Wasser bricht in den Stollen!', wetter: 'Schlagende Wetter im Stollen!' };
  function unglueck(id, art, opfer) {
    const b = Sim.getB(id); if (!b || b.type !== 'bergwerk' || b.prog < 1 || bw(b).un) return false;
    const m = bw(b), arten = Object.keys(TEXT); if (!TEXT[art]) art = arten[Math.floor(Math.random() * arten.length)];
    const a = opfer || Sim.crewOf(b).find(q => X.imHaus(q) && !q.duty) || null;
    m.un = { art, rest: U.raeumen, all: U.raeumen, opfer: null }; m.last = 0;
    for (const q of Sim.crewOf(b)) if (q !== a && !q.duty && X.imHaus(q)) q.plan = [];   // die anderen kommen heraus und packen mit an; wer gerade trägt, liefert erst ab
    if (a && !a.duty) { m.un.opfer = a.id; a.plan = []; a.last = null; a.carry = null; const d = Sim.doorOf(b); a.x = d[0]; a.z = d[1]; a.duty = { k: 'bwDrin', b: b.id }; }
    Sim.addStat('bergwerk.unglueck', 1);
    toast(m.un.opfer ? `${TEXT[art]} ${a.name} ist eingeschlossen – alle Mann zum Bergwerk!` : `${TEXT[art]} Zum Glück war niemand drin. Der Stollen muss geräumt werden.`, 'warn');
    helfen(b); Bus.emit('bergwerk:unglueck', b, art, a); return true;
  }
  X.DUTIES.bwDrin = a => { const b = Sim.getB(a.duty.b); if (!b || !b.bw || !b.bw.un) { a.duty = null; return null; } return [Object.assign(X.wait(2, 'Eingeschlossen im Stollen'), { drin: b.id })]; };
  X.DUTIES.bwHilfe = a => {
    const b = Sim.getB(a.duty.b); if (!b || !b.bw || !b.bw.un) { a.duty = null; return null; }
    const d = Sim.doorOf(b), l = dist2(a.x, a.z, d[0], d[1]) > 3 ? [X.go(d[0], d[1], 'Läuft zum Bergwerk')] : [];
    return l.concat([X.anim('chop', 6, 'Gräbt nach dem Verschütteten', { fx: b.x, fz: b.z, snd: 'pickel' }), X.act('bwRaeum', { b: b.id, n: 6 })]);
  };
  X.ACTIONS.bwRaeum = (a, st) => { const b = Sim.getB(st.b), u = b && b.bw && b.bw.un; if (u) { u.rest -= st.n; if (u.rest <= 0) geraeumt(b); } };
  function helfen(b) {
    const S = Sim.S, u = bw(b).un; if (!u || !u.opfer) return;
    let n = S.agents.filter(a => a.duty && a.duty.k === 'bwHilfe' && a.duty.b === b.id).length;
    const l = S.agents.filter(a => !a.duty && !a.arriving && a.base !== 'vroni' && !(a.hp < 0.4) && a.job !== b.id).sort((p, q) => dist2(p.x, p.z, b.x, b.z) - dist2(q.x, q.z, b.x, b.z));
    for (const a of l) { if (n >= U.helfer) break; X.releaseHolds(a); a.plan = []; a.carry = a.last = null; a.asleep = false; a.duty = { k: 'bwHilfe', b: b.id }; n++; }
  }
  // Alle Aufträge dieses Unglücks lösen; der Eingeschlossene kommt verletzt, aber lebend heraus
  function geraeumt(b) {
    const u = bw(b).un; if (!u) return; b.bw.un = null;
    for (const a of Sim.S.agents) if (a.duty && a.duty.b === b.id && (a.duty.k === 'bwHilfe' || a.duty.k === 'bwDrin')) {
      const drin = a.duty.k === 'bwDrin'; a.duty = null; a.plan = [];
      if (!drin) continue;
      const hp = a.hp === undefined ? 1 : a.hp; a.hp = Math.min(hp, Math.max(0.15, hp - U.schaden)); Bus.emit('agent:hurt', a, 'bergwerk');
      toast(`${a.name} ist gerettet – verletzt, aber am Leben.`, 'good'); Bus.emit('bergwerk:gerettet', b, a);
    }
    if (!u.opfer) toast('Der Stollen ist wieder frei.', 'good');
  }
  let takt = 0;
  Sim.hooks.update.push((dt, S) => {
    takt -= dt; if (takt > 0) return; const d = 1 - takt; takt = 1;
    if (S.mode !== 'endless') return;
    for (const b of S.buildings) {
      const u = b.bw && b.bw.un; if (!u) continue;
      if (u.opfer) { const a = Sim.getA(u.opfer); if (!a || !a.duty || a.duty.k !== 'bwDrin') u.opfer = null; else helfen(b); }
      u.rest -= d * U.allein; if (u.rest <= 0) geraeumt(b);   // auch ohne einen einzigen Helfer ist irgendwann ein Weg frei
    }
  });
  Sim.hooks.demolish.push(b => { if (b.bw && b.bw.un) geraeumt(b); });

  // -------------------------------- Schmiede --------------------------------
  X.PLANNERS.schmiede = (a, b) => {
    const S = Sim.S, K = C.schmiede, d = Sim.doorOf(b), w = WARE[b.ware] ? b.ware : vorgabe();
    const ruhe = s => dist2(a.x, a.z, d[0], d[1]) > 2.5 ? [X.go(d[0], d[1], 'Geht zur Schmiede')] : [X.wait(4, s)];
    if ((S.res.erz || 0) < K.erz) return ruhe('Wartet auf Eisenerz');
    if (!vorrat(K.bretter)) return ruhe('Wartet auf Holz für die Esse');
    const h = X.depot(b.x, b.z), e = h ? Sim.doorOf(h) : d;
    return [X.go(e[0], e[1], 'Holt Eisenerz'), X.act('bwHol', { b: b.id }), X.go(d[0], d[1], 'Trägt Erz zur Schmiede'),
      X.anim('work', K.zeit / faktor('schmiede'), w === 'eisen' ? 'Schmiedet Eisenzeug' : 'Schmiedet Kuhglocken', { busy: b.id, fx: b.x, fz: b.z, snd: 'amboss' }), X.act('deliver', { res: w, n: 1 })];
  };
  X.ACTIONS.bwHol = a => {
    const S = Sim.S, K = C.schmiede;
    if ((S.res.erz || 0) < K.erz || !vorrat(K.bretter)) { a.plan = [X.wait(2, 'Wartet auf Eisenerz')]; return; }
    S.res.erz -= K.erz; S.res.bretter -= K.bretter; a.carry = 'erz';
  };
  // Eisenzeug braucht nur, wer Steige sichert – auf der gewöhnlichen Alm sind Glocken die bessere Vorgabe
  const vorgabe = () => Terrain.map.land === 'alm' ? 'glocke' : 'eisen';
  function ware(id, k) { const b = Sim.getB(id); if (!b || b.type !== 'schmiede' || !WARE[k]) return false; b.ware = k; return true; }

  function info(b) {
    const m = bw(b), S = Sim.S, h = X.depot(b.x, b.z), weg = h ? 2 * dist2(b.x, b.z, h.x, h.z) / BALANCE.walkSpeed : 0;
    const tag = BALANCE.dayLength * clamp(((Sim.nightFrom() - Sim.nightTo() + 24) % 24) / 24, 0.3, 1);
    return { ader: m.ader, voll: C.ader, tiefe: m.tiefe, taub: !(m.ader > 0), vor: m.vor, un: m.un, guete: guete(b), silber: plus('silber'), gold: plus('gold'), kosten: kosten(b), block: block(b),
      ohneHolz: !vorrat(1), proTag: Math.round(tag / (C.zeit / tempo(b) / Math.max(0.3, S.workSpeed) + weg) * C.last) };
  }

  // ------------------------------- Spielstand -------------------------------
  Sim.hooks.newGame.push(S => { S.bergregal = { silber: 0, gold: 0 }; });
  Sim.hooks.migrate.push(S => {
    const R = S.bergregal && typeof S.bergregal === 'object' ? S.bergregal : (S.bergregal = {}); for (const k of ['silber', 'gold']) if (!(R[k] >= 0)) R[k] = 0;
    for (const b of S.buildings) {
      if (b.type === 'schmiede' && b.ware && !WARE[b.ware]) delete b.ware;
      if (b.type !== 'bergwerk' || !b.bw) continue;
      const m = b.bw; for (const k of ['ader', 'tiefe', 'last', 'holz', 'vor']) if (!(m[k] >= 0)) m[k] = 0;
      if (!m.un || !(m.un.rest > 0) || !TEXT[m.un.art]) m.un = null;
    }
  });

  return { da, info, vortrieb, unglueck, ware, vorgabe, risiko, kosten };
})();
