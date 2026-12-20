// Feeds recordings through the real listener (no microphone needed) and checks what it hears.
//
//   npm install && npx playwright install chromium   (once)
//   npm test
//
// Needs `ffmpeg` on the PATH to decode tests/fixtures/G_Lydian.mp3.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const SR = 48000;
const PAGE = 'file://' + path.join(__dirname, '..', 'index.html');
const FIXTURES = path.join(__dirname, 'fixtures');

// A real take: G Lydian (G_Lydian.mp3) from G2 up to B4 and back down, one note at a time (17 up, 16 down).
function loadClip(file) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(FIXTURES, file), '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], {
    maxBuffer: 1 << 28,
  });
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4).slice();
}

// ---- variations on a recording ------------------------------------------------------------------
const scaled = (x, k) => x.map(v => Math.max(-1, Math.min(1, v * k)));
function noisy(x, sigma) {
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  return x.map(v => v * 0.5 + sigma * Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd()));
}
function detuned(x, cents) {
  const r = Math.pow(2, cents / 1200); // resampling shifts the pitch (and the speed)
  const out = new Float32Array(Math.floor(x.length / r));
  for (let i = 0; i < out.length; i++) {
    const p = i * r;
    const k = Math.floor(p);
    out[i] = x[k] + (x[k + 1] - x[k]) * (p - k);
  }
  return out;
}
// A plucked string: a few decaying harmonics. Used to build "ring then pluck" situations.
function addNote(out, midi, t0, amp, tau) {
  const f0 = 440 * Math.pow(2, (midi - 69) / 12);
  const start = Math.floor(t0 * SR);
  for (let i = start; i < out.length; i++) {
    const t = (i - start) / SR;
    let y = 0;
    for (let h = 1; h <= 8; h++) y += (amp / Math.pow(h, 0.9)) * Math.exp(-t / (tau / (1 + 0.4 * h))) * Math.sin(2 * Math.PI * f0 * h * t);
    out[i] += y * Math.min(1, t / 0.003);
  }
}

// ---- running a recording through the listener inside the page -------------------------------------
async function run(page, samples, { mode, fret, type, startIdx, startStep, pick }) {
  return page.evaluate(
    ({ arr, mode, fret, type, startIdx, startStep, pick, SR }) => {
      const x = Float32Array.from(arr);
      let simT = 0;
      performance.now = () => simT * 1000 + 100000; // the page sees recorded time, not real time
      const c = makeCard(mode, fret, type);
      if (pick !== undefined) c.pick = pick;
      S.listenChords = true;
      S.checkMuted = true;
      S.autoFlip = false; // a flipped card would not listen, and every scenario reuses the page
      S.bothWays = true;
      S.repeatTop = false;
      let restarts = 0;
      Chime.play = () => restarts++;
      Chime.buzz = () => {};
      Listener.tune = 0;
      Listener.ctx = { sampleRate: SR };
      Listener.buf = new Float32Array(4096);
      Listener.active = true;
      Listener.muteUntil = 0;
      let pos = 0;
      Listener.analyser = {
        getFloatTimeDomainData(b) {
          for (let i = 0; i < b.length; i++) {
            const k = pos - b.length + i;
            b[i] = k >= 0 && k < x.length ? x[k] : 0;
          }
        },
      };
      card = c; // (turning the card over deals with this card, not with whichever one the page started with)
      setFlipped(false);
      Listener.st = null;
      Listener.reset(c);
      flippedAt = 0; // (the shortcut notes are ignored for a moment after the card turns over)
      let shortcuts = 0;
      const shortcut = Listener.shortcut.bind(Listener);
      Listener.shortcut = (m, fresh) => {
        const used = shortcut(m, fresh);
        if (used) shortcuts++;
        return used;
      };
      if (startIdx !== undefined) Listener.st.idx = startIdx;
      if (startStep !== undefined) Listener.st.step = Listener.st.idx = startStep; // (a chord: the string to play)
      for (let t = 0; t < x.length / SR; t += 0.025) {
        simT = t;
        pos = Math.floor(t * SR);
        Listener.tick();
      }
      const st = Listener.st;
      Listener.active = false;
      return { now: document.getElementById('hearNow').textContent, shortcuts, flipped, msg: st.msg, log: st.log.map(l => l.name + (l.note ? "(" + l.note + ")" : "")).join(" "), step: st.step, planLen: st.plan ? st.plan.length : 0, idx: st.idx, total: st.seq.length, done: st.done, mistakes: st.mistakes, restarts, found: st.found };
    },
    { arr: Array.from(samples), mode, fret, type, startIdx, startStep, pick, SR }
  );
}

(async () => {
  const clip = loadClip('G_Lydian.mp3');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(PAGE);

  const lydian = { mode: 3, fret: 3, type: 'scale' }; // G Lydian, root on the low E string
  const wholeScale = r => r.done && r.idx === r.total && r.mistakes === 0 && r.restarts === 0;
  const cases = [];
  const add = (name, ok, detail) => cases.push({ name, ok, detail });

  for (const [name, samples] of [
    ['real take: G Lydian up and down', clip],
    ['same take, a quarter of the volume', scaled(clip, 0.25)],
    ['same take, three times as loud (clipped)', scaled(clip, 3)],
    ['same take with added noise', noisy(clip, 0.004)],
    ['same take, 35 cents sharp', detuned(clip, 35)],
    ['same take, 40 cents flat', detuned(clip, -40)],
  ]) {
    const r = await run(page, samples, lydian);
    add(name, wholeScale(r), `${r.idx}/${r.total} notes, ${r.mistakes} mistakes, ${r.restarts} restarts`);
  }

  {
    // G2 left ringing and plucked again while the card waits for A♭2 (G2 Locrian): not the next note
    const x = new Float32Array(8 * SR);
    addNote(x, 43, 0.5, 0.25, 4);
    addNote(x, 43, 3.0, 0.25, 1.5);
    const r = await run(page, x, { mode: 6, fret: 3, type: 'scale' });
    add('the same note plucked again is not taken for the next note', r.idx === 1 && r.mistakes === 0, `at note ${r.idx}, ${r.mistakes} mistakes`);
  }
  {
    // the same take on a parent-root card: D3 and D4 are the parent roots of G Lydian
    const r = await run(page, clip, { mode: 3, fret: 3, type: 'parent' });
    add('parent-root card finds both D3 and D4', r.done && r.found.length === 2, `found ${JSON.stringify(r.found)}`);
  }

  {
    // Chords are plucked one string at a time. Am at the nut leaves the low E muted (x 0 2 2 1 0).
    const pluckAll = midis => {
      const x = new Float32Array((midis.length + 2) * SR);
      midis.forEach((m, i) => addNote(x, m, 0.5 + i * 0.9, 0.25, 2.5));
      return x;
    };
    const am = { mode: 5, fret: 5, type: 'triad', pick: 1 };
    let r = await run(page, pluckAll([45, 52, 57, 60, 64]), am);
    add('open Am: the muted low E can be left out', r.done && r.mistakes === 0, `step ${r.step}/${r.planLen}, ${r.mistakes} mistakes`);
    // Cm is the same shape moved up to the 3rd fret, so its muted low E is still required
    r = await run(page, pluckAll([48, 55, 60, 63, 67]), { mode: 5, fret: 8, type: 'triad', pick: 1 });
    add('movable Cm: leaving out the muted low E is not accepted', !r.done && r.mistakes > 0, `step ${r.step}/${r.planLen}, ${r.mistakes} mistakes`);
    // Emaj7 at the nut is E x D G B x: the muted A in the middle and the high e at the end are optional
    r = await run(page, pluckAll([40, 51, 56, 59]), { mode: 0, fret: 0, type: 'tetrad', pick: 0 });
    add('open E major 7: muted strings in the middle and at the end can be left out', r.done && r.mistakes === 0, `step ${r.step}/${r.planLen}, ${r.mistakes} mistakes, ${r.log} ${r.msg}`);
  }

  {
    // Real chord takes with the low E string muted and plucked one string at a time. The muted string
    // gives a dull thump that is neither a note nor a ringing string.
    // D minor, root on A (x 5 7 7 6 5): all six strings.
    let r = await run(page, loadClip('D_minor_root_on_A.mp3'), { mode: 1, fret: 10, type: 'triad', pick: 1 });
    add('real D minor take: muted low E, then five notes', r.done && r.mistakes === 0, `step ${r.step}/${r.planLen}, ${r.mistakes} mistakes, ${r.msg}`);
    // C major, root on A (x 3 5 5 5 3): the take has no clear top string, so it ends one step short.
    r = await run(page, loadClip('C_major_muted_E.mp3'), { mode: 0, fret: 8, type: 'triad', pick: 1 });
    add('real C major take: muted low E accepted, notes follow with no mistakes', r.step >= 5 && r.mistakes === 0, `step ${r.step}/${r.planLen}, ${r.mistakes} mistakes, ${r.log}`);
  }

  const shortcuts = loadClip('shortcut_notes.mp3');
  {
    // The two shortcut notes, C♯6 then C6, three times over. The first one turns the card over, the
    // next turns it back, and so on, so six in all and the card ends up on its front.
    // Also played softly (a quarter of the volume): soft plucks used to be missed, and on a chord card
    // the first one was taken for the muted low E.
    for (const [label, samples] of [['', shortcuts], [' played softly', scaled(shortcuts, 0.25)]])
      for (const [type, mode, fret] of [['scale', 3, 3], ['triad', 0, 5], ['triad', 5, 8], ['parent', 3, 3]]) {
        const r = await run(page, samples, { mode, fret, type, pick: 1 });
        add(`shortcut notes${label} on a ${type} card`, r.shortcuts === 6 && !r.flipped && (!r.planLen || r.step === 0), `${r.shortcuts} of 6 heard, card on its ${r.flipped ? 'back' : 'front'}, chord step ${r.step}`);
      }
  }

  {
    // C♯6 pressed halfway through a scale, with C♯4 (two octaves down) among the next notes, must still
    // flip the card and not be marked as a wrong note.
    const probe = await page.evaluate(() => {
      const c = makeCard(3, 9, 'scale'); // C♯ Dorian
      Listener.reset(c);
      const seq = Listener.st.seq;
      return { idx: seq.indexOf(61) - 1, has: seq.includes(61) };
    });
    const r = await run(page, shortcuts, { mode: 3, fret: 9, type: 'scale', startIdx: Math.max(probe.idx, 0), pick: 1 });
    add('C♯6 mid-scale flips the card while C♯4 is next', probe.has && r.shortcuts >= 1 && r.mistakes === 0, `${r.shortcuts} shortcuts, ${r.mistakes} mistakes, ${r.msg}`);
  }

  {
    // The Heard box names the note just heard and how far off it was
    const shape = /^[A-G][♯♭]?\d [+−±]\d+¢$/;
    let r = await run(page, clip, { mode: 6, fret: 3, type: 'scale', pick: 0 });
    add('Heard "Now" shows a scale note with cents', /[A-G]/.test(r.now), `shows "${r.now}"`);
    const cents = await page.evaluate(() => (showLive('G3', 12), document.getElementById('hearNow').textContent + ' | ' + (showLive('A3', -7), document.getElementById('hearNow').textContent)));
    add('Heard "Now" formats cents with a sign', cents === 'G3 +12¢ | A3 −7¢', cents);
    // every kind of card that has a Heard box shows what was just heard
    const pluck = midis => {
      const x = new Float32Array((midis.length + 2) * SR);
      midis.forEach((m, i) => addNote(x, m, 0.5 + i * 0.9, 0.25, 2.5));
      return x;
    };
    for (const [type, samples, mode, fret] of [
      ['scale', clip, 6, 3],
      ['parent', clip, 6, 3],
      ['roots', clip, 6, 3],
      ['tetrad', pluck([40, 51, 56, 59]), 0, 0],
    ]) {
      r = await run(page, samples, { mode, fret, type, pick: 0 });
      add(`Heard "Now" shows a note on a ${type} card`, /[A-G]/.test(r.now), `shows "${r.now}"`);
    }
    // playing the other kind of root names it, and the message shows under the Heard box too
    r = await run(page, pluck([49]), { mode: 6, fret: 8, type: 'roots', pick: 0 });
    const both = await page.evaluate(() => [document.getElementById('listenMsg').textContent, document.getElementById('hmsg').textContent]);
    add('mode roots card: the parent root is named as such', /D♭ is the major parent root, not the mode root/.test(r.msg), `"${r.msg}"`);
    add('messages show under the Heard box too', both[0] !== '' && both[0] === both[1], JSON.stringify(both));
    r = await run(page, pluck([48]), { mode: 6, fret: 8, type: 'parent', pick: 0 });
    add('parent root card: the mode root is named as such', /C is the mode root, not the major parent root/.test(r.msg), `"${r.msg}"`);
    r = await run(page, loadClip('D_minor_root_on_A.mp3'), { mode: 1, fret: 10, type: 'triad', pick: 1 });
    add('Heard "Now" shows a chord note with cents', shape.test(r.now), `shows "${r.now}"`);
  }

  {
    // Chord cards never ask for anything on the 12th fret or higher, and both ways is on by default
    const bad = await page.evaluate(() => {
      const out = [];
      for (const type of ['triad', 'tetrad'])
        for (let mi = 0; mi < 7; mi++)
          for (let rf = 0; rf <= 19; rf++) {
            const q = type === 'triad' ? MODES[mi].triad : MODES[mi].tetrad;
            SHAPES[type][q].forEach((sh, i) => {
              if (!placeShape(sh, mi, rf, true)) return; // such a shape is never picked for this root
              const cp = chordPlan({ ...makeCard(mi, rf, type), pick: i });
              if (cp.placed.hi > 11) out.push(`${type} ${mi} ${rf} ${sh.name}`);
            });
          }
      for (let i = 0; i < 3000; i++) {
        const c = pickCard();
        if (c.type !== 'scale' && c.type !== 'tetrad' && c.type !== 'triad') continue;
        if (c.type === 'scale') continue;
        const cp = chordPlan(c);
        if (cp.placed.hi > 11) out.push(`picked ${c.type} ${c.modeIdx} ${c.rootFret}`);
      }
      return out;
    });
    add('chord cards stay below the 12th fret', bad.length === 0, bad.slice(0, 3).join('; '));
    // the tune-up notice: out by 20 cents or more over several notes, gone again within 15
    const tw = await page.evaluate(() => {
      const out = [];
      Listener.active = true;
      Listener.tune = 0;
      Listener.tuneN = 0;
      Listener.tuneWarn = false;
      for (let i = 0; i < 3; i++) Listener.learnTune(30);
      renderListen();
      out.push($('htune').hidden); // too few notes yet
      for (let i = 0; i < 8; i++) Listener.learnTune(30);
      renderListen();
      out.push($('htune').hidden, $('htune').textContent);
      S.tuneWarning = false;
      renderListen();
      const off = $('htune').hidden; // the setting switches it off
      S.tuneWarning = true;
      renderListen();
      for (let i = 0; i < 6; i++) Listener.learnTune(5);
      renderListen();
      out.push($('htune').hidden, off && defaults.tuneWarning === true);
      Listener.active = false;
      Listener.tune = 0;
      Listener.tuneN = 0;
      Listener.tuneWarn = false;
      renderListen();
      return out;
    });
    add('tune-up notice comes and goes', tw[0] === true && tw[1] === false && /sharp/.test(tw[2]) && tw[3] === true && tw[4] === true, JSON.stringify(tw));
    add('scale up and down is on by default', await page.evaluate(() => defaults.bothWays === true), '');
  }

  {
    // The recorder keeps the last 90 seconds with a log, and saves them as a valid zip
    const b64 = await page.evaluate(async () => {
      Recorder.begin(48000);
      const chunk = new Float32Array(4096).fill(0.1);
      Recorder.note('card', { card: 'scale' });
      for (let i = 0; i < Math.ceil((100 * 48000) / 4096); i++) {
        if (i === 100) Recorder.note('heard', { note: 'E2' });
        Recorder.feed(chunk);
      }
      Recorder.note('heard', { note: 'A2' });
      const buf = new Uint8Array(await Recorder.build().arrayBuffer());
      let s = '';
      for (const v of buf) s += String.fromCharCode(v);
      return { data: btoa(s), seconds: Recorder.seconds(), events: Recorder.events.length };
    });
    const zipPath = path.join(require('os').tmpdir(), 'recorder-test.zip');
    fs.writeFileSync(zipPath, Buffer.from(b64.data, 'base64'));
    let tested = '';
    try {
      tested = execFileSync('unzip', ['-t', zipPath]).toString();
    } catch (e) {
      tested = String(e);
    }
    const list = execFileSync('unzip', ['-l', zipPath]).toString();
    const log = JSON.parse(execFileSync('unzip', ['-p', zipPath, 'log.json']).toString());
    add('recorder keeps 90 seconds and saves a valid zip', b64.seconds > 89 && b64.seconds <= 90.1 && /No errors/.test(tested) && /recording.wav/.test(list) && /log.json/.test(list) && log.events.some(e => e.type === 'heard' && e.note === 'A2') && log.events.some(e => e.type === 'card'), `${b64.seconds.toFixed(1)} s, ${b64.events} events, ${tested.trim().split('\n').pop()}`);
  }

  {
    // A real take (a descending E♭ major scale on the low strings, the player lost their place and plays the
    // root, E♭3 on the low E string, again to start over). The loud, nearly pure low note was never heard.
    const r = await run(page, loadClip('restart_on_low_E.mp3'), { mode: 0, fret: 11, type: 'scale', startIdx: 22, pick: 0 });
    add('real take: the low E♭ root starts the scale over', r.idx === 1 && r.msg === 'Starting over' && r.mistakes === 0, `idx ${r.idx}, "${r.msg}", ${r.mistakes} mistakes`);
  }

  {
    // A real take (E major, ascending, the player plays seven notes, E2 to D♯3). The low E ringing under it
    // has a second harmonic that wavers, which was taken for the E3 above it being played, an eighth note.
    const r = await run(page, loadClip('ringing_octave_E3.mp3'), { mode: 0, fret: 0, type: 'scale', startIdx: 0, pick: 0 });
    add('real take: a ringing low E is not heard as the E an octave up', r.idx === 7 && r.mistakes === 0, `idx ${r.idx}, ${r.mistakes} mistakes`);
  }

  {
    // A real take (B♭ Ionian, up the scale; D4 is waited for and the player plays C♯4, a semitone below, on the high strings,
    // where a note has few overtones). The neighboring semitone leaked into the score of the note waited for and was credited.
    const r = await run(page, loadClip('semitone_below_D4.mp3'), { mode: 0, fret: 6, type: 'scale', startIdx: 9, pick: 0 });
    add('real take: C♯4 is not credited as D4', r.idx === 9 && r.mistakes >= 1 && /C♯4/.test(r.msg), `idx ${r.idx}, "${r.msg}", ${r.mistakes} mistakes`);
  }

  {
    // 4-part chords: with "alternates only", a shape that has an alternate is asked for as the alternate
    const alt = await page.evaluate(() => {
      const names = (q, rf) => voicingChoices('tetrad', q, MODES.findIndex(m => m.tetrad === q), rf).map(i => SHAPES.tetrad[q][i].name);
      S.altChordsOnly = false;
      const off = names('Dom7', 3);
      S.altChordsOnly = true;
      const on = names('Dom7', 3);
      const maj = names('Maj7', 3);
      S.altChordsOnly = false;
      return { off, on, maj };
    });
    add('alternates only: the alternate replaces the usual E shape', alt.off.includes('Root on E') && alt.off.includes('Root on E \u00b7 alt') && !alt.on.includes('Root on E') && alt.on.includes('Root on E \u00b7 alt') && alt.on.includes('Root on D') && alt.maj.includes('Root on E'), JSON.stringify(alt));
  }

  {
    // Three C6 plucks from a modeling amp's USB output, where much of the sound is overtones (the fundamental
    // is a fifth to a half of the growth): they used to be missed, or needed a few loud tries. (Real recording.)
    const soft = loadClip('shortcut_notes_soft.mp3');
    for (const [type, mode, fret] of [['scale', 3, 3], ['triad', 0, 5], ['parent', 3, 3]]) {
      const r = await run(page, soft, { mode, fret, type, pick: 1 });
      add(`shortcut notes with a lot of overtones on a ${type} card`, r.shortcuts === 3, `${r.shortcuts} of 3 heard`);
    }
  }

  {
    // A3 played where A♯3 is waited for, with G♯3 still ringing beside it: a mistake, not the next note. (Real take.)
    const r = await run(page, loadClip('semitone_below_A_sharp3.mp3'), { mode: 1, fret: 9, type: 'scale' });
    add('a semitone below the note waited for is marked wrong', r.idx === 5 && r.mistakes === 1, `at note ${r.idx}, ${r.mistakes} mistakes`);
  }
  {
    // G♯4 played softly, twice, where G4 is waited for: marked wrong (B Aeolian, from E4). (Real take.)
    const r = await run(page, loadClip('soft_wrong_G_sharp4.mp3'), { mode: 5, fret: 7, type: 'scale', startIdx: 10 });
    add('a soft wrong note played twice is marked wrong', r.mistakes >= 1 && r.idx === 15, `at note ${r.idx}, ${r.mistakes} mistakes`);
  }

  {
    // A chord shape that starts on the D string (E and A both muted): muting E and A, or just one of them, is
    // enough; plucking neither is not. (Made-up plucks and thumps.)
    const info = await page.evaluate(() => {
      const c = makeCard(6, 8, 'triad');
      c.pick = 2;
      Listener.reset(c);
      return { grp: Listener.st.grp, plan: Listener.st.plan.map(p => (p.kind === 'note' ? p.m : 'mute')) };
    });
    const thump = (out, t0) => {
      let seed = 7;
      for (let i = 0; i < 0.12 * SR; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        out[Math.floor(t0 * SR) + i] += (seed / 4294967296 - 0.5) * 0.3 * Math.exp(-i / (0.015 * SR));
      }
    };
    const results = {};
    for (const variant of ['E and A', 'A only', 'E only', 'none']) {
      const x = new Float32Array(10 * SR);
      let t = 0.5;
      if (variant === 'E and A' || variant === 'E only') { thump(x, t); t += 0.6; }
      if (variant === 'E and A' || variant === 'A only') { thump(x, t); t += 0.6; }
      for (const n of info.plan.filter(v => v !== 'mute')) { addNote(x, n, t, 0.2, 1.2); t += 0.6; }
      const r = await run(page, x, { mode: 6, fret: 8, type: 'triad', pick: 2 });
      results[variant] = r.done && r.mistakes === 0;
    }
    add('D-string voicing: muting E and A, or one of them, is enough', info.grp && results['E and A'] && results['A only'] && results['E only'] && !results.none, JSON.stringify(results));
  }
  {
    // A quiet B string in a chord (the growth is a fraction of the other strings') is still heard, and the
    // chord moves on to the next string. (Real recording, 1.6 s: the G string, then the B string.)
    const r = await run(page, loadClip('quiet_B_string.mp3'), { mode: 2, fret: 9, type: 'tetrad', startStep: 3, pick: 0 });
    add('chord: a quiet B string is heard', r.step === 5 && r.mistakes === 0, JSON.stringify(r));
  }

  {
    // Playing the B string a fret too low (G#4 for A4 in an F chord) is named as a wrong note even though
    // the quiet high string scores low, and not called a dead string. (Real recording, 1.5 s.)
    const r = await run(page, loadClip('wrong_fret_B_string.mp3'), { mode: 0, fret: 13, type: 'triad', startStep: 4, pick: 1 });
    add('chord: the B string a fret low is a wrong note, not a dead string', /G\u266f on the B string is not part of this voicing/.test(r.msg) && r.mistakes >= 1 && r.step === 4, JSON.stringify(r));
  }

  {
    // The Settings dialog: opens and closes, "only" leaves one card type or mode on, and the metronome
    // tempo is random or fixed
    const st = await page.evaluate(() => {
      const out = {};
      for (const id of ['aboutOverlay', 'changeOverlay']) $(id).hidden = true;
      $('settingsBtn').click();
      out.opened = !$('settingsOverlay').hidden;
      document.querySelector('.stab[data-tab=display]').click();
      out.tab = !$('pane-display').hidden && $('pane-cards').hidden;
      document.querySelector('.only[data-only=type][data-i=triad]').click();
      out.types = Object.keys(S.types).filter(k => S.types[k]).join();
      out.boxes = document.querySelectorAll('input[data-type]:checked').length;
      document.querySelector('.only[data-only=mode][data-i="3"]').click();
      out.modes = S.modes.map((on, i) => (on ? i : -1)).filter(i => i >= 0).join();
      out.card = card && card.type === 'triad' && card.modeIdx === 3;
      $('type-scale').click(); // switch one back on
      out.back = Object.keys(S.types).filter(k => S.types[k]).join();
      // tempo: random by default, and the slider row is hidden then
      S.metro = true;
      out.randomRow = $('metroBpm').disabled && !$('metroBpmRow').hidden;
      $('metroRandom').click();
      out.fixedRow = !$('metroBpm').disabled && S.metroRandom === false;
      $('metroBpm').value = 123;
      $('metroBpm').dispatchEvent(new Event('input', { bubbles: true }));
      $('metroBpm').dispatchEvent(new Event('change', { bubbles: true }));
      out.bpm = S.metroBpm;
      out.readout = $('metroBpmOut').textContent;
      out.pick = pickBpm();
      $('metroRandom').click();
      const p = pickBpm();
      out.random = p >= 80 && p <= 140 && p % 10 === 0;
      S.metro = false;
      $('settingsOverlay').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      out.closed = $('settingsOverlay').hidden;
      $('resetBtn').click();
      $('resetBtn').click();
      out.reset = Object.values(S.types).every(Boolean) && S.modes.every(Boolean) && S.metroRandom === true && S.metroBpm === 100;
      return out;
    });
    add('settings dialog: opens, tabs and closes', st.opened && st.tab && st.closed, JSON.stringify(st));
    add('settings: only leaves one card type and one mode on', st.types === 'triad' && st.boxes === 1 && st.modes === '3' && st.card === true && st.back === 'scale,triad', JSON.stringify(st));
    add('settings: random or fixed metronome tempo', st.randomRow === true && st.fixedRow === true && st.bpm === 123 && st.readout === '123 BPM' && st.pick === 123 && st.random === true && st.reset === true, JSON.stringify(st));
  }

  {
    // M switches the metronome setting on and off, and it stays that way on the next card
    const mk = await page.evaluate(() => {
      for (const id of ['aboutOverlay', 'changeOverlay', 'settingsOverlay']) $(id).hidden = true;
      S.metro = false;
      nextCard(true);
      const out = { before: !card.bpm && $('metroText').textContent === 'Metronome off' };
      const press = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
      press();
      out.on = S.metro === true && $('metroOn').checked && !!card.bpm && /BPM/.test($('metroText').textContent);
      press();
      out.off = S.metro === false && !$('metroOn').checked && !card.bpm && !Metro.running && $('metroText').textContent === 'Metronome off';
      nextCard(true);
      out.next = !card.bpm;
      // the setting on, but a chord card has no tempo: M plays it there and leaves the setting on
      S.metro = true;
      card = applyLayoutSwap(makeCard(0, 3, 'triad'));
      syncMetro();
      out.hint = $('metroText').textContent === 'Plays on scale cards';
      press();
      out.chord = S.metro === true && !!card.bpm && /BPM/.test($('metroText').textContent);
      Metro.stop();
      S.metro = false;
      return out;
    });
    add('M switches the metronome setting on and off', mk.before && mk.on && mk.off && mk.next && mk.hint && mk.chord, JSON.stringify(mk));
  }

  {
    // The tuner's line follows a quiet note while it rings (a B string through an amp's USB output, peaking
    // at about 0.012), not only its first half second. (Real recording, 1.9 s.)
    const x = loadClip('tuner_B_string_rings.mp3');
    const longest = await page.evaluate(
      ({ arr, SR }) => {
        const x = Float32Array.from(arr);
        let T = 0;
        performance.now = () => T * 1000 + 100000;
        let pos = 0;
        Tuner.ctx = { sampleRate: SR };
        Tuner.buf = new Float32Array(8192);
        Tuner.analyser = { getFloatTimeDomainData(b) { for (let i = 0; i < b.length; i++) { const k = pos - b.length + i; b[i] = k >= 0 && k < x.length ? x[k] : 0; } } };
        Object.assign(Tuner, { active: true, rmsHist: [], nf: null, disp: null, hist: [], pts: [], age: 0, quietN: 0, lastSound: performance.now(), openedAt: performance.now(), backHits: 0 });
        for (let t = 0; t < x.length / SR; t += 0.05) { T = t; pos = Math.floor(t * SR); Tuner.tick(); }
        Tuner.active = false;
        let best = 0, start = null, prev = null;
        for (const p of Tuner.pts) {
          if (prev === null || p.t - prev > 300) start = p.t;
          best = Math.max(best, (p.t - start) / 1000);
          prev = p.t;
        }
        return best;
      },
      { arr: Array.from(x), SR }
    );
    add('tuner: the line follows a quiet note while it rings', longest > 1.0, `${longest.toFixed(2)} s`);
  }

  {
    // The tuner records too: with a (fake) microphone playing A2 it keeps audio and logs its readings,
    // and gives the recorder back when closed.
    const t = await page.evaluate(async () => {
      navigator.mediaDevices.getUserMedia = async () => {
        const c = new AudioContext();
        const o = c.createOscillator();
        o.frequency.value = 110;
        const d = c.createMediaStreamDestination();
        o.connect(d);
        o.start();
        return d.stream;
      };
      Recorder.detach(); // (the earlier cases left it recording)
      openTuner();
      await new Promise(r => setTimeout(r, 2000));
      const ev = Recorder.events.filter(e => e.type === 'tuner' && e.cents !== undefined);
      const out = { tool: Recorder.tool, rec: Recorder.active, n: ev.length, string: ev.length ? ev[ev.length - 1].string : '', size: Recorder.build().size };
      closeTuner();
      out.closed = !Recorder.active && Recorder.samples > 0;
      return out;
    });
    add('the tuner records its readings and releases the recorder', t.tool === 'tuner' && t.rec && t.n > 10 && t.string === 'A' && t.size > 100000 && t.closed, JSON.stringify(t));
  }

  {
    // Restart (R, the button, or the B5 note) starts the card over from either side. B5 is a shortcut
    // note too, so a scale card does not take it as a wrong note.
    const r = await page.evaluate(() => {
      closeTuner && tunerIsOpen() && closeTuner();
      const c = makeCard(4, 3, 'scale');
      card = c;
      renderFront();
      setFlipped(false);
      syncListen();
      const out = {};
      Listener.st.idx = 5;
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }));
      out.key = Listener.st.idx === 0 && Listener.st.c === c;
      renderBack();
      setFlipped(true);
      Listener.st.idx = 4;
      document.getElementById('restartBtn').click();
      out.button = Listener.st.idx === 0 && !flipped && card === c;
      Listener.st.idx = 4;
      flippedAt = 0;
      Listener.shortcut(RESTART_CARD_NOTE, true);
      out.note = Listener.st.idx === 0 && !flipped && card === c;
      return out;
    });
    add('Restart works from the key, the button and the B5 note', r.key && r.button && r.note, JSON.stringify(r));
  }

  add('no errors in the page', errors.length === 0, errors.join('; '));

  let failed = 0;
  for (const c of cases) {
    if (!c.ok) failed++;
    console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}  (${c.detail})`);
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
