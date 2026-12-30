# 3D mode

Separate from the 2D game: own page, own saved progress (`muscles3d-v1`). It only reads the 2D game's progress, to start with muscles already learned there, and `../data.js`, for their explanations.

| File | What |
|---|---|
| `muscles.js` | the 80 muscles, regions, explanations of the 29 not taught in 2D, muscles allowed in origin/insertion questions |
| `learn.js` | spacing, session order, kinds of questions, viewing direction |
| `src.js` | screen and 3D drawing. `app.js` is its bundle with three.js |
| `body.bin`, `body.json` | the model, and from where each muscle is really visible |
| `test3d.mjs` | `node test3d.mjs` |

After a change in `src.js`, `learn.js` or `muscles.js`: in `tools`, run `npm install` once and `node build.mjs app`, then raise `V` in `../sw.js`.
`node build.mjs model` rebuilds the model from `tools/model`. After a change in `ATTACH`, run it too.

## Model: source, licence, changes

- Z-Anatomy, CC BY-SA 4.0, as exported by Live Anatomy Atlas (github.com/musi27/live-anatomy-atlas, commit 7a4eb8d1d3f7f0f056ba2a036fd5a1dc51598c2a). Also based on BodyParts3D, © The Database Center for Life Science.
- Changes: fewer triangles (469,566 to 205,171), left half only and mirrored on screen, muscles not taught merged by layer, new colours, longus and brevis of Extensor carpi radialis joined, Iliacus and Psoas major joined as Iliopsoas.
- `tools/model/*.glb` are unchanged copies of the atlas's files (`arm.*` is its `upper-limb-left`), CC BY-SA 4.0. `tools/layers.json` is computed from them, same licence.
- `body.bin` and `body.json` are shared under the same licence, CC BY-SA 4.0. three.js: MIT.

## Facts

- Actions: OpenStax Anatomy and Physiology 2e (11.3-11.6) and Wikipedia. Origins and insertions: the model's marks were compared with Wikipedia, and with the origins in OpenStax. Not reviewed by an anatomist.
- Layers are computed from visibility in the model, not taken from a textbook. The screen therefore only says that muscles above were taken off.
- No cross-section questions: the model is a set of surfaces, without tissue inside.
