class StageAudio {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.ctx = null;
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  beep(freq = 520, duration = 0.08, type = "triangle", gainVal = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playKey(isBack = false) {
    this.beep(isBack ? 320 : 540, 0.05, "sine", 0.05);
  }

  playTile(status, idx = 0) {
    const base = status === "correct" ? 660 : status === "present" ? 490 : 280;
    setTimeout(() => this.beep(base + idx * 35, 0.09, "triangle", 0.07), idx * 70);
  }

  playWin() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.beep(f, 0.16, "triangle", 0.09), i * 95);
    });
  }

  playBuzzer() {
    this.beep(160, 0.32, "sawtooth", 0.09);
  }
}
