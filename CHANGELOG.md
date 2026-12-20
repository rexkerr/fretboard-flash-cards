# Changelog

Notable changes to the app. Versions are git tags (`v1.0.0`, ...); each tag becomes a GitHub release.

## 1.6.0

- Chord shapes that start on the D string (E and A both muted): only one of the two has to be checked. Mute the E, the A or both and pluck it, and the other may be left out.
- The shortcut notes (C6, C♯6, B5) are picked up when played softly on chord cards too. They used to need a hard pluck there, and the fundamental can now be as little as a tenth of the sound.
- A note a semitone under the one waited for (A3 where A♯3 was next, with the note before still ringing) is marked wrong, not accepted.
- A soft wrong note a semitone or a whole tone from the one waited for, played twice running, is marked wrong. A very clear soft note shows on the Heard line even where the growth and the pitch detector disagree.
- Soft notes now show on the Heard line. A note too quiet to be judged (an amp turned down, a light pluck) used to leave the line blank. Now it is shown whenever the pitch is clear, but it is not counted as a note of the scale and never marked wrong. Found from a saved recording.
- A Restart button, R, or pluck B5 (high e, fret 19), starts the card over on any card type and from either side: it turns back to the front and starts the metronome and the listening attempt again. Handy after a stumble in the middle of a scale or chord.
- Listening checks that its attempt belongs to the card on screen and starts over if the two ever drift apart (a card showing, the Heard line filling, but no dots drawn)
- The two shortcut notes (C6 and C♯6) are picked up much more reliably from an amp's USB output, which adds a lot of overtones: a clean pluck of the note was often missed, or took a few loud tries. A note that is mostly overtones is now taken if the pitch detector also hears it clearly. Found from a saved recording.
- On a chord card, a quiet B string (its growth is a fraction of the other strings') is now heard and the chord moves on, where before it was passed over and the string never counted. Found from a saved recording.
- The tuner line now follows a note while it rings. The tuner stopped listening at a volume that a quiet input (an amp's USB output, say) drops to within half a second, so the high strings drew only a short stub after the attack. It now follows the note down to near the noise, and a sudden rise in volume counts as a new pluck even if the last note is still ringing. Found from a saved recording.
- A tuner recording saved while the listener is on is now named and labeled as a tuner recording, as it should be (`fretboard-tuner-recording-...`).
- In Settings, the modes read down the two columns (I to IV, then V to VII) and not across. On a phone they are one column: two were too narrow, and the switches ran off the edge.

## 1.5.0

- The About screen (and the README) now also say that you are welcome to get in touch to say how you found the site and whether it helped, whether or not you are near enough to practice together.
- The tuner shows a plot of the pitch over the last six seconds, scrolling to the left: the line goes up when you are sharp and down when you are flat, relative to the nearest string, with a green band for the in-tune zone (within 5 cents, drawn large: the plot is taller and shows 40 cents either way), the string's letter at the left (it changes as you get closer to another string) and a glowing dot at the newest point. It replaces the needle bar, and the string buttons are now a column beside it, the highest string at the top. The tuner also follows the pitch a little more quickly than before (less smoothing).
- On a chord card, a quiet note a few frets off the one wanted (G♯ on the B string when A is wanted) is now named as a wrong note, and not called "dead". It counts when the pitch detector hears it clearly, or when the same note comes twice in a row on that string; a single quiet ring of another note is still ignored. Found from a saved recording.
- The tuner can save a recording too: press **S** or **Save recording** in the tuner. It downloads the last minute and a half the tuner heard, with a log of every reading (frequency, clarity, what was shown), as a zip, the same as for the listener. It is there for finding out why the tuner misbehaves. Opening the tuner replaces an unsaved recording from the listener.

## 1.4.0

- New shortcut: M switches the metronome on or off. It changes the "Play a metronome" setting, so it stays that way from card to card until you press M again. The metronome strip under the card is now always there: with the metronome off it says "Metronome off", and its Start/Stop button does the same as M and shows the key. The setting plays it on scale cards. On any other card the strip says "Plays on scale cards", and M plays it for that card.
- Settings is now a dialog opened from the **Settings** button at the top, not a long block under the card. It has four tabs: Cards (card types, modes, root range), Listening (grouped as all cards, scales, chords and roots), Display (fretboard, card front, metronome) and Print. Switches replace the checkboxes, each setting has a short label with a one-line hint where it needs one, changes apply as you make them, and Reset defaults is in the footer. On a phone the tabs run across the top.
- Each card type and each mode has a faint "only" link: it switches all the others off and leaves that one on, and you can then switch some back on.
- The metronome has a "Random tempo" switch (on by default, as before: 80 to 140 BPM, a new tempo on each card). Switch it off to use the Tempo slider (50 to 180 BPM, grayed out while the tempo is random) and get a fixed tempo on every scale card.
- A notice in the Heard panel tells you when your guitar is well out of tune: once it has been 20 cents or more sharp or flat over several notes (on any kind of card), it says so and points to the tuner (T). It goes away when the guitar is back within 15 cents. The notes still count while it shows. It can be switched off in Settings.
- A faint, overtone-less wobble over a string still ringing an octave below is no longer taken for a pluck of the note being waited for (a low E still ringing, and the E an octave up counted as played). Found from a saved recording.
- High up, a clear note a semitone below the one being waited for (C♯4 when D4 is next) was credited as that note, because the neighboring semitone leaks into its score where a note has few overtones. When the pitch detector has the note clearly and puts it on the neighbor, it is no longer credited. Found from a saved recording.
- The back of a Major parent root card now reads "G♯ Phrygian is the 3rd mode of E major" as its title, and shows the parent scale with its degrees (1 to 7) and the mode's root circled, above the pictures of the mode. Before, the title was the parent scale while the pictures showed the mode, which was confusing.
- The listening messages ("✗ C♯4 is not the next note", "Starting over" and the rest) now also show under the Heard box, as well as in the strip at the bottom.
- On a Mode roots card, playing the major parent root says so ("D♭ is the major parent root, not the mode root"), and the other way round on a Major parent root card, so a mix-up between those two cards is easy to see.
- New setting for 4-part chord cards, off by default: where a shape has an alternate (Dom7 and min7 have a "Root on E · alt"), ask for the easier alternate and not the usual "Root on E". Every other shape (the A and D ones, and all of Maj7 and min7♭5) is asked as before.

## 1.3.0

- Scales are now played up and down by default (Settings, "Require the scale up and down"). If you changed that setting before, your choice is kept.
- The Heard box shows "Now:" on every card type, chords included: the note just heard and how many cents sharp (+) or flat (−) it was. On a muted string of a chord it says "muted ✕", or names the note that is still ringing.
- Chord cards never use the 12th fret or higher, so a chord has one place on the neck and the same chord an octave up is no longer marked wrong. Shapes that only fit up there for a root are not asked for.
- The setting for swapping the scale patterns now reads "Swap primary/alternate scale patterns".
- Save recording (key **S**, or the button next to Listen): while you listen, the last 90 seconds of audio are kept in memory; pressing S downloads them with a log of what the listener heard and decided, as a zip. Nothing is sent anywhere. It is meant to be attached to a bug report.
- Playing the root again to start a scale over now works on the low strings. A loud, nearly pure low note (such as E♭3 on the low E string) was never heard at all, so the restart (and any wrong-note message for it) never came. Found from a saved recording.
- Notes are decided at the top of their attack instead of the first instant of it. Before, the start of a low note (when it still looks like its neighbors) could be credited as the note being waited for: playing B♭2, C3, D♭3 could be heard as C3, D♭3, E♭3. Found from a saved recording, where this was the commonest mistake.
- The restart tone is a single short ping and the listener is deaf for only 0.2 seconds after it (it was two tones and 0.7 seconds), so the first note after "Starting over" is no longer lost.
- **L** starts and stops listening (the button now reads "Listen (L)").
- On a chord card, a clear low note that is not the one waited for (such as B2 played on the A string for F3) is now reported as a wrong note. Before, a low note with few overtones was taken for a dead string ("sounded dead"). The note is named from the pitch detector, so it is right even when the guitar is a little sharp or flat. Found from a saved recording.
- Each kind of card is easier to tell apart: a colored bar across the top of the card with the kind in large bold type and an icon at the left (steps for a scale, stacked notes for a chord, an arrow for the major parent, a target for mode roots).
- Chord cards now learn how sharp or flat your guitar is from the notes you play correctly, as scale cards already did, and use it to find and name notes. Before, only scales did, so a guitar that was a little out of tune was judged more strictly on chords.
- On chord cards the voicing you are asked for (such as "Root on E") is shown in a box in the card's color, in larger bold type, instead of small grey text.
- On a narrow phone screen the header buttons wrap instead of running off the edge.

## 1.2.0

- A changelog dialog (the "Changes" button) lists every release. It opens by itself the first time you visit after the changelog has changed; a first visit shows About instead.
- Cards now flip by themselves when played correctly, for every card type that listens. It was off by default; it is now on (Settings, "Flip the card when played correctly"). If you changed that setting before, your choice is kept.
- Keyboard: **F** flips the card and **N** deals a new card (Space and Enter used to press whichever button was focused).
- The two shortcut notes are picked up reliably, also when played softly. The high one is called C♯6 everywhere now (it was D♭6). C♯6 flips the card even while a C♯ in another octave is coming up in the scale (it used to be called "not the next note"), and on a chord card it is no longer mistaken for the muted low E or for a C♯ of the chord.
- The note shortcuts are shown under both buttons on both sides of the card, whether or not you have pressed Listen. On the front, C6 now deals a new card.
- Open (cowboy) chords such as Am: the muted strings no longer have to be plucked. Leave them out and they count as muted, or pluck them muted. Movable shapes still need every muted string checked.
- Chord listening is much better on real recordings. A muted string's dull thump now counts as muted (it used to be missed or called "ringing"), and plucks over ringing strings are found and judged the way they are for scales. Two new real takes (D minor, C major, low E muted) are in the tests.
- The restart tone is softer and only plays when listening starts over by itself while you play, not on a new card or when flipping back.
- The note under "Now:" in the Heard panel clears itself after three quarters of a second.

## 1.1.1

- The About screen is now a dialog over the page instead of a full page. Click outside it, press Esc or use Close to dismiss it.
- About wording updated.

## 1.1.0

- About screen (who, what, why, and an invitation to practice together). It opens on the first visit and from the About button.
- Listening is always available (press Listen); the separate on/off setting is gone.
- American spellings throughout.

## 1.0.0

First public version.

- Scale, triad, 4-part chord, major parent root and mode root cards for the seven modes of the major scale.
- Listening with a "Heard" fretboard: scales, root-finding cards and string-by-string chord checking (including muted strings). Notes are found from what has just grown in the sound, so ringing strings do not hide new notes.
- C6 and D♭6 as hands-free "back" and "forward" buttons.
- Tuner (several tunings, adjustable A4) and metronome.
- Printable reference sheet and double-sided flash cards.
- Built-in Help page, including notes on offline use.
