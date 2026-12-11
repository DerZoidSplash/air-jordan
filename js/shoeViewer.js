import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';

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
  shoeId,
  sectionEl,
  stageEl,
  canvasEl,
  loaderEl,
  loaderTextEl,
  errorEl,
  hotspotLayerEl,
  hotspotCardEl,
  hotspotCardTitleEl,
  hotspotCardBodyEl,
  hotspotCardCloseEl,
  hotspots = [],
  modelPath,
  accentColor,
  isDarkUpper,
  reducedMotion,
  isDevMode = false,
  onDevPick = null,
}) {
  let isLoaded = false;
  let isLoading = false;
  let isActive = false;
  let rafId = null;
  let targetScrollAngle = INITIAL_YAW;
  let latestScrollProgress = 0;

  let loadedModel = null;
  let isHotspotOpen = false;
  let activeHotspotId = null;
  let lastTriggerEl = null;
  let cameraTween = null;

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

  // Hotspot markers and 3D anchors
  const hotspotEntries = hotspots.map((hotspot) => {
    const buttonEl = document.createElement('button');
    buttonEl.type = 'button';
    buttonEl.className = 'hotspot-marker';
    buttonEl.setAttribute('aria-label', hotspot.title);
    buttonEl.setAttribute('aria-expanded', 'false');
    buttonEl.setAttribute('aria-controls', `${shoeId}-hotspot-card`);

    const dotEl = document.createElement('span');
    dotEl.className = 'hotspot-dot';
    dotEl.setAttribute('aria-hidden', 'true');

    const tooltipEl = document.createElement('span');
    tooltipEl.className = 'hotspot-tooltip';
    tooltipEl.setAttribute('aria-hidden', 'true');
    tooltipEl.textContent = hotspot.title;

    buttonEl.appendChild(dotEl);
    buttonEl.appendChild(tooltipEl);

    buttonEl.addEventListener('click', (event) => {
      event.stopPropagation();
      openHotspot(hotspot.id, buttonEl);
    });

    hotspotLayerEl.appendChild(buttonEl);

    return {
      data: hotspot,
      anchor: null,
      buttonEl,
    };
  });

  // Camera state helpers
  const viewDirection = new THREE.Vector3();

  function getDefaultCameraDistance() {
    return camera.aspect < 1.1 ? 4.3 / Math.max(camera.aspect, 0.65) : 4.3;
  }

  function getDefaultCameraState() {
    const dir = new THREE.Vector3(0, 0.55, 4.3).normalize();
    return {
      position: dir.multiplyScalar(getDefaultCameraDistance()),
      target: new THREE.Vector3(0, 0, 0),
    };
  }

  function resize() {
    const width = stageEl.clientWidth;
    const height = stageEl.clientHeight;
    if (width === 0 || height === 0) return;

    camera.aspect = width / height;

    if (!isHotspotOpen) {
      const desiredDistance = getDefaultCameraDistance();
      viewDirection.subVectors(camera.position, controls.target);
      if (viewDirection.lengthSq() > 0) {
        viewDirection.normalize().multiplyScalar(desiredDistance);
        camera.position.copy(controls.target).add(viewDirection);
      }
    }

    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderOnce();
  }

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(stageEl);
  resize();

  // Project 3D hotspot anchors into stage coordinates and fade when facing away
  const tmpWorldPos = new THREE.Vector3();
  const tmpProjected = new THREE.Vector3();
  const tmpOutward = new THREE.Vector3();
  const tmpToCamera = new THREE.Vector3();

  function updateHotspots() {
    if (!isLoaded || hotspotEntries.length === 0) return;

    const width = stageEl.clientWidth;
    const height = stageEl.clientHeight;
    if (width === 0 || height === 0) return;

    pivotGroup.updateMatrixWorld(true);

    hotspotEntries.forEach((entry) => {
      if (!entry.anchor) return;

      entry.anchor.getWorldPosition(tmpWorldPos);
      tmpProjected.copy(tmpWorldPos).project(camera);

      const x = (tmpProjected.x * 0.5 + 0.5) * width;
      const y = (-tmpProjected.y * 0.5 + 0.5) * height;
      entry.buttonEl.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;

      // Vector from shoe center (0,0,0) outward vs vector toward camera
      tmpOutward.copy(tmpWorldPos);
      const outwardLen = tmpOutward.length();
      let isFacingCamera = true;
      if (outwardLen > 0.001) {
        tmpOutward.divideScalar(outwardLen);
        tmpToCamera.subVectors(camera.position, tmpWorldPos).normalize();
        isFacingCamera = tmpOutward.dot(tmpToCamera) > -0.05;
      }

      const isBehindCamera = tmpProjected.z > 1;
      const isCurrent = activeHotspotId === entry.data.id;
      const occluded = !isCurrent && (isBehindCamera || !isFacingCamera);
      entry.buttonEl.classList.toggle('is-occluded', occluded);
    });
  }

  function animateCameraTo(destPos, destTarget, onComplete) {
    if (cameraTween) {
      cameraTween.kill();
      cameraTween = null;
    }

    if (reducedMotion) {
      camera.position.copy(destPos);
      controls.target.copy(destTarget);
      controls.enabled = true;
      controls.update();
      renderOnce();
      if (onComplete) onComplete();
      return;
    }

    const state = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: controls.target.x,
      ty: controls.target.y,
      tz: controls.target.z,
    };

    controls.enabled = false;
    cameraTween = gsap.to(state, {
      px: destPos.x,
      py: destPos.y,
      pz: destPos.z,
      tx: destTarget.x,
      ty: destTarget.y,
      tz: destTarget.z,
      duration: 1.0,
      ease: 'power3.inOut',
      onUpdate: () => {
        camera.position.set(state.px, state.py, state.pz);
        controls.target.set(state.tx, state.ty, state.tz);
        camera.lookAt(controls.target);
        renderer.render(scene, camera);
        updateHotspots();
      },
      onComplete: () => {
        cameraTween = null;
        controls.target.copy(destTarget);
        controls.enabled = true;
        controls.update();
        renderOnce();
        if (onComplete) onComplete();
      },
    });
  }

  function openHotspot(hotspotId, triggerEl = null) {
    const entry = hotspotEntries.find((item) => item.data.id === hotspotId);
    if (!entry) return;

    activeHotspotId = hotspotId;
    lastTriggerEl = triggerEl || entry.buttonEl;
    isHotspotOpen = true;

    hotspotEntries.forEach((item) => {
      const active = item.data.id === hotspotId;
      item.buttonEl.classList.toggle('is-active', active);
      item.buttonEl.setAttribute('aria-expanded', active ? 'true' : 'false');
    });

    hotspotCardTitleEl.textContent = entry.data.title;
    hotspotCardBodyEl.textContent = entry.data.description;
    hotspotCardEl.setAttribute('aria-label', entry.data.title);
    hotspotCardEl.hidden = false;
    stageEl.classList.add('has-active-hotspot');

    // Allow wider polar angles so underside / tongue close-ups are not clamped
    controls.minPolarAngle = Math.PI * 0.1;
    controls.maxPolarAngle = Math.PI * 0.82;

    pivotGroup.updateMatrixWorld(true);
    const destPos = pivotGroup.localToWorld(
      new THREE.Vector3(
        entry.data.cameraPosition.x,
        entry.data.cameraPosition.y,
        entry.data.cameraPosition.z
      )
    );
    const destTarget = pivotGroup.localToWorld(
      new THREE.Vector3(
        entry.data.cameraTarget.x,
        entry.data.cameraTarget.y,
        entry.data.cameraTarget.z
      )
    );

    animateCameraTo(destPos, destTarget);
  }

  function closeHotspot(immediate = false, restoreFocus = false) {
    if (!isHotspotOpen && activeHotspotId === null && hotspotCardEl.hidden) {
      return;
    }

    const prevTrigger = lastTriggerEl;
    activeHotspotId = null;
    isHotspotOpen = false;
    lastTriggerEl = null;

    hotspotEntries.forEach((item) => {
      item.buttonEl.classList.remove('is-active');
      item.buttonEl.setAttribute('aria-expanded', 'false');
    });

    hotspotCardEl.hidden = true;
    stageEl.classList.remove('has-active-hotspot');

    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.62;

    if (!reducedMotion) {
      targetScrollAngle = INITIAL_YAW + latestScrollProgress * Math.PI * 2;
    }

    const defaultState = getDefaultCameraState();
    if (immediate || reducedMotion) {
      if (cameraTween) {
        cameraTween.kill();
        cameraTween = null;
      }
      camera.position.copy(defaultState.position);
      controls.target.copy(defaultState.target);
      controls.enabled = true;
      controls.update();
      renderOnce();
    } else {
      animateCameraTo(defaultState.position, defaultState.target);
    }

    if (restoreFocus && prevTrigger) {
      prevTrigger.focus({ preventScroll: true });
    }
  }

  // Close interactions: close button, Escape key, and clicking empty space
  hotspotCardCloseEl.addEventListener('click', (event) => {
    event.stopPropagation();
    closeHotspot(false, true);
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activeHotspotId !== null) {
      closeHotspot(false, true);
    }
  });

  // Dev Mode (?dev=1) raycaster coordinate picker
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let devMarkerMesh = null;

  function round3(value) {
    return Number(value.toFixed(3));
  }

  function toVecObj(vec) {
    return { x: round3(vec.x), y: round3(vec.y), z: round3(vec.z) };
  }

  function pickDevCoordinates(clientX, clientY) {
    if (!loadedModel) return false;

    const rect = canvasEl.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(loadedModel, true);
    if (hits.length === 0) return false;

    const hitWorldPoint = hits[0].point.clone();
    const localPoint = loadedModel.worldToLocal(hitWorldPoint);
    const camPosLocal = pivotGroup.worldToLocal(camera.position.clone());
    const camTargetLocal = pivotGroup.worldToLocal(controls.target.clone());

    if (!devMarkerMesh) {
      devMarkerMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0x5ce1e6 })
      );
      loadedModel.add(devMarkerMesh);
    }
    devMarkerMesh.position.copy(localPoint);
    renderOnce();

    const payload = {
      shoeId,
      position: toVecObj(localPoint),
      cameraPosition: toVecObj(camPosLocal),
      cameraTarget: toVecObj(camTargetLocal),
      worldCameraPosition: toVecObj(camera.position),
      worldCameraTarget: toVecObj(controls.target),
    };

    console.log(`[Dev Picker] ${shoeId}`, payload);
    if (onDevPick) onDevPick(payload);
    return true;
  }

  let pointerDownPos = null;

  sectionEl.addEventListener('pointerdown', (event) => {
    pointerDownPos = { x: event.clientX, y: event.clientY };
  });

  sectionEl.addEventListener('pointerup', (event) => {
    if (!pointerDownPos) return;
    const dx = event.clientX - pointerDownPos.x;
    const dy = event.clientY - pointerDownPos.y;
    pointerDownPos = null;

    // Ignore drags (e.g. rotating the shoe with OrbitControls)
    if (Math.hypot(dx, dy) >= 6) return;

    if (
      event.target.closest('.hotspot-card') ||
      event.target.closest('.hotspot-marker') ||
      event.target.closest('.dev-picker')
    ) {
      return;
    }

    if (isDevMode && event.target === canvasEl && loadedModel) {
      const picked = pickDevCoordinates(event.clientX, event.clientY);
      if (picked) return;
    }

    if (activeHotspotId !== null) {
      closeHotspot(false, false);
    }
  });

  function renderOnce() {
    renderer.render(scene, camera);
    updateHotspots();
  }

  function animate() {
    if (!isActive) {
      rafId = null;
      return;
    }

    if (!reducedMotion && !isHotspotOpen) {
      pivotGroup.rotation.y += (targetScrollAngle - pivotGroup.rotation.y) * 0.1;
    }

    if (controls.enabled) {
      controls.update();
    }
    renderer.render(scene, camera);
    updateHotspots();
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
    latestScrollProgress = progress;
    if (reducedMotion || isHotspotOpen) return;
    targetScrollAngle = INITIAL_YAW + progress * Math.PI * 2;
  }

  function zoomBy(factor) {
    viewDirection.subVectors(camera.position, controls.target);
    const nextLen = THREE.MathUtils.clamp(viewDirection.length() * factor, 1.0, 6.5);
    if (viewDirection.lengthSq() > 0) {
      viewDirection.normalize().multiplyScalar(nextLen);
      camera.position.copy(controls.target).add(viewDirection);
      controls.update();
      renderOnce();
    }
  }

  function resetView() {
    const defaultState = getDefaultCameraState();
    camera.position.copy(defaultState.position);
    controls.target.copy(defaultState.target);
    controls.update();
    renderOnce();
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
          loadedModel = model;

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

          // Attach hotspot anchors in the model's local space
          hotspotEntries.forEach((entry) => {
            const anchor = new THREE.Object3D();
            anchor.position.set(
              entry.data.position.x,
              entry.data.position.y,
              entry.data.position.z
            );
            model.add(anchor);
            entry.anchor = anchor;
          });

          isLoaded = true;
          isLoading = false;
          loaderEl.hidden = true;
          hotspotLayerEl.hidden = false;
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
    closeHotspot,
    zoomBy,
    resetView,
  };
}
