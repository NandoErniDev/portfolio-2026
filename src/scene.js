import * as THREE from '../vendor/three.module.min.js';
import { createAvatar } from './avatar.js';
import { mobileQuery } from './media.js';

/* --------------------------------------------------------------------------
   Studio environment — a small HDR equirectangular map built by hand,
   so the avatar has warm and cool highlights instead of a flat grey.
   -------------------------------------------------------------------------- */
function buildEnvironment() {
  const W = 512;
  const H = 256;
  const data = new Float32Array(W * H * 4);

  const blobs = [
    { cx: 0.20, cy: 0.24, r: 0.19, c: [1.0, 0.95, 0.88], i: 17.0 },
    { cx: 0.68, cy: 0.15, r: 0.10, c: [0.60, 0.76, 1.00], i: 9.0 },
    { cx: 0.88, cy: 0.44, r: 0.055, c: [1.0, 0.86, 0.64], i: 7.0 },
    { cx: 0.40, cy: 0.33, r: 0.028, c: [1.0, 1.0, 1.0], i: 14.0 },
    { cx: 0.55, cy: 0.88, r: 0.32, c: [0.34, 0.31, 0.27], i: 1.3 }
  ];

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const sky = Math.pow(Math.max(0, 1 - v * 1.08), 1.6);
    const floor = Math.exp(-Math.pow((v - 0.82) / 0.2, 2));

    const baseR = 0.012 + 0.085 * sky + 0.030 * floor;
    const baseG = 0.014 + 0.095 * sky + 0.028 * floor;
    const baseB = 0.018 + 0.115 * sky + 0.026 * floor;

    for (let x = 0; x < W; x++) {
      const u = x / (W - 1);
      let br = baseR;
      let bg = baseG;
      let bb = baseB;

      for (const blob of blobs) {
        let dx = Math.abs(u - blob.cx);
        dx = Math.min(dx, 1 - dx);
        const dy = v - blob.cy;
        const d2 = (dx * 1.85) * (dx * 1.85) + dy * dy;
        const falloff = Math.exp(-d2 / (blob.r * blob.r)) * blob.i;
        br += blob.c[0] * falloff;
        bg += blob.c[1] * falloff;
        bb += blob.c[2] * falloff;
      }

      const i = (y * W + x) * 4;
      data[i] = br;
      data[i + 1] = bg;
      data[i + 2] = bb;
      data[i + 3] = 1;
    }
  }

  const texture = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/* --------------------------------------------------------------------------
   Scroll poses. Positions are screen fractions (0–1), scale is relative.
   -------------------------------------------------------------------------- */
const POSES_DESKTOP = [
  { at: 0.00, x: 0.735, y: 0.450, s: 0.56 },
  { at: 0.13, x: 0.790, y: 0.440, s: 0.53 },
  { at: 0.30, x: 1.300, y: 0.420, s: 0.58 },
  { at: 0.45, x: 1.340, y: 0.520, s: 0.48 },
  { at: 0.58, x: 1.360, y: 0.500, s: 0.40 },
  { at: 0.72, x: 1.320, y: 0.500, s: 0.34 },
  { at: 0.87, x: 1.380, y: 0.600, s: 0.34 },
  { at: 1.00, x: 1.400, y: 0.600, s: 0.34 }
];

// On phones only the head is shown, as a floating memoji above the hero copy.
const POSES_MOBILE = [
  { at: 0.00, x: 0.755, y: 0.185, s: 0.34 },
  { at: 0.13, x: 0.900, y: 0.200, s: 0.34 },
  { at: 0.30, x: 1.300, y: 0.500, s: 0.30 },
  { at: 0.45, x: 1.360, y: 0.500, s: 0.30 },
  { at: 0.58, x: 1.380, y: 0.500, s: 0.30 },
  { at: 0.72, x: 1.340, y: 0.500, s: 0.30 },
  { at: 0.87, x: 1.320, y: 0.500, s: 0.30 },
  { at: 1.00, x: 1.340, y: 0.500, s: 0.30 }
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const smoothstep = (t) => t * t * (3 - 2 * t);

function samplePose(poses, progress) {
  const p = clamp(progress, 0, 1);
  if (p <= poses[0].at) return poses[0];
  for (let i = 0; i < poses.length - 1; i++) {
    const a = poses[i];
    const b = poses[i + 1];
    if (p <= b.at) {
      const local = (p - a.at) / Math.max(0.0001, b.at - a.at);
      const t = smoothstep(local);
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        s: a.s + (b.s - a.s) * t
      };
    }
  }
  return poses[poses.length - 1];
}

function makeSparkleTexture() {
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.32, 'rgba(255,250,238,0.72)');
  gradient.addColorStop(1, 'rgba(255,250,238,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createScene(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (error) {
    console.warn('WebGL could not start:', error);
    return null;
  }

  const mobileBuild = mobileQuery.matches;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  camera.position.set(0, 0, 6.2);

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  let environment = null;
  try {
    const source = buildEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromEquirectangular(source);
    environment = target.texture;
    scene.environment = environment;
    source.dispose();
    pmrem.dispose();
  } catch (error) {
    console.warn('Environment map fallback:', error);
  }

  const root = new THREE.Group();
  scene.add(root);

  const avatarHolder = new THREE.Group();
  root.add(avatarHolder);
  let avatar = null;
  let avatarAttachedAt = null;

  function attachAvatar() {
    if (avatar) return;
    try {
      avatar = createAvatar();
    } catch (error) {
      console.warn('Avatar failed:', error);
      return;
    }
    avatar.setBustVisible(!isMobile);
    avatar.group.scale.setScalar(0.001);
    avatarHolder.add(avatar.group);
  }

  window.setTimeout(attachAvatar, 650);

  const key = new THREE.DirectionalLight(0xfff2df, 1.8);
  key.position.set(3.4, 4.2, 4.6);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xffdcc0, 0.5);
  fill.position.set(-3.2, 1.6, 3.4);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0x9db8ff, 0.8);
  rim.position.set(-4.6, 1.2, -4.2);
  scene.add(rim);

  scene.add(new THREE.AmbientLight(0xffffff, 0.2));

  const particleCount = mobileBuild ? 180 : 420;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 17;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 11;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1.2;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMaterial = new THREE.PointsMaterial({
    size: mobileBuild ? 0.028 : 0.023,
    map: makeSparkleTexture(),
    color: 0xe9e1d3,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  });
  const particles = new THREE.Points(particleGeometry, particleMaterial);
  scene.add(particles);

  let isMobile = mobileBuild;
  let poses = isMobile ? POSES_MOBILE : POSES_DESKTOP;
  mobileQuery.addEventListener('change', () => {
    isMobile = mobileQuery.matches;
    poses = isMobile ? POSES_MOBILE : POSES_DESKTOP;
    avatar?.setBustVisible(!isMobile);
    resize();
  });

  const current = {
    x: poses[0].x,
    y: poses[0].y,
    s: 0.0001
  };
  const target = { x: poses[0].x, y: poses[0].y, s: 0 };
  const pointerSmooth = { x: 0, y: 0 };
  let spinOffset = 0;

  let introStart = null;

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    // Capping the pixel ratio keeps the avatar smooth on retina laptops; 2x
    // already costs four times the fill rate for a 300 px head.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }

  resize();

  function render(time, progress, pointer, delta, reduced, draw = true, velocity = 0) {
    if (introStart === null) introStart = time;

    const dt = Math.min(0.06, Math.max(0.001, delta || 0.016));
    const motion = reduced ? 0 : 1;

    const pose = samplePose(poses, reduced ? 0 : progress);
    const widthFactor = isMobile ? 1 : window.innerWidth < 1400 ? 0.92 : 1;
    target.x = pose.x;
    target.y = pose.y;
    target.s = pose.s * widthFactor;

    const follow = 1 - Math.exp(-5.6 * dt);
    current.x += (target.x - current.x) * follow;
    current.y += (target.y - current.y) * follow;
    current.s += (target.s - current.s) * follow;

    const introRaw = clamp((time - introStart) / 1.7, 0, 1);
    const intro = reduced ? 1 : 1 - Math.pow(2, -10 * introRaw);

    pointerSmooth.x += (pointer.x - pointerSmooth.x) * (1 - Math.exp(-4.2 * dt));
    pointerSmooth.y += (pointer.y - pointerSmooth.y) * (1 - Math.exp(-4.2 * dt));

    camera.position.x += pointerSmooth.x * 0.3 * motion;
    camera.position.y += pointerSmooth.y * 0.22 * motion;
    camera.position.z = 6.2 - (reduced ? 0 : progress * 0.5);
    camera.lookAt(0, 0, 0);

    const visibleHeight = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const visibleWidth = visibleHeight * camera.aspect;

    root.position.x = (current.x - 0.5) * visibleWidth;
    root.position.y = (0.5 - current.y) * visibleHeight + Math.sin(time * 1.05) * 0.022 * motion * intro;
    root.scale.setScalar(Math.max(0.0001, current.s * intro));

    // Scrolling flicks the bust into a spin that eases back to face the
    // viewer; a small position-based turn keeps the hero responding even
    // on a slow scroll.
    const viewport = Math.max(1, window.innerHeight);
    const heroWeight = 1 - smoothstep(clamp((window.scrollY / viewport - 0.85) / 0.5, 0, 1));
    spinOffset = clamp(spinOffset + velocity * 0.009 * motion * heroWeight, -Math.PI * 1.5, Math.PI * 1.5);
    spinOffset *= Math.exp(-2.2 * dt);
    const heroTurn = Math.sin(clamp(window.scrollY / viewport, 0, 1) * Math.PI) * 0.7 * motion;
    const pageYaw = Math.sin(progress * Math.PI * 2) * 0.08 * motion;
    const idleYaw = Math.sin(time * 0.5) * 0.045 * motion;

    if (avatar) {
      if (avatarAttachedAt === null) avatarAttachedAt = time;
      const reveal = reduced ? 1 : Math.min(1, (time - avatarAttachedAt) / 0.28);
      avatar.group.scale.setScalar(Math.max(0.001, smoothstep(reveal)));
      // Cap the total yaw: the shell has no finished back, so the bust turns
      // to a strong three-quarter view and back instead of exposing it.
      const yaw = spinOffset * heroWeight + heroTurn + pageYaw + idleYaw + pointerSmooth.x * 0.34 * motion;
      avatar.setOrientation(
        clamp(yaw, -0.85, 0.85),
        pointerSmooth.y * 0.16 * motion + Math.sin(time * 0.37) * 0.02 * motion,
        Math.sin(time * 0.31) * 0.04 * motion
      );
      avatar.update(time, reduced, pointer.x, pointer.y);
    }

    particles.rotation.y = progress * 0.55 + time * 0.006 * motion;
    particles.rotation.x = progress * 0.12;
    particles.position.y = progress * 1.6 - 0.4;

    if (draw) renderer.render(scene, camera);
  }

  const onContextLost = (event) => {
    event.preventDefault();
    document.documentElement.classList.add('no-webgl');
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  return { render, resize };
}
