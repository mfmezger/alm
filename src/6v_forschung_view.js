// ---------------------------------------------------------------------------
// FORSCHUNG (Darstellung und Bedienung): Schreibstube (Haus und Anbau), Symbole, das Fenster „Forschung“ mit den vier Zweigen,
// Zusätze in den Infofenstern (Schreibstube, Almhaus) und die Almanach-Seite. Logik und öffentliche API: 2o_forschung.js (Sim.forschung).
//
//   ForschungView.open(id?)   öffnet das Fenster, auf Wunsch mit einer ausgewählten Forschung
// Aufbau: je Zweig ein Baum aus vier Reihen, dazwischen das Tor („ab 3 Rängen“); Linien verbinden, was sich im selben Zweig stärkt. Antippen wählt
// eine Forschung aus: Alles, was sie stärkt oder von ihr gestärkt wird, leuchtet auf – auch in den anderen Zweigen. Auf schmalen Bildschirmen
// steht ein Zweig je Seite.
// ---------------------------------------------------------------------------
const ForschungView = (() => {
  const R = Sim.forschung, F = BALANCE.forschung, L = F.liste, ic = UI.ic;
  if (!R) return {};

  // --------------------------------- Modelle ---------------------------------
  Models.B.schreibstube = b => {
    b.at(0, 0, -0.35, 0, () => {
      b.base(5.0, 3.9, 0.45);
      const r = b.house({ w: 4.8, d: 3.7, h: 2.4, y: 0.45, pitch: 1.6, ov: 0.6, wall: 'plaster', wc: 0xf0e8d8, rc: 0x5d544b, gmat: 'wood', gc: 0x7a5536 });
      b.box('wood', 4.84, 0.18, 3.74, 0, 2.3, 0, { c: 0x5a3e28 });
      b.door(-1.35, 0.45, 1.86, 0, { h: 1.75, w: 0.85, c: 0x3f5a4a });
      // breite Fenster: am Pult braucht es Licht
      b.window(0.45, 1.6, 1.86, 0, { w: 0.85, h: 0.95, shutter: 0x3f5a4a }); b.window(1.6, 1.6, 1.86, 0, { w: 0.85, h: 0.95, shutter: 0x3f5a4a, flowers: 0xd8a03a });
      b.window(2.41, 1.6, 0, Math.PI / 2, { w: 0.85, h: 0.95, shutter: 0x3f5a4a }); b.window(-2.41, 1.6, 0, -Math.PI / 2, { shutter: 0x3f5a4a });
      b.window(0, 3.45, 1.87, 0, { w: 0.55, h: 0.55 });
      b.chimney(1.5, r.roofAt(1.5) - 0.6, -0.8, 1.4, { rate: 0.6 });
      b.stones(4, 4.6, 3.4, r.roofAt, 37);
      // Schulglocke im Dachreiter
      const y = r.roofAt(0) - 0.15;
      b.at(0, y, 0.9, 0, () => {
        for (const x of [-0.26, 0.26]) for (const z of [-0.26, 0.26]) b.box('wood', 0.08, 0.85, 0.08, x, 0, z, { c: 0x5a4330 });
        b.cyl('roof', 0.02, 0.56, 0.5, 0, 0.85, 0, { c: 0x554c44, seg: 4, ry: Math.PI / 4 });
        b.cyl('metal', 0.07, 0.17, 0.24, 0, 0.45, 0, { c: 0xb08a3a, seg: 12 }); b.ball('metal', 0.04, 0, 0.43, 0, { c: 0x2a2a2c, detail: 0 });
      });
      tafel(b, -2.0 + 4.25, 0.45, 2.25);
    });
  };
  // Schiefertafel auf der Staffelei: Kreidestriche und eine gezeichnete Bergspitze
  function tafel(b, x, y, z) {
    b.at(x, y - 0.45, z, -0.25, () => {
      for (const s of [-0.36, 0.36]) b.beam('wood', [s, 0, 0.12], [s * 0.7, 1.45, -0.08], 0.05, { c: 0x6b4c30 });
      b.beam('wood', [0, 0, -0.42], [0, 1.4, -0.08], 0.05, { c: 0x6b4c30 });
      b.at(0, 0.62, 0.06, 0, () => {
        b.box('wood', 0.92, 0.68, 0.05, 0, 0, 0, { c: 0x7d6044 }); b.box('plain', 0.82, 0.58, 0.02, 0, 0.05, 0.03, { c: 0x26302c });
        for (let i = 0; i < 3; i++) b.box('plain', 0.3 - i * 0.05, 0.018, 0.01, -0.2, 0.5 - i * 0.1, 0.045, { c: 0xe8e6da });
        b.beam('plain', [0.02, 0.14, 0.046], [0.18, 0.42, 0.046], 0.018, { c: 0xe8e6da }); b.beam('plain', [0.18, 0.42, 0.046], [0.34, 0.14, 0.046], 0.018, { c: 0xe8e6da });
      });
    });
  }
  Models.ANNEX.schreibstube = b => {
    for (const x of [-1.2, 1.2]) b.box('wood', 0.12, 2.35, 0.12, x, -0.4, 1.1, { c: 0x5a4330 });
    b.add('roof', new THREE.BoxGeometry(2.85, 0.13, 1.6), { y: 2.15, z: 0.6, rx: 0.26, c: 0x64584e });
    b.box('stone', 2.6, 0.3, 1.25, 0, -0.2, 0.62, { c: 0x8f8a80 });
    // Stehpult mit aufgeschlagenem Buch und Tintenfass, daneben die Tafel
    b.at(-0.55, 0.1, 0.55, 0, () => {
      for (const x of [-0.38, 0.38]) for (const z of [-0.2, 0.2]) b.box('wood', 0.07, 0.95, 0.07, x, 0, z, { c: 0x5a4330 });
      b.add('wood', new THREE.BoxGeometry(0.95, 0.06, 0.6), { y: 1.0, z: 0, rx: 0.22, c: 0x7d6044 });
      for (const s of [-1, 1]) b.add('plain', new THREE.BoxGeometry(0.26, 0.03, 0.34), { x: s * 0.14, y: 1.05, z: 0, rx: 0.22, rz: s * 0.08, c: 0xf3ecd8 });
      b.cyl('plain', 0.04, 0.05, 0.08, 0.38, 1.06, -0.16, { c: 0x1d2a44, seg: 8 });
    });
    tafel(b, 0.62, 0.55, 0.5);
  };

  // --------------------------------- Symbole ---------------------------------
  const pfad = (g, f, pts, s) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.lineWidth = 2; g.stroke(); } };
  Icons.D.forschung = g => {   // aufgeschlagenes Buch mit Feder
    pfad(g, '#6a2a22', [[4, 18], [32, 24], [60, 18], [60, 52], [32, 58], [4, 52]], '#2a0e0a');
    pfad(g, '#f3ead0', [[8, 14], [32, 21], [32, 53], [8, 47]], '#8a7a55'); pfad(g, '#e9dcb8', [[56, 14], [32, 21], [32, 53], [56, 47]], '#8a7a55');
    g.strokeStyle = '#7a6a4a'; g.lineWidth = 1.6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(12, 22 + i * 6); g.lineTo(28, 26.5 + i * 6); g.stroke(); }
    g.strokeStyle = '#f7f7f2'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(58, 6); g.quadraticCurveTo(46, 18, 40, 38); g.stroke(); g.strokeStyle = '#3a4a5a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(58, 6); g.quadraticCurveTo(46, 18, 38, 44); g.stroke();
  };
  Icons.D.schreibstube = Icons.D.forschung;
  Icons.D.fo_kuh = g => {
    pfad(g, '#e9e2d2', [[8, 14], [18, 20], [16, 26], [6, 22]], '#4a3a28'); pfad(g, '#e9e2d2', [[56, 14], [46, 20], [48, 26], [58, 22]], '#4a3a28');
    pfad(g, '#8a5a34', [[18, 18], [46, 18], [44, 42], [38, 54], [26, 54], [20, 42]], '#3a2414'); pfad(g, '#f1e8d6', [[28, 18], [36, 18], [35, 38], [29, 38]]);
    g.fillStyle = '#e2b3a0'; g.beginPath(); g.ellipse(32, 49, 11, 7, 0, 0, 7); g.fill(); g.fillStyle = '#23160c'; for (const x of [28, 36]) { g.beginPath(); g.arc(x, 49, 1.8, 0, 7); g.fill(); } for (const x of [24, 40]) { g.beginPath(); g.arc(x, 31, 2.4, 0, 7); g.fill(); }
  };
  Icons.D.fo_ofen = g => {
    g.fillStyle = '#3f7a5e'; g.fillRect(14, 10, 36, 46); g.strokeStyle = '#1d3a2c'; g.lineWidth = 2; g.strokeRect(14, 10, 36, 46); g.fillStyle = '#5a9a7a'; g.fillRect(10, 6, 44, 7); g.strokeRect(10, 6, 44, 7);
    g.lineWidth = 1.4; for (let y = 22; y < 38; y += 8) for (let x = 14; x < 50; x += 12) g.strokeRect(x, y - 8, 12, 8);
    g.fillStyle = '#1a120c'; g.fillRect(22, 40, 20, 14); pfad(g, '#e8742a', [[24, 54], [27, 45], [31, 50], [34, 42], [40, 54]]); pfad(g, '#f6c84a', [[28, 54], [32, 48], [36, 54]]);
  };
  Icons.D.fo_alm = g => {
    pfad(g, '#8a5d38', [[12, 32], [44, 32], [44, 56], [12, 56]], '#3a2616'); pfad(g, '#5d544b', [[5, 34], [28, 13], [51, 34]], '#241c16'); g.fillStyle = '#3d2b1c'; g.fillRect(23, 42, 10, 14);
    g.fillStyle = '#e2b54a'; g.strokeStyle = '#4a3208'; g.lineWidth = 2; g.beginPath(); g.arc(49, 16, 11, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#3a2606'; g.fillRect(43, 14, 12, 4); g.fillRect(47, 10, 4, 12);
  };
  Icons.D.fo_scheibe = g => { for (const [r, c] of [[27, '#f1ead8'], [20, '#2a2a2a'], [13, '#f1ead8'], [6, '#b8322a']]) { g.fillStyle = c; g.beginPath(); g.arc(32, 32, r, 0, 7); g.fill(); g.strokeStyle = '#2a1a0c'; g.lineWidth = 1.6; g.stroke(); } g.fillStyle = '#0c0a08'; for (const [x, y] of [[36, 27], [24, 40]]) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } };
  Icons.D.fo_pfosten = g => { for (let i = 0; i < 4; i++) { const x = 6 + i * 13.5; pfad(g, i & 1 ? '#8a5d38' : '#7a5030', [[x, 18], [x + 5.7, 6], [x + 11.5, 18], [x + 11.5, 58], [x, 58]], '#2e1c0e'); } g.fillStyle = '#3b3a3c'; g.fillRect(4, 26, 56, 5); g.fillRect(4, 44, 56, 5); };
  Icons.D.fo_berg = g => { pfad(g, '#6f7a86', [[3, 56], [24, 12], [36, 34], [42, 24], [61, 56]], '#28303a'); pfad(g, '#f2f6fa', [[24, 12], [31, 25], [26, 29], [22, 24], [17, 28]]); pfad(g, '#f2f6fa', [[42, 24], [48, 34], [43, 36], [38, 31]]); };
  Icons.D.fo_weg = g => {
    pfad(g, '#4f7a3a', [[2, 60], [2, 30], [62, 22], [62, 60]]); pfad(g, '#c9b083', [[14, 60], [30, 42], [22, 34], [36, 24], [42, 25], [34, 34], [44, 43], [38, 60]], '#6a5434');
    g.fillStyle = '#8a5d38'; g.strokeStyle = '#3a2616'; g.lineWidth = 1.6; g.fillRect(47, 12, 5, 34); g.strokeRect(47, 12, 5, 34); pfad(g, '#a9784a', [[40, 8], [57, 8], [63, 14], [57, 20], [40, 20]], '#3a2616');
  };
  Icons.D.fo_stube = g => {
    g.fillStyle = '#7a5030'; g.strokeStyle = '#2e1c0e'; g.lineWidth = 2; g.fillRect(6, 40, 52, 8); g.strokeRect(6, 40, 52, 8); for (const x of [9, 49]) { g.fillRect(x, 48, 6, 11); g.strokeRect(x, 48, 6, 11); }
    pfad(g, '#8f6038', [[8, 40], [8, 14], [20, 8], [32, 14], [44, 8], [56, 14], [56, 40]], '#2e1c0e'); g.fillStyle = '#b8322a'; g.beginPath(); g.moveTo(32, 32); g.bezierCurveTo(20, 24, 25, 15, 32, 21); g.bezierCurveTo(39, 15, 44, 24, 32, 32); g.fill();
  };
  const BILD = { kraeuter: 'milch', keller: 'kaese', heu: 'heu', rauch: 'speck', zucht: 'fo_kuh', siegel: 'bergkaese', zimmer: 'bretter', ofen: 'fo_ofen', wege: 'fo_weg', stube: 'fo_stube', markt: 'taler', gross: 'fo_alm',
    scheibe: 'fo_scheibe', wetter: 'storm', pfosten: 'fo_pfosten', apotheke: 'medizin', berg: 'fo_berg', landwehr: 'gewehr',
    schuerf: 'bergwerk', zimmerung: 'fo_stempel', schmied: 'schmiede', wetterf: 'fo_lampe', silber: 'silber', gold: 'gold' };

  // ---------------------------------- Texte ----------------------------------
  const GANZ = Object.keys(L).reduce((n, id) => n + L[id].max, 0);   // Ränge des ganzen Baums
  const EFF = {
    kraeuter: n => `+${n} % Milch`, keller: n => `Käse reift ${n} % schneller`, heu: n => `${n} % weniger Heu`, rauch: n => `Vorräte halten ${n} % länger`,
    zucht: n => n === 1 ? '1 Kuh mehr je Stall' : `${n} Kühe mehr je Stall`, siegel: n => `+${n} % Käsepreis`,
    zimmer: n => `Bauen geht ${n} % schneller`, ofen: n => `${n} % weniger Brennholz`, wege: n => `Leute ${n} % schneller zu Fuß`, stube: n => `+${n} Wohnlichkeit`, markt: n => `+${n} % Verkaufspreis`, gross: n => `+${n} Hauptgebäude je Alm`,
    scheibe: n => `Schützen treffen ${n} % öfter`, wetter: n => `Gewitter ${n} s früher angekündigt`, pfosten: n => `Wände halten ${n} % mehr aus`, apotheke: n => `Wunden heilen ${n} % schneller`, berg: n => `${n} % weniger Gefahr am Berg`,
    landwehr: n => `Aufgebotene nehmen ${n} % weniger Schaden`,
    schuerf: n => `Bergwerk fördert ${n} % schneller`, zimmerung: n => `${n} % weniger Grubenholz`, schmied: n => `Schmiede ${n} % schneller`, wetterf: n => `${n} % weniger Unglücke im Stollen`,
    silber: n => `${n} % Silber in der Ausbeute`, gold: n => `${n} % Gold in der Ausbeute`,
  };
  const eff = (id, n) => n ? EFF[id](n) : 'noch keine Wirkung';
  const syn = (id, n) => id === 'gross' || id === 'zucht' || id === 'stube' ? `+${n}` : id === 'wetter' ? `+${n} s` : `+${n} %`;
  const preis = c => Object.keys(c).map(k => `<span class="fo-c${Math.floor(Sim.S.res[k] || 0) < c[k] ? ' bad' : ''}" title="${RES[k].name}">${ic(k)}${c[k]}</span>`).join('');

  // ---------------------------------- Baum -----------------------------------
  // Feste Maße: So lassen sich die Linien ohne Messen zeichnen (H = Höhe einer Forschung, T = Höhe des Tors darüber)
  const H = 58, T = 24, yOf = r => 5 + (r - 1) * (H + T), HOCH = 4 * (H + T) - T + 10;
  let sel = '', tab = 'stall', weg = '', sicher = '';   // Auswahl · Zweig auf schmalen Bildschirmen · Verlernen offen · zweiter Tipp nötig für …
  function linien(zweig, l) {
    let s = ''; const by = Object.fromEntries(l.map(f => [f.id, f]));
    for (const f of l) for (const k in f.syn) {
      const q = by[k]; if (!q) continue;   // Synergien aus anderen Zweigen zeigt nur die Hervorhebung
      const [o, u] = q.reihe < f.reihe ? [q, f] : [f, q], x0 = 25 + o.spalte * 50, x1 = 25 + u.spalte * 50, y0 = yOf(o.reihe) + H, y1 = yOf(u.reihe), rand = o.spalte ? 98.6 : 1.4;
      const d = o.spalte === u.spalte && u.reihe - o.reihe > 1 ? `M${x0} ${y0 - 8}H${rand}V${y1 + 8}H${x1}` : `M${x0} ${y0}V${y1}`;   // über eine Reihe hinweg: außen herum
      s += `<path d="${d}" class="${q.rang && f.rang ? 'an' : ''}${sel === f.id || sel === k ? ' hell' : ''}"/>`;
    }
    return `<svg class="fo-l" viewBox="0 0 100 ${HOCH}" preserveAspectRatio="none" style="height:${HOCH}px" aria-hidden="true">${s}</svg>`;
  }
  function baum(zweig, lauf) {
    const l = R.list(zweig), n = R.vergeben(zweig), S0 = sel && L[sel];
    const knoten = f => {
      const nah = S0 && sel !== f.id && ((S0.syn || {})[f.id] || f.syn[sel]), zu = f.rang < f.max && f.sperre;
      return `<button class="fo-n${f.rang ? ' da' : ''}${f.rang === f.max ? ' voll' : ''}${zu ? ' zu' : ''}${!f.block ? ' geht' : ''}${nah ? ' nah' : ''}${sel === f.id ? ' on' : ''}${lauf && lauf.id === f.id ? ' lauf' : ''}" data-f="w:${f.id}" aria-pressed="${sel === f.id}" style="top:${yOf(f.reihe)}px;left:${f.spalte * 50}%">
        ${ic(BILD[f.id])}<span><b>${f.name}</b><i>${f.max > 1 ? '●'.repeat(f.rang) + '○'.repeat(f.max - f.rang) : f.rang ? '★' : '☆'}</i></span></button>`;
    };
    const tore = [2, 3, 4].map(r => { const auf = n >= F.tore[r]; return `<div class="fo-t${auf ? ' auf' : ''}" style="top:${yOf(r) - T}px"><span>${auf ? 'offen' : `ab ${F.tore[r]} Rängen im Zweig`}</span></div>`; }).join('');
    return `<div class="fo-z${tab === zweig ? ' on' : ''}"><h4>${F.zweige[zweig].name}<b>${n}</b></h4><div class="fo-b" style="height:${HOCH}px">${linien(zweig, l)}${tore}${l.map(knoten).join('')}</div></div>`;
  }
  const link = id => `<button class="linkbtn" data-f="w:${id}">${L[id].name}</button>`;
  function detail(lauf) {
    if (weg) {
      const z = (id, name) => { const n = R.vergeben(id || undefined), why = R.verlernBlock(id || undefined), k = id || 'alle';
        return `<button class="btn wide${sicher === k ? ' danger' : ''}" data-f="x:${k}" ${why ? 'disabled' : ''} title="${why}">${sicher === k ? 'Wirklich verlernen?' : name} · ${n === 1 ? '1 Rang' : `${n} Ränge`} · ${ic('taler')} ${R.gebuehr(id || undefined)}</button>`; };
      return `<h3>Verlernen</h3><p>Die Ränge werden wieder frei und du kannst sie neu vergeben. Es kostet ${F.gebuehr} Taler je Rang, ausgegebene Waren sind verloren. Was schon steht oder im Stall ist, bleibt.</p>
        ${Object.keys(F.zweige).map(id => z(id, F.zweige[id].name)).join('')}${z('', 'Alle Zweige')}<button class="btn wide" data-f="v:0">Zurück</button>`;
    }
    const f = sel && R.list().find(q => q.id === sel);
    if (!f) return `<h3>Was soll erforscht werden?</h3><p>Es gibt ${F.max} Ränge zu vergeben, der ganze Baum hätte ${GANZ}: Du musst dich entscheiden. Tipp eine Forschung an, um Wirkung, Kosten und Synergien zu sehen.</p>
      <p class="hint">Linien verbinden, was sich gegenseitig stärkt. Manche Synergie reicht in einen anderen Zweig.</p>`;
    let h = `<h3>${ic(BILD[f.id], 'lg')} ${f.name}</h3><div class="sub">${F.zweige[f.zweig].name} · ${f.max > 1 ? `Rang ${f.rang} von ${f.max}` : f.rang ? 'Meisterschaft erreicht' : 'Meisterschaft'}</div><p>${f.text}</p>`;
    h += `<div class="row"><span>Jetzt</span><b>${eff(f.id, f.wert)}</b></div>`;
    if (f.rang < f.max) h += `<div class="row"><span>${f.max > 1 ? 'Nächster Rang' : 'Erforscht'}</span><b class="fo-neu">${eff(f.id, f.danach)}</b></div>`;
    const von = Object.keys(f.syn);
    if (von.length) h += `<div class="fo-s"><b>Synergie</b> ${von.map(k => `${link(k)}: ${syn(f.id, f.syn[k])} je Rang (${R.rang(k)} von ${L[k].max})`).join(', ')}${f.wert >= f.cap && f.rang === f.max ? ' · Höchstwert erreicht' : ''}</div>`;
    if (f.staerkt.length) h += `<div class="fo-s"><b>Stärkt</b> ${f.staerkt.map(link).join(', ')}</div>`;
    if (lauf && lauf.id === f.id) return h + `<button class="btn wide" data-f="a">Abbrechen (alles zurück)</button>`;
    if (f.rang < f.max) h += `<div class="fo-k">${preis(f.kosten)}<span class="fo-c">${Almanach.fmt.sek(f.dauer)} Arbeit</span></div>
      <button class="btn gold wide" data-f="s:${f.id}" ${f.block ? 'disabled' : ''}>Erforschen</button>${f.block ? `<div class="fo-w">${f.block}</div>` : ''}`;
    return h;
  }
  function html() {
    const lauf = R.lauf(), n = R.vergeben(), nah = z => !!(sel && L[sel].zweig !== z && Object.keys(L).some(k => L[k].zweig === z && ((L[sel].syn || {})[k] || (L[k].syn || {})[sel])));
    return `<button class="close">✕</button><h2>Forschung</h2>
      <div class="fo-kopf"><span>Ränge vergeben</span><b>${n} / ${F.max}</b>${UI.bar(n / F.max * 100)}<button class="btn" data-f="v:1" ${n ? '' : 'disabled'}>Verlernen …</button></div>
      ${lauf ? `<div class="fo-lauf">${ic(BILD[lauf.id])}<span><b>${L[lauf.id].name}</b> ${lauf.ruht ? 'ruht – niemand arbeitet gerade in der Schreibstube' : `noch ${Almanach.fmt.sek(lauf.rest)} Arbeit`}</span>${UI.bar((1 - lauf.rest / lauf.all) * 100)}</div>` : ''}
      <div class="fo-tabs">${Object.keys(F.zweige).map(z => `<button class="${tab === z ? 'on' : ''}${nah(z) ? ' nah' : ''}" data-f="z:${z}">${F.zweige[z].name}</button>`).join('')}</div>
      <div class="fo-w3"><div class="fo-alle">${Object.keys(F.zweige).map(z => baum(z, lauf)).join('')}</div><div class="fo-d">${detail(lauf)}</div></div>`;
  }
  let letztes = '';
  function zeichne() {
    const h = html(); if (h === letztes) return; letztes = h;
    const box = document.getElementById('modal-box'), y = box.scrollTop; box.innerHTML = h; box.scrollTop = y;
  }
  function open(id) {
    if (!R.aktiv()) return;
    const l = R.lauf(); sel = id || (l && l.id) || ''; if (sel) tab = L[sel].zweig; weg = sicher = '';
    letztes = html(); UI.openModal('forschung', letztes); Sound.play('open');
    document.getElementById('modal-box').onclick = e => {
      if (e.target.closest('.close')) { Sound.play('click'); UI.closeModal(); return; }
      const b = e.target.closest('[data-f]'); if (!b || b.disabled) return;
      const [a, x] = b.dataset.f.split(':'); let ton = 'click';
      if (a === 'w') { sel = x; tab = L[x].zweig; weg = sicher = ''; }
      else if (a === 'z') tab = x;
      else if (a === 'v') { weg = x === '1' ? '1' : ''; sicher = ''; }
      else if (a === 's') { if (!R.start(x).ok) ton = 'error'; }
      else if (a === 'a') R.abbrechen();
      else if (a === 'x') { if (sicher !== x) sicher = x; else { sicher = ''; if (R.verlernen(x === 'alle' ? undefined : x).ok) weg = ''; else ton = 'error'; } }
      Sound.play(ton); zeichne();
      if (a === 'w' || a === 'v') { const d = document.querySelector('#modal-box .fo-d'), box = document.getElementById('modal-box'); if (d && d.getBoundingClientRect().top > box.getBoundingClientRect().bottom - 120) d.scrollIntoView({ block: 'nearest' }); }
    };
  }
  Bus.on('forschung:done', () => { if (UI.modal === 'forschung') zeichne(); });

  // -------------------------------- Infofenster --------------------------------
  const chain = (type, fn) => { const prev = UI.ext.info[type]; UI.ext.info[type] = (b, S) => (prev ? prev(b, S) || '' : '') + (fn(b, S) || ''); };
  const stand = () => {
    const l = R.lauf(), n = R.vergeben();
    return `<div class="row"><span>${ic('forschung')} Ränge vergeben</span><b>${n} / ${F.max}</b></div>`
      + (l ? `<div class="row"><span>${L[l.id].name}</span>${UI.bar((1 - l.rest / l.all) * 100)}</div>` : n < F.max ? `<div class="status">Zurzeit wird nichts erforscht.</div>` : '') + `<button class="btn wide" data-act="foOpen">Forschung ansehen</button>`;
  };
  UI.ext.act.foOpen = () => open();
  chain('schreibstube', (b, S) => R.aktiv() ? UI.seite('betrieb', stand() + `<div class="hint">Geforscht wird nur, solange jemand am Pult sitzt. Es geht immer nur eine Sache voran.</div>`) : '');
  chain('almhaus', (b, S) => R.aktiv() && R.stuben().length ? UI.seite('forschung', stand(), 'Forschung') : '');

  // --------------------------------- Almanach ---------------------------------
  UI.ext.almanach.push({ id: 'forschung', title: 'Forschung', html: () => {
    const f = Almanach.fmt;
    return `<h3>Forschung</h3><p>Im Endlosspiel macht die <b>Schreibstube</b> deine Alm Rang für Rang besser. Sie steht als eigenes Haus oder als Einbau im Almhaus, zählt nicht als Hauptgebäude und braucht jemanden am Pult. Jeder Rang kostet Taler, Waren und Arbeitszeit; geforscht wird immer nur an einer Sache.</p>`
      + f.liste([`<b>Höchstens ${F.max} Ränge.</b> Der ganze Baum hätte ${GANZ}: ein voller Zweig und ein halber, oder von allem etwas.`,
        `<b>Tore.</b> Die zweite Reihe öffnet mit ${F.tore[2]} Rängen im selben Zweig, die dritte mit ${F.tore[3]}, die Meisterschaft mit ${F.tore[4]}.`,
        '<b>Synergien.</b> Manche Forschung stärkt eine andere, auch über Zweige hinweg – aber nur, wenn diese selbst schon einen Rang hat.',
        `<b>Verlernen.</b> Je Zweig oder ganz, für ${F.gebuehr} Taler je Rang. Die Ränge werden frei, ausgegebene Waren sind verloren, Gebautes bleibt stehen.`])
      + Object.keys(F.zweige).map(z => `<h4>${F.zweige[z].name}</h4><p>${F.zweige[z].text}</p>` + f.tabelle(['Forschung', 'Ränge', 'Je Rang', 'Synergie'], Object.keys(L).filter(id => L[id].zweig === z).map(id =>
        [`${ic(BILD[id])} <b>${L[id].name}</b>`, L[id].max, eff(id, L[id].je), Object.keys(L[id].syn || {}).map(k => `${L[k].name}: ${syn(id, L[id].syn[k])}`).join(', ') || '–']))).join('');
  } });

  const css = document.createElement('style');
  css.textContent = `#modal-box.m-forschung{width:min(1340px,100%)}.fo-kopf{display:flex;align-items:center;gap:10px;margin:2px 0 8px;flex-wrap:wrap}.fo-kopf .bar{flex:1 1 0;min-width:30px}.fo-kopf .btn{min-height:34px;padding:4px 12px;font-size:13.5px}
    .fo-lauf{display:flex;align-items:center;gap:8px;background:rgba(0,0,0,.24);border-radius:4px;padding:5px 9px;margin-bottom:8px;font-size:13.5px}.fo-lauf span{flex:1;min-width:0}.fo-lauf .bar{flex:none;width:90px}
    .fo-w3{display:flex;gap:14px;align-items:flex-start}.fo-alle{flex:1;min-width:0;display:flex;gap:12px}.fo-z{flex:1 1 0;min-width:0;background:rgba(0,0,0,.18);border:1px solid rgba(187,177,139,.16);border-radius:4px;padding:6px 4px 4px}
    #modal-box .fo-z h4{display:flex;justify-content:space-between;gap:6px;margin:0 6px 2px;letter-spacing:.06em}.fo-z h4 b{color:var(--cream)}
    .fo-b{position:relative}.fo-l{position:absolute;inset:0;width:100%;pointer-events:none}.fo-l path{fill:none;stroke:#6b6650;stroke-width:2;vector-effect:non-scaling-stroke}.fo-l path.an{stroke:#d9b558}.fo-l path.hell{stroke:#8fd0a0;stroke-width:3}
    .fo-t{position:absolute;left:0;right:0;height:${T}px;display:flex;align-items:center;justify-content:center;font-size:11px;color:#c9b98a;pointer-events:none}.fo-t span{background:#1b2721;padding:1px 8px;border-radius:8px;border:1px solid rgba(187,177,139,.25)}.fo-t.auf span{display:none}
    .fo-n{position:absolute;width:calc(50% - 14px);margin:0 7px;height:${H}px;display:flex;align-items:center;gap:6px;padding:4px 6px;font:inherit;color:var(--cream);text-align:left;cursor:pointer;background:linear-gradient(#303b30,#1b2822);border:1px solid rgba(159,153,114,.45);border-radius:4px}
    .fo-n>span{min-width:0;flex:1}.fo-n b{display:block;font-size:12.5px;line-height:1.15;font-weight:600;overflow-wrap:break-word;hyphens:auto}.fo-n i{font-style:normal;font-size:11px;letter-spacing:.12em;color:#d9b558}.fo-n .ic{flex:none;width:24px;height:24px}
    .fo-n:hover{filter:brightness(1.18)}.fo-n.zu{color:#a9a895}.fo-n.zu .ic{filter:grayscale(.9) brightness(.75)}.fo-n.zu i{color:#8d8769}.fo-n.da{background:linear-gradient(#4a4a30,#2c3224)}.fo-n.geht{border-color:#d9b558}.fo-n.voll{background:linear-gradient(#6b5526,#3f3518);border-color:#e3c88a}
    .fo-n.nah{border-color:#8fd0a0;box-shadow:0 0 0 2px rgba(143,208,160,.45)}.fo-n.on{border-color:#fff3d2;box-shadow:0 0 0 2px #fff3d2}.fo-n.lauf i::after{content:' …'}
    .fo-d{flex:none;width:290px;background:rgba(0,0,0,.22);border-radius:4px;padding:10px 12px;line-height:1.4;font-size:14px}.fo-d h3{font-weight:400;font-size:21px;color:#fff3d2;display:flex;align-items:center;gap:8px}.fo-d .sub{font-size:12px;color:var(--gold)}.fo-d p{margin:6px 0}
    .fo-d .row b{text-align:right}.fo-neu{color:#a9dcb4}.fo-s{font-size:13px;margin:5px 0}.fo-s>b{color:var(--gold);font-weight:600}.fo-s .linkbtn{font-size:13px;padding:2px 0}.fo-k{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:9px}.fo-c{display:inline-flex;align-items:center;gap:3px;font-weight:600}.fo-c .ic{width:20px;height:20px}.fo-c.bad{color:#f0a088}.fo-w{font-size:13px;margin-top:6px;color:#e8cfa0}
    @media (min-width:1321px){.fo-n>span{padding-bottom:1px}.fo-n .ic{position:absolute;right:5px;bottom:3px;width:23px;height:23px}}
    .fo-tabs{display:none;gap:4px;margin-bottom:6px}.fo-tabs button{flex:1 1 0;min-width:0;font:inherit;font-size:13px;line-height:1.15;color:var(--cream);background:linear-gradient(#333d33,#232e27);border:1px solid #69664e;border-radius:4px;padding:6px 4px;min-height:42px;cursor:pointer}.fo-tabs button.on{background:linear-gradient(#e2b54a,#9a6a18);color:#2a1a06}.fo-tabs button.nah:not(.on){border-color:#8fd0a0;box-shadow:0 0 0 1px #8fd0a0}
    @media (max-width:1320px){.fo-tabs{display:flex}.fo-z{display:none}.fo-z.on{display:block}.fo-z h4{visibility:hidden;height:0;overflow:hidden}.fo-d{width:min(290px,46%);position:sticky;top:0}}
    @media (max-width:640px){.fo-w3{flex-direction:column;align-items:stretch}.fo-d{width:auto;position:static}#modal-box.m-forschung{padding:14px 10px 12px}}`;
  document.head.appendChild(css);

  return { open, get wahl() { return sel; } };
})();
