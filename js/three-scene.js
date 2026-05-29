import * as THREE from 'three';
import { OrbitControls }   from 'three/addons/controls/OrbitControls.js';
import { EffectComposer }  from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass }      from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass }      from 'three/addons/postprocessing/OutputPass.js';

const sceneEl = document.getElementById('ai-scene');
if (!sceneEl) throw new Error('#ai-scene not found');

/* ── Renderer ─────────────────────────────────────────────── */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace    = THREE.SRGBColorSpace;
renderer.toneMapping         = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.65;
renderer.setClearColor(0x000000, 0);
renderer.domElement.style.cssText =
  'position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;';
sceneEl.appendChild(renderer.domElement);

/* ── Scene & Camera ───────────────────────────────────────── */
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
camera.position.set(0, 2.2, 12);
camera.lookAt(0, 0, 0);

/* ── OrbitControls (auto-rotate only) ────────────────────── */
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableZoom     = false;
controls.enablePan      = false;
controls.enableDamping  = true;
controls.dampingFactor  = 0.05;
controls.autoRotate     = true;
controls.autoRotateSpeed = 0.45;
controls.target.set(0, 0, 0);

/* ── Lights ───────────────────────────────────────────────── */
scene.add(new THREE.HemisphereLight(0xcfffff, 0x99b0b0, 0.8));

const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
dirLight.position.set(5, 8, 6);
scene.add(dirLight);

const rimLight = new THREE.PointLight(0x40ffe8, 0.6, 18);
rimLight.position.set(-4, 3, 5);
scene.add(rimLight);

/* ── CubeCamera (live env-map for glass) ─────────────────── */
const cubeRenderTarget = new THREE.WebGLCubeRenderTarget(256, {
  generateMipmaps: true,
  minFilter: THREE.LinearMipmapLinearFilter,
  type: THREE.HalfFloatType,
});
const cubeCamera = new THREE.CubeCamera(0.1, 50, cubeRenderTarget);
scene.add(cubeCamera);

/* ── Glass core sphere ────────────────────────────────────── */
const coreMat = new THREE.MeshPhysicalMaterial({
  transmission:        1,
  thickness:           0.8,
  roughness:           0.1,
  ior:                 1.45,
  clearcoat:           1,
  clearcoatRoughness:  0.1,
  attenuationColor:    new THREE.Color('#A6FBF1'),
  attenuationDistance: 5,
  envMap:              cubeRenderTarget.texture,
  envMapIntensity:     1.5,
});
const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(2, 64, 64), coreMat);
scene.add(coreMesh);

/* ── Inner glow sphere ────────────────────────────────────── */
const innerMat = new THREE.MeshBasicMaterial({ color: 0x034E4A });
const innerMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.2, 32, 32),
  innerMat
);
scene.add(innerMesh);

/* ── Orbit tori ───────────────────────────────────────────── */
const orbit1 = new THREE.Mesh(
  new THREE.TorusGeometry(3.4, 0.038, 16, 128),
  new THREE.MeshBasicMaterial({ color: 0x0D5450, transparent: true, opacity: 0.60 })
);
orbit1.rotation.x = Math.PI / 2;
scene.add(orbit1);

const orbit2 = new THREE.Mesh(
  new THREE.TorusGeometry(4.2, 0.045, 16, 128),
  new THREE.MeshBasicMaterial({ color: 0x0A3E3B, transparent: true, opacity: 0.45 })
);
orbit2.rotation.x = Math.PI / 2;
scene.add(orbit2);

/* ── Electrons (InstancedMesh) ────────────────────────────── */
const ELECTRON_COUNT = 90;

const electronMesh = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.05, 6, 6),
  new THREE.MeshBasicMaterial({ color: 0x7FF5E6, vertexColors: true }),
  ELECTRON_COUNT
);
electronMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
/* Change 3: Initialize per-instance color buffer */
electronMesh.instanceColor = new THREE.InstancedBufferAttribute(
  new Float32Array(ELECTRON_COUNT * 3).fill(1), 3
);
scene.add(electronMesh);

const electrons = Array.from({ length: ELECTRON_COUNT }, () => {
  const a = 3.0 + Math.random() * 1.8;
  const b = a * (0.35 + Math.random() * 0.45);
  return {
    a, b,
    speed: 0.25 + Math.random() * 0.65,
    phase: Math.random() * Math.PI * 2,
    inc:   Math.random() * Math.PI,
    raan:  Math.random() * Math.PI * 2,
  };
});

/* Change 3: reusable compose components (replaces bare _m4) */
const _pos    = new THREE.Vector3();
const _identQ = new THREE.Quaternion();
const _sclV   = new THREE.Vector3();
const _m4     = new THREE.Matrix4();
const _eColor = new THREE.Color();

/* Change 4: micro-flash state */
const flashState = Array.from({ length: ELECTRON_COUNT }, () => ({ active: false, dur: 0 }));
let nextFlashT = 1.2 + Math.random() * 0.8;

/* ── Post-processing ──────────────────────────────────────── */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
/* Change 1: updated bloom parameters */
composer.addPass(new UnrealBloomPass(new THREE.Vector2(600, 720), 1.4, 1.0, 0.28));
composer.addPass(new OutputPass());

/* ── Resize ───────────────────────────────────────────────── */
function resize() {
  const W = sceneEl.offsetWidth;
  const H = sceneEl.offsetHeight;
  renderer.setSize(W, H);
  composer.setSize(W, H);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

/* ── Parallax ─────────────────────────────────────────────── */
let mouseNX = 0, mouseNY = 0;
window.addEventListener('mousemove', e => {
  mouseNX = (e.clientX / innerWidth)  * 2 - 1;
  mouseNY = (e.clientY / innerHeight) * 2 - 1;
});

/* ── Node definitions ─────────────────────────────────────── */
const NODES = [
  { label: '1С',        type: 'c1',   bg: '#FFD900', angle:   0, fp: 1.57, fs: 1.10 },
  { label: 'iiko',      type: 'iiko', bg: '#E82429', angle:  72, fp: 3.14, fs: 0.80 },
  { label: 'Power BI',  type: 'pbi',  bg: '#F2C811', angle: 144, fp: 0.78, fs: 1.00 },
  { label: 'CRM',       type: 'crm',  bg: '#2563EB', angle: 216, fp: 2.36, fs: 1.20 },
  { label: 'Документы', type: 'doc',  bg: '#16A34A', angle: 288, fp: 0.00, fs: 0.90 },
];

const SVGS = {
  c1:
    '<text x="24" y="33" text-anchor="middle" fill="#E8001D"' +
    ' font-size="22" font-weight="900" font-family="Arial Black,Arial,sans-serif">1С</text>',
  iiko:
    '<text x="24" y="30" text-anchor="middle" fill="#E82429"' +
    ' font-size="15" font-weight="900" font-family="Arial Black,Arial,sans-serif">iiko</text>',
  pbi:
    '<rect x="6"  y="27" width="8" height="13" rx="2" fill="#1E293B"/>' +
    '<rect x="20" y="19" width="8" height="21" rx="2" fill="#1E293B"/>' +
    '<rect x="34" y="11" width="8" height="29" rx="2" fill="#1E293B"/>',
  crm:
    '<circle cx="24" cy="18" r="7" fill="white"/>' +
    '<path d="M8 43c0-8.8 7.2-16 16-16s16 7.2 16 16"' +
    ' stroke="white" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  doc:
    '<rect x="12" y="5" width="24" height="38" rx="4" stroke="white" stroke-width="3" fill="none"/>' +
    '<line x1="18" y1="16" x2="30" y2="16" stroke="white" stroke-width="2.5" stroke-linecap="round"/>' +
    '<line x1="18" y1="24" x2="30" y2="24" stroke="white" stroke-width="2.5" stroke-linecap="round"/>' +
    '<polyline points="18,32 22,36 30,27" stroke="white" stroke-width="2.5"' +
    ' stroke-linecap="round" stroke-linejoin="round"/>',
};

/* ── HTML node cards ──────────────────────────────────────── */
const cards = NODES.map(nd => {
  const el = document.createElement('div');
  el.className = 'ai-node3d';
  const iconBg = nd.type === 'iiko'
    ? 'background:white;border:2.5px solid #E82429;'
    : 'background:' + nd.bg + ';';
  el.innerHTML =
    '<div class="ai-node3d__icon" style="' + iconBg + '">' +
      '<svg viewBox="0 0 48 48" width="30" height="30" fill="none">' +
        SVGS[nd.type] +
      '</svg>' +
    '</div>' +
    '<span class="ai-node3d__label">' + nd.label + '</span>';
  sceneEl.appendChild(el);
  return el;
});

/* Change 5: card hover tracking */
cards.forEach(el => {
  el._hov  = 0;
  el._hovT = 0;
  el.style.pointerEvents = 'auto';
  el.addEventListener('mouseenter', () => el._hovT = 1);
  el.addEventListener('mouseleave', () => el._hovT = 0);
});

/* ── "Atlas Core" overlay text ────────────────────────────── */
const orbText = document.createElement('div');
orbText.className = 'ai-orb-text';
orbText.innerHTML = 'Atlas<br>Core';
sceneEl.appendChild(orbText);

/* ── Connection-line canvas ───────────────────────────────── */
const lineCanvas = document.createElement('canvas');
lineCanvas.style.cssText =
  'position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;';
sceneEl.appendChild(lineCanvas);
const lCtx = lineCanvas.getContext('2d');

/* ── Travelling spark state per node ─────────────────────── */
const lParts = NODES.map(() => ({
  phase: Math.random(),
  speed: 0.45 + Math.random() * 0.35,
}));

/* ── Orbit ring parameters (canvas-drawn) ────────────────── */
const orbitRings = [
  { rxf: 0.295, ar: 0.400, tilt: -0.210, spin: 0.00055, op: 0.12, lw: 1.5 },
  { rxf: 0.378, ar: 0.382, tilt:  0.260, spin: 0.00038, op: 0.08, lw: 1.2 },
  { rxf: 0.338, ar: 0.420, tilt: -0.100, spin: 0.00072, op: 0.07, lw: 1.0 },
];

let tick = 0;

/* ── Update cards & line canvas each frame ───────────────── */
function updateCards() {
  const W   = sceneEl.offsetWidth;
  const H   = sceneEl.offsetHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);

  lineCanvas.width        = W * dpr;
  lineCanvas.height       = H * dpr;
  lineCanvas.style.width  = W + 'px';
  lineCanvas.style.height = H + 'px';
  lCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  lCtx.clearRect(0, 0, W, H);

  const cx   = W / 2;
  const cy   = H / 2;
  const minS = Math.min(W, H);
  const t    = tick * 0.01;

  /* Orbit ellipses */
  orbitRings.forEach(def => {
    const rx  = minS * def.rxf;
    const ry  = rx   * def.ar;
    const ang = tick  * def.spin;
    lCtx.save();
    lCtx.translate(cx, cy);
    lCtx.rotate(def.tilt + ang);
    lCtx.beginPath();
    lCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    lCtx.strokeStyle = 'rgba(45,212,191,' + def.op + ')';
    lCtx.lineWidth   = def.lw;
    lCtx.stroke();
    lCtx.restore();
  });

  const R       = minS * 0.382;
  const sphereR = minS * 0.272;

  NODES.forEach((nd, i) => {
    const rad = (nd.angle - 90) * Math.PI / 180;
    const nx  = cx + R * Math.cos(rad);
    const ny  = cy + R * Math.sin(rad);
    const fy  = Math.sin(t * nd.fs * 1.2 + nd.fp) * 7;
    const cx0 = nx;
    const cy0 = ny + fy;

    /* Change 5: smooth hover lerp */
    const card = cards[i];
    const h    = card._hov = card._hov + (card._hovT - card._hov) * 0.13;
    const hY   = h * -5;
    const hS   = 1 + h * 0.05;

    /* Position card */
    card.style.left      = cx0 + 'px';
    card.style.top       = cy0 + 'px';
    card.style.transform = `translate(-50%, calc(-50% + ${hY}px)) scale(${hS})`;
    card.style.zIndex    = '10';

    /* Change 5: glow box-shadow when hovered */
    card.style.boxShadow = h > 0.01
      ? `0 ${8 + h * 12}px ${32 + h * 24}px rgba(0,0,0,${0.10 + h * 0.12}), 0 0 ${Math.round(h * 14)}px rgba(45,212,191,${(h * 0.28).toFixed(2)}), inset 0 0 0 1px rgba(255,255,255,1)`
      : '';

    /* Connection line: sphere edge → card */
    const dx   = cx0 - cx;
    const dy   = cy0 - cy;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const ux   = dx / dist;
    const uy   = dy / dist;
    const lx1  = cx + ux * sphereR;
    const ly1  = cy + uy * sphereR;

    const grad = lCtx.createLinearGradient(lx1, ly1, cx0, cy0);
    grad.addColorStop(0,   'rgba(45,212,191,0.45)');
    grad.addColorStop(0.6, 'rgba(45,212,191,0.16)');
    grad.addColorStop(1,   'rgba(45,212,191,0.03)');
    lCtx.beginPath();
    lCtx.moveTo(lx1, ly1);
    lCtx.lineTo(cx0, cy0);
    lCtx.strokeStyle = grad;
    lCtx.lineWidth   = 1.5;
    lCtx.stroke();

    /* Travelling spark */
    const p    = lParts[i];
    p.phase    = (p.phase + 0.0048 * p.speed) % 1;
    const px   = lx1 + (cx0 - lx1) * p.phase;
    const py   = ly1 + (cy0 - ly1) * p.phase;
    const fade = p.phase < 0.12 ? p.phase / 0.12
               : p.phase > 0.82 ? (1 - p.phase) / 0.18 : 1;
    lCtx.beginPath();
    lCtx.arc(px, py, 3, 0, Math.PI * 2);
    lCtx.fillStyle = 'rgba(45,212,191,' + (fade * 0.9) + ')';
    lCtx.fill();
  });
}

/* ── Animation loop ───────────────────────────────────────── */
const clock = new THREE.Clock();

/* Change 4: delta-time tracking for flash duration */
let prevT = 0;

function animate() {
  requestAnimationFrame(animate);
  const t  = clock.getElapsedTime();
  const dt = t - prevT;
  prevT    = t;
  tick++;

  /* Parallax */
  camera.position.x += (mouseNX * 1.2          - camera.position.x) * 0.04;
  camera.position.y += (2.2 + (-0.6 * mouseNY) - camera.position.y) * 0.04;

  /* Sphere rotation */
  coreMesh.rotation.y = t * 0.15;

  /* Change 2: inner sphere pulsating brightness */
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.8);
  innerMat.color.setRGB(
    0.012 + pulse * (0.039 - 0.012),
    0.306 + pulse * (0.604 - 0.306),
    0.290 + pulse * (0.565 - 0.290)
  );
  /* Keep existing scale pulse */
  innerMesh.scale.setScalar(1 + 0.03 * Math.sin(t * 2.5));

  /* Change 4: trigger a new micro-flash if time reached */
  if (t >= nextFlashT) {
    const fi = Math.floor(Math.random() * ELECTRON_COUNT);
    flashState[fi] = { active: true, dur: 0 };
    nextFlashT = t + 1.0 + Math.random() * 1.0;
  }

  /* Change 3 + 4: Electrons with fake DoF and micro-flashes */
  for (let i = 0; i < ELECTRON_COUNT; i++) {
    const e     = electrons[i];
    const angle = t * e.speed + e.phase;
    const px    = e.a * Math.cos(angle);
    const pz    = e.b * Math.sin(angle);
    const py_inc =  pz * Math.sin(e.inc);
    const pz_inc =  pz * Math.cos(e.inc);
    const x_fin  =  px * Math.cos(e.raan) + pz_inc * Math.sin(e.raan);
    const z_fin  = -px * Math.sin(e.raan) + pz_inc * Math.cos(e.raan);

    /* Change 3: fake depth-of-field */
    const zNorm  = Math.max(0, Math.min(1, (z_fin + 5) / 10));
    let eScale   = 0.6 + zNorm * 0.8;
    let eBright  = 0.28 + zNorm * 0.72;

    /* Change 4: apply micro-flash contribution */
    const fs = flashState[i];
    if (fs.active) {
      fs.dur += dt;
      const flashPeak = Math.sin((fs.dur / 0.3) * Math.PI);
      eScale  += flashPeak * 1.8;
      eBright  = Math.min(1, eBright + flashPeak * 0.72);
      if (fs.dur >= 0.3) {
        fs.active = false;
      }
    }

    /* Change 3: per-instance color */
    _eColor.setRGB(eBright * 0.498, eBright * 0.961, eBright * 0.902);
    electronMesh.setColorAt(i, _eColor);

    /* Change 3: matrix with scale+translation via compose */
    _m4.compose(
      _pos.set(x_fin, py_inc, z_fin),
      _identQ,
      _sclV.setScalar(eScale)
    );
    electronMesh.setMatrixAt(i, _m4);
  }
  electronMesh.instanceMatrix.needsUpdate = true;
  /* Change 3: update instance colors */
  electronMesh.instanceColor.needsUpdate  = true;

  /* CubeCamera env-map update */
  coreMesh.visible = false;
  cubeCamera.update(renderer, scene);
  coreMesh.visible = true;

  controls.update();
  composer.render();
  updateCards();
}

animate();
