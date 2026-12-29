// Notendaten der Musik (50_audio.js): Jeder Takt muss aufgehen, jeder Akkord bekannt sein – sonst läuft die Melodie der Begleitung davon.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../src/50_audio.js', import.meta.url), 'utf8');
const { SONGS, FEST, CH, thirdBelow } = new Function('window', 'Bus', src + '\nreturn Sound;')({}, { on() {} }).stuecke;

const pruefe = (name, takt, ch, beats, mel) => {
  assert.ok(CH[ch], `${name}, Takt ${takt}: Akkord ${ch} unbekannt`);
  assert.equal(mel.reduce((s, [, d]) => s + d, 0), beats, `${name}, Takt ${takt}: Dauer`);
  for (const [m] of mel) if (m) {
    assert.ok(m >= 60 && m <= 90, `${name}, Takt ${takt}: Ton ${m} außerhalb der Lage`);
    const u = m - thirdBelow(m, ch); assert.ok(u >= 3 && u <= 5, `${name}, Takt ${takt}: zweite Stimme ${u} Halbtöne unter ${m}`);
  }
};

test('Hintergrundmusik: alle Takte gehen im 3/4-Takt auf', () => {
  assert.ok(SONGS.length >= 2);
  SONGS.forEach((s, n) => s.bars.forEach(([ch, mel], i) => pruefe(`Stück ${n}`, i + 1, ch, 3, mel)));
});

test('Festmusik: alle Takte gehen auf', () => {
  assert.deepEqual(FEST.map(p => p.name), ['Polka', 'Boarischer', 'Zwiefacher', 'Marsch', 'Walzer']);
  for (const p of FEST) p.bars.forEach(([ch, beats, mel], i) => pruefe(p.name, i + 1, ch, beats, mel));
});
