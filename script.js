/* ── IGLOO-INSPIRED WEBGL PORTFOLIO ── */

const noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Loading Screen ── */
(function() {
  const loading = document.getElementById('loading');
  const progress = document.querySelector('.loading__progress');
  const text = document.querySelector('.loading__text');

  if (!loading) return;

  let loadProgress = 0;
  const loadInterval = setInterval(() => {
    loadProgress += Math.random() * 15;
    if (loadProgress >= 100) {
      loadProgress = 100;
      clearInterval(loadInterval);
      text.textContent = 'READY';
      setTimeout(() => {
        loading.classList.add('hidden');
      }, 500);
    }
    progress.style.width = loadProgress + '%';
  }, 100);
})();

/* ── Three.js Crystal Scene ── */
(function() {
  const canvas = document.getElementById('webgl');
  if (!canvas || typeof THREE === 'undefined') return;

  // Scene setup
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true
  });

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Crystal geometry
  const crystalGeometry = new THREE.OctahedronGeometry(1, 0);

  // Crystal material with glass-like effect
  const crystalMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x6366f1,
    metalness: 0.1,
    roughness: 0.1,
    transmission: 0.9,
    thickness: 0.5,
    transparent: true,
    opacity: 0.8,
    envMapIntensity: 1
  });

  // Create crystal cluster
  const crystals = [];
  const crystalCount = 15;

  for (let i = 0; i < crystalCount; i++) {
    const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial.clone());

    // Random position
    crystal.position.x = (Math.random() - 0.5) * 10;
    crystal.position.y = (Math.random() - 0.5) * 10;
    crystal.position.z = (Math.random() - 0.5) * 5 - 3;

    // Random scale
    const scale = 0.3 + Math.random() * 0.7;
    crystal.scale.set(scale, scale, scale);

    // Random rotation
    crystal.rotation.x = Math.random() * Math.PI;
    crystal.rotation.y = Math.random() * Math.PI;

    // Random color variation
    const hue = 0.6 + Math.random() * 0.2;
    crystal.material.color.setHSL(hue, 0.7, 0.6);

    // Store animation data
    crystal.userData = {
      rotationSpeed: {
        x: (Math.random() - 0.5) * 0.01,
        y: (Math.random() - 0.5) * 0.01
      },
      floatSpeed: 0.5 + Math.random() * 0.5,
      floatOffset: Math.random() * Math.PI * 2,
      originalY: crystal.position.y
    };

    scene.add(crystal);
    crystals.push(crystal);
  }

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);

  const pointLight1 = new THREE.PointLight(0x6366f1, 1, 100);
  pointLight1.position.set(5, 5, 5);
  scene.add(pointLight1);

  const pointLight2 = new THREE.PointLight(0xec4899, 0.8, 100);
  pointLight2.position.set(-5, -5, 5);
  scene.add(pointLight2);

  // Camera position
  camera.position.z = 5;

  // Mouse interaction
  let mouseX = 0;
  let mouseY = 0;
  let targetX = 0;
  let targetY = 0;

  document.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
  });

  // Animation loop
  let time = 0;
  function animate() {
    requestAnimationFrame(animate);

    if (noMotion) {
      renderer.render(scene, camera);
      return;
    }

    time += 0.01;

    // Smooth camera movement based on mouse
    targetX += (mouseX * 0.5 - targetX) * 0.05;
    targetY += (mouseY * 0.3 - targetY) * 0.05;

    camera.position.x = targetX;
    camera.position.y = targetY;
    camera.lookAt(scene.position);

    // Animate crystals
    crystals.forEach((crystal, i) => {
      // Rotation
      crystal.rotation.x += crystal.userData.rotationSpeed.x;
      crystal.rotation.y += crystal.userData.rotationSpeed.y;

      // Floating
      crystal.position.y = crystal.userData.originalY +
        Math.sin(time * crystal.userData.floatSpeed + crystal.userData.floatOffset) * 0.3;

      // Subtle color shift
      const hue = 0.6 + Math.sin(time * 0.5 + i * 0.2) * 0.1;
      crystal.material.color.setHSL(hue, 0.7, 0.6);
    });

    // Animate lights
    pointLight1.position.x = Math.sin(time * 0.5) * 5;
    pointLight1.position.z = Math.cos(time * 0.5) * 5;

    pointLight2.position.x = Math.sin(time * 0.3 + Math.PI) * 5;
    pointLight2.position.z = Math.cos(time * 0.3 + Math.PI) * 5;

    renderer.render(scene, camera);
  }

  animate();

  // Handle resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();

/* ── Custom Cursor ── */
(function() {
  if (window.matchMedia('(hover:none)').matches) return;

  const cursor = document.querySelector('.cursor');
  const inner = document.querySelector('.cursor__inner');

  if (!cursor || !inner) return;

  let mouseX = 0, mouseY = 0;
  let cursorX = 0, cursorY = 0;

  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function animateCursor() {
    cursorX += (mouseX - cursorX) * 0.15;
    cursorY += (mouseY - cursorY) * 0.15;
    cursor.style.left = cursorX + 'px';
    cursor.style.top = cursorY + 'px';
    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  // Hover states
  document.querySelectorAll('a, button, .project, .btn').forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('hover'));
  });
})();

/* ── Smooth Scroll for Anchor Links ── */
(function() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
})();

/* ── Scroll-Triggered Animations ── */
(function() {
  if (noMotion) return;

  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, observerOptions);

  // Observe sections
  document.querySelectorAll('.about, .work, .contact').forEach(section => {
    section.style.opacity = '0';
    section.style.transform = 'translateY(30px)';
    section.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
    observer.observe(section);
  });

  // Add visible class styles
  const style = document.createElement('style');
  style.textContent = `
    .about.visible, .work.visible, .contact.visible {
      opacity: 1 !important;
      transform: translateY(0) !important;
    }
  `;
  document.head.appendChild(style);
})();

/* ── Skill Bar Animation ── */
(function() {
  if (noMotion) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const skillBars = entry.target.querySelectorAll('.skill__fill');
        skillBars.forEach(bar => {
          const width = bar.style.width;
          bar.style.width = '0%';
          setTimeout(() => {
            bar.style.width = width;
          }, 100);
        });
      }
    });
  }, { threshold: 0.5 });

  const skillsSection = document.querySelector('.about__skills');
  if (skillsSection) {
    observer.observe(skillsSection);
  }
})();
