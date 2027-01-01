import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initial as p,
  valid,
  range,
  division,
  changeUnit,
  convert,
  parseNumber,
  value,
  loadProject,
  addZone,
  units,
} from '../src/model.ts';
import { degrees, face } from '../src/dial.ts';

test('80 intervals and reading', () => {
  assert.equal(division(p), 0.02);
  assert.equal(value(p), 1.1);
  assert.deepEqual([0, 0.5, 1].map(degrees), [-135, 0, 135]);
});
test('scale units preserve physical reading and both colour bands', () => {
  const q = changeUnit({ ...p, secondary: 'bar' }, 'bar');
  assert.equal(q.secondary, 'MPa');
  assert.equal(value(q), 11);
  assert.equal(q.max, 16);
  assert.equal(q.zones[1].from, 12);
  for (const u of units) assert.deepEqual(changeUnit(changeUnit(p, u), 'MPa'), p);
  assert.equal(convert(1, 'MPa', 'Pa'), 1000000);
});
test('negative and compound ranges', () => {
  const q = range(p, -1, 1);
  assert.ok(valid(q));
  assert.equal(q.zones[0].from, -0.5);
  assert.equal(value(q), 0.375);
  assert.equal(parseNumber('-0,1'), -0.1);
  assert.equal(parseNumber('0.12'), 0.12);
  for (const v of ['', '1e9', '1,2.1', '-', '25bar']) assert.ok(Number.isNaN(parseNumber(v)));
});
test('invalid range and overlapping arcs are rejected', () => {
  assert.ok(!valid(range(p, 1, 1)));
  assert.ok(!valid(range(p, 2, 1)));
  assert.ok(valid(addZone(p)));
  assert.ok(!valid({ ...p, zones: [...p.zones, { from: 0.5, to: 0.6, color: '#123456' }] }));
  assert.ok(!valid({ ...p, zones: [{ from: -1, to: 0.6, color: '#123456' }] }));
});
test('round trip and invalid imports', () => {
  assert.deepEqual(loadProject(JSON.stringify(p)), p);
  for (const changes of [
    { version: 2 },
    { unit: 'x' },
    { hand: 'url(foo)' },
    { logo: 'https://example.invalid' },
    { zones: [null] },
    { position: -1 },
    { major: 1000000 },
    { minor: 0 },
    { name: 2 },
  ]) {
    assert.throws(() => loadProject(JSON.stringify({ ...p, ...changes })));
  }
});
test('SVG escapes text and separates dial from simulated needle', () => {
  const q = { ...p, brand: '<script> & "x"', secondary: 'bar' };
  const svg = face(q, 'ru');
  assert.ok(svg.includes('&lt;script&gt; &amp; &quot;x&quot;'));
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes('бар'));
  assert.ok(!svg.includes('rotate('));
  assert.ok(face(q, 'en', true).includes('rotate('));
});
