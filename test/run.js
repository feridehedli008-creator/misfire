// Run with: node test/run.js
const assert = require('assert');
const { simulate, spikes } = require('../model.js');
const C = require('../challenges.js');
const run = (q, i = 0) => simulate({ ...q.runs[i], duration: q.duration });
const at = (r, key, t) => r[key][Math.round(t / (r.t[1] - r.t[0]))];
const by = id => C.find(c => c.id === id);
const checks = {
  'rest is stable near -65 mV': () => simulate({ duration: 100 }).v.forEach(v => assert(Math.abs(v + 65) < 0.1)),
  'halving the time step barely moves the spike': () => {
    const a = spikes(simulate({ pulses: [{ start: 5, dur: 1, amp: 15 }] }))[0];
    const b = spikes(simulate({ pulses: [{ start: 5, dur: 1, amp: 15 }], dt: 0.005, every: 10 }))[0];
    assert(Math.abs(a.peak - b.peak) < 0.1 && Math.abs(a.t - b.t) < 0.06);
  },
  'each question has exactly one correct option': () => C.forEach(c => [c, c.transfer].forEach(q => assert.equal(q.options.filter(o => o.ok).length, 1))),
  'doubling the pulse: height within 2 mV, width within 10%, earlier': () => {
    const [a] = spikes(run(by('allornone'), 0)), [b] = spikes(run(by('allornone'), 1));
    assert(Math.abs(b.peak - a.peak) < 2 && Math.abs(b.width / a.width - 1) < 0.1 && b.t < a.t);
  },
  'steady 20 fires more often than steady 7, later spikes smaller': () => {
    const q = by('allornone').transfer, a = spikes(run(q, 0)), b = spikes(run(q, 1));
    assert(b.length > a.length && b[2].peak < a[2].peak);
  },
  'weak pulses 10 ms apart: no spike, each bump about 4 mV': () => {
    const r = run(by('summation')); assert.equal(spikes(r).length, 0);
    const bump = Math.max(...r.v) + 65; assert(bump > 3.5 && bump < 5);
  },
  'weak pulses 1.5 ms apart: full spike': () => { const s = spikes(run(by('summation').transfer)); assert(s.length === 1 && s[0].peak > 35); },
  'refractory: one spike at 6 ms, with h low and n high': () => {
    const r = run(by('refractory')); assert.equal(spikes(r).length, 1);
    assert(at(r, 'h', 11) < 0.6 * r.h[0] && at(r, 'n', 11) > 1.3 * r.n[0]);
  },
  'refractory: two spikes at 20 ms': () => assert.equal(spikes(run(by('refractory').transfer)).length, 2),
  'sodium block: bump, no spike': () => {
    assert.equal(spikes(run(by('sodium'), 0)).length, 1);
    assert(Math.max(...run(by('sodium'), 1).v) < -50);
  },
  'sodium block, 60: bigger bump, never above 0': () => {
    const r = run(by('sodium').transfer), m = Math.max(...r.v); assert(m > -50 && m < 0, 'max ' + m);
  },
  'rebound: one spike after release, h up and n down during inhibition': () => {
    const r = run(by('rebound')), s = spikes(r); assert(s.length === 1 && s[0].t > 25);
    assert(at(r, 'h', 24) > r.h[0] && at(r, 'n', 24) < r.n[0]);
  },
  'slow release: no spike': () => assert.equal(spikes(run(by('rebound').transfer)).length, 0),
  'steady 20 repeats, steady 100 fires once': () => {
    assert(spikes(run(by('block'), 0)).length > 5); assert.equal(spikes(run(by('block'), 1)).length, 1);
  },
  'turning 100 down to 20 restarts firing': () => {
    const s = spikes(run(by('block').transfer)); assert(s.filter(x => x.t > 80).length >= 3, JSON.stringify(s));
    assert.equal(s.filter(x => x.t <= 80).length, 1);
  }
};
let bad = 0;
for (const [name, f] of Object.entries(checks)) {
  try { f(); console.log('ok    ' + name); } catch (e) { bad++; console.log('FAIL  ' + name + '  ' + e.message.slice(0, 300)); }
}
console.log(bad ? bad + ' failed' : 'all ' + Object.keys(checks).length + ' passed');
process.exit(bad ? 1 : 0);
