# Context and design notes

Background for anyone (human or AI) picking this project up. Not required reading for small fixes, but essential before touching the listener or the printing code.

## Who and why

Written by a fairly new guitarist who is a professional C++ developer (medical devices) but not a web developer. It was built entirely in conversation with an AI assistant ("vibe coded"), because the goal was to practice guitar, not to learn a web stack. That explains the shape of the project: one file, no build, and a bias toward code that a non-web person can read top to bottom.

The owner practices from their own pattern charts ("your chart" position on the back of scale cards, plus an alternative "6-2" position), so the patterns follow those charts, not a generic CAGED layout.

## What the cards drill

The seven modes of the major scale (Ionian to Locrian), from a random root on the low E string. Card types: scale pattern; triad and 4-part chord voicings (separate card types, because the owner wanted them practiced separately); the major parent root (e.g. F♯ Dorian → E); and the mode roots. Chord shapes come from the owner's chord-shape charts, including the diminished triads.

## Listening: how it works and how it got here

Goal: follow a player at a normal playing speed (about 3 notes a second), including with strings still ringing, from a microphone or a direct input, and tell the player which notes were right.

**First approach (replaced): track the pitch frame by frame** with YIN and accept a note once it was stable for a few frames. It worked on clean single notes and degraded with every patch. Failure modes seen on a real take:
- A ringing low string made a new, higher note read an octave or a twelfth too low (F3 heard as F2, G3 as G2). That read as "root replayed", which restarted the scale.
- Fast, quiet high notes lost under ringing low strings were never registered, so the player had to pluck again.
- A pile of special cases (harmonic aliases, "plucked over ring" checks, adaptive gates) made it fragile.

**Current approach: listen for what has grown.** Every 25 ms the page measures the strength of each pitch from C2 to F6 (its fundamental and first four harmonics, Goertzel filters over a 4096-sample window). A note's score is how much those harmonics have *grown* compared with ~100 ms earlier, with lower harmonics weighted more. A string that is merely ringing has not grown, so it cannot hide or imitate a new note. Then:
- The note must win for two ticks in a row, then there is a 160 ms hold-off so the same pluck is not counted twice.
- The note being waited for needs less evidence than a different note; a different note is only reported as wrong if it is clearly pitched (has overtones) and stands out. Quiet release thumps and damped strings are ignored.
- Neighboring semitones are hard to tell apart low down with a 4096-sample window. When two are close, the position of the third and fourth harmonic peaks decides (`partialOffset`). A note that falls between two semitones is given to the one being waited for.
- Guitars are rarely exactly at A=440. A running estimate of the player's tuning offset (`Listener.tune`, from YIN on clean notes) is used to look in the right place, and detection tolerates about half a semitone either way.

**Chord cards** use a different tactic, because the strings are plucked one after another and keep ringing: a pluck is found as a burst of high-frequency energy, and a moment later the pitches that have grown are compared with the sound just before. Each string is classified: right, dead (no sound), wrong, or ringing when it should be muted.

**Things to remember**
- The test recording is of one player and one setup. The listener has *not* been validated across many guitars, amps and microphones. Recordings of failures are the best contribution anyone can make.
- Thresholds are absolute amplitudes (scores of about 0.001–0.1 for real playing). A very quiet or very hot input may need them scaled; a possible future improvement is to scale them from the noise floor.
- The per-tick cost is roughly 10 ms on a desktop browser. Keep it well under the 25 ms tick.
- When a shortcut note (C6/C♯6) is detected, notes are ignored for 400 ms.
- The microphone is requested once and shared by the listener and the tuner; tracks are disabled rather than stopped when idle, so the browser does not ask again. The browser's recording indicator stays on while the page is open.

## Printing

- Reference sheet: three US-letter pages, all fret boxes the same size.
- Flash cards: 16 per letter sheet (4 × 4, portrait), only one card per movable position. Each deck starts on a new sheet; backs have mirrored columns so double-sided printing (flip on the long edge) lines up. Decks: major parent root (49 cards), chord types (7, triad and 4-part together), "name the mode" (7), scale (7, showing the currently selected primary pattern). A small footer tag on each card makes mismatches easy to spot.
- The layout is deliberately fixed whatever is selected, so sets printed at different times match.

## Settings behavior

Changing a setting should never deal a new card unless the card no longer makes sense (for example, its type was switched off). Display settings re-render; "rebuild" settings (listening, all-roots, both-ways, repeat-top, swap, metronome) restart the attempt on the same card.

## About and the changelog

About opens on a first visit (`aboutSeen`). The changelog dialog is a copy of `CHANGELOG.md` embedded in `index.html` (a `text/plain` script block that `scripts/changelog.js` keeps in sync during `npm run format`). Its revision is a hash of the text, saved as `changelogSeen`; on a later visit with a different hash the dialog opens by itself. A first visit saves the current revision, so a new user sees About and not the history. "Reset defaults" keeps both flags.

## Ideas not done

- Scale the listener thresholds from the measured noise floor.
- More tunings or instruments (bass, ukulele); left-handed diagrams.
- Installable offline app (a web app manifest and service worker) once hosting is settled.
- A recorded-take library for the tests (more players, more instruments).

## Environment notes for agents

- No microphone in CI or sandboxes: use the recorded-audio approach in `tests/listener.test.js`.
- Playwright gotchas: clicking inside a collapsed `<details>` needs the `<summary>` clicked first; `page.keyboard.press` is more reliable than synthetic key events; the fake microphone device loops its file.
