/* ==========================================================================
   ABDUL RAHMAN - ROBOTICS ENGINEERING PORTFOLIO MAIN SCRIPT (SIMPLIFIED)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Typewriter Rotating Text Effect
  initTypewriter();

  // 2. Interactive Telemetry Controls
  initTelemetryControls();

  // 3. Scroll Event Listeners (Progress bar & Back-to-Top button)
  window.addEventListener('scroll', handleScroll);
});

// Typewriter Functionality
function initTypewriter() {
  const target = document.getElementById('typewriterText');
  if (!target) return;

  const titles = [
    'Robotics Engineer',
    'ROS 2 Developer',
    'Robotics Software Developer'
  ];

  let titleIndex = 0;
  let charIndex = 0;
  let isDeleting = false;

  function type() {
    const currentTitle = titles[titleIndex];
    
    if (isDeleting) {
      target.textContent = currentTitle.substring(0, charIndex - 1);
      charIndex--;
    } else {
      target.textContent = currentTitle.substring(0, charIndex + 1);
      charIndex++;
    }

    let typeSpeed = isDeleting ? 40 : 80;

    if (!isDeleting && charIndex === currentTitle.length) {
      typeSpeed = 1800; // Pause at full word
      isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      titleIndex = (titleIndex + 1) % titles.length;
      typeSpeed = 400;
    }

    setTimeout(type, typeSpeed);
  }

  type();
}

// Telemetry & Control Handler
function initTelemetryControls() {
  const btnSimAuto = document.getElementById('btnSimAuto');
  const btnSimGoal = document.getElementById('btnSimGoal');
  const btnSimObstacle = document.getElementById('btnSimObstacle');
  const btnSimReset = document.getElementById('btnSimReset');
  const simLog = document.getElementById('simLog');

  const telePos = document.getElementById('telePos');
  const teleTheta = document.getElementById('teleTheta');
  const teleV = document.getElementById('teleV');

  function addLog(msg) {
    if (!simLog) return;
    const time = new Date().toLocaleTimeString();
    simLog.innerHTML += `<br>[${time}] ${msg}`;
    simLog.scrollTop = simLog.scrollHeight;
  }

  if (btnSimAuto) {
    btnSimAuto.addEventListener('click', () => {
      if (telePos) telePos.textContent = '3.20 m, 4.15 m';
      if (teleTheta) teleTheta.textContent = '45.0°';
      if (teleV) teleV.textContent = '0.42 m/s';
      addLog('> Autonomous exploration initiated. SLAM mapping active.');
    });
  }

  if (btnSimGoal) {
    btnSimGoal.addEventListener('click', () => {
      if (telePos) telePos.textContent = '5.00 m, 2.80 m';
      if (teleTheta) teleTheta.textContent = '90.0°';
      if (teleV) teleV.textContent = '0.35 m/s';
      addLog('> Nav2 action goal received: Target (5.0, 2.8). SmacPlanner routing path...');
    });
  }

  if (btnSimObstacle) {
    btnSimObstacle.addEventListener('click', () => {
      if (teleV) teleV.textContent = '0.00 m/s (Evasion)';
      addLog('> Dynamic obstacle detected! DWB controller executing emergency stop & re-route.');
    });
  }

  if (btnSimReset) {
    btnSimReset.addEventListener('click', () => {
      if (telePos) telePos.textContent = '1.50 m, 1.50 m';
      if (teleTheta) teleTheta.textContent = '0.0°';
      if (teleV) teleV.textContent = '0.35 m/s';
      if (simLog) simLog.innerHTML = '> System reset. Standing by for navigation goal.';
    });
  }
}

// Scroll Progress & Back-to-top handler
function handleScroll() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const scrollPercent = (scrollTop / docHeight) * 100;

  const progressBar = document.getElementById('scrollProgress');
  if (progressBar) progressBar.style.width = `${scrollPercent}%`;

  const backToTop = document.getElementById('backToTop');
  if (backToTop) {
    if (scrollTop > 400) {
      backToTop.classList.add('visible');
    } else {
      backToTop.classList.remove('visible');
    }
  }
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Contact Form Handler
function handleFormSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('formName').value;
  alert(`Thank you ${name}! Your message has been sent to Abdul Rahman. I will get back to you shortly!`);
  document.getElementById('contactForm').reset();
}

// Resume Download Trigger
function triggerResumeDownload() {
  window.open('assets/ABDUL_RAHMAN_AResume.pdf', '_blank');
}
