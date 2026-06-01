import * as THREE from 'three';
import { OrbitControls }   from 'three/addons/controls/OrbitControls.js';
import { EffectComposer }  from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass }      from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass }      from 'three/addons/postprocessing/OutputPass.js';

/* ═══════════════════════════════════════════════════════════
   RENDERER
═══════════════════════════════════════════════════════════ */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace    = THREE.SRGBColorSpace;
renderer.toneMapping         = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
/* Transparent clear — body background (#f4fbfb) shows through canvas.
   This prevents the white background from triggering bloom on every pixel. */
renderer.setClearColor(0x000000, 0);
document.getElementById('canvas-container').appendChild(renderer.domElement);

/* ═══════════════════════════════════════════════════════════
   SCENE & CAMERA
═══════════════════════════════════════════════════════════ */
const scene = new THREE.Scene();
/* Background set via CSS radial-gradient on body; canvas is transparent */

const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 2.2, 12);
camera.lookAt(0, 0, 0);

/* ═══════════════════════════════════════════════════════════
   ORBIT CONTROLS  (demo / auto-rotate mode)
═══════════════════════════════════════════════════════════ */
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableZoom     = false;
controls.enablePan      = false;
controls.enableDamping  = true;
controls.dampingFactor  = 0.05;
controls.autoRotate     = true;
controls.autoRotateSpeed = 0.45;
controls.target.set(0, 0, 0);

/* ═══════════════════════════════════════════════════════════
   LIGHTS
═══════════════════════════════════════════════════════════ */
scene.add(new THREE.HemisphereLight(0xcfffff, 0x99b0b0, 0.8));

const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
dirLight.position.set(5, 8, 6);
scene.add(dirLight);

/* Soft back-rim light for glass depth */
const rimLight = new THREE.PointLight(0x40ffe8, 0.6, 18);
rimLight.position.set(-4, 3, 5);
scene.add(rimLight);

/* ═══════════════════════════════════════════════════════════
   CUBE CAMERA  (live env-map for the glass sphere)
═══════════════════════════════════════════════════════════ */
const cubeRenderTarget = new THREE.WebGLCubeRenderTarget(256, {
  generateMipmaps: true,
  minFilter: THREE.LinearMipmapLinearFilter,
  type: THREE.HalfFloatType,
});
const cubeCamera = new THREE.CubeCamera(0.1, 50, cubeRenderTarget);
scene.add(cubeCamera);

/* ═══════════════════════════════════════════════════════════
   GLASS CORE SPHERE
═══════════════════════════════════════════════════════════ */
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

/* ═══════════════════════════════════════════════════════════
   INNER GLOW SPHERE
═══════════════════════════════════════════════════════════ */
const innerMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.2, 32, 32),
  new THREE.MeshBasicMaterial({ color: 0x0DADA0 })   /* luma≈0.38 — blooms teal, not white */
);
scene.add(innerMesh);

/* ═══════════════════════════════════════════════════════════
   ORBIT TORI
═══════════════════════════════════════════════════════════ */
const orbit1 = new THREE.Mesh(
  new THREE.TorusGeometry(3.4, 0.045, 16, 128),
  new THREE.MeshBasicMaterial({ color: 0x53E6D1, transparent: true, opacity: 0.40 })
);
orbit1.rotation.x = Math.PI / 2;
scene.add(orbit1);

const orbit2 = new THREE.Mesh(
  new THREE.TorusGeometry(4.2, 0.055, 16, 128),
  new THREE.MeshBasicMaterial({ color: 0x53E6D1, transparent: true, opacity: 0.25 })
);
orbit2.rotation.x = Math.PI / 2;
scene.add(orbit2);

/* ═══════════════════════════════════════════════════════════
   ELECTRONS  (InstancedMesh — 90 particles)
═══════════════════════════════════════════════════════════ */
const ELECTRON_COUNT = 90;

const electronMesh = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.05, 6, 6),
  new THREE.MeshBasicMaterial({ color: 0x7FF5E6 }),
  ELECTRON_COUNT
);
electronMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(electronMesh);

/* Orbital parameters — each electron has its own ellipse + inclination */
const electrons = Array.from({ length: ELECTRON_COUNT }, () => {
  const a = 3.0 + Math.random() * 1.8;           // semi-major axis 3.0–4.8
  const b = a * (0.35 + Math.random() * 0.45);   // semi-minor axis
  return {
    a,
    b,
    speed: 0.25 + Math.random() * 0.65,
    phase: Math.random() * Math.PI * 2,
    inc:   Math.random() * Math.PI,              // orbital inclination
    raan:  Math.random() * Math.PI * 2,          // right ascension (Y-axis rotation)
  };
});

const _m4 = new THREE.Matrix4();

/* ═══════════════════════════════════════════════════════════
   POST-PROCESSING  (EffectComposer + UnrealBloom)
═══════════════════════════════════════════════════════════ */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(innerWidth, innerHeight),
  1.0,   // strength
  0.9,   // radius
  0.2    // threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());   /* tone-mapping + sRGB conversion */

/* ═══════════════════════════════════════════════════════════
   HTML LABELS  — projected to screen each frame
═══════════════════════════════════════════════════════════ */
const labelEls = [
  document.getElementById('label-0'),
  document.getElementById('label-1'),
  document.getElementById('label-2'),
];

const labelWorldPositions = [
  new THREE.Vector3( 4.5,  1.5,  0.0),
  new THREE.Vector3(-3.2,  2.2,  0.8),
  new THREE.Vector3( 3.8, -0.8,  1.6),
];

const _v = new THREE.Vector3();

function updateLabels() {
  const W = innerWidth, H = innerHeight;
  labelWorldPositions.forEach((wpos, i) => {
    _v.copy(wpos).project(camera);
    if (_v.z > 1) {
      labelEls[i].style.opacity = '0';
      return;
    }
    labelEls[i].style.opacity = '1';
    labelEls[i].style.left    = (( _v.x *  0.5 + 0.5) * W) + 'px';
    labelEls[i].style.top     = ((-_v.y *  0.5 + 0.5) * H) + 'px';
  });
}

/* ═══════════════════════════════════════════════════════════
   PARALLAX
═══════════════════════════════════════════════════════════ */
let mouseNX = 0, mouseNY = 0;
window.addEventListener('mousemove', e => {
  mouseNX = (e.clientX / innerWidth)  * 2 - 1;
  mouseNY = (e.clientY / innerHeight) * 2 - 1;
});

/* ═══════════════════════════════════════════════════════════
   RESIZE
═══════════════════════════════════════════════════════════ */
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

/* ═══════════════════════════════════════════════════════════
   ANIMATION LOOP
═══════════════════════════════════════════════════════════ */
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  /* 1 ── Parallax: interpolate camera x/y toward mouse-driven target */
  camera.position.x += (mouseNX * 1.2          - camera.position.x) * 0.04;
  camera.position.y += (2.2 + (-0.6 * mouseNY) - camera.position.y) * 0.04;

  /* 2 ── Outer glass sphere: slow rotation */
  coreMesh.rotation.y = t * 0.15;

  /* 3 ── Inner glow: pulse ±3% */
  innerMesh.scale.setScalar(1 + 0.03 * Math.sin(t * 2.5));

  /* 4 ── Electrons: elliptical orbits at random inclinations */
  for (let i = 0; i < ELECTRON_COUNT; i++) {
    const e     = electrons[i];
    const angle = t * e.speed + e.phase;

    /* Position in the orbital plane */
    const px = e.a * Math.cos(angle);
    const pz = e.b * Math.sin(angle);

    /* Rotate by inclination around X axis */
    const py_inc =  pz * Math.sin(e.inc);
    const pz_inc =  pz * Math.cos(e.inc);

    /* Rotate by RAAN around Y axis */
    const x_fin =  px * Math.cos(e.raan) + pz_inc * Math.sin(e.raan);
    const z_fin = -px * Math.sin(e.raan) + pz_inc * Math.cos(e.raan);

    _m4.makeTranslation(x_fin, py_inc, z_fin);
    electronMesh.setMatrixAt(i, _m4);
  }
  electronMesh.instanceMatrix.needsUpdate = true;

  /* 5 ── Update CubeCamera env-map (hide core while capturing) */
  coreMesh.visible = false;
  cubeCamera.update(renderer, scene);
  coreMesh.visible = true;

  /* 6 ── OrbitControls: apply damping + auto-rotate */
  controls.update();

  /* 7 ── Render with bloom */
  composer.render();

  /* 8 ── Project HTML labels to screen */
  updateLabels();
}

animate();
