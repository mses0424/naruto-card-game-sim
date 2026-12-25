/**
 * Bandai NARUTO CARD GAME — Field & Jutsu Visual Effects Engine (場地特效引擎)
 * Renders continuous ambient battlefield particles + signature anime Jutsu animations
 * on an HTML5 Canvas overlay plus dynamic Cut-In Banners & Screen Shake!
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  class ArenaVfxEngine {
    constructor(canvasEl, bannerLayerEl, options = {}) {
      this.enabled = options.enabled === true; // Disabled by default per user preference
      this.canvas = canvasEl;
      this.ctx = this.enabled && canvasEl ? canvasEl.getContext('2d') : null;
      this.bannerLayer = bannerLayerEl;
      this.themeId = 'FINAL_VALLEY';
      this.ambientParticles = [];
      this.effects = [];
      this.running = false;
      this.lastTime = 0;

      if (this.enabled && this.canvas) {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        this.initAmbient();
        this.start();
      }
    }

    setEnabled(flag) {
      this.enabled = Boolean(flag);
      if (!this.enabled && this.ctx) {
        this.ctx.clearRect(0, 0, this.width || 0, this.height || 0);
      }
    }

    setTheme(themeId) {
      if (!this.enabled || !NCG.ARENA_THEMES[themeId]) return;
      this.themeId = themeId;
      this.initAmbient();
    }

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.parentElement
        ? this.canvas.parentElement.getBoundingClientRect()
        : { width: window.innerWidth, height: window.innerHeight };
      this.width = Math.max(300, rect.width);
      this.height = Math.max(300, rect.height);
      this.canvas.width = this.width;
      this.canvas.height = this.height;
    }

    initAmbient() {
      this.ambientParticles = [];
      const count = 42;
      for (let i = 0; i < count; i++) {
        this.ambientParticles.push(this.spawnAmbientParticle(true));
      }
    }

    spawnAmbientParticle(randomY = false) {
      const w = this.width || 1200;
      const h = this.height || 800;
      if (this.themeId === 'FINAL_VALLEY') {
        return {
          x: Math.random() * w,
          y: randomY ? Math.random() * h : h + 10,
          vx: (Math.random() - 0.5) * 28,
          vy: -(20 + Math.random() * 45),
          size: 1.5 + Math.random() * 3,
          alpha: 0.25 + Math.random() * 0.55,
          color: Math.random() > 0.35 ? '#fb923c' : '#38bdf8',
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 2,
        };
      }
      if (this.themeId === 'HIDDEN_LEAF') {
        return {
          x: Math.random() * w,
          y: randomY ? Math.random() * h : -15,
          vx: 18 + Math.random() * 30,
          vy: 18 + Math.random() * 28,
          size: 4 + Math.random() * 4.5,
          alpha: 0.3 + Math.random() * 0.45,
          color: Math.random() > 0.3 ? '#4ade80' : '#86efac',
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 3,
        };
      }
      // HIDDEN_SAND
      return {
        x: randomY ? Math.random() * w : -10,
        y: Math.random() * h,
        vx: 55 + Math.random() * 65,
        vy: (Math.random() - 0.5) * 16,
        size: 1.5 + Math.random() * 2.5,
        alpha: 0.2 + Math.random() * 0.45,
        color: Math.random() > 0.4 ? '#fbbf24' : '#f59e0b',
        rot: 0,
        vrot: 0,
      };
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTime = performance.now();
      const loop = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.update(dt);
        this.render();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    /**
     * Trigger any signature Naruto Jutsu or field effect!
     */
    trigger(event) {
      if (!this.enabled || !this.canvas) return;
      const cx = this.width / 2;
      const cy = this.height / 2;
      const type = event.type;

      if (type === 'SUPPORT_CUT_IN') {
        this.showCutInBanner(
          `⚡ 連鎖 CHAIN ${event.linkNo} — ${event.jutsuName}`,
          event.cardName,
          event.color === 'RED' ? '#ef4444' : event.color === 'BLUE' ? '#3b82f6' : '#10b981'
        );
        return;
      }

      if (event.text && ['RASENGAN', 'CHIDORI', 'LIGHTNING_BLADE', 'KOTO_AMATSUKAMI', 'FIRE_STORM', 'SHADOW_POSSESSION', 'AIR_PALM', 'EX_SUMMON_RED', 'EX_SUMMON_BLUE', 'CHAKRA_RECOVERY', 'VICTORY', 'SHARINGAN_LOCK', 'SAND_SURGE', 'EXPANSION_JUTSU', 'SAKURA_IMPACT', 'WATER_TRANSFORM', 'SHADOW_SNAKE'].includes(type)) {
        const bannerColors = {
          RASENGAN: '#0ea5e9',
          CHIDORI: '#38bdf8',
          LIGHTNING_BLADE: '#38bdf8',
          KOTO_AMATSUKAMI: '#e11d48',
          SHARINGAN_LOCK: '#dc2626',
          FIRE_STORM: '#f97316',
          SHADOW_POSSESSION: '#6366f1',
          AIR_PALM: '#a855f7',
          EX_SUMMON_RED: '#f59e0b',
          EX_SUMMON_BLUE: '#6366f1',
          CHAKRA_RECOVERY: '#06b6d4',
          SAND_SURGE: '#d97706',
          EXPANSION_JUTSU: '#ea580c',
          SAKURA_IMPACT: '#ec4899',
          WATER_TRANSFORM: '#06b6d4',
          SHADOW_SNAKE: '#9333ea',
          VICTORY: '#eab308',
        };
        this.showBannerToast(event.text, bannerColors[type] || '#f97316');
      }

      const targetY = event.playerIdx === 0 ? this.height * 0.68 : event.playerIdx === 1 ? this.height * 0.32 : cy;

      switch (type) {
        case 'RASENGAN':
          this.addEffect({ kind: 'RASENGAN', x: cx, y: cy, t: 0, dur: 1.25 });
          this.shakeArena();
          break;
        case 'CHIDORI':
        case 'LIGHTNING_BLADE':
        case 'LIGHTNING_FLASH':
          this.addEffect({ kind: 'LIGHTNING', x: cx, y: cy, t: 0, dur: 0.95, color: '#38bdf8' });
          this.shakeArena();
          break;
        case 'KOTO_AMATSUKAMI':
        case 'SHARINGAN_LOCK':
          this.addEffect({ kind: 'SHARINGAN', x: cx, y: cy, t: 0, dur: 1.3 });
          break;
        case 'FIRE_STORM':
          this.addEffect({ kind: 'FIRE_STORM', x: cx, y: cy, t: 0, dur: 1.2 });
          this.shakeArena();
          break;
        case 'SHADOW_POSSESSION':
          this.addEffect({ kind: 'SHADOW_TENDRILS', x: cx, y: cy, t: 0, dur: 1.1 });
          break;
        case 'AIR_PALM':
          this.addEffect({ kind: 'BAGUA', x: cx, y: cy, t: 0, dur: 1.15 });
          break;
        case 'KUCHIYOSE':
          this.addEffect({ kind: 'SEAL', x: cx, y: targetY, t: 0, dur: 0.9, color: '#facc15', radius: 110 });
          break;
        case 'EX_SUMMON_RED':
          this.addEffect({ kind: 'SEAL', x: cx, y: targetY, t: 0, dur: 1.35, color: '#f97316', radius: 190, epic: true });
          this.shakeArena();
          break;
        case 'EX_SUMMON_BLUE':
          this.addEffect({ kind: 'SEAL', x: cx, y: targetY, t: 0, dur: 1.35, color: '#6366f1', radius: 190, epic: true });
          this.shakeArena();
          break;
        case 'CHAKRA_RECOVERY':
        case 'CHAKRA_BUFF':
        case 'CHAKRA_BLUE':
        case 'SAND_SURGE':
        case 'EXPANSION_JUTSU':
        case 'WATER_TRANSFORM':
        case 'HEAL_AURA':
          this.addEffect({
            kind: 'BURST_RING',
            x: cx,
            y: targetY,
            t: 0,
            dur: 0.9,
            color:
              type === 'SAND_SURGE'
                ? '#fbbf24'
                : type === 'HEAL_AURA'
                ? '#f472b6'
                : type === 'EXPANSION_JUTSU'
                ? '#f97316'
                : '#38bdf8',
          });
          break;
        case 'SHADOW_SNAKE':
        case 'SAKURA_IMPACT':
          this.addEffect({
            kind: 'BURST_RING',
            x: cx,
            y: cy,
            t: 0,
            dur: 0.95,
            color: type === 'SAKURA_IMPACT' ? '#ec4899' : '#9333ea',
          });
          this.shakeArena();
          break;
        case 'ATTACK_SLASH':
          this.addEffect({
            kind: 'SLASH',
            x: cx,
            y: event.targetPlayer === 1 ? this.height * 0.25 : event.targetPlayer === 0 ? this.height * 0.75 : cy,
            t: 0,
            dur: 0.65,
            label: event.text || '',
          });
          this.shakeArena();
          break;
        case 'KO_BURST':
          this.addEffect({ kind: 'KO', x: cx, y: cy, t: 0, dur: 0.75 });
          break;
        case 'VICTORY':
          this.addEffect({ kind: 'VICTORY', x: cx, y: cy, t: 0, dur: 2.5 });
          break;
        default:
          this.addEffect({ kind: 'BURST_RING', x: cx, y: targetY, t: 0, dur: 0.6, color: '#38bdf8' });
      }
    }

    addEffect(fx) {
      // Pre-generate burst particles if needed
      fx.particles = Array.from({ length: fx.epic ? 48 : 26 }, () => {
        const angle = Math.random() * Math.PI * 2;
        const speed = 80 + Math.random() * 280;
        return {
          angle,
          speed,
          size: 2 + Math.random() * 5,
          offset: Math.random() * 0.3,
        };
      });
      this.effects.push(fx);
    }

    shakeArena() {
      const el = document.getElementById('arena-root');
      if (!el) return;
      el.classList.remove('arena-shake');
      void el.offsetWidth;
      el.classList.add('arena-shake');
    }

    showCutInBanner(title, subtitle, color) {
      if (!this.bannerLayer) return;
      const div = document.createElement('div');
      div.className = 'vfx-cutin-banner';
      div.style.setProperty('--cutin-color', color);
      div.innerHTML = `<div class="cutin-sub">${subtitle}</div><div class="cutin-title">${title}</div>`;
      this.bannerLayer.appendChild(div);
      setTimeout(() => div.remove(), 1450);
    }

    showBannerToast(text, color) {
      if (!this.bannerLayer) return;
      const div = document.createElement('div');
      div.className = 'vfx-toast-badge';
      div.style.borderColor = color;
      div.style.boxShadow = `0 0 24px ${color}88`;
      div.textContent = text;
      this.bannerLayer.appendChild(div);
      setTimeout(() => div.remove(), 1400);
    }

    update(dt) {
      // Update ambient particles
      for (let i = 0; i < this.ambientParticles.length; i++) {
        const p = this.ambientParticles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (p.y < -25 || p.y > this.height + 25 || p.x < -25 || p.x > this.width + 25) {
          this.ambientParticles[i] = this.spawnAmbientParticle(false);
        }
      }

      // Update active VFX
      for (let i = this.effects.length - 1; i >= 0; i--) {
        this.effects[i].t += dt;
        if (this.effects[i].t >= this.effects[i].dur) {
          this.effects.splice(i, 1);
        }
      }
    }

    render() {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, this.width, this.height);

      // 1. Render Ambient Field Particles
      for (const p of this.ambientParticles) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (this.themeId === 'HIDDEN_LEAF') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.6, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Render Active Jutsu Effects
      for (const fx of this.effects) {
        const p = Math.min(1, fx.t / fx.dur);
        const alpha = 1 - p;
        ctx.save();

        if (fx.kind === 'RASENGAN') {
          const r = 30 + Math.sin(p * Math.PI) * 145;
          const grad = ctx.createRadialGradient(fx.x, fx.y, 4, fx.x, fx.y, r * 1.3);
          grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
          grad.addColorStop(0.4, `rgba(56,189,248,${alpha * 0.9})`);
          grad.addColorStop(1, 'rgba(2,132,199,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, r * 1.3, 0, Math.PI * 2);
          ctx.fill();

          // Spinning wind rings
          ctx.strokeStyle = `rgba(224,242,254,${alpha})`;
          ctx.lineWidth = 4;
          for (let k = 0; k < 4; k++) {
            ctx.save();
            ctx.translate(fx.x, fx.y);
            ctx.rotate(fx.t * 14 + k * 0.8);
            ctx.beginPath();
            ctx.ellipse(0, 0, r, r * 0.38, 0, 0, Math.PI * 1.7);
            ctx.stroke();
            ctx.restore();
          }
          // Expanding shockwave
          ctx.strokeStyle = `rgba(56,189,248,${alpha * 0.8})`;
          ctx.lineWidth = 6 * alpha;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, p * 420, 0, Math.PI * 2);
          ctx.stroke();
        } else if (fx.kind === 'LIGHTNING') {
          // Screen flash
          if (p < 0.2) {
            ctx.fillStyle = `rgba(186,230,253,${(0.2 - p) * 2.2})`;
            ctx.fillRect(0, 0, this.width, this.height);
          }
          ctx.strokeStyle = `rgba(125,211,252,${alpha})`;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 18;
          ctx.lineWidth = 3.5;
          for (let b = 0; b < 7; b++) {
            ctx.beginPath();
            let lx = fx.x + (Math.random() - 0.5) * 40;
            let ly = fx.y + (Math.random() - 0.5) * 40;
            ctx.moveTo(lx, ly);
            const dir = (b / 7) * Math.PI * 2 + fx.t;
            for (let seg = 1; seg <= 7; seg++) {
              lx += Math.cos(dir) * 48 + (Math.random() - 0.5) * 44;
              ly += Math.sin(dir) * 48 + (Math.random() - 0.5) * 44;
              ctx.lineTo(lx, ly);
            }
            ctx.stroke();
          }
        } else if (fx.kind === 'SHARINGAN') {
          const r = 45 + Math.sin(p * Math.PI) * 75;
          ctx.translate(fx.x, fx.y);
          // Genjutsu crimson waves
          for (let ring = 0; ring < 3; ring++) {
            ctx.strokeStyle = `rgba(225,29,72,${alpha * 0.65})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, r + p * 220 + ring * 35, 0, Math.PI * 2);
            ctx.stroke();
          }
          // Eye iris
          ctx.fillStyle = `rgba(220,38,38,${alpha * 0.9})`;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(0,0,0,${alpha})`;
          ctx.lineWidth = 5;
          ctx.stroke();
          // Spinning Mangekyou blades
          ctx.rotate(fx.t * 5);
          ctx.fillStyle = `rgba(10,10,10,${alpha})`;
          for (let k = 0; k < 4; k++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(r * 0.5, -r * 0.25, r * 0.85, 0);
            ctx.quadraticCurveTo(r * 0.35, r * 0.25, 0, 0);
            ctx.fill();
          }
        } else if (fx.kind === 'FIRE_STORM') {
          for (const pt of fx.particles) {
            const dist = pt.speed * p * 1.1;
            const px = fx.x + Math.cos(pt.angle) * dist;
            const py = fx.y + Math.sin(pt.angle) * dist - p * 80;
            const rad = pt.size * 5 * (1 - p * 0.5);
            const g = ctx.createRadialGradient(px, py, 1, px, py, rad);
            g.addColorStop(0, `rgba(254,240,138,${alpha})`);
            g.addColorStop(0.5, `rgba(249,115,22,${alpha * 0.85})`);
            g.addColorStop(1, 'rgba(220,38,38,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(px, py, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (fx.kind === 'SHADOW_TENDRILS') {
          ctx.strokeStyle = `rgba(15,23,42,${alpha * 0.95})`;
          ctx.shadowColor = '#6366f1';
          ctx.shadowBlur = 12;
          ctx.lineWidth = 10 * alpha + 2;
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2;
            const len = p * 340;
            ctx.beginPath();
            ctx.moveTo(fx.x, fx.y);
            ctx.quadraticCurveTo(
              fx.x + Math.cos(ang + 0.4) * len * 0.5,
              fx.y + Math.sin(ang + 0.4) * len * 0.5,
              fx.x + Math.cos(ang) * len,
              fx.y + Math.sin(ang) * len
            );
            ctx.stroke();
          }
        } else if (fx.kind === 'BAGUA') {
          const r = 40 + p * 180;
          ctx.translate(fx.x, fx.y);
          ctx.rotate(fx.t * 1.2);
          ctx.strokeStyle = `rgba(216,180,254,${alpha})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let s = 0; s < 8; s++) {
            const a = (s / 8) * Math.PI * 2;
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
          ctx.stroke();
        } else if (fx.kind === 'SEAL') {
          const r = fx.radius * (0.4 + p * 0.85);
          ctx.translate(fx.x, fx.y);
          ctx.rotate(fx.t * 2.5);
          ctx.strokeStyle = fx.color;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = fx.epic ? 5 : 3;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
          ctx.stroke();
          // Runes around ring
          for (let s = 0; s < 12; s++) {
            const a = (s / 12) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            ctx.stroke();
          }
          for (const pt of fx.particles) {
            const d = pt.speed * p;
            ctx.fillStyle = fx.color;
            ctx.beginPath();
            ctx.arc(Math.cos(pt.angle) * d, Math.sin(pt.angle) * d, pt.size, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (fx.kind === 'SLASH') {
          ctx.strokeStyle = `rgba(254,240,138,${alpha})`;
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 20;
          ctx.lineWidth = 10 * alpha + 2;
          ctx.beginPath();
          ctx.moveTo(fx.x - 160, fx.y - 90);
          ctx.lineTo(fx.x - 160 + 320 * Math.min(1, p * 2.2), fx.y - 90 + 180 * Math.min(1, p * 2.2));
          ctx.stroke();
          if (fx.label) {
            ctx.font = '900 42px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = `rgba(255,255,255,${alpha})`;
            ctx.fillText(fx.label, fx.x, fx.y - 25 - p * 45);
          }
        } else {
          // BURST_RING / KO / VICTORY
          const color = fx.color || '#facc15';
          ctx.strokeStyle = color;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 6 * alpha + 1;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, 20 + p * 260, 0, Math.PI * 2);
          ctx.stroke();
          for (const pt of fx.particles) {
            const d = pt.speed * p;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(fx.x + Math.cos(pt.angle) * d, fx.y + Math.sin(pt.angle) * d, pt.size, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }
    }
  }

  NCG.ArenaVfxEngine = ArenaVfxEngine;
})(window);
