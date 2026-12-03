import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const TARGET_MODEL_SIZE = 2.4;
const INITIAL_YAW = -Math.PI * 0.22;

/**
 * Create a soft radial gradient texture used for the contact shadow under each shoe.
 */
function createContactShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Create an interactive 3D shoe viewer inside a shoe section stage.
 */
export function createShoeViewer({
  stageEl,
  canvasEl,
  loaderEl,
  loaderTextEl,
  errorEl,
  modelPath,
  accentColor,
  isDarkUpper,
  reducedMotion,
}) {
  let isLoaded = false;
  let isLoading = false;
  let isActive = false;
  let rafId = null;
  let targetScrollAngle = INITIAL_YAW;

  // Renderer
  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = isDarkUpper ? 1.15 : 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Scene & subtle studio environment
  const scene = new THREE.Scene();
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = isDarkUpper ? 0.65 : 0.48;
  pmremGenerator.dispose();

  // Camera
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0.55, 4.3);

  // OrbitControls — drag to rotate, scroll-wheel zoom disabled so page scroll is never trapped
  const controls = new OrbitControls(camera, canvasEl);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = !reducedMotion;
  controls.dampingFactor = 0.06;
  controls.rotateSpeed = 0.75;
  controls.minPolarAngle = Math.PI * 0.2;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.target.set(0, 0, 0);
  controls.update();

  // Studio + rim lighting (extra rim strength for black colourways)
  const hemiLight = new THREE.HemisphereLight(0xf6f6fa, 0x16161e, isDarkUpper ? 1.05 : 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, isDarkUpper ? 2.1 : 1.85);
  keyLight.position.set(3.2, 5.2, 3.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 15;
  keyLight.shadow.camera.left = -2.2;
  keyLight.shadow.camera.right = 2.2;
  keyLight.shadow.camera.top = 2.2;
  keyLight.shadow.camera.bottom = -2.2;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xdce6ff, isDarkUpper ? 1.05 : 0.85);
  fillLight.position.set(-3.5, 2.0, 2.5);
  scene.add(fillLight);

  const coolRimLight = new THREE.DirectionalLight(0xeef4ff, isDarkUpper ? 2.9 : 1.65);
  coolRimLight.position.set(-3.4, 3.0, -3.5);
  scene.add(coolRimLight);

  const accentRimLight = new THREE.DirectionalLight(
    new THREE.Color(accentColor),
    isDarkUpper ? 1.8 : 0.95
  );
  accentRimLight.position.set(3.4, 2.1, -3.2);
  scene.add(accentRimLight);

  const topRimLight = new THREE.DirectionalLight(0xffffff, isDarkUpper ? 1.85 : 1.0);
  topRimLight.position.set(0, 3.8, -4.0);
  scene.add(topRimLight);

  // Pivot group holds the centered & scaled shoe model
  const pivotGroup = new THREE.Group();
  pivotGroup.rotation.y = INITIAL_YAW;
  scene.add(pivotGroup);

  // Shadow plane + soft radial contact shadow underneath the shoe
  const shadowYDefault = -0.65;

  const contactShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  contactShadowMesh.rotation.x = -Math.PI / 2;
  contactShadowMesh.position.y = shadowYDefault;
  scene.add(contactShadowMesh);

  const shadowReceiver = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.ShadowMaterial({ opacity: 0.34 })
  );
  shadowReceiver.rotation.x = -Math.PI / 2;
  shadowReceiver.position.y = shadowYDefault + 0.002;
  shadowReceiver.receiveShadow = true;
  scene.add(shadowReceiver);

  // Keep canvas sized cleanly to its stage container and fit narrow viewports
  const viewDirection = new THREE.Vector3();

  function resize() {
    const width = stageEl.clientWidth;
    const height = stageEl.clientHeight;
    if (width === 0 || height === 0) return;

    camera.aspect = width / height;
    const desiredDistance =
      camera.aspect < 1.1 ? 4.3 / Math.max(camera.aspect, 0.65) : 4.3;

    viewDirection.subVectors(camera.position, controls.target);
    if (viewDirection.lengthSq() > 0) {
      viewDirection.normalize().multiplyScalar(desiredDistance);
      camera.position.copy(controls.target).add(viewDirection);
    }

    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderOnce();
  }

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(stageEl);
  resize();

  function renderOnce() {
    renderer.render(scene, camera);
  }

  function animate() {
    if (!isActive) {
      rafId = null;
      return;
    }

    if (!reducedMotion) {
      pivotGroup.rotation.y += (targetScrollAngle - pivotGroup.rotation.y) * 0.1;
    }

    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  }

  function setActive(active) {
    isActive = active;
    if (active && rafId === null) {
      rafId = requestAnimationFrame(animate);
    } else if (!active && rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function setScrollProgress(progress) {
    if (reducedMotion) return;
    targetScrollAngle = INITIAL_YAW + progress * Math.PI * 2;
  }

  function load() {
    if (isLoaded || isLoading) return;
    isLoading = true;

    const loader = new GLTFLoader();
    const fallbackPath = modelPath.startsWith('/models/')
      ? `./public${modelPath}`
      : null;

    function loadFromPath(path, allowFallback) {
      loader.load(
        path,
        (gltf) => {
          const model = gltf.scene;

          // Enable shadows on all meshes
          model.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });

          // Auto-scale so every shoe appears at a consistent size
          const rawBox = new THREE.Box3().setFromObject(model);
          const rawSize = rawBox.getSize(new THREE.Vector3());
          const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
          const scale = TARGET_MODEL_SIZE / maxDim;
          model.scale.setScalar(scale);
          model.updateMatrixWorld(true);

          // Auto-center the model at (0, 0, 0)
          const scaledBox = new THREE.Box3().setFromObject(model);
          const center = scaledBox.getCenter(new THREE.Vector3());
          model.position.set(-center.x, -center.y, -center.z);
          model.updateMatrixWorld(true);

          // Align shadow directly beneath the centered shoe's sole
          const centeredBox = new THREE.Box3().setFromObject(model);
          const soleY = centeredBox.min.y - 0.03;
          contactShadowMesh.position.y = soleY;
          shadowReceiver.position.y = soleY + 0.002;

          pivotGroup.add(model);

          isLoaded = true;
          isLoading = false;
          loaderEl.hidden = true;
          renderOnce();
        },
        (progressEvent) => {
          if (progressEvent.lengthComputable && progressEvent.total > 0) {
            const percent = Math.round((progressEvent.loaded / progressEvent.total) * 100);
            loaderTextEl.textContent = `Loading 3D model (${percent}%)`;
          }
        },
        (error) => {
          if (allowFallback && fallbackPath && fallbackPath !== path) {
            loadFromPath(fallbackPath, false);
            return;
          }
          console.error(`Failed to load model "${path}":`, error);
          isLoading = false;
          loaderEl.hidden = true;
          errorEl.hidden = false;
        }
      );
    }

    loadFromPath(modelPath, true);
  }

  return {
    load,
    setActive,
    setScrollProgress,
  };
}
