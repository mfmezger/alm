// ---------------------------------------------------------------------------
// FORSCHUNG (Logik) – die Schreibstube und vier Zweige mit Rängen, Synergien und einem Höchstmaß: Wer alles will, muss sich entscheiden.
// Nur im Endlosspiel. In Missionen, im Tutorial und im Titelbild sind alle Wirkungen neutral (Faktor 1, Zuschlag 0).
//
// Regeln
//   · Höchstens BALANCE.forschung.max Ränge zusammen (alle vier Zweige zusammen haben 64).
//   · Je tiefer eine Forschung steht (reihe 1…4), desto mehr Ränge braucht es vorher im selben Zweig (BALANCE.forschung.tore).
//   · Ein Rang kostet Taler, Waren und Arbeitszeit in der Schreibstube; geforscht wird immer nur an einer Sache.
//   · Synergien: Ränge der einen Forschung stärken eine andere (syn) – aber nur, wenn diese selbst schon einen Rang hat. cap begrenzt die Summe.
//   · Verlernen: je Zweig oder ganz. Die Ränge werden wieder frei, das kostet eine Gebühr je Rang; ausgegebene Waren bleiben weg.
//     Was schon steht oder im Stall ist, bleibt (neuntes Gebäude, zusätzliche Kuh) – nur Neues richtet sich nach der alten Grenze.
//
// Öffentliche API  Sim.forschung
//   aktiv()                 läuft das Endlosspiel?
//   list(zweig?)            Forschungen als [{ id, zweig, name, rang, max, wert, danach, block, kosten, … }] (für die Oberfläche)
//   rang(id) / wert(id, r?) Rang · Wirkung in der Einheit der Forschung samt Synergien (r = angenommener eigener Rang)
//   frei() / vergeben(zweig?) / tor(id)   freie Ränge · vergebene Ränge · nötige Ränge im Zweig für diese Reihe
//   block(id)               Grund, warum der nächste Rang jetzt nicht geht ('' = geht)
//   start(id) / abbrechen() beginnen · abbrechen (Taler und Waren kommen zurück)
//   verlernen(zweig?)       Ränge eines Zweigs (ohne Angabe: alle) freigeben; gebuehr(zweig?) = Kosten in Talern; verlernBlock(zweig?) = Grund
//   lauf()                  { id, rest, all, ruht } | null
//   faktor(key)             Faktor für die Spiellogik (milch, reife, bau, wege, preis, kaese, treffer, heilung, wand, schaden, erz, grubenholz, schmiede, unglueck)
//   plus(key)               Zuschlag (cows, comfort, haupt, gewitter, silber, gold = Anteil in %)
//   diff(key)               Faktor auf Sim.diff(key) (hay, heat, spoil, berg)
// Bus: forschung:start (id) · forschung:done (id, rang) · forschung:reset (zweig | null, anzahl) · Statistik: forschung.raenge
// ---------------------------------------------------------------------------
BUILDINGS.schreibstube = { name: 'Schreibstube', size: [6, 5], h: 5.2, cost: { bretter: 12, taler: 10 }, buildTime: 10, cat: 'handwerk', worker: 'Schulmeister', look: 'knecht', maxWorkers: 1, small: true, single: true,
  annexOf: ['almhaus', 'almhuette', 'wohnhuette'], noise: 0,
  desc: 'Bücher, Wetteraufzeichnungen und ein Schulmeister: Hier werden neue Kniffe für Stall, Haus und Wehr erforscht. Ohne jemanden am Pult steht die Forschung still.' };
if (!BUILD_ORDER.includes('schreibstube')) BUILD_ORDER.push('schreibstube');
Leute.FRAU.schreibstube = 'Schulmeisterin';

BALANCE.forschung = {
  max: 24,                       // so viele Ränge lassen sich zusammen vergeben
  tore: [0, 0, 3, 6, 10],        // nötige Ränge im Zweig je Reihe (Index = reihe)
  zeit: [0, 220, 280, 340, 480], // Arbeitszeit (s) für den ersten Rang je Reihe …
  taler: [0, 15, 25, 40, 90],    // … und die Taler dazu
  mehr: 0.5,                     // jeder weitere Rang derselben Forschung kostet um so viel mehr (Taler, Waren) …
  mehrZeit: 0.25,                // … und dauert um so viel länger
  gebuehr: 6,                    // Taler je Rang beim Verlernen
  zweige: {
    stall: { name: 'Stall und Kessel', text: 'Milch, Käse und ein voller Heustock.' },
    haus:  { name: 'Haus und Handwerk', text: 'Bauen, wohnen, handeln.' },
    wehr:  { name: 'Wehr und Berg', text: 'Sicher bei Überfall, Gewitter und Steinschlag.' },
    berg:  { name: 'Bergbau', text: 'Erz, Silber und Gold aus dem eigenen Stollen.' },
  },
  // je = Wirkung je Rang, syn = { andere Forschung: Zuschlag je deren Rang }, cap = höchste Summe, waren = Kosten des ersten Rangs, spalte = Platz im Baum
  liste: {
    kraeuter:   { zweig: 'stall', reihe: 1, spalte: 0, max: 3, je: 4, syn: { zucht: 1 }, cap: 15, waren: { milch: 8 }, name: 'Kräuterwiese', text: 'Saftigeres Gras: Die Kühe geben mehr Milch.' },
    keller:     { zweig: 'stall', reihe: 1, spalte: 1, max: 3, je: 6, cap: 18, waren: { kaese: 3 }, name: 'Kellerkunde', text: 'Schmieren, wenden, lüften: Der Käse reift schneller.' },
    heu:        { zweig: 'stall', reihe: 2, spalte: 0, max: 3, je: 6, syn: { kraeuter: 1 }, cap: 21, waren: { bretter: 6 }, name: 'Heuwirtschaft', text: 'Besser getrocknet und gelagert: Das Vieh braucht weniger Heu.' },
    rauch:      { zweig: 'stall', reihe: 2, spalte: 1, max: 3, je: 8, syn: { keller: 2 }, cap: 30, waren: { proviant: 8 }, name: 'Salz und Rauch', text: 'Vorräte halten länger, bevor sie verderben.' },
    zucht:      { zweig: 'stall', reihe: 3, spalte: 0, max: 3, je: 1, cap: 3, waren: { milch: 14 }, name: 'Zuchtbuch', text: 'Ruhige Tiere, kluge Belegung: In jeden Stall passen mehr Kühe.' },
    siegel:     { zweig: 'stall', reihe: 4, spalte: 1, max: 1, je: 15, syn: { keller: 1 }, cap: 18, waren: { bergkaese: 8 }, name: 'Almkäse mit Siegel', text: 'Ein eigenes Brandzeichen: Der Händler zahlt mehr für Jungkäse und Bergkäse.' },

    zimmer:     { zweig: 'haus', reihe: 1, spalte: 0, max: 3, je: 8, cap: 24, waren: { bretter: 6 }, name: 'Zimmermannszeichen', text: 'Vorgezeichnete Balken: Bauen und Ausbauen geht schneller.' },
    ofen:       { zweig: 'haus', reihe: 1, spalte: 1, max: 3, je: 6, cap: 18, waren: { bretter: 6 }, name: 'Kachelofen', text: 'Hält die Wärme bis zum Morgen: weniger Brennholz im Winter.' },
    wege:       { zweig: 'haus', reihe: 2, spalte: 0, max: 3, je: 3, syn: { zimmer: 1 }, cap: 12, waren: { bretter: 10 }, name: 'Wegebau', text: 'Knüppeldämme und Trittsteine: Deine Leute sind schneller unterwegs.' },
    stube:      { zweig: 'haus', reihe: 2, spalte: 1, max: 3, je: 4, syn: { ofen: 1 }, cap: 15, waren: { bretter: 8 }, name: 'Gute Stube', text: 'Getäfelte Wände, warme Bank: Alle Häuser werden wohnlicher.' },
    markt:      { zweig: 'haus', reihe: 3, spalte: 0, max: 3, je: 3, syn: { wege: 1 }, cap: 12, waren: { kaese: 4, sirup: 2 }, name: 'Marktrecht', text: 'Verbriefte Maße und Gewichte: Der Händler zahlt für alles mehr.' },
    gross:      { zweig: 'haus', reihe: 4, spalte: 1, max: 1, je: 2, cap: 2, waren: { bretter: 40, bergkaese: 4 }, name: 'Große Alm', text: 'Neu vermessener Grund: Jede Alm trägt mehr Hauptgebäude.' },

    scheibe:    { zweig: 'wehr', reihe: 1, spalte: 0, max: 3, je: 4, syn: { landwehr: 3 }, cap: 15, waren: { munition: 3 }, name: 'Schützenscheibe', text: 'Sonntags wird geübt: Deine Schützen treffen öfter.' },
    wetter:     { zweig: 'wehr', reihe: 1, spalte: 1, max: 3, je: 15, cap: 45, waren: { sirup: 2 }, name: 'Wetterkunde', text: 'Wolken, Wind und Rheuma: Gewitter kündigen sich früher an.' },
    pfosten:    { zweig: 'wehr', reihe: 2, spalte: 0, max: 3, je: 10, syn: { zimmer: 2 }, cap: 36, waren: { bretter: 10 }, name: 'Harte Pfosten', text: 'Angekohlt und tief gesetzt: Palisaden, Tore und Mauern halten mehr aus.' },
    apotheke:   { zweig: 'wehr', reihe: 2, spalte: 1, max: 3, je: 10, syn: { kraeuter: 2 }, cap: 36, waren: { holunder: 6 }, name: 'Hausapotheke', text: 'Salben und saubere Verbände: Verletzte kommen schneller auf die Beine.' },
    berg:       { zweig: 'wehr', reihe: 3, spalte: 1, max: 3, je: 8, syn: { wetter: 2 }, cap: 30, waren: { proviant: 10 }, name: 'Bergerfahrung', text: 'Wer den Berg lesen kann, meidet das Schlimmste: seltener Steinschlag, Lawinen und Wetterstürze.' },
    landwehr:   { zweig: 'wehr', reihe: 4, spalte: 0, max: 1, je: 18, syn: { scheibe: 2 }, cap: 24, waren: { bretter: 20, munition: 8 }, name: 'Landwehr', text: 'Gedrillt und gut gerüstet: Aufgebotene Leute nehmen weniger Schaden.' },

    schuerf:    { zweig: 'berg', reihe: 1, spalte: 0, max: 3, je: 8, cap: 24, waren: { bretter: 8, proviant: 6 }, name: 'Schürfkunst', text: 'Adern lesen und Stollen setzen: Erst damit lässt sich ein Bergwerk anlegen. Jeder Rang fördert schneller.' },
    zimmerung:  { zweig: 'berg', reihe: 1, spalte: 1, max: 3, je: 12, syn: { zimmer: 4 }, cap: 48, waren: { bretter: 12 }, name: 'Grubenzimmerung', text: 'Sauber gesetzte Stempel: Das Bergwerk braucht weniger Grubenholz.' },
    schmied:    { zweig: 'berg', reihe: 2, spalte: 0, max: 3, je: 10, syn: { ofen: 3 }, cap: 39, waren: { bretter: 6, erz: 4 }, name: 'Schmiedekunst', text: 'Die richtige Glut zur richtigen Zeit: Die Schmiede arbeitet schneller.' },
    wetterf:    { zweig: 'berg', reihe: 2, spalte: 1, max: 3, je: 14, syn: { zimmerung: 2, wetter: 3 }, cap: 55, waren: { bretter: 10, erz: 3 }, name: 'Wetterführung', text: 'Frische Luft und trockene Sohlen: Im Stollen geschieht seltener ein Unglück.' },
    silber:     { zweig: 'berg', reihe: 3, spalte: 0, max: 3, je: 4, syn: { schuerf: 1 }, cap: 15, waren: { erz: 10 }, name: 'Silbergang', text: 'Dem hellen Glanz nach: Unter dem Erz findet sich Silber.' },
    gold:       { zweig: 'berg', reihe: 4, spalte: 0, max: 1, je: 3, syn: { silber: 1 }, cap: 6, waren: { erz: 10, silber: 5 }, name: 'Goldader', text: 'Die Sage vom goldenen Stein ist wahr: Ab und zu kommt Gold ans Licht.' },
  },
};

(() => {
  const X = Sim.X, F = BALANCE.forschung, L = F.liste, IDS = Object.keys(L);
  const toast = (t, k) => Bus.emit('toast', t, k);
  const fresh = () => ({ r: {}, run: null, weg: 0 });   // r = Ränge je Forschung, run = { id, rest, all, zahl } (zahl = bezahlt), weg = wie oft schon verlernt wurde
  const st = () => Sim.S && Sim.S.forschung;
  const aktiv = () => !!Sim.S && Sim.S.mode === 'endless';
  const stuben = () => Sim.S.buildings.filter(b => b.type === 'schreibstube' && Sim.usable(b));
  const rang = id => { const Y = st(); return (Y && Y.r[id]) || 0; };
  const vergeben = zweig => IDS.reduce((n, id) => n + (!zweig || L[id].zweig === zweig ? rang(id) : 0), 0);
  const frei = () => { const Y = st(); return Math.max(0, F.max - vergeben() - (Y && Y.run ? 1 : 0)); };   // der laufende Rang ist schon verplant
  const tor = id => F.tore[L[id].reihe];

  function wert(id, r = rang(id)) {
    const d = L[id]; if (!r) return 0;
    let w = d.je * r; for (const k in d.syn || {}) w += d.syn[k] * rang(k);
    return Math.min(d.cap, w);
  }
  const w = id => aktiv() ? wert(id) : 0;
  const mehr = id => 1 + w(id) / 100, weniger = id => 1 - w(id) / 100;
  const FAKTOR = { milch: () => mehr('kraeuter'), reife: () => mehr('keller'), bau: () => mehr('zimmer'), wege: () => mehr('wege'), preis: () => mehr('markt'), kaese: () => mehr('siegel'),
    treffer: () => mehr('scheibe'), heilung: () => mehr('apotheke'), wand: () => 1 / mehr('pfosten'), schaden: () => weniger('landwehr'),
    erz: () => mehr('schuerf'), grubenholz: () => weniger('zimmerung'), schmiede: () => mehr('schmied'), unglueck: () => weniger('wetterf') };
  const DIFF = { hay: () => weniger('heu'), heat: () => weniger('ofen'), spoil: () => 1 / mehr('rauch'), berg: () => weniger('berg') };
  const PLUS = { cows: () => w('zucht'), comfort: () => w('stube'), haupt: () => w('gross'), gewitter: () => w('wetter'), silber: () => w('silber'), gold: () => w('gold') };
  const faktor = key => FAKTOR[key] ? FAKTOR[key]() : 1, diff = key => DIFF[key] ? DIFF[key]() : 1, plus = key => PLUS[key] ? PLUS[key]() : 0;

  // ------------------------------- Forschen --------------------------------
  function kosten(id, r = rang(id)) {
    const d = L[id], k = 1 + F.mehr * r, c = { taler: Math.round(F.taler[d.reihe] * k) };
    for (const q in d.waren) c[q] = Math.ceil(d.waren[q] * k);
    return c;
  }
  const dauer = (id, r = rang(id)) => Math.round(F.zeit[L[id].reihe] * (1 + F.mehrZeit * r));
  const reicht = c => Object.keys(c).every(k => (Sim.S.res[k] || 0) >= c[k]);
  // Was dem nächsten Rang grundsätzlich im Weg steht – erst die Regeln des Baums, dann Schreibstube und Vorrat
  function sperre(id) {
    const d = L[id]; if (!d) return 'Das gibt es nicht.';
    if (rang(id) >= d.max) return 'Fertig erforscht';
    const fehlt = tor(id) - vergeben(d.zweig); if (fehlt > 0) return fehlt === 1 ? 'Erst noch einen Rang in diesem Zweig' : `Erst noch ${fehlt} Ränge in diesem Zweig`;
    return '';
  }
  function block(id) {
    if (!aktiv()) return 'Geforscht wird nur im Endlosspiel';
    const s = sperre(id); if (s) return s;
    if (st().run) return 'Es wird schon geforscht';
    if (!frei()) return `Alle ${F.max} Ränge sind vergeben – verlerne etwas, um umzulernen`;
    if (!stuben().length) return 'Erst eine Schreibstube bauen';
    if (!reicht(kosten(id))) return 'Zu wenig Taler oder Waren';
    return '';
  }
  function start(id) {
    const why = block(id); if (why) return { ok: false, why };
    const S = Sim.S, c = kosten(id), t = dauer(id);
    for (const k in c) S.res[k] -= c[k];
    S.forschung.run = { id, rest: t, all: t, zahl: c }; S.jobT = 0;
    Bus.emit('forschung:start', id);
    return { ok: true, why: '' };
  }
  function abbrechen() {
    const Y = st(); if (!Y || !Y.run) return false;
    for (const k in Y.run.zahl) Sim.S.res[k] = (Sim.S.res[k] || 0) + Y.run.zahl[k];
    Y.run = null; return true;
  }
  function fertig(Y) {
    const id = Y.run.id, d = L[id]; Y.run = null;
    if (rang(id) >= d.max || vergeben() >= F.max) return;
    Y.r[id] = rang(id) + 1; Sim.addStat('forschung.raenge', 1);
    toast(d.max > 1 ? `Erforscht: ${d.name}, Rang ${Y.r[id]} von ${d.max}.` : `Meisterschaft erreicht: ${d.name}!`, 'good');
    Bus.emit('forschung:done', id, Y.r[id]);
  }

  // ------------------------------- Verlernen -------------------------------
  const gebuehr = zweig => vergeben(zweig) * F.gebuehr;
  function verlernBlock(zweig) {
    if (!aktiv()) return 'Geforscht wird nur im Endlosspiel';
    if (!vergeben(zweig)) return 'Hier ist noch nichts erforscht';
    if (!stuben().length) return 'Erst eine Schreibstube bauen';
    if (Sim.S.res.taler < gebuehr(zweig)) return 'Zu wenig Taler';
    return '';
  }
  function verlernen(zweig) {
    const why = verlernBlock(zweig); if (why) return { ok: false, why };
    const S = Sim.S, Y = S.forschung, n = vergeben(zweig);
    S.res.taler -= gebuehr(zweig);
    if (Y.run && (!zweig || L[Y.run.id].zweig === zweig)) abbrechen();   // was in diesem Zweig gerade läuft, wird erstattet
    for (const id of IDS) if (!zweig || L[id].zweig === zweig) delete Y.r[id];
    Y.weg++; Bus.emit('forschung:reset', zweig || null, n);
    return { ok: true, why: '', n };
  }

  // -------------------------------- Ablauf ---------------------------------
  const amPult = () => stuben().some(b => b.busyT > 0);   // busyT: gerade arbeitet dort jemand (Schritt „anim“ mit busy)
  Sim.hooks.update.push((dt, S) => {
    const Y = S.forschung; if (!Y || !Y.run || S.mode !== 'endless' || !amPult()) return;
    Y.run.rest -= dt * S.workSpeed; if (Y.run.rest <= 0) fertig(Y);
  });
  X.PLANNERS.schreibstube = (a, b) => {
    const Y = st(), d = Sim.doorOf(b);
    if (dist2(a.x, a.z, d[0], d[1]) > 2.5) return [X.go(d[0], d[1], 'Geht zur Schreibstube')];
    if (!Y || !Y.run) return [X.wait(4, 'Ordnet die Bücher')];
    return [X.anim('work', 8, 'Forscht: ' + L[Y.run.id].name, { busy: b.id, fx: b.x, fz: b.z })];
  };
  X.alteKuh = () => { const Y = st(); return aktiv() && Y && Y.weg ? L.zucht.cap : 0; };   // nach dem Verlernen: Kühe über der neuen Grenze behalten ihren Stall, auch nach dem Winter im Tal
  X.GEWITTER.schreibstube = { drin: true };
  // Eine Schreibstube genügt: Es wird ohnehin nur an einer Sache geforscht
  Sim.hooks.canPlace.push(type => type === 'schreibstube' && Sim.S.buildings.some(b => b.type === 'schreibstube') ? 'Eine Schreibstube genügt – es wird immer nur an einer Sache geforscht' : undefined);

  const lauf = () => { const Y = st(); return Y && Y.run ? { id: Y.run.id, rest: Y.run.rest, all: Y.run.all, ruht: !amPult() } : null; };
  const list = zweig => IDS.filter(id => !zweig || L[id].zweig === zweig).map(id => {
    const d = L[id], r = rang(id);
    return { id, zweig: d.zweig, reihe: d.reihe, spalte: d.spalte, name: d.name, text: d.text, rang: r, max: d.max, wert: wert(id), danach: r < d.max ? wert(id, r + 1) : 0, cap: d.cap, syn: d.syn || {},
      staerkt: IDS.filter(q => (L[q].syn || {})[id]), kosten: r < d.max ? kosten(id) : null, dauer: r < d.max ? dauer(id) : 0, sperre: sperre(id), block: block(id) };
  });

  // ------------------------------ Spielstand -------------------------------
  Sim.hooks.newGame.push(S => { S.forschung = fresh(); });
  Sim.hooks.migrate.push(S => {
    const Y = S.forschung && typeof S.forschung === 'object' ? S.forschung : (S.forschung = fresh());
    if (!Y.r || typeof Y.r !== 'object') Y.r = {};
    // Unbekanntes und Überzähliges fällt weg (ein Stand aus einer anderen Fassung oder von Hand geändert)
    let n = 0; const r = {};
    for (const id of IDS) { const v = Math.min(L[id].max, Math.max(0, Math.floor(Y.r[id]) || 0), F.max - n); if (v > 0) { r[id] = v; n += v; } }
    Y.r = r;
    if (!Y.run || !L[Y.run.id] || !(Y.run.rest > 0) || !(Y.run.all > 0)) Y.run = null; else if (!Y.run.zahl) Y.run.zahl = {};
    if (!(Y.weg >= 0)) Y.weg = 0;
  });

  Sim.forschung = { aktiv, list, rang, wert, frei, vergeben, tor, block, kosten, dauer, start, abbrechen, verlernen, verlernBlock, gebuehr, lauf, faktor, plus, diff, stuben };
})();
