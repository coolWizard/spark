class StageFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ambient = [];
    this.confetti = [];
    this.themeId = "tv";
    this.resize();
    window.addEventListener("resize", () => this.resize());
    requestAnimationFrame((t) => this.loop(t));
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  setThemeParticles(themeId) {
    this.themeId = themeId;
    const w = this.canvas.width;
    const h = this.canvas.height;

    if (themeId === "christmas") {
      this.ambient = Array.from({ length: 28 }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 2 + Math.random() * 2.5, vy: 0.4 + Math.random() * 0.8, vx: -0.3 + Math.random() * 0.6,
        alpha: 0.45, color: "255, 255, 255"
      }));
    } else if (themeId === "nature") {
      this.ambient = Array.from({ length: 20 }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 2.5 + Math.random() * 2.5, vy: 0.35 + Math.random() * 0.6, vx: -0.5 + Math.random() * 1.0,
        alpha: 0.35, color: "190, 242, 100"
      }));
    } else if (themeId === "cats") {
      this.ambient = Array.from({ length: 22 }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 2 + Math.random() * 2.4, vy: -0.35 - Math.random() * 0.5, vx: -0.3 + Math.random() * 0.6,
        alpha: 0.28, color: "244, 114, 182"
      }));
    } else {
      this.ambient = Array.from({ length: 18 }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 1.6 + Math.random() * 2.2, vy: -0.25 - Math.random() * 0.45, vx: -0.2 + Math.random() * 0.4,
        alpha: 0.24, color: "253, 224, 71"
      }));
    }
  }

  burstWin() {
    const colors = ["#fde047", "#4ade80", "#60a5fa", "#f472b6"];
    this.confetti = Array.from({ length: 55 }, () => ({
      x: this.canvas.width * 0.5,
      y: this.canvas.height * 0.32,
      vx: (Math.random() - 0.5) * 9,
      vy: -3 - Math.random() * 6,
      size: 5 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1
    }));
  }

  loop() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const p of this.ambient) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y > canvas.height + 10) p.y = -10;
      if (p.y < -10) p.y = canvas.height + 10;
      if (p.x > canvas.width + 10) p.x = -10;
      if (p.x < -10) p.x = canvas.width + 10;

      ctx.beginPath();
      ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    this.confetti = this.confetti.filter((c) => c.life > 0.02);
    for (const c of this.confetti) {
      c.x += c.vx;
      c.y += c.vy;
      c.vy += 0.24;
      c.life *= 0.965;
      ctx.globalAlpha = c.life;
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x, c.y, c.size, c.size);
    }
    ctx.globalAlpha = 1;

    requestAnimationFrame(() => this.loop());
  }
}
