import * as THREE from '../vendor/three.module.min.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/* --------------------------------------------------------------------------
   Studio environment: a small painted equirectangular map, so the chrome
   picks up warm, cool and orange reflections instead of looking flat.
   -------------------------------------------------------------------------- */
function buildEnvironment(renderer) {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, '#332a22');
  base.addColorStop(0.42, '#12100d');
  base.addColorStop(1, '#080706');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  const blob = (x, y, radius, color) => {
    const gradient = ctx.createRadialGradient(
      x * width, y * height, 0,
      x * width, y * height, radius * width
    );
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  };

  blob(0.18, 0.2, 0.3, 'rgba(255, 234, 208, 0.95)');
  blob(0.72, 0.28, 0.21, 'rgba(139, 173, 255, 0.8)');
  blob(0.44, 0.86, 0.4, 'rgba(255, 74, 28, 0.58)');
  blob(0.9, 0.14, 0.1, 'rgba(255, 255, 255, 0.92)');
  blob(0.55, 0.5, 0.06, 'rgba(255, 250, 238, 0.7)');

  // Frontal softbox: the flat face of the monogram mirrors this, which keeps
  // the chrome reading as polished silver instead of a black silhouette.
  blob(0.75, 0.46, 0.24, 'rgba(255, 235, 210, 0.62)');
  blob(0.77, 0.49, 0.075, 'rgba(255, 253, 247, 0.9)');

  // A couple of soft horizontal streaks read as studio softboxes.
  ctx.fillStyle = 'rgba(255, 245, 226, 0.34)';
  ctx.fillRect(width * 0.08, height * 0.1, width * 0.24, height * 0.018);
  ctx.fillStyle = 'rgba(210, 225, 255, 0.22)';
  ctx.fillRect(width * 0.6, height * 0.2, width * 0.2, height * 0.012);

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromEquirectangular(texture);
  texture.dispose();
  pmrem.dispose();

  return target.texture;
}

/* --------------------------------------------------------------------------
   Geometry
   -------------------------------------------------------------------------- */
function buildMonogram() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0, 1);
  shape.lineTo(0.22, 1);
  shape.lineTo(0.78, 0.3);
  shape.lineTo(0.78, 1);
  shape.lineTo(1, 1);
  shape.lineTo(1, 0);
  shape.lineTo(0.78, 0);
  shape.lineTo(0.22, 0.7);
  shape.lineTo(0.22, 0);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 5,
    curveSegments: 8
  });
  geometry.center();
  geometry.computeVertexNormals();
  return geometry;
}

function buildKnot() {
  const geometry = new THREE.TorusKnotGeometry(0.95, 0.29, 190, 30, 2, 3);
  geometry.computeVertexNormals();
  return geometry;
}

/* --------------------------------------------------------------------------
   Stage
   -------------------------------------------------------------------------- */
export function mountStage(element, kind) {
  if (!element || element.dataset.mounted === 'true') return;
  element.dataset.mounted = 'true';

  const canvas = element.querySelector('.stage-canvas');
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (error) {
    console.warn('WebGL could not start:', error);
    element.querySelector('.stage-live')?.remove();
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  camera.position.set(0, 0, 4.6);

  try {
    scene.environment = buildEnvironment(renderer);
    scene.environmentIntensity = 1.05;
  } catch (error) {
    console.warn('Environment fallback:', error);
  }

  const key = new THREE.DirectionalLight(0xffe5c8, 2.1);
  key.position.set(3.4, 4.2, 4.4);
  scene.add(key);

  const cool = new THREE.DirectionalLight(0x9db8ff, 1.3);
  cool.position.set(-4.2, 1.2, 3.2);
  scene.add(cool);

  const rim = new THREE.DirectionalLight(0xff4a1c, 2.4);
  rim.position.set(-1.5, 2.2, -4.5);
  scene.add(rim);

  scene.add(new THREE.AmbientLight(0xffffff, 0.12));

  const chrome = new THREE.MeshPhysicalMaterial({
    color: kind === 'orb' ? 0xc9c1b5 : 0xf4efe6,
    metalness: 1,
    roughness: kind === 'orb' ? 0.14 : 0.15,
    envMapIntensity: kind === 'orb' ? 1.5 : 2,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
    iridescence: kind === 'orb' ? 0.42 : 0.2,
    iridescenceIOR: 1.32,
    iridescenceThicknessRange: [120, 420]
  });

  const pivot = new THREE.Group();
  scene.add(pivot);

  let object;
  let accent = null;
  let baseSize = new THREE.Vector3(1, 1, 1);

  if (kind === 'orb') {
    object = new THREE.Mesh(buildKnot(), chrome);
    object.geometry.computeBoundingBox();
    baseSize = object.geometry.boundingBox.getSize(new THREE.Vector3());

    accent = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xff4a1c })
    );
    pivot.add(accent);
  } else {
    object = new THREE.Mesh(buildMonogram(), chrome);
    object.geometry.computeBoundingBox();
    baseSize = object.geometry.boundingBox.getSize(new THREE.Vector3());
  }

  pivot.add(object);
  pivot.rotation.set(0.12, -0.5, 0);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };
  const drag = { active: false, x: 0, inertia: 0 };
  let spin = 0;
  let dragSpin = 0;
  let scroll = 0;
  let visible = false;
  let raf = 0;
  let last = performance.now();
  let firstFrame = true;

  function fit() {
    const width = Math.max(1, element.clientWidth);
    const height = Math.max(1, element.clientHeight);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const visibleWidth = visibleHeight * camera.aspect;
    const target = Math.min(visibleHeight, visibleWidth) * (kind === 'orb' ? 0.6 : 0.68);
    const size = Math.max(baseSize.x, baseSize.y);
    const scale = target / Math.max(0.0001, size);
    pivot.scale.setScalar(scale);
  }

  function renderFrame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const motion = reduced.matches ? 0 : 1;

    smooth.x += (pointer.x - smooth.x) * (1 - Math.exp(-4 * dt));
    smooth.y += (pointer.y - smooth.y) * (1 - Math.exp(-4 * dt));

    spin += dt * 0.12 * motion;
    if (!drag.active) {
      dragSpin += drag.inertia;
      drag.inertia *= Math.exp(-3 * dt);
    }

    const yaw = spin + dragSpin + smooth.x * 0.3 * motion + (kind === 'monogram' ? scroll * 0.55 : 0);
    pivot.rotation.y = yaw;
    pivot.rotation.x = (kind === 'monogram' ? 0.12 : 0.2) + smooth.y * 0.14 * motion;
    pivot.position.y = Math.sin(now * 0.0007) * 0.035 * motion;

    if (accent) {
      const t = now * 0.00055;
      accent.position.set(Math.cos(t) * 1.65, Math.sin(t * 0.8) * 0.72, Math.sin(t * 1.2) * 0.9);
    }

    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      element.classList.add('is-live');
    }
  }

  function loop(now) {
    if (!visible) { raf = 0; return; }
    renderFrame(now);
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (raf || reduced.matches) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function renderStatic() {
    if (reduced.matches) {
      pivot.rotation.set(0.12, -0.5, 0);
      pivot.position.y = 0;
      renderer.render(scene, camera);
      if (firstFrame) {
        firstFrame = false;
        element.classList.add('is-live');
      }
    }
  }

  fit();

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      visible = entry.isIntersecting;
      if (visible) {
        if (reduced.matches) renderStatic();
        else start();
      } else {
        stop();
      }
    }, { threshold: 0 });
    observer.observe(element);
  } else {
    visible = true;
    if (reduced.matches) renderStatic();
    else start();
  }

  if ('ResizeObserver' in window) {
    const resizeObserver = new ResizeObserver(() => {
      fit();
      if (reduced.matches) renderStatic();
    });
    resizeObserver.observe(element);
  } else {
    window.addEventListener('resize', () => {
      fit();
      if (reduced.matches) renderStatic();
    });
  }

  const onScroll = () => {
    scroll = clamp(window.scrollY / Math.max(1, window.innerHeight), 0, 1);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  element.addEventListener('pointermove', (event) => {
    const rect = element.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    pointer.y = ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;

    if (!drag.active || reduced.matches) return;
    const dx = event.clientX - drag.x;
    drag.x = event.clientX;
    dragSpin += dx * 0.007;
    drag.inertia = dx * 0.0025;
  });

  element.addEventListener('pointerleave', () => {
    pointer.x = 0;
    pointer.y = 0;
  });

  element.addEventListener('pointerdown', (event) => {
    if (reduced.matches || event.button !== 0) return;
    drag.active = true;
    drag.x = event.clientX;
    drag.inertia = 0;
    element.classList.add('is-dragging');
    element.setPointerCapture?.(event.pointerId);
  });

  const endDrag = () => {
    if (!drag.active) return;
    drag.active = false;
    element.classList.remove('is-dragging');
  };
  element.addEventListener('pointerup', endDrag);
  element.addEventListener('pointercancel', endDrag);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (visible && !reduced.matches) start();
  });

  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      stop();
      renderStatic();
    } else if (visible) {
      start();
    }
  });
}
