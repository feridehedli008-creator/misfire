/* Hodgkin-Huxley (1952) squid giant axon, 6.3 C, modern voltage convention (rest near -65 mV).
   Units: mV, ms, uA/cm2, mS/cm2, uF/cm2. Integrated with 4th-order Runge-Kutta. */
(function (root) {
  const P = { C: 1, gNa: 120, gK: 36, gL: 0.3, ENa: 50, EK: -77, EL: -54.387 };
  const ratio = (x, y) => (Math.abs(x / y) < 1e-6 ? y * (1 - x / y / 2) : x / (Math.exp(x / y) - 1));
  const rates = {
    am: v => 0.1 * ratio(-(v + 40), 10), bm: v => 4 * Math.exp(-(v + 65) / 18),
    ah: v => 0.07 * Math.exp(-(v + 65) / 20), bh: v => 1 / (1 + Math.exp(-(v + 35) / 10)),
    an: v => 0.01 * ratio(-(v + 55), 10), bn: v => 0.125 * Math.exp(-(v + 65) / 80)
  };
  const inf = (a, b, v) => rates[a](v) / (rates[a](v) + rates[b](v));

  /* pulses: [{start, dur, amp}], block: {na, k} as fractions 0..1 of channels blocked */
  function simulate({ pulses = [], duration = 50, block = {}, dt = 0.01, every = 5 } = {}) {
    const gNa = P.gNa * (1 - (block.na || 0)), gK = P.gK * (1 - (block.k || 0));
    const stim = t => pulses.reduce((s, p) => s + (t >= p.start && t < p.start + p.dur ? p.amp : 0), 0);
    const deriv = ([v, m, h, n], I) => [
      (I - gNa * m ** 3 * h * (v - P.ENa) - gK * n ** 4 * (v - P.EK) - P.gL * (v - P.EL)) / P.C,
      rates.am(v) * (1 - m) - rates.bm(v) * m,
      rates.ah(v) * (1 - h) - rates.bh(v) * h,
      rates.an(v) * (1 - n) - rates.bn(v) * n
    ];
    const step = (s, I) => {
      const add = (k, f) => s.map((x, i) => x + k[i] * f);
      const a = deriv(s, I), b = deriv(add(a, dt / 2), I), c = deriv(add(b, dt / 2), I), d = deriv(add(c, dt), I);
      return s.map((x, i) => x + dt / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
    };
    let s = [-65, inf('am', 'bm', -65), inf('ah', 'bh', -65), inf('an', 'bn', -65)];
    // Settle first, so blocked channels start from their own resting state.
    for (let i = 0; i < 100 / dt; i++) s = step(s, 0);
    const out = { t: [], v: [], m: [], h: [], n: [], i: [] };
    const N = Math.round(duration / dt);
    for (let k = 0; k <= N; k++) {
      const t = k * dt;
      if (k % every === 0) {
        out.t.push(t); out.v.push(s[0]); out.m.push(s[1]); out.h.push(s[2]); out.n.push(s[3]); out.i.push(stim(t));
      }
      s = step(s, stim(t + dt / 2));
    }
    return out;
  }

  /* A spike is an upward crossing of 0 mV; its peak is the maximum before V falls back below 0. */
  function spikes(r) {
    const list = [];
    for (let k = 1; k < r.v.length; k++) {
      if (r.v[k - 1] < 0 && r.v[k] >= 0) {
        let j = k, best = k;
        while (j < r.v.length && r.v[j] >= 0) { if (r.v[j] > r.v[best]) best = j; j++; }
        list.push({ t: r.t[best], peak: r.v[best], width: (j - k) * (r.t[1] - r.t[0]) });
      }
    }
    return list;
  }
  root.HH = { P, simulate, spikes };
  if (typeof module !== 'undefined') module.exports = root.HH;
})(typeof window !== 'undefined' ? window : globalThis);
