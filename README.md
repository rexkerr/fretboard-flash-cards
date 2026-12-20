# Fretboard Flash Cards

Offline flash cards for learning the **modes of the major scale on guitar**: scale patterns, triads, four-part chords, and where the major parent root and the mode root sit on the neck. It can **listen to you play** and follow along, has a built-in **tuner** and **metronome**, and prints **double-sided flash cards** and a reference sheet.

It is a single HTML file. No install, no account, no network, nothing to build.

![A scale card: G Lydian](docs/img/card-front.png)

## About this project

I wrote this for myself, as a fairly new player, so that I could practice instead of looking things up. I'm sharing it in case it helps other people learning the same material.

I'm a professional developer of native-application medical devices in C++, which is an entirely different toolchain from a browser app with audio analysis. So I'll be upfront: **this is 100% vibe coded** (built in conversation with an AI assistant). The point was to get practicing, not to learn a new tool stack, pitch detection, or front-end development. It works well for me, but treat it as a practice aid rather than a polished product, and expect rough edges. If you find one, an issue is welcome.

## Features

**Cards**
- **Scale**: play the scale pattern for a mode, from a random root on the low E string. The back shows your chart pattern and an alternative "6-2" position (you can swap which one is the main one).
- **Triad** and **4-part chord**: the card names a root, a mode and a voicing ("root on A", for example). The back shows every voicing, with the asked-for one starred. Diminished shapes included.
- **Major parent root**: name the major scale a mode belongs to, and find that note in the pattern.
- **Mode roots**: find the root of the mode everywhere it appears in the pattern.
- Labels as note names, scale degrees or finger numbers. Pick which modes and card types appear, and the range of starting frets (0–19, for a 24-fret neck).

**Listening** (microphone or a direct input)
- Follows a scale up and back down (you can switch the way back down off) and marks each note right or wrong on a small fretboard.
- Parent-root and mode-root cards: play each root at its pitch inside the pattern.
- Chord cards (always below the 12th fret, so a chord has one place on the neck): pluck the strings one at a time, low E to high e. The fret box fills in as you go, and it can tell a correctly muted string from one that rings. For open chords such as Am, muted strings are optional: leave them out and they count as muted.
- Two high notes act as buttons, so you never have to put the guitar down: **C♯6** (high e, fret 21) flips the card or moves on, and **C6** (fret 20) goes back or deals a new card. **B5** (fret 19) restarts the card.
- Copes with a guitar that is a little sharp or flat, with strings still ringing underneath, and with quiet high notes.

**Tools**
- **Tuner**: standard and alternate tunings, adjustable A4 reference, tap a string to hear its pitch.
- **Metronome** for scale cards.
- **Printing**: a three-page reference sheet, and flash cards sixteen to a letter sheet, set up for double-sided printing with the back columns mirrored so fronts and backs line up. The layout never changes with your selection, so sets printed at different times still match.
- Keyboard shortcuts: <kbd>F</kbd> flip, <kbd>N</kbd> new card, <kbd>R</kbd> restart the card, <kbd>L</kbd> start or stop listening, <kbd>S</kbd> save a recording, <kbd>T</kbd> tuner, <kbd>M</kbd> metronome on or off (it changes the setting). Settings are remembered in your browser. The **About** button tells you who made this and why; it also opens by itself the first time. After that, a **Changes** dialog lists every release and opens by itself whenever the changelog has changed since you last saw it.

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
2. Press <kbd>F</kbd> to turn the card over, <kbd>N</kbd> for the next one.
3. For listening, press the **Listen** button and allow the microphone.

The **Help** button in the app has the same instructions.

### Using it offline

It is one self-contained file, so a saved copy works without an internet connection. Download `index.html` (or the file attached to a [release](../../releases)) and open it in your browser.

- Browsers only allow microphone access on a secure page: https, localhost, or a file opened from your own computer. Some browsers (Safari in particular) can be stricter about saved files; if the microphone is refused, use the hosted page, or serve the folder locally with `npm run serve`.
- Settings are stored in the browser, separately for each address or file, so a saved copy and the hosted page do not share them.

## Getting the best out of listening

- **A direct input is ideal**: a USB audio interface, or the line-out or USB output of an amp. There is no room noise or echo, so every note is heard cleanly. A microphone in a quiet room works too.
- Play one note at a time and let it ring a moment. Strings ringing underneath are fine.
- Use headphones if the metronome is on, so the page does not hear itself.
- The microphone is analyzed on your device only. Nothing is sent anywhere, and there is nothing to send it to. While you listen, the page keeps the last minute and a half of audio in memory, and only if you press <kbd>S</kbd> (**Save recording**) does it save that, with a log of what the listener decided, as a zip on your own computer. It is there for sending with a bug report.
- It checks **which notes** you play, not which string or finger you used.

## Honest limitations

- The listener has been developed against synthetic audio and one real recording of me playing (included as a test), not a wide range of guitars, amps and microphones. It will make mistakes on some setups. If it does, **an issue with a short recording of the problem is the most useful thing you can send.** (While listening, or with the tuner open, press <kbd>S</kbd> to save the last minute and a half with a log of what the page decided.)
- Built and tested with Chromium. Other modern browsers should work; Safari's treatment of microphones and local files is the thing I'd check first.
- Cards assume a six-string guitar in standard tuning with a 24-fret neck (the tuner has other tunings).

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

If you're in the **Burlington, Vermont** area and would like to practice together, I'd enjoy that. Either way, I'd love to hear how you found the site and whether it helped you. Reach out through GitHub.
