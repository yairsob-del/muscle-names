# Muscle Names

Hebrew game (RTL) that teaches Latin muscle names. Used as an iPhone home-screen app: https://yairsob-del.github.io/muscle-names/ (GitHub Pages, branch main, so a push to main is a release).

Goals, in order: real learning and memory, very gradual difficulty, a simple and clean screen.

- 2D game: plain scripts, no build. `data.js` (muscles, shapes, facts), `logic.js` (spacing, 200 levels), `app.js` (screen), `sw.js` (offline).
- 3D mode: `3d/`, separate page and separate progress. Read `3d/README.md` before changing it. Build tools and source model: `tools/`.
- Raise `V` in `sw.js` on every release, or phones keep the old files.
- Never lose saved progress: `muscles-v1` (2D) and `muscles3d-v1` (3D) in localStorage. Old saves must still load.
- Anatomy facts need a source. Do not add a question the data cannot support.
- Checks: `node test.js`, `node 3d/test3d.mjs`, and open the page with `#check` (`checkResult` must be empty).
- Not done yet: test on a real iPhone, review by an anatomist, cloud backup of 3D progress.
