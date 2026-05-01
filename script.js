/* ── IGLOO-INSPIRED WEBGL PORTFOLIO WITH RAYMARCHING ── */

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

/* ── Three.js Crystal Scene with Raymarching ── */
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  // Custom shader material for crystal growth effect
  const crystalVertexShader = `
    varying vec3 vPosition;
    varying vec3 vNormal;
    varying vec2 vUv;
    varying vec3 vWorldPosition;

    void main() {
      vPosition = position;
      vNormal = normal;
      vUv = uv;
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `;

  const crystalFragmentShader = `
    uniform float uTime;
    uniform vec3 uColor;
    uniform vec3 uCameraPosition;
    uniform vec3 uLightPosition1;
    uniform vec3 uLightPosition2;
    uniform vec3 uLightPosition3;

    varying vec3 vPosition;
    varying vec3 vNormal;
    varying vec2 vUv;
    varying vec3 vWorldPosition;

    // Simplex noise function
    vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
    vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

    float snoise(vec3 v) {
      const vec2 C = vec2(1.0/6.0, 1.0/3.0);
      const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

      vec3 i  = floor(v + dot(v, C.yyy));
      vec3 x0 = v - i + dot(i, C.xxx);

      vec3 g = step(x0.yzx, x0.xyz);
      vec3 l = 1.0 - g;
      vec3 i1 = min( g.xyz, l.zxy );
      vec3 i2 = max( g.xyz, l.zxy );

      vec3 x1 = x0 - i1 + C.xxx;
      vec3 x2 = x0 - i2 + C.yyy;
      vec3 x3 = x0 - D.yyy;

      i = mod289(i);
      vec4 p = permute( permute( permute(
                i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
              + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
              + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));

      float n_ = 0.142857142857;
      vec3  ns = n_ * D.wyz - D.xzx;

      vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

      vec4 x_ = floor(j * ns.z);
      vec4 y_ = floor(j - 7.0 * x_);

      vec4 x = x_ *ns.x + ns.yyyy;
      vec4 y = y_ *ns.x + ns.yyyy;
      vec4 h = 1.0 - abs(x) - abs(y);

      vec4 b0 = vec4( x.xy, y.xy );
      vec4 b1 = vec4( x.zw, y.zw );

      vec4 s0 = floor(b0)*2.0 + 1.0;
      vec4 s1 = floor(b1)*2.0 + 1.0;
      vec4 sh = -step(h, vec4(0.0));

      vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
      vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;

      vec3 p0 = vec3(a0.xy,h.x);
      vec3 p1 = vec3(a0.zw,h.y);
      vec3 p2 = vec3(a1.xy,h.z);
      vec3 p3 = vec3(a1.zw,h.w);

      vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
      p0 *= norm.x;
      p1 *= norm.y;
      p2 *= norm.z;
      p3 *= norm.w;

      vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
      m = m * m;
      return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
    }

    // Crystal growth pattern
    float crystalPattern(vec3 pos, float time) {
      float pattern = 0.0;
      float scale = 2.0;

      for (int i = 0; i < 4; i++) {
        pattern += snoise(pos * scale + time * 0.2) / scale;
        scale *= 2.0;
      }

      return pattern;
    }

    // Fresnel effect
    float fresnel(vec3 viewDir, vec3 normal, float power) {
      return pow(1.0 - max(dot(viewDir, normal), 0.0), power);
    }

    void main() {
      vec3 viewDir = normalize(uCameraPosition - vWorldPosition);
      vec3 normal = normalize(vNormal);

      // Crystal growth pattern
      float pattern = crystalPattern(vPosition * 0.5, uTime);

      // Base color with pattern
      vec3 baseColor = uColor;
      baseColor += pattern * 0.3;

      // Lighting calculations
      vec3 lightDir1 = normalize(uLightPosition1 - vWorldPosition);
      vec3 lightDir2 = normalize(uLightPosition2 - vWorldPosition);
      vec3 lightDir3 = normalize(uLightPosition3 - vWorldPosition);

      float diff1 = max(dot(normal, lightDir1), 0.0);
      float diff2 = max(dot(normal, lightDir2), 0.0);
      float diff3 = max(dot(normal, lightDir3), 0.0);

      // Specular
      vec3 halfDir1 = normalize(lightDir1 + viewDir);
      vec3 halfDir2 = normalize(lightDir2 + viewDir);
      vec3 halfDir3 = normalize(lightDir3 + viewDir);

      float spec1 = pow(max(dot(normal, halfDir1), 0.0), 64.0);
      float spec2 = pow(max(dot(normal, halfDir2), 0.0), 64.0);
      float spec3 = pow(max(dot(normal, halfDir3), 0.0), 64.0);

      // Fresnel
      float fresnel = fresnel(viewDir, normal, 3.0);

      // Combine lighting
      vec3 light1Color = vec3(0.39, 0.4, 0.95); // Purple
      vec3 light2Color = vec3(0.93, 0.28, 0.6); // Pink
      vec3 light3Color = vec3(0.08, 0.72, 0.65); // Teal

      vec3 diffuse = (diff1 * light1Color + diff2 * light2Color + diff3 * light3Color) * 0.5;
      vec3 specular = (spec1 * light1Color + spec2 * light2Color + spec3 * light3Color) * 0.8;

      // Final color
      vec3 finalColor = baseColor * 0.3 + diffuse + specular;
      finalColor += fresnel * vec3(0.5, 0.6, 1.0) * 0.5;

      // Add iridescence
      float iridescence = sin(pattern * 10.0 + uTime) * 0.5 + 0.5;
      finalColor += vec3(0.3, 0.5, 0.8) * iridescence * 0.2;

      gl_FragColor = vec4(finalColor, 0.85);
    }
  `;

  // Create crystal geometries
  const geometries = [
    new THREE.OctahedronGeometry(1, 0),
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.TetrahedronGeometry(1, 0),
    new THREE.DodecahedronGeometry(1, 0)
  ];

  // Create crystal cluster
  const crystals = [];
  const crystalCount = 25;

  for (let i = 0; i < crystalCount; i++) {
    const geometry = geometries[Math.floor(Math.random() * geometries.length)];

    const material = new THREE.ShaderMaterial({
      vertexShader: crystalVertexShader,
      fragmentShader: crystalFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0x6366f1) },
        uCameraPosition: { value: new THREE.Vector3() },
        uLightPosition1: { value: new THREE.Vector3(5, 5, 5) },
        uLightPosition2: { value: new THREE.Vector3(-5, -5, 5) },
        uLightPosition3: { value: new THREE.Vector3(0, 5, -5) }
      },
      transparent: true,
      side: THREE.DoubleSide
    });

    const crystal = new THREE.Mesh(geometry, material);

    // Random position
    crystal.position.x = (Math.random() - 0.5) * 15;
    crystal.position.y = (Math.random() - 0.5) * 15;
    crystal.position.z = (Math.random() - 0.5) * 10 - 5;

    // Random scale
    const scale = 0.15 + Math.random() * 0.85;
    crystal.scale.set(scale, scale, scale);

    // Random rotation
    crystal.rotation.x = Math.random() * Math.PI;
    crystal.rotation.y = Math.random() * Math.PI;
    crystal.rotation.z = Math.random() * Math.PI * 0.5;

    // Random color
    const hue = 0.65 + Math.random() * 0.25;
    const saturation = 0.6 + Math.random() * 0.3;
    const lightness = 0.5 + Math.random() * 0.2;
    material.uniforms.uColor.value.setHSL(hue, saturation, lightness);

    // Store animation data
    crystal.userData = {
      rotationSpeed: {
        x: (Math.random() - 0.5) * 0.006,
        y: (Math.random() - 0.5) * 0.006,
        z: (Math.random() - 0.5) * 0.003
      },
      floatSpeed: 0.25 + Math.random() * 0.35,
      floatOffset: Math.random() * Math.PI * 2,
      floatAmplitude: 0.15 + Math.random() * 0.25,
      originalY: crystal.position.y,
      pulseSpeed: 0.4 + Math.random() * 0.4,
      pulseOffset: Math.random() * Math.PI * 2,
      colorShiftSpeed: 0.2 + Math.random() * 0.2,
      colorShiftOffset: Math.random() * Math.PI * 2
    };

    scene.add(crystal);
    crystals.push(crystal);
  }

  // Create background particles
  const particleGeometry = new THREE.BufferGeometry();
  const particleCount = 800;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 25;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 25;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 15 - 7;

    // Random colors in purple-blue-pink spectrum
    const hue = 0.65 + Math.random() * 0.25;
    const color = new THREE.Color().setHSL(hue, 0.7, 0.6);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const particleMaterial = new THREE.PointsMaterial({
    size: 0.025,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    vertexColors: true
  });

  const particles = new THREE.Points(particleGeometry, particleMaterial);
  scene.add(particles);

  // Camera position
  camera.position.z = 7;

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

    // Smooth camera movement
    targetX += (mouseX * 1.0 - targetX) * 0.025;
    targetY += (mouseY * 0.6 - targetY) * 0.025;

    camera.position.x = targetX;
    camera.position.y = targetY;
    camera.lookAt(scene.position);

    // Update crystal uniforms
    crystals.forEach((crystal, i) => {
      // Update time uniform
      crystal.material.uniforms.uTime.value = time;
      crystal.material.uniforms.uCameraPosition.value.copy(camera.position);

      // Rotation
      crystal.rotation.x += crystal.userData.rotationSpeed.x;
      crystal.rotation.y += crystal.userData.rotationSpeed.y;
      crystal.rotation.z += crystal.userData.rotationSpeed.z;

      // Floating
      crystal.position.y = crystal.userData.originalY +
        Math.sin(time * crystal.userData.floatSpeed + crystal.userData.floatOffset) * crystal.userData.floatAmplitude;

      // Pulsing scale
      const pulse = 1 + Math.sin(time * crystal.userData.pulseSpeed + crystal.userData.pulseOffset) * 0.08;
      const baseScale = crystal.scale.x / (1 + Math.sin(crystal.userData.pulseOffset) * 0.08);
      crystal.scale.set(baseScale * pulse, baseScale * pulse, baseScale * pulse);

      // Color shift
      const hue = 0.65 + Math.sin(time * crystal.userData.colorShiftSpeed + crystal.userData.colorShiftOffset + i * 0.1) * 0.12;
      const saturation = 0.6 + Math.sin(time * 0.15 + i * 0.08) * 0.2;
      const lightness = 0.5 + Math.sin(time * 0.2 + i * 0.1) * 0.15;
      crystal.material.uniforms.uColor.value.setHSL(hue, saturation, lightness);
    });

    // Animate lights
    const light1Pos = crystals[0].material.uniforms.uLightPosition1.value;
    const light2Pos = crystals[0].material.uniforms.uLightPosition2.value;
    const light3Pos = crystals[0].material.uniforms.uLightPosition3.value;

    light1Pos.x = Math.sin(time * 0.35) * 7;
    light1Pos.z = Math.cos(time * 0.35) * 7;

    light2Pos.x = Math.sin(time * 0.28 + Math.PI) * 7;
    light2Pos.z = Math.cos(time * 0.28 + Math.PI) * 7;

    light3Pos.y = Math.sin(time * 0.32) * 7;

    // Animate particles
    particles.rotation.y = time * 0.04;
    particles.rotation.x = time * 0.015;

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

  document.querySelectorAll('.about, .work, .contact').forEach(section => {
    section.style.opacity = '0';
    section.style.transform = 'translateY(30px)';
    section.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
    observer.observe(section);
  });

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
