// ---------------------------------------------------------------------------
// BERGWERK (Darstellung und Bedienung): Modelle von Bergwerk und Schmiede, Rückentrage mit Erz, Symbole, Klänge, Infofenster, Almanach-Seite.
// Logik und öffentliche API: 2p_bergwerk.js (Sim.bergwerk).
// Das Bergwerk: ein Felskopf mit gezimmertem Mundloch, davor Gleis und Hunt, Erzhaufen, Stempelholz und das Glockengerüst.
// ---------------------------------------------------------------------------
(() => {
  const BW = Sim.bergwerk, C = BALANCE.bergwerk, ic = UI.ic; if (!BW) return;
  const WOOD = 0x7a5a3c, DARK = 0x5a4330, IRON = 0x3a3c40, ROST = [0x5f4032, 0x6b4836, 0x523a30], ERZ = [0x5b4a42, 0x6b4a3a, 0x4c4644];

  // --------------------------------- Modelle ---------------------------------
  const FELS = { geroell: [0x46484c, 0x505256, 0x3e4044, 0x585a5d], fels: [0x70726e, 0x7a7c77, 0x666864, 0x82837e] };
  Models.B.bergwerk = (b, hAt, o) => {
    const ref = o && o.ref, P = FELS[ref ? Sim.stein.site(ref.x, ref.z).art : 'fels'] || FELS.fels, r = mulberry32(77), G = (x, z) => Math.min(0.08, hAt(x, z)), pick = a => a[Math.floor(r() * a.length)];
    // kantiger Brocken: verbeultes Ikosaeder, tief genug im Boden, dass am Hang keine Lücke bleibt
    const brocken = (x, z, s, sy, c, y) => {
      const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, sd = Math.floor(r() * 1e4);
      for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), q = Math.sin(X * 12.9898 + Y * 78.233 + Z * 37.719 + sd) * 43758.5453, f = 0.78 + 0.4 * (q - Math.floor(q)); p.setXYZ(i, X * f, Y * f, Z * f); }
      g.computeVertexNormals(); b.add('rock', g, { x, y: (y === undefined ? G(x, z) : y) + s * sy * 0.25, z, sx: s, sy: s * sy, sz: s * (0.85 + r() * 0.3), ry: r() * 6, c: c === undefined ? pick(P) : c });
    };
    const g0 = G(0, 0.2);
    // Felskopf: hinten hoch, zu den Seiten abfallend; das Mundloch bleibt vorn frei
    for (const [x, z, s, sy] of [[0, -1.95, 1.55, 2.0], [-1.7, -1.5, 1.5, 1.45], [1.75, -1.6, 1.55, 1.3], [-1.85, -0.5, 0.92, 1.8], [1.9, -0.5, 0.92, 1.65], [-2.75, -0.8, 0.9, 0.95], [2.8, -0.9, 0.95, 0.85], [-0.8, -2.5, 1.0, 1.0], [1.0, -2.55, 0.95, 0.9], [-3.0, 0.3, 0.45, 0.7], [2.95, 0.15, 0.4, 0.7]]) brocken(x, z, s, sy);
    brocken(0.1, -0.75, 1.2, 0.75, P[1], g0 + 2.6);   // Sturz über dem Mundloch
    // Mundloch: Türstock aus Rundholz, dahinter Dunkel und zwei weitere Rahmen
    b.at(0, g0, 0.5, 0, () => {
      b.box('plain', 1.7, 2.1, 0.1, 0, -0.1, -0.35, { c: 0x070605 });
      for (const z of [0.05, -0.25]) { for (const s of [-1, 1]) b.beam('wood', [s * 1.0, -0.5, z], [s * 0.82, 2.1, z], 0.24, { c: z ? DARK : WOOD }); b.box('wood', 2.25, 0.26, 0.26, 0, 2.05, z, { c: z ? DARK : WOOD }); }
      for (const s of [-1, 1]) b.beam('wood', [s * 0.85, 1.55, 0.08], [s * 0.45, 2.08, 0.08], 0.13, { c: DARK });
      // kleines Vordach mit Schindeln
      b.add('roof', new THREE.BoxGeometry(2.8, 0.12, 1.15), { y: 2.62, z: 0.4, rx: 0.3, c: 0x5f564d });
      for (const s of [-1, 1]) b.beam('wood', [s * 1.05, 1.75, 0.1], [s * 1.15, 2.42, 0.8], 0.11, { c: DARK });
      // Schlägel und Eisen gekreuzt über dem Eingang
      b.at(0, 2.18, 0.2, 0, () => { for (const s of [-1, 1]) { b.beam('metal', [-s * 0.26, -0.18, 0], [s * 0.2, 0.2, 0], 0.045, { c: 0x9a8a5a }); b.box('metal', 0.2, 0.11, 0.07, s * 0.2, 0.14, 0, { c: 0xb0a070, rz: -s * 0.7 }); } });
      // Grubenlampe am Türstock
      b.box('metal', 0.05, 0.05, 0.26, 0.95, 1.72, 0.2, { c: IRON }); b.box('fire', 0.12, 0.17, 0.12, 0.95, 1.43, 0.3); b.cyl('metal', 0.02, 0.11, 0.09, 0.95, 1.61, 0.3, { c: IRON, seg: 6 }); b.box('metal', 0.17, 0.04, 0.17, 0.95, 1.39, 0.3, { c: IRON });
    });
    // Gleis und Hunt voll Erz
    for (let i = 0; i < 5; i++) { const z = 0.3 + i * 0.55; b.box('wood', 1.05, 0.1, 0.17, 0, G(0, z) - 0.03, z, { c: DARK }); }
    for (const s of [-1, 1]) b.beam('metal', [s * 0.34, g0 + 0.11, 0], [s * 0.34, G(0, 2.7) + 0.11, 2.7], 0.055, { c: 0x5c4a40 });
    const hz = 1.65, hg = G(0, hz) + 0.13;
    b.at(0, hg, hz, 0, () => {
      for (const s of [-1, 1]) for (const z of [-0.33, 0.33]) b.cyl('metal', 0.16, 0.16, 0.07, s * 0.36, 0.125, z, { c: IRON, rz: Math.PI / 2, seg: 10 });
      b.box('wood', 0.76, 0.5, 1.08, 0, 0.26, 0, { c: 0x6b4c30 }); for (const y of [0.32, 0.64]) b.box('metal', 0.81, 0.055, 1.13, 0, y, 0, { c: 0x4a4c50 });
      for (let i = 0; i < 13; i++) b.ball('rock', 0.12 + r() * 0.08, (r() - 0.5) * 0.5, 0.8 + r() * 0.09, (r() - 0.5) * 0.8, { detail: 0, ry: r() * 6, c: pick(r() < 0.5 ? ROST : ERZ) });
    });
    // Erzhaufen rechts, Stempelholz links, Glockengerüst dahinter
    for (let i = 0; i < 42; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.95, x = 2.3 + Math.cos(a) * d, z = 1.6 + Math.sin(a) * d * 0.85; b.ball('rock', 0.13 + r() * 0.13, x, G(x, z) + 0.08 + (1 - d) * 0.62 * r(), z, { detail: 0, ry: r() * 6, rx: r(), c: pick(r() < 0.55 ? ROST : ERZ) }); }
    b.beam('wood', [1.35, G(1.4, 2.3), 2.35], [1.75, G(1.7, 1.9) + 1.05, 1.95], 0.05, { c: 0x8a6a48 }); b.box('metal', 0.3, 0.26, 0.05, 1.34, G(1.35, 2.35) - 0.02, 2.36, { c: 0x55585d, ry: 0.7 });   // Schaufel
    const sg = G(-2.2, 1.7);
    b.at(-2.2, sg, 1.7, 0.12, () => {
      for (const z of [-0.6, 0.6]) b.box('wood', 1.35, 0.42, 0.13, 0, -0.32, z, { c: DARK });
      for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) b.cyl('wood', 0.12, 0.13, 1.8, (i - (4 - row) / 2) * 0.26, -0.68 + row * 0.225 + 0.0, 0, { rx: Math.PI / 2, seg: 7, c: r() < 0.5 ? 0x8a6a48 : 0x74573a });
    });
    const kx = -1.35, kz = 0.75, kg = G(kx, kz);
    b.box('wood', 0.12, 2.5, 0.12, kx, kg - 0.4, kz, { c: DARK }); b.box('wood', 0.62, 0.1, 0.1, kx - 0.2, kg + 1.98, kz, { c: DARK });
    b.cyl('metal', 0.07, 0.15, 0.2, kx - 0.38, kg + 1.72, kz, { c: 0xb08a3a, seg: 12 }); b.box('plain', 0.02, 0.6, 0.02, kx - 0.38, kg + 1.15, kz, { c: 0xcbbf9c });
  };

  Models.B.schmiede = b => {
    // Steinhaus links, offene Esse unter dem Schleppdach rechts
    b.at(-1.0, 0, -0.35, 0, () => {
      b.base(3.9, 4.0, 0.4);
      const r = b.house({ w: 3.7, d: 3.8, h: 2.2, y: 0.4, pitch: 1.45, ov: 0.5, wall: 'stone', wc: 0xa39c90, rc: 0x4d453e, gmat: 'wood', gc: 0x5c4129 });
      b.door(-0.7, 0.4, 1.91, 0, { w: 0.95, h: 1.8, c: 0x3f2c1c }); b.window(0.75, 1.35, 1.91, 0, { shutter: 0x4a3323 }); b.window(-1.86, 1.35, -0.2, -Math.PI / 2, { shutter: 0x4a3323 });
      b.box('metal', 0.05, 0.05, 0.6, 0.05, 3.0, 2.15, { c: IRON }); b.at(0.05, 2.62, 2.35, 0, () => { b.box('metal', 0.03, 0.24, 0.03, 0, 0.17, 0, { c: IRON }); b.box('metal', 0.42, 0.12, 0.08, 0, 0.05, 0, { c: 0x2c2e32 }); b.box('metal', 0.2, 0.15, 0.08, 0, -0.08, 0, { c: 0x2c2e32 }); });   // Schild: Amboss
      b.stones(4, 3.6, 3.4, r.roofAt, 19);
    });
    b.box('stone', 2.4, 2.9, 3.5, 2.05, -2.6, -0.2, { c: 0x8f8a80 });
    for (const z of [-1.7, 1.35]) b.box('wood', 0.18, 2.2, 0.18, 3.1, 0.1, z, { c: DARK });
    b.box('wood', 0.16, 0.18, 3.6, 3.1, 2.2, -0.2, { c: DARK }); b.add('roof', new THREE.BoxGeometry(2.75, 0.14, 3.95), { x: 2.1, y: 2.72, z: -0.2, rz: -0.26, c: 0x4d453e });
    // Esse mit Glut und Rauchfang
    b.box('stone', 1.3, 0.85, 1.15, 1.75, 0.3, -1.25, { c: 0x857f76 }); b.box('plain', 0.95, 0.06, 0.8, 1.75, 1.13, -1.2, { c: 0x15100c });
    b.box('fire', 0.55, 0.1, 0.45, 1.75, 1.15, -1.2); for (const [x, z] of [[1.6, -1.1], [1.9, -1.3], [1.78, -1.05]]) b.ball('fire', 0.11, x, 1.27, z, { detail: 0 });
    b.cyl('stone', 0.36, 0.72, 0.9, 1.75, 1.95, -1.4, { c: 0x8a847a, seg: 4, ry: Math.PI / 4 }); b.chimney(1.75, 2.6, -1.4, 1.9, { rate: 1.5 });
    // Blasebalg
    b.at(2.7, 1.05, -1.25, 0, () => { b.add('wood', new THREE.BoxGeometry(0.75, 0.06, 0.5), { rz: 0.16, y: 0.16, c: 0x7d6044 }); b.add('wood', new THREE.BoxGeometry(0.75, 0.06, 0.5), { rz: -0.1, y: -0.12, c: 0x7d6044 }); b.box('plain', 0.6, 0.2, 0.42, 0.05, -0.09, 0, { c: 0x4a2a1c }); b.box('wood', 0.1, 0.9, 0.1, 0.1, -1.0, 0, { c: DARK }); });
    // Amboss auf dem Stock, Hammer darauf, Löschtrog, Werkzeug, Glocken an der Stange
    b.cyl('wood', 0.3, 0.34, 0.55, 1.95, 0.3, 0.45, { c: 0x6b4c30, seg: 10 }); b.box('metal', 0.34, 0.12, 0.24, 1.95, 0.85, 0.45, { c: IRON }); b.box('metal', 0.2, 0.13, 0.16, 1.95, 0.97, 0.45, { c: IRON }); b.box('metal', 0.62, 0.14, 0.24, 1.95, 1.1, 0.45, { c: 0x5a5d62 });
    b.cyl('metal', 0.01, 0.1, 0.3, 1.5, 1.02, 0.45, { c: 0x5a5d62, rz: Math.PI / 2, seg: 8 }); b.box('metal', 0.1, 0.1, 0.22, 2.08, 1.24, 0.45, { c: 0x2c2e32 }); b.beam('wood', [2.08, 1.29, 0.45], [2.5, 1.33, 0.6], 0.04, { c: 0x8a6a48 });
    b.box('wood', 0.5, 0.42, 0.95, 2.72, 0.3, 0.25, { c: 0x6b4c30 }); b.box('plain', 0.4, 0.02, 0.85, 2.72, 0.68, 0.25, { c: 0x2a3a42 });
    b.beam('wood', [0.95, 1.95, 1.45], [3.1, 1.95, 1.45], 0.07, { c: DARK });
    for (let i = 0; i < 4; i++) { const s = 1 - i * 0.1, x = 1.3 + i * 0.42; b.box('plain', 0.06, 0.22, 0.03, x, 1.74, 1.45, { c: 0x4a2a1c }); b.cyl('metal', 0.075 * s, 0.13 * s, 0.22 * s, x, 1.74 - 0.22 * s, 1.45, { c: 0xb08a3a, seg: 10 }); }
    b.woodpile(2.2, 0.2, 1.95, 0, 4, 0.55);
    const r = mulberry32(9); for (let i = 0; i < 14; i++) b.ball('rock', 0.12 + r() * 0.08, 0.6 + (r() - 0.5) * 0.8, 0.1 + r() * 0.22, 2.35 + (r() - 0.5) * 0.45, { detail: 0, ry: r() * 6, c: r() < 0.6 ? ROST[i % 3] : ERZ[i % 3] });
  };

  // Rückentrage mit Erz: getragen von Knappe und Schmied
  Gfx.hooks.update.push(S => {
    for (const a of S.agents) {
      const h = Gfx.agentObj(a.id); if (!h) continue; const an = a.carry === 'erz'; if (!an && !h.erz) continue;
      if (!h.erz) { h.erz = Models.partMesh(b => { b.box('wood', 0.5, 0.26, 0.36, 0, 0, 0, { c: 0x7d6044 }); for (let i = 0; i < 7; i++) b.ball('rock', 0.09, ((i * 7) % 5 - 2) * 0.08, 0.28 + (i % 2) * 0.04, ((i * 3) % 4 - 1.5) * 0.08, { detail: 0, ry: i, c: i % 2 ? ROST[i % 3] : ERZ[i % 3] }); }); h.erz.position.set(0, 0.84, 0.4); h.body.add(h.erz); }
      h.erz.visible = an;
    }
  });
  Bus.on('bergwerk:unglueck', b => { const d = Sim.doorOf(b); for (let i = 0; i < 4; i++) Gfx.dust(d[0] + (Math.random() - 0.5) * 2, Terrain.h(d[0], d[1]) + 0.6 + i * 0.4, d[1], 10, 2.5); Sound.playAt('stollen', b.x, b.z, 220); });
  Bus.on('bergwerk:vortrieb', b => Sound.playAt('pickel', b.x, b.z, 90));

  // ---------------------------------- Klänge ----------------------------------
  Sound.FX.amboss = (k = 1) => {
    const { tone, noise, now } = Sound.kit, t = now();
    for (const [d, f] of [[0, 1], [0.34, 1.02], [0.52, 0.99]]) { tone('triangle', 1980 * f, t + d, 0.001, 0.32, 0.13 * k); tone('sine', 3370 * f, t + d, 0.001, 0.18, 0.06 * k); noise(t + d, 0.025, 'highpass', 3600, 0.7, 0.16 * k); }
  };
  Sound.FX.stollen = (k = 1) => {
    const { noise, now } = Sound.kit, t = now();
    noise(t, 1.5, 'lowpass', 420, 0.7, 0.55 * k, undefined, { to: 90 }); for (let i = 0; i < 5; i++) noise(t + 0.15 + i * 0.19 + Math.random() * 0.08, 0.14, 'bandpass', 500 + Math.random() * 500, 0.9, 0.2 * k, undefined, { to: 200 });
  };

  // --------------------------------- Symbole ---------------------------------
  const pfad = (g, f, pts, s) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.lineWidth = 2; g.stroke(); } };
  Icons.D.bergwerk = g => {
    pfad(g, '#7c7f80', [[2, 58], [10, 28], [24, 8], [40, 6], [54, 24], [62, 58]], '#2c2e30'); pfad(g, '#979a9a', [[10, 28], [24, 8], [30, 20], [18, 34]]);
    pfad(g, '#0c0a08', [[18, 58], [20, 32], [44, 32], [46, 58]]); g.strokeStyle = '#9a6c40'; g.lineWidth = 6; g.lineCap = 'butt'; g.beginPath(); g.moveTo(18, 59); g.lineTo(20, 31); g.moveTo(46, 59); g.lineTo(44, 31); g.moveTo(13, 30); g.lineTo(51, 30); g.stroke();
    g.fillStyle = '#6b4c30'; g.fillRect(24, 44, 16, 9); g.fillStyle = '#a86440'; g.beginPath(); g.arc(28, 43, 4, 0, 7); g.arc(35, 42, 5, 0, 7); g.fill(); g.fillStyle = '#222'; for (const x of [28, 36]) { g.beginPath(); g.arc(x, 55, 3, 0, 7); g.fill(); }
  };
  Icons.D.schmiede = g => {
    pfad(g, '#5d6167', [[4, 20], [18, 20], [18, 16], [58, 16], [58, 26], [44, 32], [40, 42], [48, 50], [16, 50], [24, 42], [22, 32], [8, 28]], '#1c1e21'); pfad(g, '#8a8f96', [[18, 16], [58, 16], [58, 20], [18, 20]]);
    pfad(g, '#7a5030', [[14, 50], [50, 50], [53, 61], [11, 61]], '#2e1c0e'); g.strokeStyle = '#a9784a'; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 11); g.lineTo(58, 3); g.stroke(); pfad(g, '#3b3d42', [[24, 4], [34, 2], [37, 13], [27, 15]], '#131416');
  };
  const brocken = (hell, mitte, dunkel, glanz) => g => {
    pfad(g, mitte, [[6, 46], [12, 24], [28, 12], [46, 16], [58, 34], [54, 52], [30, 58], [12, 55]], '#1d1712'); pfad(g, hell, [[12, 24], [28, 12], [34, 26], [20, 36]]); pfad(g, dunkel, [[34, 26], [58, 34], [54, 52], [30, 58]]);
    g.fillStyle = glanz; for (const [x, y, r] of [[24, 28, 3], [40, 38, 4], [18, 45, 2.5], [45, 25, 2.5], [33, 49, 3]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  };
  Icons.D.erz = brocken('#87746a', '#6b5a52', '#50433e', '#c0693a');
  const barren = (hell, mitte, dunkel) => g => {
    const b = (x, y) => { pfad(g, mitte, [[x, y + 16], [x + 6, y], [x + 24, y], [x + 30, y + 16]], '#2a2210'); pfad(g, hell, [[x + 6, y], [x + 24, y], [x + 21, y + 5], [x + 9, y + 5]]); pfad(g, dunkel, [[x + 24, y], [x + 30, y + 16], [x + 24, y + 16], [x + 21, y + 5]]); };
    b(2, 38); b(32, 38); b(17, 18);
  };
  Icons.D.silber = barren('#ffffff', '#c3cbd3', '#8c96a1'); Icons.D.gold = barren('#fff0a8', '#e2b23a', '#a97a1c');
  Icons.D.glocke = g => {
    g.strokeStyle = '#6a3a22'; g.lineWidth = 6; g.beginPath(); g.arc(32, 16, 10, Math.PI, 0); g.stroke();
    g.beginPath(); g.moveTo(20, 18); g.lineTo(44, 18); g.quadraticCurveTo(48, 36, 55, 48); g.lineTo(9, 48); g.quadraticCurveTo(16, 36, 20, 18); g.closePath(); g.fillStyle = '#c9983c'; g.fill(); g.strokeStyle = '#4a3208'; g.lineWidth = 2; g.stroke();
    pfad(g, '#ecc877', [[24, 21], [29, 21], [24, 45], [16, 45]]); g.fillStyle = '#8a6420'; g.fillRect(9, 45, 46, 5); g.fillStyle = '#3a3a3c'; g.beginPath(); g.arc(32, 54, 5, 0, 7); g.fill();
  };
  Icons.D.fo_stempel = g => { g.fillStyle = '#17120d'; g.fillRect(14, 16, 36, 44); g.strokeStyle = '#2e1c0e'; g.lineWidth = 2; for (const [x, y, w, h] of [[8, 14, 10, 46], [46, 14, 10, 46], [3, 5, 58, 11]]) { g.fillStyle = '#94683f'; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); } g.strokeStyle = '#7a5030'; g.lineWidth = 5; g.beginPath(); g.moveTo(18, 32); g.lineTo(28, 17); g.moveTo(46, 32); g.lineTo(36, 17); g.stroke(); };
  Icons.D.fo_lampe = g => {
    g.strokeStyle = '#8a8f96'; g.lineWidth = 3; g.beginPath(); g.arc(32, 12, 8, 0, 7); g.stroke(); pfad(g, '#5d6167', [[22, 26], [26, 18], [38, 18], [42, 26]], '#1c1e21'); g.fillStyle = 'rgba(255,214,120,.55)'; g.fillRect(20, 26, 24, 24); pfad(g, '#f08a2a', [[27, 48], [28, 38], [32, 30], [36, 38], [37, 48]]); pfad(g, '#ffe27a', [[29, 48], [32, 38], [35, 48]]);
    g.strokeStyle = '#3b3d42'; g.lineWidth = 2; for (const x of [20, 28, 36, 44]) { g.beginPath(); g.moveTo(x, 26); g.lineTo(x, 50); g.stroke(); } g.fillStyle = '#5d6167'; g.fillRect(17, 50, 30, 9); g.strokeRect(17, 50, 30, 9);
  };

  // -------------------------------- Infofenster --------------------------------
  const chain = (type, fn) => { const prev = UI.ext.info[type]; UI.ext.info[type] = (b, S) => (prev ? prev(b, S) || '' : '') + (fn(b, S) || ''); };
  const preis = c => Object.keys(c).map(k => `${ic(k)} ${c[k]}`).join(' '), UNGLUECK = { einsturz: 'Stollen eingestürzt', wasser: 'Wassereinbruch', wetter: 'Schlagende Wetter' };
  chain('bergwerk', (b, S) => {
    const i = BW.info(b); let h = '';
    if (i.un) h += `<div class="status bad">${UNGLUECK[i.un.art]}${i.un.opfer ? ` – ${(Sim.getA(i.un.opfer) || { name: '' }).name} ist eingeschlossen` : ''}</div><div class="row"><span>Bergung</span>${UI.bar((1 - i.un.rest / i.un.all) * 100)}</div>`;
    h += `<div class="row"><span>Ader (Strecke ${i.tiefe + 1})</span>${UI.bar(Math.min(100, i.ader / i.voll * 100), i.ader < i.voll * 0.2 ? 'low' : '')}</div>`;
    if (i.vor > 0) h += `<div class="row"><span>Vortrieb</span>${UI.bar((1 - i.vor / C.strecke.zeit) * 100)}</div>`;
    else if (i.taub) h += `<div class="status bad">Die Ader ist erschöpft: Es kommt kaum noch Erz.</div>`;
    if (i.ohneHolz && !i.un) h += `<div class="status bad">Zu wenig Grubenholz: Die letzten ${C.reserve} Bretter bleiben unangetastet.</div>`;
    h += `<div class="row"><span>Im Vorrat</span><b>${['erz', 'silber', 'gold'].filter(k => k === 'erz' || S.res[k] > 0).map(k => `${ic(k)} ${Math.floor(S.res[k] || 0)}`).join(' ')}</b></div>`;
    h += `<button class="btn ${i.block ? '' : 'gold '}wide" data-act="bwVor" ${i.block ? 'disabled' : ''}>Weiter vortreiben (${preis(i.kosten)})</button>${i.block && !i.un && !(i.vor > 0) ? `<div class="anote bad">${i.block}</div>` : ''}`;
    return h + `<div class="hint">Rund ${i.proTag} Stück je Knappe und Tag. ${i.silber || i.gold ? `Davon etwa ${i.silber} % Silber und ${i.gold} % Gold.` : 'Silber und Gold findet erst, wer im Zweig Bergbau forscht.'} Jede Strecke macht den Berg unruhiger.</div>`;
  });
  UI.ext.act.bwVor = sel => { const r = BW.vortrieb(sel.ref.id); Sound.play(r.ok ? 'place' : 'error'); if (!r.ok) UI.toast(r.why); };
  chain('schmiede', (b, S) => {
    const w = b.ware || BW.vorgabe(), K = C.schmiede;
    return `<div class="row sm"><span>Geschmiedet wird</span><div class="seg"><button class="${w === 'eisen' ? 'on' : ''}" data-act="bwEisen">Eisenzeug</button><button class="${w === 'glocke' ? 'on' : ''}" data-act="bwGlocke">Kuhglocken</button></div></div>
      <div class="row"><span>Im Vorrat</span><b>${['erz', 'eisen', 'glocke'].map(k => `${ic(k)} ${Math.floor(S.res[k] || 0)}`).join(' ')}</b></div>
      ${(S.res.erz || 0) < K.erz ? `<div class="status bad">Es fehlt Eisenerz aus dem Bergwerk.</div>` : ''}
      <div class="hint">${K.erz} Eisenerz und ${K.bretter} Brett ergeben ein Stück. Eisenzeug sichert Steige und Gipfelkreuz, Kuhglocken kauft der Händler – viele auf einmal drücken den Preis.</div>`;
  });
  for (const [act, k] of [['bwEisen', 'eisen'], ['bwGlocke', 'glocke']]) UI.ext.act[act] = sel => { BW.ware(sel.ref.id, k); Sound.play('click'); };

  // ---------------------------------- Almanach ---------------------------------
  UI.ext.almanach.push({ id: 'bergwerk', title: 'Bergwerk', html: () => {
    const f = Almanach.fmt, P = BALANCE.prices, U = C.unglueck;
    return `<h3>Bergwerk und Schmiede</h3><p>Im Endlosspiel holen Knappen ${ic('erz')} <b>Eisenerz</b> aus dem Berg. Dafür braucht es zuerst die Forschung <b>Schürfkunst</b> (Schreibstube, Zweig Bergbau) und einen Platz nahe an Felsblöcken oder Geröll. Bergwerk und Schmiede zählen nicht als Hauptgebäude.</p>`
      + f.liste([`<b>Grubenholz.</b> Jede Last von ${C.last} Stück kostet ein Brett. Die letzten ${C.reserve} Bretter rühren die Knappen nicht an.`,
        `<b>Die Ader.</b> Eine Strecke gibt ${C.ader} Stück her, dann kommt kaum noch etwas. Treib den Stollen weiter vor – jede Strecke kostet mehr und ist gefährlicher.`,
        `<b>Schmiede.</b> Aus ${C.schmiede.erz} Eisenerz und ${C.schmiede.bretter} Brett wird ${ic('eisen')} Eisenzeug oder eine ${ic('glocke')} Kuhglocke (rund ${P.glocke} Taler).`,
        `<b>Silber und Gold.</b> Mit Silbergang und Goldader kommen ${ic('silber')} Silber (rund ${P.silber} Taler) und ${ic('gold')} Gold (rund ${P.gold} Taler) ans Licht. Jedes ${C.regal}. Stück gehört der Obrigkeit, und wer viel auf einmal verkauft, bekommt weniger.`,
        '<b>Diebe</b> greifen zuerst nach dem Wertvollsten. Verkauf Edelmetall bald oder bring es im Vorratsspeicher in Sicherheit.',
        `<b>Unglück.</b> Stollen können einstürzen, voll Wasser laufen oder schlagende Wetter führen. Bis zu ${U.helfer} Leute eilen von selbst herbei und graben den Eingeschlossenen aus. Er überlebt, ist aber verletzt. Wetterführung macht Unglücke seltener.`]);
  } });
})();
