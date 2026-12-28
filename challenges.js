/* Every answer marked correct is checked against the simulation in test/run.js. */
(function (root) {
  const p = (start, dur, amp) => ({ start, dur, amp });
  // Current released in small steps instead of all at once.
  const ramp = (from, len, amp, steps) =>
    Array.from({ length: steps }, (_, i) => p(from + i * len / steps, len / steps, amp * (1 - (i + 1) / (steps + 1))));

  const CHALLENGES = [
    {
      id: 'allornone', concept: 'All-or-none firing',
      setup: 'A 1 ms pulse of 15 µA/cm² makes this axon fire. The spike peaks near +40 mV.',
      ask: 'You double the pulse to 30. What does the new spike look like?',
      options: [
        { text: 'About twice as tall', belief: 'Spike height carries stimulus strength' },
        { text: 'Almost exactly the same height', ok: true },
        { text: 'Same height, but it lasts about twice as long', belief: 'Spike duration carries stimulus strength' }
      ],
      runs: [{ label: 'Pulse of 15', pulses: [p(5, 1, 15)] }, { label: 'Pulse of 30', pulses: [p(5, 1, 30)] }], duration: 30,
      why: 'Once sodium channels start opening, the voltage they create opens more of them. The pulse only lights the fuse. The size of the spike comes from the axon’s own ion gradients, so doubling the pulse moves the peak by about 1 mV and makes it arrive slightly sooner.',
      look: 'Compare the two peaks, then compare when they happen.',
      transfer: {
        ask: 'So how could this axon report that a steady stimulus is strong rather than weak? Compare a steady current of 7 with one of 20.',
        options: [
          { text: 'The strong one gives taller spikes' },
          { text: 'The strong one gives more spikes in the same time', ok: true },
          { text: 'It can’t. Both look identical' }
        ],
        runs: [{ label: 'Steady 7', pulses: [p(10, 130, 7)] }, { label: 'Steady 20', pulses: [p(10, 130, 20)] }], duration: 150,
        why: 'Strength shows up in how often the axon fires. Notice that after the first spike the stronger current gives slightly smaller spikes, which is the opposite of “stronger means taller”.'
      }
    },
    {
      id: 'summation', concept: 'Threshold and timing',
      setup: 'A 1 ms pulse of 5 µA/cm² is too weak to make the axon fire.',
      ask: 'You send two of these weak pulses, 10 ms apart. What happens?',
      options: [
        { text: 'It fires, because 5 + 5 is above threshold', belief: 'Weak inputs add up whenever they arrive' },
        { text: 'It doesn’t fire', ok: true },
        { text: 'It fires a half-size spike', belief: 'Weak inputs make small spikes' }
      ],
      runs: [{ label: 'Two pulses, 10 ms apart', pulses: [p(5, 1, 5), p(15, 1, 5)] }], duration: 30,
      why: 'Each pulse nudges the membrane up by about 4 mV, but the charge leaks away within a few milliseconds. By the time the second pulse arrives, the first has left nothing to build on.',
      look: 'Follow the first bump back down to rest before the second pulse begins.',
      transfer: {
        ask: 'Same two weak pulses, now only 1.5 ms apart from start to start. What happens?',
        options: [
          { text: 'It fires a full spike', ok: true },
          { text: 'Still nothing. Weak pulses can never cause a spike' },
          { text: 'It fires a half-size spike' }
        ],
        runs: [{ label: 'Two pulses, 1.5 ms apart', pulses: [p(5, 1, 5), p(6.5, 1, 5)] }], duration: 30,
        why: 'Now the second pulse lands before the first has leaked away, so together they cross threshold. This is temporal summation: the total matters only inside a short time window.'
      }
    },
    {
      id: 'refractory', concept: 'Refractory period',
      setup: 'A pulse of 15 reliably makes a resting axon fire.',
      ask: 'You give that pulse twice, 6 ms apart. How many spikes do you record?',
      options: [
        { text: 'Two identical spikes', belief: 'An axon is ready again as soon as the spike ends' },
        { text: 'One spike', ok: true },
        { text: 'One double-height spike', belief: 'Spikes can stack on top of each other' }
      ],
      runs: [{ label: 'Two pulses, 6 ms apart', pulses: [p(5, 1, 15), p(11, 1, 15)] }], duration: 40,
      why: 'Just after a spike, many sodium channels are still inactivated (h is low) and extra potassium channels are still open (n is high). A pulse that was strong enough a moment ago now fails.',
      look: 'Check h and n in the lower chart at the moment of the second pulse.',
      transfer: {
        ask: 'Same two pulses, now 20 ms apart. How many spikes?',
        options: [{ text: 'One. The axon is used up' }, { text: 'Two', ok: true }, { text: 'Three' }],
        runs: [{ label: 'Two pulses, 20 ms apart', pulses: [p(5, 1, 15), p(25, 1, 15)] }], duration: 50,
        why: 'By 20 ms, h and n are close enough to their resting values for the same pulse to work again. Nothing was used up; the channels only needed time to reset.'
      }
    },
    {
      id: 'sodium', concept: 'What drives the upstroke',
      setup: 'Tetrodotoxin, the pufferfish poison, blocks voltage-gated sodium channels. Potassium channels still work.',
      ask: 'You block every sodium channel and give the usual pulse of 15. What do you record?',
      options: [
        { text: 'A normal spike, because the pulse itself supplies the voltage', belief: 'The stimulus itself is the spike' },
        { text: 'A small bump and no spike', ok: true },
        { text: 'A spike that rises but can’t come back down', belief: 'Sodium channels bring the voltage back down' }
      ],
      runs: [{ label: 'Normal axon', pulses: [p(5, 1, 15)] }, { label: 'Sodium blocked', pulses: [p(5, 1, 15)], block: { na: 1 } }], duration: 30,
      why: 'The climb from about −50 to +40 mV is sodium rushing in through its channels. Without them, all that remains is the small push from the electrode, which fades.',
      look: 'The two traces start together. See where they part.',
      transfer: {
        ask: 'Sodium channels are still blocked. You push four times harder, with a pulse of 60. What now?',
        options: [
          { text: 'A spike. Enough stimulus beats the block' },
          { text: 'A bigger bump that fades, but no spike', ok: true },
          { text: 'No change in voltage at all' }
        ],
        runs: [{ label: 'Pulse of 60, sodium blocked', pulses: [p(5, 1, 60)], block: { na: 1 } }], duration: 30,
        why: 'A harder push gives a bigger bump, but it never takes off by itself. A bump that scales with the stimulus is a passive response. A spike is an active one.'
      }
    },
    {
      id: 'rebound', concept: 'Rebound from inhibition',
      setup: 'A negative current pulls the membrane below rest, further from threshold. You hold −10 µA/cm² for 20 ms, then switch it off. No positive current is ever applied.',
      ask: 'What happens after you switch it off?',
      options: [
        { text: 'It drifts back to rest quietly', belief: 'Inhibition can only prevent spikes' },
        { text: 'It fires a full spike', ok: true },
        { text: 'It stays below rest', belief: 'The membrane stays where you push it' }
      ],
      runs: [{ label: '−10 for 20 ms', pulses: [p(5, 20, -10)] }], duration: 50,
      why: 'While the membrane is held low, sodium channels recover from inactivation (h rises) and potassium channels close (n falls). That leaves the axon unusually excitable, so simply letting go is enough to set off a spike.',
      look: 'Watch h rise and n fall during the negative current.',
      transfer: {
        ask: 'Same negative current, but now you fade it out slowly over 40 ms instead of switching it off. What happens?',
        options: [
          { text: 'It fires anyway' },
          { text: 'No spike. The channels have time to readjust', ok: true },
          { text: 'It fires several spikes' }
        ],
        runs: [{ label: 'Faded out over 40 ms', pulses: [p(5, 20, -10), ...ramp(25, 40, -10, 40)] }], duration: 90,
        why: 'During a slow release, h falls and n rises back in step with the voltage, so the extra excitability is gone before the membrane gets near threshold. Rebound depends on how suddenly the inhibition ends.'
      }
    },
    {
      id: 'block', concept: 'Limits of excitation',
      setup: 'A steady current of 20 µA/cm² makes the axon fire again and again.',
      ask: 'You raise the steady current to 100. What happens?',
      options: [
        { text: 'It fires about five times as often', belief: 'More excitation always means more firing' },
        { text: 'It fires once, then goes silent', ok: true },
        { text: 'It fires at the same rate with taller spikes', belief: 'Spike height carries stimulus strength' }
      ],
      runs: [{ label: 'Steady 20', pulses: [p(10, 130, 20)] }, { label: 'Steady 100', pulses: [p(10, 130, 100)] }], duration: 150,
      why: 'The strong current never lets the membrane drop low enough for sodium channels to recover. They stay inactivated, and the axon is stuck: strongly stimulated and unable to spike. This is called depolarization block.',
      look: 'The first spike is followed by wobbles that die out while the current is still on.',
      transfer: {
        ask: 'Halfway through that silence you turn the current down from 100 to 20. What happens?',
        options: [
          { text: 'It stays silent, because less current means less firing' },
          { text: 'It starts firing repeatedly', ok: true },
          { text: 'It fires one last spike' }
        ],
        runs: [{ label: '100, then 20', pulses: [p(10, 70, 100), p(80, 100, 20)] }], duration: 180,
        why: 'Less current lets the membrane fall far enough between spikes for sodium channels to recover, so firing returns. Here, less stimulation gives more activity.'
      }
    }
  ];
  root.CHALLENGES = CHALLENGES;
  if (typeof module !== 'undefined') module.exports = CHALLENGES;
})(typeof window !== 'undefined' ? window : globalThis);
