/* 배경음악과 효과음: 음원 파일 없이 Web Audio 로 그때그때 만들어요 */

const hz = m => 440 * 2 ** ((m - 69) / 12);
// 화음 한 마디 [베이스, 화음...]. 리디아 느낌(올라간 4도)을 섞어 신비롭게
const CHORDS = [
  [38, 57, 61, 64, 68], // Dmaj7(#11)
  [35, 57, 61, 62, 66], // Bm9
  [43, 57, 59, 62, 66], // Gmaj9
  [40, 56, 59, 63, 66], // Emaj9
  [38, 54, 57, 64, 69], // Dadd9
  [42, 57, 61, 64, 68], // F#m9
  [43, 59, 62, 66, 69], // Gmaj9
  [45, 56, 59, 61, 64], // A(maj9)
];
// 멀리서 부르는 종소리 가락 [마디 안의 몇 번째 박, 음]
const TUNE = [
  [[2, 81], [5, 80], [6, 76]], [[3, 78]], [[1, 74], [2, 78], [4, 81]], [[2, 80], [6, 83]],
  [[2, 81], [3, 85], [5, 81]], [[4, 80]], [[1, 83], [3, 81], [6, 78]], [[2, 76]],
];
const BEAT = .85, BAR = BEAT * 8;
const PENTA = [0, 2, 4, 7, 9];

export function makeSynth(ac, out = ac.destination) {
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(out);
  const music = gain(.0001, comp), duck = gain(1, music), fx = gain(1, comp);

  // 넓은 우주 울림
  const len = Math.floor(ac.sampleRate * 3.5), ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.8; }
  const hall = ac.createConvolver(); hall.buffer = ir; hall.connect(gain(.5, duck));
  const fxHall = ac.createConvolver(); fxHall.buffer = ir; fxHall.connect(gain(.3, fx));
  // 메아리
  const echo = ac.createDelay(2), back = gain(.38, echo), soft = ac.createBiquadFilter(); echo.delayTime.value = BEAT * .75; soft.type = 'lowpass'; soft.frequency.value = 2600; echo.connect(soft); soft.connect(back); soft.connect(duck); soft.connect(hall);

  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  function tone(t, f, { type = 'sine', vol = .1, a = .01, hold = 0, rel = 1, to = [duck], det = 0, glide = 0, filter = 0 }) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det;
    if (glide) o.frequency.exponentialRampToValueAtTime(f * glide, t + rel * .6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, t + a + hold); g.gain.exponentialRampToValueAtTime(.0001, t + a + hold + rel); g.gain.linearRampToValueAtTime(0, t + a + hold + rel + .05);
    let n = o; if (filter) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .7; lp.frequency.setValueAtTime(filter * .5, t); lp.frequency.linearRampToValueAtTime(filter, t + a + hold * .5); lp.frequency.linearRampToValueAtTime(filter * .55, t + a + hold + rel); o.connect(lp); n = lp; }
    n.connect(g); for (const d of to) g.connect(d); o.start(t); o.stop(t + a + hold + rel + .1);
  }
  function wind(t, secs, f0, f1, vol, q, to) {
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + secs);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + secs * .45); g.gain.linearRampToValueAtTime(0, t + secs);
    s.connect(bp); bp.connect(g); for (const d of to) g.connect(d); s.start(t, Math.random()); s.stop(t + secs + .05);
  }

  function bar(n, t) {
    const [bass, ...notes] = CHORDS[n % CHORDS.length];
    tone(t, hz(bass), { vol: .11, a: 2, hold: BAR - 3, rel: 3 }); tone(t, hz(bass + 12), { type: 'triangle', vol: .035, a: 2.5, hold: BAR - 4, rel: 3 });
    for (const m of notes) for (const det of [-7, 7]) tone(t, hz(m), { type: 'sawtooth', vol: .012, a: 2.4, hold: BAR - 3.2, rel: 3.2, det, filter: 1500, to: [duck, hall] });
    // 앞으로 나아가는 느낌의 잔잔한 물결
    if (n % 8 > 1) for (let i = 0; i < 16; i++) tone(t + i * BEAT / 2, hz(notes[[0, 1, 2, 3, 2, 1][i % 6]] + 12), { type: 'triangle', vol: i % 4 ? .016 : .026, rel: .5, to: [duck, echo] });
    // 첫 바퀴는 조용히 시작하고, 그다음부터 가락이 나와요
    if (n > 0) for (const [b, m] of TUNE[n % TUNE.length]) { const at = t + b * BEAT; tone(at, hz(m), { vol: .06, rel: 2.6, to: [duck, hall, echo] }); tone(at, hz(m) * 2.76, { vol: .012, rel: .7, to: [duck, hall] }); }
    if (n % 4 === 2) wind(t + 1, 6, 300, 2200, .03, 3, [duck, hall]);
    if (n % 3 === 1) tone(t + 2.6, hz(93 + PENTA[n % 5]), { vol: .02, rel: 1.8, glide: 1.5, to: [hall, echo] });
  }

  let bars = 0, next = 0;
  return {
    music, duck,
    /** until 초까지의 가락을 미리 예약 */
    schedule(until) { if (next < ac.currentTime) next = ac.currentTime + .1; while (next < until) { bar(bars++, next); next += BAR; } },
    /** 천체를 넘길 때: 휙 + 또롱. step 이 클수록 높은 음 */
    hop(step = 0, t = ac.currentTime + .01) {
      const m = 72 + PENTA[step % 5] + 12 * (Math.floor(step / 5) % 2);
      wind(t, .34, 500, 3800, .22, 1.4, [fx, fxHall]);
      tone(t + .09, hz(m), { vol: .16, rel: .55, to: [fx, fxHall] }); tone(t + .16, hz(m + 7), { vol: .1, rel: .7, to: [fx, fxHall] });
    },
  };
}

/* 단추와 첫 손길에 맞춰 소리를 켜요 */
export function makeSound({ button, note, speaking }) {
  const MODES = [['🎵', '음악과 효과음'], ['🔔', '효과음만'], ['🔇', '소리 끔']], AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { button.hidden = true; return { hop() {} }; }
  let mode = 0, ac = null, synth = null, level = 1;
  try { mode = Math.min(2, Math.max(0, +localStorage.getItem('solar-sound') || 0)); } catch {}
  const show = () => { button.textContent = MODES[mode][0]; button.setAttribute('aria-label', `소리: ${MODES[mode][1]}. 누르면 바뀌어요`); };
  const music = () => { if (!synth) return; const g = synth.music.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(mode ? 0 : .9, t + (mode ? .3 : 2.5)); };
  const tick = () => {
    if (!ac || ac.state !== 'running') return;
    if (!mode) synth.schedule(ac.currentTime + 3);
    const want = speaking() ? .25 : 1; if (want !== level) { level = want; synth.duck.gain.setTargetAtTime(want, ac.currentTime, .2); } // 읽어 줄 때는 음악을 작게
  };
  function wake() {
    if (mode === 2 || document.hidden) return;
    if (!ac) { ac = new AC(); synth = makeSynth(ac); music(); setInterval(tick, 250); ac.onstatechange = tick; }
    if (ac.state !== 'running') ac.resume().then(tick, () => {}); else tick();
  }
  for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, true);
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else wake(); });
  button.onclick = () => { mode = (mode + 1) % 3; try { localStorage.setItem('solar-sound', mode); } catch {} show(); note(MODES[mode][1]); if (mode < 2) { wake(); music(); if (mode === 1) synth?.hop(4); } else ac?.suspend(); };
  show(); wake(); // 브라우저가 허락하면 켜자마자, 아니면 처음 누를 때 시작
  return { hop(step) { if (mode === 2) return; wake(); synth?.hop(step); } };
}
