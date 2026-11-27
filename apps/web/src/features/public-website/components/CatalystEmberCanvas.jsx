import React, { useEffect, useRef } from 'react';

/**
 * CatalystEmberCanvas
 * Exact Stitch implementation: Kinetic Ember Mesh & Strategic Synapses.
 * Features:
 * - 65 Embers with sinusoidal wobble drift in Red, Amber, and Ruby hues.
 * - Thermal cursor attraction with velocity momentum & alpha intensification.
 * - Proximity synapses with dynamic scarlet glow filaments between nearby embers.
 * - Spark bursts generated on cursor motion and clicks.
 */
export default function CatalystEmberCanvas({ className = '', count = 65, interactive = true, intensity = 1 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const heroZone = canvas.parentElement || document.body;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId;
    let width = 0;
    let height = 0;
    const mouse = { x: -1000, y: -1000, active: false, radius: 190 };
    const embers = [];
    const sparkBursts = [];
    const EMBER_COUNT = count;
    let visible = true;
    let enabled = heroZone.dataset.emberActive !== 'false';

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = heroZone.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(heroZone);

    class Ember {
      constructor() {
        this.reset(true);
      }

      reset(randomY = false) {
        this.x = Math.random() * width;
        this.y = randomY ? Math.random() * height : height + Math.random() * 20;
        this.baseVx = (Math.random() - 0.5) * 0.45;
        this.baseVy = -0.4 - Math.random() * 0.85;
        this.vx = this.baseVx;
        this.vy = this.baseVy;
        this.radius = 1.2 + Math.random() * 2.2;
        this.alpha = 0.25 + Math.random() * 0.6;
        this.wobblePhase = Math.random() * Math.PI * 2;
        this.wobbleSpeed = 0.02 + Math.random() * 0.03;
        this.hue = Math.random() > 0.4 ? 12 : Math.random() > 0.5 ? 28 : 355; // Red, Amber, Ruby
      }

      update() {
        this.wobblePhase += this.wobbleSpeed;
        this.x += this.vx + Math.sin(this.wobblePhase) * 0.4;
        this.y += this.vy;

        // Mouse thermal attraction & interaction
        if (mouse.active) {
          const dx = mouse.x - this.x;
          const dy = mouse.y - this.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < mouse.radius) {
            const force = (1 - dist / mouse.radius) * 0.95;
            this.vx += (dx / (dist || 1)) * force * 0.35;
            this.vy += (dy / (dist || 1)) * force * 0.35;
            this.alpha = Math.min(1, this.alpha + 0.04);
          } else {
            this.vx += (this.baseVx - this.vx) * 0.05;
            this.vy += (this.baseVy - this.vy) * 0.05;
          }
        } else {
          this.vx += (this.baseVx - this.vx) * 0.05;
          this.vy += (this.baseVy - this.vy) * 0.05;
        }

        if (this.y < -20 || this.x < -40 || this.x > width + 40) {
          this.reset(false);
        }
      }

      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${this.hue}, 95%, 60%, ${this.alpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = `hsla(${this.hue}, 100%, 55%, 0.9)`;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    class Spark {
      constructor(x, y) {
        this.x = x;
        this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 3.5;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.alpha = 1;
        this.decay = 0.02 + Math.random() * 0.03;
        this.radius = 1.0 + Math.random() * 1.6;
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= 0.94;
        this.vy *= 0.94;
        this.alpha -= this.decay;
      }

      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 174, 34, ${this.alpha})`;
        ctx.fill();
      }
    }

    for (let i = 0; i < EMBER_COUNT; i++) {
      embers.push(new Ember());
    }

    const onMouseMove = (e) => {
      const rect = heroZone.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;

      if (Math.random() < 0.28) {
        sparkBursts.push(new Spark(mouse.x, mouse.y));
      }
    };

    const onMouseLeave = () => {
      mouse.active = false;
    };

    const onClick = (e) => {
      const rect = heroZone.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      for (let i = 0; i < 14; i++) {
        sparkBursts.push(new Spark(cx, cy));
      }
    };

    if (interactive) {
      heroZone.addEventListener('mousemove', onMouseMove);
      heroZone.addEventListener('mouseleave', onMouseLeave);
      heroZone.addEventListener('click', onClick);
    }

    function animate() {
      if (!visible || !enabled) { animId = null; return; }
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = intensity;

      // 1. Draw strategic synapse filaments between nearby embers
      for (let i = 0; i < embers.length; i++) {
        for (let j = i + 1; j < embers.length; j++) {
          const dx = embers[i].x - embers[j].x;
          const dy = embers[i].y - embers[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 105) {
            let energy = (1 - dist / 105) * 0.28;
            if (mouse.active) {
              const dMouse = Math.hypot(mouse.x - embers[i].x, mouse.y - embers[i].y);
              if (dMouse < mouse.radius) {
                energy = Math.min(0.7, energy * 2.4);
              }
            }
            ctx.beginPath();
            ctx.moveTo(embers[i].x, embers[i].y);
            ctx.lineTo(embers[j].x, embers[j].y);
            ctx.strokeStyle = `rgba(255, 46, 46, ${energy})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }
      }

      // 2. Update and draw embers
      for (let i = 0; i < embers.length; i++) {
        embers[i].update();
        embers[i].draw();
      }

      // 3. Update and draw sparks
      for (let i = sparkBursts.length - 1; i >= 0; i--) {
        sparkBursts[i].update();
        sparkBursts[i].draw();
        if (sparkBursts[i].alpha <= 0) {
          sparkBursts.splice(i, 1);
        }
      }

      animId = requestAnimationFrame(animate);
    }

    animate();
    const sync = () => {
      if (!visible || !enabled) { cancelAnimationFrame(animId); animId = null; }
      else if (animId == null) animate();
    };
    const visibilityObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    visibilityObserver.observe(heroZone);
    const onVisibility = (event) => { enabled = event.detail; sync(); };
    heroZone.addEventListener('ember-visibility', onVisibility);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      heroZone.removeEventListener('ember-visibility', onVisibility);
      heroZone.removeEventListener('mousemove', onMouseMove);
      heroZone.removeEventListener('mouseleave', onMouseLeave);
      heroZone.removeEventListener('click', onClick);
    };
  }, [count, interactive, intensity]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 pointer-events-none z-0 ${className}`}
      aria-hidden="true"
    />
  );
}
