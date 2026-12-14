// Feeds recordings through the real listener (no microphone needed) and checks what it hears.
//
//   npm install && npx playwright install chromium   (once)
//   npm test
//
// Needs `ffmpeg` on the PATH to decode tests/fixtures/G_Lydian.mp3.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');

const SR = 48000;
const PAGE = 'file://' + path.join(__dirname, '..', 'index.html');
const CLIP = path.join(__dirname, 'fixtures', 'G_Lydian.mp3');

// A real take: G Lydian from G2 up to B4 and back down, one note at a time (17 up, 16 down).
function loadClip() {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', CLIP, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], {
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
async function run(page, samples, { mode, fret, type, startIdx }) {
  return page.evaluate(
    ({ arr, mode, fret, type, startIdx, SR }) => {
      const x = Float32Array.from(arr);
      let simT = 0;
      performance.now = () => simT * 1000 + 100000; // the page sees recorded time, not real time
      const c = makeCard(mode, fret, type);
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
      Listener.st = null;
      Listener.reset(c);
      if (startIdx !== undefined) Listener.st.idx = startIdx;
      for (let t = 0; t < x.length / SR; t += 0.025) {
        simT = t;
        pos = Math.floor(t * SR);
        Listener.tick();
      }
      const st = Listener.st;
      Listener.active = false;
      return { idx: st.idx, total: st.seq.length, done: st.done, mistakes: st.mistakes, restarts, found: st.found };
    },
    { arr: Array.from(samples), mode, fret, type, startIdx, SR }
  );
}

(async () => {
  const clip = loadClip();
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

  add('no errors in the page', errors.length === 0, errors.join('; '));

  let failed = 0;
  for (const c of cases) {
    if (!c.ok) failed++;
    console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}  (${c.detail})`);
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
