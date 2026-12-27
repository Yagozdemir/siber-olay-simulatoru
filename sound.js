// Kısa sesler WebAudio ile üretilir; dosya indirilmez. Kapatma tercihi tarayıcıda saklanır.
(function (root) {
  const NOTES = { alarm: [[660, 0], [880, 0.12]], tick: [[1200, 0]], correct: [[520, 0], [780, 0.09]], wrong: [[220, 0], [160, 0.14]], tool: [[940, 0]] };
  let context;
  let muted = false;
  try { muted = localStorage.getItem('muted') === '1'; } catch { /* depolama kapalıysa yalnız bu oturum */ }

  function play(name) {
    if (muted || !root.AudioContext) return;
    context = context || new root.AudioContext();
    for (const [frequency, delay] of NOTES[name]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const at = context.currentTime + delay;
      oscillator.type = name === 'wrong' ? 'sawtooth' : 'square';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(name === 'tick' ? 0.025 : 0.05, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + 0.12);
    }
  }

  function toggle() {
    muted = !muted;
    try { localStorage.setItem('muted', muted ? '1' : '0'); } catch { /* yok say */ }
    return muted;
  }

  root.Sound = { play, toggle, get muted() { return muted; } };
})(this);
