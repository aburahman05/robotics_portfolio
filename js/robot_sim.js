/* ==========================================================================
   ROBOTICS SIMULATION ENGINE - ABDUL RAHMAN PORTFOLIO
   2D Autonomous Vacuum Robot (ROS 2 Jazzy, Nav2 & SLAM Toolbox)
   ========================================================================== */

class RobotSimulator {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    
    // Scale: 1 meter = 40 pixels
    this.scale = 40;
    this.width = 720;
    this.height = 440;
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    // Matte Dark Theme Palette Colors
    this.colors = {
      bg: '#0B0F0C',
      wall: '#2B3A32',
      gridFree: 'rgba(63, 163, 77, 0.08)',
      gridOccupied: 'rgba(107, 203, 119, 0.5)',
      costmap: 'rgba(239, 68, 68, 0.15)',
      accentGreen: '#3FA34D',
      hoverGreen: '#6BCB77',
      dock: '#3FA34D',
      robotBody: '#121714',
      robotBorder: '#3FA34D',
      path: '#6BCB77'
    };

    // World state (walls in meters)
    this.walls = [
      { x1: 0.5, y1: 0.5, x2: 17.5, y2: 0.5 },
      { x1: 17.5, y1: 0.5, x2: 17.5, y2: 10.5 },
      { x1: 17.5, y1: 10.5, x2: 0.5, y2: 10.5 },
      { x1: 0.5, y1: 10.5, x2: 0.5, y2: 0.5 },
      { x1: 5.5, y1: 0.5, x2: 5.5, y2: 4.5 },
      { x1: 5.5, y1: 6.5, x2: 5.5, y2: 10.5 },
      { x1: 11.5, y1: 3.5, x2: 15.5, y2: 3.5 },
      { x1: 10.5, y1: 7.0, x2: 10.5, y2: 10.5 }
    ];

    this.dynamicObstacles = [
      { x: 8.5, y: 3.0, radius: 0.5 },
      { x: 13.5, y: 7.5, radius: 0.6 }
    ];

    // Charging Dock
    this.dock = { x: 1.5, y: 1.5 };

    // Robot state
    this.robot = {
      x: 1.5,
      y: 1.5,
      theta: 0,
      radius: 0.35,
      v: 0.0,
      w: 0.0,
      maxV: 0.5,
      maxW: 1.5
    };

    // Navigation state
    this.mode = 'auto'; // 'auto', 'goal'
    this.goal = null;
    this.path = [];
    this.showRays = true;
    this.showInflation = true;
    this.showMappedGrid = true;
    this.placementMode = 'goal';

    // LiDAR Config (360 degrees, 72 rays)
    this.numRays = 72;
    this.maxRayRange = 6.0;
    this.laserHits = [];

    // Occupancy Grid (10px cells)
    this.gridWidth = Math.floor(this.width / 10);
    this.gridHeight = Math.floor(this.height / 10);
    this.occupancyGrid = Array(this.gridWidth).fill(0).map(() => Array(this.gridHeight).fill(0));

    this.initEventListeners();
    this.onTelemetryUpdate = null;

    this.lastTime = performance.now();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  initEventListeners() {
    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clickX = (e.clientX - rect.left) / this.scale;
      const clickY = (e.clientY - rect.top) / this.scale;

      if (this.placementMode === 'goal') {
        this.setGoal(clickX, clickY);
      } else if (this.placementMode === 'obstacle') {
        this.dynamicObstacles.push({ x: clickX, y: clickY, radius: 0.45 });
      }
    });
  }

  setGoal(gx, gy) {
    this.goal = { x: gx, y: gy };
    this.mode = 'goal';
    this.generatePath();
  }

  generatePath() {
    if (!this.goal) return;
    this.path = [];
    const steps = 20;
    const startX = this.robot.x;
    const startY = this.robot.y;
    const endX = this.goal.x;
    const endY = this.goal.y;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const midX = (startX + endX) / 2 + (Math.sin(t * Math.PI) * 0.4);
      const midY = (startY + endY) / 2 - (Math.sin(t * Math.PI) * 0.4);

      const x = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * midX + t * t * endX;
      const y = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * midY + t * t * endY;
      this.path.push({ x, y });
    }
  }

  updateKinematics(dt) {
    if (this.mode === 'goal' && this.goal) {
      const dx = this.goal.x - this.robot.x;
      const dy = this.goal.y - this.robot.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 0.25) {
        this.robot.v = 0;
        this.robot.w = 0;
        this.goal = null;
        this.mode = 'auto';
      } else {
        const targetAngle = Math.atan2(dy, dx);
        let angleDiff = targetAngle - this.robot.theta;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

        this.robot.w = Math.max(-this.robot.maxW, Math.min(this.robot.maxW, angleDiff * 3.0));
        this.robot.v = Math.abs(angleDiff) < 0.5 ? Math.min(this.robot.maxV, dist * 0.8) : 0.05;
      }
    } else if (this.mode === 'auto') {
      let minFrontDist = 999;
      for (let hit of this.laserHits) {
        if (Math.abs(hit.relAngle) < Math.PI / 4) {
          if (hit.dist < minFrontDist) minFrontDist = hit.dist;
        }
      }

      if (minFrontDist < 0.7) {
        this.robot.v = 0.05;
        this.robot.w = 1.2;
      } else {
        this.robot.v = 0.35;
        this.robot.w = (Math.sin(performance.now() / 2000) * 0.3);
      }
    }

    this.robot.theta += this.robot.w * dt;
    while (this.robot.theta > Math.PI) this.robot.theta -= Math.PI * 2;
    while (this.robot.theta < -Math.PI) this.robot.theta += Math.PI * 2;

    const nextX = this.robot.x + this.robot.v * Math.cos(this.robot.theta) * dt;
    const nextY = this.robot.y + this.robot.v * Math.sin(this.robot.theta) * dt;

    if (!this.checkCollision(nextX, nextY)) {
      this.robot.x = nextX;
      this.robot.y = nextY;
    } else {
      this.robot.v = -0.1;
      this.robot.w = 1.5;
    }
  }

  checkCollision(x, y) {
    const r = this.robot.radius;
    if (x - r < 0.5 || x + r > 17.5 || y - r < 0.5 || y + r > 10.5) return true;
    for (let obs of this.dynamicObstacles) {
      if (Math.hypot(x - obs.x, y - obs.y) < (r + obs.radius)) return true;
    }
    return false;
  }

  performLiDAR() {
    this.laserHits = [];
    const step = (Math.PI * 2) / this.numRays;

    for (let i = 0; i < this.numRays; i++) {
      const relAngle = -Math.PI + i * step;
      const rayAngle = this.robot.theta + relAngle;

      let closestDist = this.maxRayRange;
      let hitX = this.robot.x + Math.cos(rayAngle) * closestDist;
      let hitY = this.robot.y + Math.sin(rayAngle) * closestDist;

      for (let w of this.walls) {
        const intersection = this.lineIntersect(
          this.robot.x, this.robot.y,
          this.robot.x + Math.cos(rayAngle) * this.maxRayRange,
          this.robot.y + Math.sin(rayAngle) * this.maxRayRange,
          w.x1, w.y1, w.x2, w.y2
        );
        if (intersection && intersection.dist < closestDist) {
          closestDist = intersection.dist;
          hitX = intersection.x;
          hitY = intersection.y;
        }
      }

      for (let obs of this.dynamicObstacles) {
        const obsDist = this.circleRayIntersect(this.robot.x, this.robot.y, rayAngle, obs.x, obs.y, obs.radius);
        if (obsDist && obsDist < closestDist) {
          closestDist = obsDist;
          hitX = this.robot.x + Math.cos(rayAngle) * closestDist;
          hitY = this.robot.y + Math.sin(rayAngle) * closestDist;
        }
      }

      this.laserHits.push({ relAngle, angle: rayAngle, dist: closestDist, x: hitX, y: hitY });

      // Occupancy grid mapping
      const gridX = Math.floor((hitX * this.scale) / 10);
      const gridY = Math.floor((hitY * this.scale) / 10);
      if (gridX >= 0 && gridX < this.gridWidth && gridY >= 0 && gridY < this.gridHeight) {
        this.occupancyGrid[gridX][gridY] = 2;
      }

      const freeSteps = Math.floor(closestDist * 5);
      for (let s = 1; s < freeSteps; s++) {
        const fx = Math.floor(((this.robot.x + Math.cos(rayAngle) * (s / 5)) * this.scale) / 10);
        const fy = Math.floor(((this.robot.y + Math.sin(rayAngle) * (s / 5)) * this.scale) / 10);
        if (fx >= 0 && fx < this.gridWidth && fy >= 0 && fy < this.gridHeight) {
          if (this.occupancyGrid[fx][fy] !== 2) {
            this.occupancyGrid[fx][fy] = 1;
          }
        }
      }
    }
  }

  lineIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
    if (denom === 0) return null;
    const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom;
    const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denom;
    if (ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1) {
      const ix = x1 + ua * (x2 - x1);
      const iy = y1 + ua * (y2 - y1);
      return { x: ix, y: iy, dist: Math.hypot(ix - x1, iy - y1) };
    }
    return null;
  }

  circleRayIntersect(rx, ry, angle, cx, cy, r) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const fx = rx - cx;
    const fy = ry - cy;

    const a = dx * dx + dy * dy;
    const b = 2 * (fx * dx + fy * dy);
    const c = (fx * fx + fy * fy) - r * r;

    let disc = b * b - 4 * a * c;
    if (disc < 0) return null;
    disc = Math.sqrt(disc);
    const t1 = (-b - disc) / (2 * a);
    if (t1 >= 0) return t1;
    return null;
  }

  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    // 1. SLAM Grid
    if (this.showMappedGrid) {
      for (let x = 0; x < this.gridWidth; x++) {
        for (let y = 0; y < this.gridHeight; y++) {
          const st = this.occupancyGrid[x][y];
          if (st === 1) {
            this.ctx.fillStyle = this.colors.gridFree;
            this.ctx.fillRect(x * 10, y * 10, 10, 10);
          } else if (st === 2) {
            this.ctx.fillStyle = this.colors.gridOccupied;
            this.ctx.fillRect(x * 10, y * 10, 10, 10);
          }
        }
      }
    }

    // 2. Costmap Inflation
    if (this.showInflation) {
      this.walls.forEach(w => {
        this.ctx.beginPath();
        this.ctx.moveTo(w.x1 * this.scale, w.y1 * this.scale);
        this.ctx.lineTo(w.x2 * this.scale, w.y2 * this.scale);
        this.ctx.strokeStyle = this.colors.costmap;
        this.ctx.lineWidth = 26;
        this.ctx.lineCap = 'round';
        this.ctx.stroke();
      });
    }

    // 3. Environment Walls
    this.walls.forEach(w => {
      this.ctx.beginPath();
      this.ctx.moveTo(w.x1 * this.scale, w.y1 * this.scale);
      this.ctx.lineTo(w.x2 * this.scale, w.y2 * this.scale);
      this.ctx.strokeStyle = this.colors.wall;
      this.ctx.lineWidth = 4;
      this.ctx.stroke();
    });

    // 4. Dynamic Obstacles
    this.dynamicObstacles.forEach(obs => {
      this.ctx.beginPath();
      this.ctx.arc(obs.x * this.scale, obs.y * this.scale, obs.radius * this.scale, 0, Math.PI * 2);
      this.ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
      this.ctx.fill();
      this.ctx.strokeStyle = '#ef4444';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
    });

    // 5. Dock
    this.ctx.beginPath();
    this.ctx.rect((this.dock.x - 0.4) * this.scale, (this.dock.y - 0.4) * this.scale, 0.8 * this.scale, 0.8 * this.scale);
    this.ctx.fillStyle = 'rgba(63, 163, 77, 0.2)';
    this.ctx.fill();
    this.ctx.strokeStyle = this.colors.dock;
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    // 6. Trajectory Path
    if (this.path.length > 0) {
      this.ctx.beginPath();
      this.ctx.moveTo(this.path[0].x * this.scale, this.path[0].y * this.scale);
      for (let i = 1; i < this.path.length; i++) {
        this.ctx.lineTo(this.path[i].x * this.scale, this.path[i].y * this.scale);
      }
      this.ctx.strokeStyle = this.colors.path;
      this.ctx.lineWidth = 2.5;
      this.ctx.setLineDash([5, 5]);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }

    // 7. Goal Pose Marker
    if (this.goal) {
      this.ctx.beginPath();
      this.ctx.arc(this.goal.x * this.scale, this.goal.y * this.scale, 9, 0, Math.PI * 2);
      this.ctx.fillStyle = 'rgba(107, 203, 119, 0.4)';
      this.ctx.fill();
      this.ctx.strokeStyle = this.colors.hoverGreen;
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
    }

    // 8. LiDAR Rays
    if (this.showRays) {
      this.laserHits.forEach(hit => {
        this.ctx.beginPath();
        this.ctx.moveTo(this.robot.x * this.scale, this.robot.y * this.scale);
        this.ctx.lineTo(hit.x * this.scale, hit.y * this.scale);
        this.ctx.strokeStyle = 'rgba(63, 163, 77, 0.18)';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();

        this.ctx.beginPath();
        this.ctx.arc(hit.x * this.scale, hit.y * this.scale, 2, 0, Math.PI * 2);
        this.ctx.fillStyle = this.colors.accentGreen;
        this.ctx.fill();
      });
    }

    // 9. Robot Body
    const rx = this.robot.x * this.scale;
    const ry = this.robot.y * this.scale;
    const rr = this.robot.radius * this.scale;

    this.ctx.beginPath();
    this.ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    this.ctx.fillStyle = this.colors.robotBody;
    this.ctx.fill();
    this.ctx.strokeStyle = this.colors.robotBorder;
    this.ctx.lineWidth = 3;
    this.ctx.stroke();

    // Directional pointer & LiDAR dome
    this.ctx.beginPath();
    this.ctx.arc(rx, ry, rr * 0.4, 0, Math.PI * 2);
    this.ctx.fillStyle = this.colors.accentGreen;
    this.ctx.fill();

    this.ctx.beginPath();
    this.ctx.moveTo(rx, ry);
    this.ctx.lineTo(rx + Math.cos(this.robot.theta) * (rr + 8), ry + Math.sin(this.robot.theta) * (rr + 8));
    this.ctx.strokeStyle = this.colors.hoverGreen;
    this.ctx.lineWidth = 3;
    this.ctx.stroke();
  }

  animate(now) {
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    this.performLiDAR();
    this.updateKinematics(dt);
    this.draw();

    if (this.onTelemetryUpdate) {
      this.onTelemetryUpdate({
        x: this.robot.x.toFixed(2),
        y: this.robot.y.toFixed(2),
        theta: (this.robot.theta * (180 / Math.PI)).toFixed(1),
        v: this.robot.v.toFixed(2),
        w: this.robot.w.toFixed(2),
        mode: this.mode.toUpperCase()
      });
    }

    requestAnimationFrame(this.animate);
  }
}
