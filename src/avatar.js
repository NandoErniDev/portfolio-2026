import * as THREE from '../vendor/three.module.min.js';

/* --------------------------------------------------------------------------
   Memoji-style avatar, built from primitives instead of a downloaded model.
   The face is laid out on the head ellipsoid so every feature hugs the
   surface while the head turns. A small studio rig (environment + key/rim
   in scene.js) does the rest.
   -------------------------------------------------------------------------- */

const HEAD_X = 0.9;
const HEAD_Y = 1.05;
const HEAD_Z = 0.96;

/* Surface of the deformed head at a given x/y, front side. Keeps brows,
   mouth and eyes from floating when the head turns into profile. */
function faceZ(x, y) {
  const t = y < 0 ? Math.min(1, -y / HEAD_Y) : 0;
  const jaw = 1 - 0.28 * t * t * t;
  const k = 1 - Math.pow(x / (HEAD_X * jaw), 2) - Math.pow(y / HEAD_Y, 2);
  if (k <= 0) return 0;
  const depth = 1 - 0.09 * t * t;
  return HEAD_Z * Math.sqrt(k) * depth + 0.05 * t * t;
}

function makeHairBump() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  let seed = 1337;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 260; i++) {
    const x = random() * size;
    const y = random() * size;
    const length = 10 + random() * 30;
    const bend = (random() - 0.5) * 10;
    const value = Math.round(92 + random() * 72);
    ctx.strokeStyle = 'rgba(' + value + ',' + value + ',' + value + ',0.55)';
    ctx.lineWidth = 0.6 + random() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + bend, y + length * 0.55, x + bend * 0.35, y + length);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function makeIrisTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  // The iris is mapped onto the front of a small sphere; the sphere's +Z
  // point sits at u .25, v .5, so the disc is painted there rather than in
  // the middle of the canvas.
  const cx = size * 0.25;
  const cy = size * 0.5;
  const iris = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.44);
  iris.addColorStop(0, '#8a5a3a');
  iris.addColorStop(0.55, '#4a2d1e');
  iris.addColorStop(0.9, '#2a1810');
  iris.addColorStop(1, 'rgba(42,24,16,0)');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0d0806';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(cx - size * 0.1, cy - size * 0.12, size * 0.06, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(cx + size * 0.08, cy + size * 0.1, size * 0.026, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* Hair shell: a sphere whose cut follows a hairline that sits high at the
   front, drops past the ears and covers the nape. A small wave keeps the
   edge from reading as a perfectly round line. */
function buildHairGeometry(segments, rows) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    for (let i = 0; i <= segments; i++) {
      const phi = (i / segments) * Math.PI * 2;
      const front = Math.max(0, Math.sin(phi));
      const back = Math.max(0, -Math.sin(phi));
      const wave = Math.sin(phi * 5 + 1.2) * 0.014 * front;
      const thetaMax = Math.PI * (
        0.5 - 0.17 * Math.sin(phi) + 0.15 * back + wave
      );
      const theta = thetaMax * v;
      const sin = Math.sin(theta);
      positions.push(
        -Math.cos(phi) * sin,
        Math.cos(theta),
        Math.sin(phi) * sin
      );
      uvs.push(i / segments, 1 - v);
    }
  }

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < segments; i++) {
      const a = j * (segments + 1) + i;
      const b = a + 1;
      const c = a + segments + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function blinkAmount(time) {
  const cycle = 4.9;
  const t = (time + 1.35) % cycle;
  if (t > 0.22) return 1;
  return 1 - Math.sin((t / 0.22) * Math.PI) * 0.94;
}

export function createAvatar() {
  const group = new THREE.Group();
  const yawGroup = new THREE.Group();
  const head = new THREE.Group();
  const bust = new THREE.Group();
  group.add(yawGroup);
  yawGroup.add(head, bust);

  const sphere = new THREE.SphereGeometry(1, 64, 48);
  const eyeSphere = new THREE.SphereGeometry(1, 32, 24);

  const skin = new THREE.MeshStandardMaterial({
    color: 0xe8b58d,
    roughness: 0.55,
    metalness: 0,
    envMapIntensity: 0.5
  });

  const skinShade = new THREE.MeshStandardMaterial({
    color: 0xdaa47c,
    roughness: 0.58,
    metalness: 0,
    envMapIntensity: 0.5
  });

  const hairMaterial = new THREE.MeshStandardMaterial({
    color: 0x2b211b,
    roughness: 0.74,
    metalness: 0.01,
    bumpMap: makeHairBump(),
    bumpScale: 0.05,
    envMapIntensity: 0.55,
    // The shell is a single open cut; drawing both sides stops the exposed
    // nape edge from showing the background through the hair.
    side: THREE.DoubleSide
  });

  const shirt = new THREE.MeshStandardMaterial({
    color: 0x1e2023,
    roughness: 0.86,
    metalness: 0,
    envMapIntensity: 0.3
  });

  const eyeWhiteMaterial = new THREE.MeshStandardMaterial({
    color: 0xfcf8f1,
    roughness: 0.14,
    metalness: 0,
    envMapIntensity: 0.85
  });

  const irisTexture = makeIrisTexture();
  const irisGeometry = new THREE.SphereGeometry(0.125, 24, 16);
  const irisMaterial = new THREE.MeshBasicMaterial({
    map: irisTexture,
    transparent: true,
    depthWrite: false
  });

  const mouthMaterial = new THREE.MeshStandardMaterial({
    color: 0x96635a,
    roughness: 0.5,
    metalness: 0,
    envMapIntensity: 0.5
  });

  /* Head ------------------------------------------------------------------ */
  const headGeometry = new THREE.SphereGeometry(1, 96, 72);
  headGeometry.scale(HEAD_X, HEAD_Y, HEAD_Z);
  const headPosition = headGeometry.attributes.position;
  for (let i = 0; i < headPosition.count; i++) {
    const y = headPosition.getY(i);
    if (y < 0) {
      const t = Math.min(1, -y / HEAD_Y);
      const jaw = 1 - 0.28 * t * t * t;
      const depth = 1 - 0.09 * t * t;
      let z = headPosition.getZ(i) * depth;
      if (z > 0) z += 0.05 * t * t;
      headPosition.setX(i, headPosition.getX(i) * jaw);
      headPosition.setZ(i, z);
    }
    if (headPosition.getZ(i) < 0) {
      headPosition.setZ(i, headPosition.getZ(i) * 0.95);
    }
  }
  headGeometry.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeometry, skin);
  head.add(headMesh);

  /* Ears ------------------------------------------------------------------ */
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(sphere, skin);
    ear.scale.set(0.13, 0.2, 0.16);
    ear.position.set(side * 0.9, -0.04, -0.01);
    head.add(ear);
  });

  /* Eyes ------------------------------------------------------------------ */
  const eyes = [];
  const irisPivots = [];
  const eyeY = 0.06;

  [-1, 1].forEach((side) => {
    const x = side * 0.3;
    const eye = new THREE.Group();
    eye.position.set(x, eyeY, faceZ(x, eyeY) - 0.1);
    head.add(eye);
    eyes.push(eye);

    const white = new THREE.Mesh(eyeSphere, eyeWhiteMaterial);
    white.scale.set(0.21, 0.235, 0.135);
    eye.add(white);

    const irisPivot = new THREE.Group();
    eye.add(irisPivot);
    irisPivots.push(irisPivot);

    const iris = new THREE.Mesh(irisGeometry, irisMaterial);
    iris.scale.z = 0.38;
    iris.position.z = 0.118;
    irisPivot.add(iris);
  });

  /* Brows ----------------------------------------------------------------- */
  [-1, 1].forEach((side) => {
    const points = [
      new THREE.Vector3(side * 0.17, 0.455, 0),
      new THREE.Vector3(side * 0.31, 0.48, 0),
      new THREE.Vector3(side * 0.46, 0.46, 0)
    ];
    points.forEach((point) => {
      point.z = faceZ(point.x, point.y) + 0.026;
    });
    const brow = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, 0.03, 10, false),
      hairMaterial
    );
    head.add(brow);
  });

  /* Nose ------------------------------------------------------------------ */
  const noseY = -0.22;
  const nose = new THREE.Mesh(sphere, skinShade);
  nose.scale.set(0.125, 0.095, 0.085);
  nose.position.set(0, noseY, faceZ(0, noseY) + 0.025);
  head.add(nose);

  /* Mouth ----------------------------------------------------------------- */
  const mouthPoints = [
    new THREE.Vector3(-0.21, -0.46, 0),
    new THREE.Vector3(0, -0.525, 0),
    new THREE.Vector3(0.21, -0.46, 0)
  ];
  mouthPoints.forEach((point) => {
    point.z = faceZ(point.x, point.y) + 0.014;
  });
  const mouth = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mouthPoints), 24, 0.022, 8, false),
    mouthMaterial
  );
  head.add(mouth);

  /* Hair ------------------------------------------------------------------ */
  const hair = new THREE.Mesh(buildHairGeometry(120, 36), hairMaterial);
  hair.scale.set(1.08, 1.23, 1.1);
  hair.position.y = 0.02;
  head.add(hair);

  /* Neck and knit bust ---------------------------------------------------- */
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.55, 40),
    skin
  );
  neck.position.set(0, -1.07, -0.01);
  bust.add(neck);

  const shoulders = new THREE.Mesh(
    new THREE.LatheGeometry([
      new THREE.Vector2(0.31, -1.28),
      new THREE.Vector2(0.46, -1.35),
      new THREE.Vector2(0.72, -1.48),
      new THREE.Vector2(0.98, -1.76),
      new THREE.Vector2(1.08, -2.1),
      new THREE.Vector2(1.1, -2.54),
      new THREE.Vector2(1.02, -2.92),
      new THREE.Vector2(0.86, -3.24)
    ], 72),
    shirt
  );
  shoulders.scale.z = 0.66;
  bust.add(shoulders);

  function setBustVisible(visible) {
    bust.visible = visible;
  }

  function setOrientation(yaw, pitch = 0, roll = 0) {
    yawGroup.rotation.y = yaw;
    head.rotation.x = pitch;
    head.rotation.z = roll;
  }

  function update(time, reduced, pointerX = 0, pointerY = 0) {
    const blink = reduced ? 1 : blinkAmount(time);
    eyes.forEach((eye) => {
      eye.scale.y = blink;
    });
    irisPivots.forEach((pivot) => {
      pivot.position.x = reduced ? 0 : pointerX * 0.024;
      pivot.position.y = reduced ? 0 : pointerY * 0.014;
    });
  }

  return {
    group,
    setBustVisible,
    setOrientation,
    update
  };
}
