/* ==========================================================================
   HERO CANVAS ANIMATION - ROBOT COORDINATE GRID & LIDAR SCANNING
   ========================================================================== */

class HeroCanvasAnimation {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');

    this.width = this.canvas.parentElement.clientWidth || 500;
    this.height = 360;
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    // Matte green accent palette
    this.accentGreen = 'rgba(63, 163, 77, ';
    this.hoverGreen = 'rgba(107, 203, 119, ';

    this.t = 0;
    this.particles = [];
    for (let i = 0; i < 30; i++) {
      this.particles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        radius: Math.random() * 2 + 1
      });
    }

    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  animate() {
    this.t += 0.02;
    this.ctx.clearRect(0, 0, this.width, this.height);

    // 1. Robot Coordinate Grid
    this.ctx.strokeStyle = 'rgba(43, 58, 50, 0.4)';
    this.ctx.lineWidth = 1;
    const gridSize = 30;
    for (let x = 0; x < this.width; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.height);
      this.ctx.stroke();
    }
    for (let y = 0; y < this.height; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
      this.ctx.stroke();
    }

    // 2. Floating Robot Node & Trajectory Curve
    const cx = this.width / 2 + Math.sin(this.t) * 90;
    const cy = this.height / 2 + Math.cos(this.t * 0.8) * 50;

    // Trajectory path line
    this.ctx.beginPath();
    this.ctx.moveTo(80, this.height / 2);
    this.ctx.quadraticCurveTo(cx, cy - 80, this.width - 80, this.height / 2);
    this.ctx.strokeStyle = this.accentGreen + '0.5)';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([4, 4]);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    // 3. LiDAR Sweep Cone
    const sweepAngle = this.t * 1.5;
    const sweepRadius = 140;

    this.ctx.beginPath();
    this.ctx.moveTo(cx, cy);
    this.ctx.arc(cx, cy, sweepRadius, sweepAngle - 0.3, sweepAngle + 0.3);
    this.ctx.closePath();
    this.ctx.fillStyle = this.accentGreen + '0.12)';
    this.ctx.fill();

    // LiDAR Scanning Rays
    for (let a = -Math.PI; a < Math.PI; a += Math.PI / 12) {
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy);
      this.ctx.lineTo(cx + Math.cos(a + sweepAngle) * sweepRadius, cy + Math.sin(a + sweepAngle) * sweepRadius);
      this.ctx.strokeStyle = this.accentGreen + '0.15)';
      this.ctx.stroke();
    }

    // 4. Robot Node Ring
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    this.ctx.fillStyle = '#121714';
    this.ctx.fill();
    this.ctx.strokeStyle = '#3FA34D';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    this.ctx.fillStyle = '#6BCB77';
    this.ctx.fill();

    // 5. Particles
    this.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > this.width) p.vx *= -1;
      if (p.y < 0 || p.y > this.height) p.vy *= -1;

      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = this.accentGreen + '0.4)';
      this.ctx.fill();
    });

    requestAnimationFrame(this.animate);
  }
}
