(function () {
  const app = document.getElementById('app'), C = CHALLENGES, KEY = 'misfire-v1';
  const COLORS = ['#1f5fa8', '#c8321f'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let state = {};
  try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* storage unavailable: progress lasts for this visit */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* same */ } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- chart recorder ---------- */
  function chart(runs, duration, { gates = true, animate = false, blank = false } = {}) {
    const W = 660, L = 46, R = 8, top = 10, vh = 230, sy = top + vh + 34, sh = 46, gy = sy + sh + 34, gh = 90;
    const H = (gates ? gy + gh : sy + sh) + 30, w = W - L - R;
    const X = t => L + t / duration * w, lo = -110, hi = 60, Y = v => top + (hi - v) / (hi - lo) * vh;
    const res = blank ? [] : runs.map(r => HH.simulate({ ...r, duration }));
    const amps = runs.flatMap(r => r.pulses.map(p => p.amp)), aHi = Math.max(1, ...amps), aLo = Math.min(0, ...amps);
    const SY = a => sy + (aHi - a) / (aHi - aLo) * sh, G = g => gy + (1 - g) * gh;
    const path = (r, key, f) => r[key].map((v, i) => (i ? 'L' : 'M') + X(r.t[i]).toFixed(1) + ' ' + f(v).toFixed(1)).join('');
    const tick = duration <= 50 ? 10 : duration <= 100 ? 20 : 30;
    let s = '';
    const bottom = gates ? gy + gh : sy + sh;
    for (let t = 0; t <= duration; t += tick) {
      s += `<line x1="${X(t)}" x2="${X(t)}" y1="${top}" y2="${bottom}" stroke="#dce8f1"/>` +
        `<text x="${X(t)}" y="${bottom + 18}" text-anchor="${t + tick > duration ? 'end' : 'middle'}">${t}${t + tick > duration ? ' ms' : ''}</text>`;
    }
    [40, 0, -40, -65, -100].forEach(v => {
      s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#dce8f1" ${v === -65 ? 'style="stroke:#8fa5b8" stroke-dasharray="4 4"' : ''}/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
    });
    s += `<text x="${L + 4}" y="${Y(-65) + 15}">rest</text>`;
    s += `<text class="h" x="${L + 4}" y="${top + 12}">Membrane voltage (mV)</text><text class="h" x="${L + 4}" y="${sy - 8}">Current you inject (µA/cm²)</text>`;
    [...new Set([aHi, 0, aLo])].forEach(a => { if ((a !== 1 || amps.includes(1))) s += `<text x="${L - 6}" y="${SY(a) + 4}" text-anchor="end">${a}</text>`; });
    let live = '';
    runs.forEach((r, i) => {
      const I = t => r.pulses.reduce((q, p) => q + (t >= p.start && t < p.start + p.dur ? p.amp : 0), 0);
      const edges = [...new Set([0, duration, ...r.pulses.flatMap(p => [p.start, p.start + p.dur])])].filter(t => t <= duration).sort((a, b) => a - b);
      let d = `M${X(0)} ${SY(0)}`, prev = 0;
      edges.forEach(t => { const now = t < duration ? I(t + 1e-6) : prev; d += `L${X(t)} ${SY(prev)}L${X(t)} ${SY(now)}`; prev = now; });
      s += `<path d="${d}" fill="none" stroke="${COLORS[i]}" stroke-width="2" ${runs.length > 1 && i ? 'stroke-dasharray="5 3"' : ''}/>`;
    });
    res.forEach((r, i) => { live += `<path d="${path(r, 'v', Y)}" fill="none" stroke="${COLORS[i]}" stroke-width="2.4" stroke-linejoin="round"/>`; });
    if (gates) {
      s += `<text class="h" x="${L + 4}" y="${gy - 8}">Channel gates${runs.length > 1 ? ' for “' + esc(runs[runs.length - 1].label) + '”' : ''}</text>`;
      [0, 1].forEach(g => { s += `<line x1="${L}" x2="${W - R}" y1="${G(g)}" y2="${G(g)}" stroke="#dce8f1"/><text x="${L - 6}" y="${G(g) + 4}" text-anchor="end">${g}</text>`; });
      const last = res[res.length - 1];
      if (last) [['m', '#c98a00', ''], ['h', '#19704f', ''], ['n', '#7a3f9d', '6 3']].forEach(([k, c, dash]) => {
        live += `<path d="${path(last, k, G)}" fill="none" stroke="${c}" stroke-width="1.8" stroke-dasharray="${dash}"/>`;
      });
    }
    const id = 'c' + Math.random().toString(36).slice(2), move = animate && !calm;
    const label = blank ? 'Empty recording, waiting for your prediction' : 'Recording. ' + res.map((r, i) => {
      const n = HH.spikes(r).length; return `${runs[i].label}: ${n} spike${n === 1 ? '' : 's'}, highest voltage ${Math.max(...r.v).toFixed(0)} mV`;
    }).join('. ');
    return `<div class="chart">
      <div class="key">${runs.map((r, i) => `<span><i style="border-color:${COLORS[i]}"></i>${esc(r.label)}</span>`).join('')}</div>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><style>text{font:13px "Avenir Next","Segoe UI",sans-serif;fill:#4d6178}.h{font-weight:600;fill:#14263d}</style>
      <clipPath id="${id}"><rect x="${L}" y="0" height="${H}" width="${w}">${move ? `<animate attributeName="width" from="0" to="${w}" dur="1.8s" begin="indefinite" fill="freeze"/>` : ''}</rect></clipPath>
      ${s}<g clip-path="url(#${id})">${live}</g>
      ${blank ? `<text x="${L + w / 2}" y="${Y(0) + 5}" text-anchor="middle" style="font-size:16px">Make your prediction to see the recording</text>` : ''}</svg>
      ${gates ? `<div class="key" style="margin:8px 0 0"><span><i style="border-color:#c98a00"></i>m: sodium gate opens</span><span><i style="border-color:#19704f"></i>h: sodium channel is available</span><span><i style="border-color:#7a3f9d;border-top-style:dashed"></i>n: potassium gate opens</span></div>` : ''}
    </div>`;
  }
  const play = el => el.querySelectorAll('animate').forEach(a => a.beginElement && a.beginElement());

  /* ---------- diagnosis ---------- */
  function diagnose(c) {
    const a = state[c.id]; if (!a || a.pick == null) return null;
    const o = c.options[a.pick], t = a.pick2 == null ? null : !!c.transfer.options[a.pick2].ok;
    if (o.ok && a.sure && t !== false) return { k: 'known', tag: t ? 'Solid' : 'Right so far', note: t ? 'Right, sure, and it held up in a new situation.' : 'Right and sure. Try the follow-up to confirm it.' };
    if (o.ok) return { k: 'shaky', tag: 'Shaky', note: t === false ? 'Right at first, but the idea didn’t carry over to the follow-up.' : t ? 'Right both times, though you weren’t sure at first.' : 'Right, but you weren’t sure. Try the follow-up.' };
    if (t) return { k: 'fixed', tag: 'Revised', note: `You started from “${o.belief}”, then got the follow-up right.` };
    if (a.sure) return { k: 'belief', tag: 'Likely misconception', note: `You were sure, and your answer fits the idea “${o.belief}”.` };
    return { k: 'gap', tag: 'Gap', note: `You weren’t sure. Your answer fits the idea “${o.belief}”.` };
  }

  /* ---------- views ---------- */
  const setView = html => { app.innerHTML = html; play(app); };
  const options = (q, name, picked, shown) => q.options.map((o, i) => {
    const cls = shown ? (o.ok ? ' right' : i === picked ? ' wrong' : '') : '';
    const note = shown ? (o.ok ? '<small>What the model does</small>' : i === picked ? '<small>Your prediction</small>' : '') : '';
    return `<label class="opt${cls}"><input type="radio" name="${name}" value="${i}" required ${i === picked ? 'checked' : ''} ${shown ? 'disabled' : ''}><span>${note}${esc(o.text)}</span></label>`;
  }).join('');

  function start() {
    setView(`<div class="split"><div><h1>Predict the spike. Then watch the neuron decide.</h1>
      <p>Six short questions about how a nerve cell fires. You commit to a prediction, say how sure you are, and a simulation of a real axon shows what happens.</p>
      <p>Misfire isn’t scoring you. It looks for ideas that feel right and aren’t, because those are the ones ordinary quizzes miss.</p>
      <div class="row"><a class="go" href="#q1">Start with question 1</a><a class="quiet" href="#lab">Open the free lab</a></div>
      <p class="soft" style="margin-top:20px">About 10 minutes. It helps to know that neurons have sodium and potassium channels.</p></div>
      ${chart([{ label: 'Steady current of 10', pulses: [{ start: 10, dur: 80, amp: 10 }] }], 90, { gates: false, animate: true })}</div>`);
  }

  function question(n, fresh) {
    const c = C[n], a = state[c.id] || {}, shown = a.pick != null, shown2 = a.pick2 != null, d = diagnose(c), t = c.transfer;
    const steps = `<ol class="steps">${C.map((x, i) => `<li><a href="#q${i + 1}" class="${state[x.id] && state[x.id].pick2 != null ? 'done' : ''}" ${i === n ? 'aria-current="step"' : ''} aria-label="Question ${i + 1}: ${esc(x.concept)}">${i + 1}</a></li>`).join('')}</ol>`;
    let left = `<h2>${esc(c.concept)}</h2><p>${esc(c.setup)}</p><form id="f1"><fieldset><legend>${esc(c.ask)}</legend>${options(c, 'pick', a.pick, shown)}</fieldset>`;
    if (!shown) left += `<fieldset><legend>How sure are you?</legend><div class="sure"><label class="opt"><input type="radio" name="sure" value="1" required><span>I’m sure</span></label><label class="opt"><input type="radio" name="sure" value="0"><span>I’m not sure</span></label></div></fieldset><button class="go">Run the experiment</button>`;
    left += '</form>';
    if (shown) {
      const o = c.options[a.pick];
      left += `<div class="verdict"><h3>${o.ok ? (a.sure ? 'Your prediction held.' : 'Right, even though you weren’t sure.') : 'The neuron disagreed.'}</h3>
        ${o.ok ? '' : `<p>Your answer fits a common idea: <strong>“${esc(o.belief)}”</strong>.</p>`}<p>${esc(c.why)}</p><p class="soft">On the recording: ${esc(c.look)}</p></div>
        <div class="verdict"><h3>Does the idea carry over?</h3><form id="f2"><fieldset><legend>${esc(t.ask)}</legend>${options(t, 'pick2', a.pick2, shown2)}</fieldset>${shown2 ? '' : '<button class="go">Run the follow-up</button>'}</form>
        ${shown2 ? `<p>${esc(t.why)}</p><p><span class="tag t-${d.k}">${d.tag}.</span> ${esc(d.note)}</p>` : ''}
        ${shown2 ? `<div class="row">${n + 1 < C.length ? `<a class="go" href="#q${n + 2}">Next question</a>` : '<a class="go" href="#map">See your map</a>'}<button class="quiet" id="redo">Try this one again</button></div>` : ''}</div>`;
    }
    const q = shown2 ? t : c;
    setView(steps + `<div class="split"><div>${left}</div><div>${chart(q.runs, q.duration, { blank: !shown, animate: fresh })}</div></div>`);
    const f1 = document.getElementById('f1'), f2 = document.getElementById('f2'), redo = document.getElementById('redo');
    const reveal = () => {
      question(n, true);
      const h = app.querySelectorAll('.verdict'), el = h[h.length - 1 - (state[c.id].pick2 == null ? 1 : 0)];
      const narrow = matchMedia('(max-width:820px)').matches;
      const target = narrow ? app.querySelector('.chart') : el;
      el.tabIndex = -1; el.focus({ preventScroll: true }); target.scrollIntoView({ block: narrow ? 'start' : 'nearest', behavior: calm ? 'auto' : 'smooth' });
    };
    if (!shown) f1.onsubmit = e => { e.preventDefault(); const v = new FormData(f1); state[c.id] = { pick: +v.get('pick'), sure: v.get('sure') === '1' }; save(); reveal(); };
    if (f2 && !shown2) f2.onsubmit = e => { e.preventDefault(); state[c.id].pick2 = +new FormData(f2).get('pick2'); save(); reveal(); };
    if (redo) redo.onclick = () => { delete state[c.id]; save(); question(n); scrollTo(0, 0); };
  }

  function map() {
    const ds = C.map(diagnose), done = ds.filter(Boolean).length, count = k => ds.filter(d => d && d.k === k).length;
    const line = !done ? 'Nothing here yet. Answer a question and it will appear.' :
      `${done} of ${C.length} answered. ${count('belief') ? `${count('belief')} likely misconception${count('belief') > 1 ? 's' : ''} to work on.` : 'No strongly held misconceptions found so far.'}`;
    setView(`<h2>Your map</h2><p>${line}</p><p class="soft">Being wrong while sure is treated differently from being wrong while guessing. The first suggests an idea to replace, the second an idea to learn. One question can only hint at either.</p>
      <ul class="map">${C.map((c, i) => { const d = ds[i]; return `<li><div><h3><a href="#q${i + 1}">${esc(c.concept)}</a></h3></div><div>${d ? `<p class="tag t-${d.k}">${d.tag}</p><p>${esc(d.note)}</p>` : '<p class="soft">Not answered yet</p>'}</div></li>`; }).join('')}</ul>
      ${done ? '<div class="row"><button class="go" id="copy">Copy as text for a teacher</button><button class="quiet" id="reset">Clear my answers</button><span role="status" id="msg" class="soft"></span></div>' : '<a class="go" href="#q1">Start with question 1</a>'}`);
    if (!done) return;
    document.getElementById('copy').onclick = async () => {
      const text = 'Misfire: neuron concept map\n' + C.map((c, i) => `${c.concept}: ${ds[i] ? ds[i].tag + '. ' + ds[i].note : 'Not answered'}`).join('\n');
      const m = document.getElementById('msg');
      try { await navigator.clipboard.writeText(text); m.textContent = 'Copied'; }
      catch (e) { m.textContent = 'Your browser blocked copying. Select the list above and copy it instead.'; }
    };
    document.getElementById('reset').onclick = () => { if (confirm('Clear all your answers?')) { state = {}; save(); map(); } };
  }

  function lab() {
    const ctl = (id, label, min, max, step, val) => `<div class="ctl"><label for="${id}">${label}</label><output id="${id}o"></output><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
    setView(`<h2>Free lab</h2><p>Change anything and the recording updates. Try finding the weakest pulse that still fires the axon.</p><div class="split"><form>
      ${ctl('amp', 'First pulse, strength', -20, 100, 0.5, 15)}${ctl('dur', 'First pulse, length', 0.5, 60, 0.5, 1)}${ctl('amp2', 'Second pulse, strength', -20, 100, 0.5, 0)}${ctl('gap', 'Second pulse, delay after first starts', 1, 60, 0.5, 12)}${ctl('na', 'Sodium channels blocked', 0, 100, 5, 0)}${ctl('k', 'Potassium channels blocked', 0, 100, 5, 0)}
      <p class="soft">The second pulse lasts 1 ms. Blocked channels are blocked well before the recording starts, so the resting voltage can shift.</p></form>
      <div><p id="sum" role="status" class="tag"></p><div id="out"></div></div></div>`);
    const g = id => +document.getElementById(id).value, units = { amp: ' µA/cm²', amp2: ' µA/cm²', dur: ' ms', gap: ' ms', na: '%', k: '%' };
    const draw = () => {
      Object.keys(units).forEach(k => { document.getElementById(k + 'o').textContent = g(k) + units[k]; });
      const r = { label: 'Your experiment', pulses: [{ start: 5, dur: g('dur'), amp: g('amp') }, { start: 5 + g('gap'), dur: 1, amp: g('amp2') }], block: { na: g('na') / 100, k: g('k') / 100 } };
      const n = HH.spikes(HH.simulate({ ...r, duration: 90 })).length;
      document.getElementById('sum').textContent = n ? `${n} spike${n > 1 ? 's' : ''} in 90 ms` : 'No spike';
      document.getElementById('out').innerHTML = chart([r], 90);
    };
    let raf; app.querySelector('form').oninput = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
    draw();
  }

  function about() {
    setView(`<h2>About Misfire</h2>
      <p>Every trace is calculated in your browser from the Hodgkin–Huxley equations, the 1952 model of the squid giant axon. No recording is drawn in advance, and an automated test checks each correct answer against the model.</p>
      <h3>What the model leaves out</h3><p>It describes one patch of squid axon at 6.3 °C. Human neurons are warmer, have more kinds of channels, and receive thousands of inputs. The ideas here carry over, but the exact numbers don’t. Rebound firing in particular depends on the type of neuron.</p>
      <h3>What the diagnosis can’t tell you</h3><p>A label such as “likely misconception” rests on one prediction, your stated confidence and one follow-up. The question set has not been tested in a classroom. Treat it as a starting point for a conversation, not an assessment.</p>
      <h3>Privacy</h3><p>Your answers stay in this browser. Nothing is sent anywhere.</p>
      <h3>References</h3>
      <p>Hodgkin AL, Huxley AF (1952). A quantitative description of membrane current and its application to conduction and excitation in nerve. <em>J Physiol</em> 117, 500–544.</p>
      <p>Narahashi T, Moore JW, Scott WR (1964). Tetrodotoxin blockage of sodium conductance increase in lobster giant axons. <em>J Gen Physiol</em> 47, 965–974.</p>
      <p>Hasan S, Bagayoko D, Kelley EL (1999). Misconceptions and the Certainty of Response Index (CRI). <em>Physics Education</em> 34, 294–299.</p>
      <p>White R, Gunstone R (1992). <em>Probing Understanding</em>. Falmer Press. Source of the predict–observe–explain method.</p>
      <h3>How it was made</h3><p>The code and text were written with Claude Code, an AI coding agent.</p>`);
  }

  function route() {
    const h = location.hash.slice(1), q = /^q([1-6])$/.exec(h);
    document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === (q ? 'q' : h) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    q ? question(+q[1] - 1) : ({ map, lab, about }[h] || start)();
    scrollTo(0, 0);
  }
  addEventListener('hashchange', () => { route(); app.focus({ preventScroll: true }); });
  route();
})();
