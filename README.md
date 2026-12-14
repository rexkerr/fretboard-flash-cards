# Fretboard Flash Cards

Offline flash cards for learning the **modes of the major scale on guitar**: scale patterns, triads, four-part chords, and where the major parent root and the mode root sit on the neck. It can **listen to you play** and follow along, has a built-in **tuner** and **metronome**, and prints **double-sided flash cards** and a reference sheet.

It is a single HTML file. No install, no account, no network, nothing to build.

![A scale card: G Lydian](docs/img/card-front.png)

## About this project

I wrote this for myself, as a fairly new player, so that I could practise instead of looking things up. I'm sharing it in case it helps other people learning the same material.

I'm a professional developer of native C++ software for medical devices, which is an entirely different toolchain from a browser app with audio analysis. So I'll be upfront: **this is 100% vibe coded** (built in conversation with an AI assistant). The point was to get practising, not to learn a new tool stack, pitch detection, or front-end development. It works well for me, but treat it as a practice aid rather than a polished product, and expect rough edges. If you find one, an issue is welcome.

## Features

**Cards**
- **Scale**: play the scale pattern for a mode, from a random root on the low E string. The back shows the main pattern and an alternative "6-2" position. The main pattern is the one my teacher gave me; a more common alternative is available in Settings, and you can swap which one is the main one. Listening checks the notes of the pattern being shown, so a different fingering that covers exactly the same notes is accepted too, but a shape with different notes at either end (a CAGED box, for example) will be marked wrong.
- **Triad** and **4-part chord**: the card names a root, a mode and a voicing ("root on A", for example). The back shows every voicing, with the asked-for one starred. Diminished shapes included.
- **Major parent root**: name the major scale a mode belongs to, and find that note in the pattern.
- **Mode roots**: find the root of the mode everywhere it appears in the pattern.
- Labels as note names, scale degrees or finger numbers. Pick which modes and card types appear, and the range of starting frets (0–19, for a 24-fret neck).

**Listening** (microphone or a direct input)
- Follows a scale up (and back down, if you like) and marks each note right or wrong on a small fretboard.
- Parent-root and mode-root cards: play each root at its pitch inside the pattern.
- Chord cards: pluck all six strings one at a time, low E to high e. The fret box fills in as you go, and it can tell a correctly muted string from one that rings.
- Two high notes act as buttons, so you never have to put the guitar down: **C6** (high e, fret 20) goes back, **D♭6** (fret 21) goes forward.
- Copes with a guitar that is a little sharp or flat, with strings still ringing underneath, and with quiet high notes.

**Tools**
- **Tuner**: standard and alternate tunings, adjustable A4 reference, tap a string to hear its pitch.
- **Metronome** for scale cards.
- **Printing**: a three-page reference sheet, and flash cards sixteen to a letter sheet, set up for double-sided printing with the back columns mirrored so fronts and backs line up. The layout never changes with your selection, so sets printed at different times still match.
- Keyboard shortcuts: <kbd>Space</kbd> flip, <kbd>Enter</kbd> new card, <kbd>T</kbd> tuner. Settings are remembered in your browser.

## Screenshots

| | |
|---|---|
| ![The back of a scale card](docs/img/card-back.png) | ![The back of a triad card](docs/img/chord-back.png) |
| The back of a scale card: your pattern, an alternative position, roots circled and parent roots boxed. | The back of a chord card: every voicing, with the asked-for one starred. |
| ![Listening to a scale](docs/img/listening.png) | ![The tuner](docs/img/tuner.png) |
| Listening: the notes you have played appear on the small fretboard, green for right and red for wrong. | The tuner. |
| ![Settings](docs/img/settings.png) | ![Printing flash cards](docs/img/print-cards.png) |
| Settings. | Print preview for double-sided flash cards. |

## Getting started

1. Open the page (once it is hosted, the link will be here; until then, download `index.html` from this repository and open it in your browser).
2. Press <kbd>Space</kbd> to turn the card over, <kbd>Enter</kbd> for the next one.
3. For listening, open **Settings**, tick **Listen**, press the **Listen** button and allow the microphone.

The **Help** button in the app has the same instructions.

### Using it offline

It is one self-contained file, so a saved copy works without an internet connection. Download `index.html` (or the file attached to a [release](../../releases)) and open it in your browser.

- Browsers only allow microphone access on a secure page: https, localhost, or a file opened from your own computer. Some browsers (Safari in particular) can be stricter about saved files; if the microphone is refused, use the hosted page, or serve the folder locally with `npm run serve`.
- Settings are stored in the browser, separately for each address or file, so a saved copy and the hosted page do not share them.

## Getting the best out of listening

- **A direct input is ideal**: a USB audio interface, or the line-out or USB output of an amp. There is no room noise or echo, so every note is heard cleanly. A microphone in a quiet room works too.
- Play one note at a time and let it ring a moment. Strings ringing underneath are fine.
- Use headphones if the metronome is on, so the page does not hear itself.
- The microphone is analysed on your device only. Nothing is recorded or sent anywhere, and there is nothing to send it to.
- It checks **which notes** you play, not which string or finger you used.

## Honest limitations

- The listener has been developed against synthetic audio and one real recording of me playing (included as a test), not a wide range of guitars, amps and microphones. It will make mistakes on some setups. If it does, **an issue with a short recording of the problem is the most useful thing you can send.**
- Built and tested with Chromium. Other modern browsers should work; Safari isn't so certain, it doesn't work for me.
- Cards assume a six-string guitar in standard tuning (the tuner has other tunings).

## For developers

Everything is in `index.html`: the markup, the CSS and the JavaScript. There are no dependencies at runtime. The tooling below is only for formatting and tests.

```sh
npm install
npx playwright install chromium

npm run check    # the script parses, and the page references no external resources
npm run format   # formats the embedded CSS and JS (ESLint + Prettier)
npm test         # runs recordings through the listener (needs ffmpeg)
npm run serve    # serve the folder on http://localhost:8080
```

See [AGENTS.md](AGENTS.md) for conventions (written for AI coding agents, but just as useful for people) and [docs/CONTEXT.md](docs/CONTEXT.md) for why things are the way they are.

### Hosting and releases

- **GitHub Pages**: set *Settings → Pages → Source* to *GitHub Actions*, and the workflow in `.github/workflows/pages.yml` publishes `index.html` on every push to `main`.
- **Releases**: push a tag like `v1.1.0` and `.github/workflows/release.yml` creates a GitHub release with the page attached as a downloadable file.

## Free to use

This is released into the public domain ([Unlicense](LICENSE)). Take it, change it, share it, sell it, or learn from it, with no credit required. If you build something from it, I'd love to hear about it, but you don't have to tell me.

## Say hello

If you're in the **Burlington, Vermont** area and would like to practise together, I'd enjoy that. Reach out through GitHub.
