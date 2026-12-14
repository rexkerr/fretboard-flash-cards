# AGENTS.md

Guidance for AI coding agents (and people) working on this repository. Read [docs/CONTEXT.md](docs/CONTEXT.md) too: it explains why things are the way they are.

## What this is

A guitar practice tool: flash cards for the modes of the major scale, with microphone listening, a tuner, a metronome and printing. The whole app is **one file, `index.html`** (markup, CSS and JavaScript), hosted as a static page or opened from disk.

## Hard rules

1. **Single file, no runtime dependencies, no network.** No frameworks, no CDN links, no fonts or images fetched from elsewhere, no build step. `npm run check` fails if the page references an external resource. Dev tooling (ESLint, Prettier, Playwright) is fine, in `devDependencies` only.
2. **Keep it human-readable and hand-written in feel.** Plain functions, clear names, comments that say *why*. Follow the surrounding style, and don't add layers of abstraction without a reason.
3. **Always run `npm run format` after editing** `index.html`. It formats the embedded CSS and JS (Prettier, 100 columns, single quotes, no `var`-style multi-declarations) and leaves the HTML markup alone.
4. **Everything stays on the device.** The microphone stream goes to an `AnalyserNode` only. Never send audio or settings anywhere.
5. **Use American English** in code, comments, docs and the app: color, behavior, practice, neighbor, normalize, analyze. (Web Audio API names such as `AnalyserNode` and `createAnalyser` keep their official spelling.)
6. **Don't break stored settings casually.** They live in `localStorage` under `fretFlash.v2`, always accessed in `try/catch` (storage can be unavailable). If you change the shape incompatibly, bump the key and keep a sensible fallback to defaults.

## Commands

```sh
npm install && npx playwright install chromium   # once
npm run check     # embedded script parses; no external resources
npm run format    # ESLint --fix + Prettier on the embedded CSS and JS
npm test          # runs recordings through the real listener; needs ffmpeg
npm run serve     # http://localhost:8080
```

## Layout of `index.html`

The script's header comment lists the sections. In short: music data and pure logic (between `// ==LOGIC-START==` and `// ==LOGIC-END==`, no DOM access), settings, cards (picking, front/back rendering, fretboard and chord diagrams), metronome, printable reference sheet and flash cards, the listener, the tuner, start-up. The help text is `buildHelp()`.

Conventions worth knowing:
- Strings are numbered **0–5 from low E to high e**; `OPEN = [40, 45, 50, 55, 59, 64]` (MIDI). A note on the neck is `{ s: string, fret }`. Pitches are MIDI numbers.
- Patterns are stored as fret offsets from the root fret.
- Card types: `scale`, `triad`, `tetrad`, `parent` (major parent root), `roots` (mode roots).
- C6 (MIDI 84) and C♯6 (85) on the high e string are reserved as "back" and "forward" when listening. Don't make a card ask for them.
- Settings go through `applySettingChange()`: a change must **not** deal a new card unless the current card no longer fits (`cardStillFits()`, `REBUILD_SETTINGS`).

## Listening: read before changing

The listener is the part most likely to be hurt by well-meant changes. It was rewritten once after a series of small patches made it worse. The design, and why, is in [docs/CONTEXT.md](docs/CONTEXT.md). The short version:

- Scale and root cards listen for the **pitch that has grown** over the last ~100 ms (`pluckTick`, `judgePluck`), not for the pitch that is loudest. This is what keeps ringing strings from hiding or imitating a new note.
- Chord cards are followed string by string (`chordTick`, `chordEvent`).
- **Any change to listening must be checked against recordings**: `npm test` runs a real recording of a G Lydian scale (up and down) plus quieter, louder, noisier and detuned versions, a replayed-note case and a root-finding case. If you fix a bug someone reports, **add their recording to `tests/fixtures` and a case to `tests/listener.test.js`** before changing the code.
- Don't tune thresholds against synthetic sine waves alone. Real plucked strings have inharmonic attacks, beating, ringing neighbors and different loudness from string to string.

## Printing

Reference sheet: three letter pages with one shared fret-box size. Flash cards: fixed 4 × 4 portrait grid, each card type starting on a new sheet, backs with mirrored columns for double-sided printing. **The layout is fixed on purpose** so decks printed at different times still match. Verify print changes by producing a PDF (`page.pdf`) and looking at it.

## Testing in a browser without a microphone

`tests/listener.test.js` shows the approach: replace `performance.now` with recorded time, give `Listener` a fake `analyser` that serves samples from a recording, and call `Listener.tick()` every 25 ms. For end-to-end checks, Chromium can be started with `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream --use-file-for-fake-audio-capture=<file.wav>`.

## Commits, PRs, releases

- Small, focused commits with a message that says why.
- Keep the `version` in `package.json` in step with the newest release in `CHANGELOG.md` (nothing reads it, but it should not disagree with the tag).
- Update `CHANGELOG.md` for user-visible changes (`npm run format` copies it into `index.html` for the in-app Changes dialog, and `npm run check` fails if the copy is stale; the dialog reopens for users whenever the text changes), and the in-app Help (`buildHelp()`) when behavior changes.
- Releases: tag `vX.Y.Z` on `main`; the release workflow attaches the page as a download.
- Copyright: the project is in the public domain (Unlicense). Contributions are under the same terms.
