# Misfire

Predict what a neuron will do, say how sure you are, then watch a Hodgkin–Huxley simulation show what happens. Misfire uses the answer and the confidence together to suggest which ideas about neurons are solid, shaky or mistaken.

## Run it

Open `index.html` in a browser, or run `node serve.js` and go to http://localhost:4173. There is nothing to install and no build step.

## Check it

`node test/run.js` checks the simulation, and checks that each answer marked correct is what the model really does.

## Files

- `model.js`: the Hodgkin–Huxley equations and spike detection
- `challenges.js`: the six questions, their follow-ups and explanations
- `app.js`, `style.css`, `index.html`: the interface
- `test/run.js`: the checks

## Limits

The model is one patch of squid axon at 6.3 °C, not a human neuron. The diagnosis rests on very few answers and has not been tested in a classroom.

## Sources and AI use

References are listed on the About page. The code and text were written with Claude Code, an AI coding agent. No third-party libraries are used.
