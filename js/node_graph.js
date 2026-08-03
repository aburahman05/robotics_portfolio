/* ==========================================================================
   ROS 2 COMPUTATION GRAPH VISUALIZER
   ========================================================================== */

class ROSNodeGraph {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    
    this.width = this.canvas.parentElement.clientWidth || 800;
    this.height = 380;
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    // Node & Topic Topology
    this.nodes = [
      { id: 'gz_bridge', label: '/ros_gz_bridge', type: 'bridge', x: 80, y: 190, color: '#38bdf8', details: 'Hardware bridge connecting Gazebo Harmonic physics simulation to ROS 2 topics.' },
      { id: 'slam', label: '/slam_toolbox', type: 'node', x: 280, y: 90, color: '#00ff9d', details: 'Asynchronous 2D SLAM mapping node generating real-time occupancy grids from LiDAR scan data.' },
      { id: 'nav_goal', label: '/goal_navigator', type: 'node', x: 280, y: 290, color: '#a855f7', details: 'Custom Python exploration node managing goal poses, TF frame fallbacks, and collision thresholds.' },
      { id: 'planner', label: '/planner_server', type: 'node', x: 500, y: 90, color: '#00f3ff', details: 'Nav2 global path planner implementing SmacPlanner 2D grid search.' },
      { id: 'controller', label: '/controller_server', type: 'node', x: 500, y: 290, color: '#ffb703', details: 'Nav2 local controller implementing DWB (Dynamic Window Approach) trajectory evaluation.' },
      { id: 'robot_hw', label: '/base_controller', type: 'hardware', x: 700, y: 190, color: '#ff0055', details: 'Differential drive motor velocity controller executing cmd_vel vectors.' }
    ];

    this.edges = [
      { from: 'gz_bridge', to: 'slam', label: '/scan [30Hz]', color: '#38bdf8' },
      { from: 'gz_bridge', to: 'nav_goal', label: '/scan & /imu [50Hz]', color: '#38bdf8' },
      { from: 'slam', to: 'planner', label: '/map [2Hz]', color: '#00ff9d' },
      { from: 'nav_goal', to: 'planner', label: '/goal_pose', color: '#a855f7' },
      { from: 'planner', to: 'controller', label: '/plan [5Hz]', color: '#00f3ff' },
      { from: 'controller', to: 'robot_hw', label: '/cmd_vel [20Hz]', color: '#ffb703' }
    ];

    this.selectedNode = this.nodes[1]; // default selected slam_toolbox
    this.hoveredNode = null;

    this.initEvents();
    this.draw();
  }

  initEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      let found = null;
      for (let n of this.nodes) {
        if (Math.hypot(mx - n.x, my - n.y) < 35) {
          found = n;
          break;
        }
      }

      this.hoveredNode = found;
      this.canvas.style.cursor = found ? 'pointer' : 'default';
      this.draw();
    });

    this.canvas.addEventListener('click', () => {
      if (this.hoveredNode) {
        this.selectedNode = this.hoveredNode;
        this.draw();
        if (this.onSelectCallback) this.onSelectCallback(this.selectedNode);
      }
    });
  }

  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Draw Edges (Data Topics)
    this.edges.forEach(e => {
      const fromNode = this.nodes.find(n => n.id === e.from);
      const toNode = this.nodes.find(n => n.id === e.to);
      if (!fromNode || !toNode) return;

      this.ctx.beginPath();
      this.ctx.moveTo(fromNode.x, fromNode.y);
      this.ctx.lineTo(toNode.x, toNode.y);
      this.ctx.strokeStyle = e.color;
      this.ctx.lineWidth = (this.selectedNode && (this.selectedNode.id === e.from || this.selectedNode.id === e.to)) ? 3 : 1.5;
      this.ctx.setLineDash([4, 4]);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      // Topic Label
      const midX = (fromNode.x + toNode.x) / 2;
      const midY = (fromNode.y + toNode.y) / 2 - 8;
      this.ctx.fillStyle = '#94a3b8';
      this.ctx.font = '11px JetBrains Mono';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(e.label, midX, midY);
    });

    // Draw Nodes
    this.nodes.forEach(n => {
      const isSelected = this.selectedNode && this.selectedNode.id === n.id;
      const isHovered = this.hoveredNode && this.hoveredNode.id === n.id;

      // Glow effect
      if (isSelected || isHovered) {
        this.ctx.beginPath();
        this.ctx.arc(n.x, n.y, 42, 0, Math.PI * 2);
        this.ctx.fillStyle = n.color + '33';
        this.ctx.fill();
      }

      // Circle Body
      this.ctx.beginPath();
      this.ctx.arc(n.x, n.y, 30, 0, Math.PI * 2);
      this.ctx.fillStyle = '#0f172a';
      this.ctx.fill();
      this.ctx.strokeStyle = n.color;
      this.ctx.lineWidth = isSelected ? 3 : 2;
      this.ctx.stroke();

      // Node Label
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = '12px Orbitron';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(n.label, n.x, n.y + 48);
    });
  }
}
