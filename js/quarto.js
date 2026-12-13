const WHATSAPP_NUMBER = '';

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('scene-canvas');
  const loadingScreen = document.getElementById('loading-screen');
  const progressFill = document.getElementById('progress-fill');
  const loadingPercent = document.getElementById('loading-percent');
  const doorPrompt = document.getElementById('door-prompt');
  const hud = document.getElementById('hud');
  const discoveryCounter = document.getElementById('discovery-counter');
  const btnBack = document.getElementById('btn-back');
  const btnMute = document.getElementById('btn-mute');
  const exploreHint = document.getElementById('explore-hint');
  const objectCard = document.getElementById('object-card');
  const objectCardText = document.getElementById('object-card-text');
  const finalModal = document.getElementById('final-modal');
  const finalCardText = document.getElementById('final-card-text');
  const btnWhatsapp = document.getElementById('btn-whatsapp');
  const btnContinue = document.getElementById('btn-continue');
  const copyFeedback = document.getElementById('copy-feedback');
  const webglFallback = document.getElementById('webgl-fallback');

  const FINAL_MESSAGE = 'Fiz esse cantinho pensando em vc, Selene.\nNão é só um quarto. É um lugar onde eu queria te ver rindo, ouvindo música e ficando pertinho de mim.\nBoa noite, luz da minha noite 🌙❤️';
  const SHARE_MESSAGE = 'Mo, entrei no Quarto da Selene 🌙❤️';

  finalCardText.textContent = FINAL_MESSAGE;

  const OBJECT_TEXTS = {
    caixa_som: 'Quando a sua chegar, a primeira música é por minha conta tá',
    pc_gamer: 'Teu cantinho pronto pra gente madrugar jogando e rindo junto, mo',
    manetes: 'A branca já é sua mo, pra vc jogar comigo',
    cama: 'Só falta vc nela mesmo amor',
    esmaltes: 'Quero ver vc testando todos mo',
    janela_lua: 'Minha Selene, luz da minha noite',
    moto: 'Um dia eu te busco e te trago de volta pra porta de casa tá',
    roupinhas: 'Ele também faz parte do seu brilho mo',
    abajur: ''
  };

  function setProgress(pct) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    progressFill.style.width = clamped + '%';
    loadingPercent.textContent = clamped + '%';
  }

  if (typeof THREE === 'undefined' || typeof gsap === 'undefined') {
    webglFallback.classList.add('visible');
    loadingScreen.classList.add('hidden');
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    webglFallback.classList.add('visible');
    loadingScreen.classList.add('hidden');
    return;
  }

  function updatePixelRatio() {
    const isSmall = window.innerWidth < 768;
    const cap = isSmall ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
  }

  updatePixelRatio();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  setProgress(15);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060a14);
  scene.fog = new THREE.FogExp2(0x070c18, 0.032);

  const camera = new THREE.PerspectiveCamera(
    window.innerWidth < 768 ? 64 : 55,
    window.innerWidth / window.innerHeight,
    0.08,
    80
  );

  // Start outside the South door (z = +3.0) looking toward the door
  const camState = {
    yaw: 0,
    pitch: -0.02,
    posX: 0,
    posY: 1.55,
    posZ: 4.75
  };

  function applyCameraTransform() {
    camera.position.set(camState.posX, camState.posY, camState.posZ);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = camState.yaw;
    camera.rotation.x = camState.pitch;
  }
  applyCameraTransform();

  const audio = typeof window.AudioEngine === 'function' ? new window.AudioEngine() : null;
  let isMuted = false;

  // Procedural CanvasTexture helpers (used directly & as fallback)
  function makeWoodTexture(baseHex, grainHex, planks) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    const plankH = 512 / planks;
    for (let i = 0; i < planks; i++) {
      const y = i * plankH;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, 512, plankH);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y, 512, 2);
      ctx.strokeStyle = grainHex;
      ctx.globalAlpha = 0.25;
      for (let g = 0; g < 14; g++) {
        ctx.beginPath();
        const gy = y + Math.random() * plankH;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(170, gy + (Math.random() - 0.5) * 8, 340, gy + (Math.random() - 0.5) * 8, 512, gy);
        ctx.lineWidth = 1 + Math.random() * 1.5;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeRugTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1b2238';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(255, 214, 146, 0.22)';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, 464, 464);
    ctx.strokeStyle = 'rgba(154, 178, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, 428, 428);

    ctx.beginPath();
    ctx.arc(256, 256, 110, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 214, 146, 0.28)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(256, 256, 62, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(180, 198, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makePlaqueTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d1e15';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#ffd694';
    ctx.lineWidth = 8;
    ctx.strokeRect(16, 16, 480, 224);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Selene 🌙', 256, 132);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeMonitorTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 320);
    grad.addColorStop(0, '#091128');
    grad.addColorStop(1, '#1a1033');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 320);

    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.random() * 0.7) + ')';
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 240, 0.7 + Math.random() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffe59f';
    ctx.beginPath();
    ctx.arc(330, 110, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f132c';
    ctx.beginPath();
    ctx.arc(348, 98, 36, 0, Math.PI * 2);
    ctx.fill();

    const hGrad = ctx.createRadialGradient(256, 280, 10, 256, 280, 260);
    hGrad.addColorStop(0, 'rgba(130, 95, 255, 0.35)');
    hGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, 512, 320);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeWallArtTexture(variant) {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 512;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    if (variant === 0) {
      grad.addColorStop(0, '#0f1733');
      grad.addColorStop(1, '#261a3b');
    } else {
      grad.addColorStop(0, '#131d38');
      grad.addColorStop(1, '#1a2d47');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 384, 512);

    if (variant === 0) {
      ctx.fillStyle = '#ffd996';
      ctx.beginPath();
      ctx.arc(192, 185, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#181837';
      ctx.beginPath();
      ctx.arc(218, 170, 58, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(Math.random() * 384, Math.random() * 512, 2, 2);
      }
    } else {
      ctx.strokeStyle = 'rgba(255, 210, 138, 0.7)';
      ctx.lineWidth = 4;
      for (let r = 40; r <= 140; r += 28) {
        ctx.beginPath();
        ctx.arc(192, 240, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 138, 178, 0.45)';
      ctx.beginPath();
      ctx.arc(192, 330, 55, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  setProgress(30);

  // Room dimensions: ~7m W x 3.2m H x 6m D
  const ROOM_W = 7.0;
  const ROOM_H = 3.2;
  const ROOM_D = 6.0;
  const halfW = ROOM_W / 2;
  const halfD = ROOM_D / 2;

  const floorTex = makeWoodTexture('#6b472d', '#472c19', 10);
  floorTex.repeat.set(3, 3);
  const darkWoodTex = makeWoodTexture('#4e321e', '#331f11', 6);
  const lightWoodTex = makeWoodTexture('#7c5335', '#54351f', 6);
  const rugTex = makeRugTexture();

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x0f1a33,
    roughness: 0.85,
    metalness: 0.05
  });

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x0c1428,
    roughness: 0.9,
    metalness: 0.02
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1c2845,
    roughness: 0.65,
    metalness: 0.08
  });

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.62,
    metalness: 0.05
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: darkWoodTex,
    roughness: 0.58,
    metalness: 0.06
  });

  const lightWoodMat = new THREE.MeshStandardMaterial({
    map: lightWoodTex,
    roughness: 0.55,
    metalness: 0.06
  });

  const blanketMat = new THREE.MeshStandardMaterial({
    color: 0x2b3e6e,
    roughness: 0.85
  });

  const rugMat = new THREE.MeshStandardMaterial({
    map: rugTex,
    roughness: 0.92
  });

  // Floor & Ceiling
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const outsideFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3.5), floorMat);
  outsideFloor.rotation.x = -Math.PI / 2;
  outsideFloor.position.set(0, -0.002, halfD + 1.75);
  outsideFloor.receiveShadow = true;
  scene.add(outsideFloor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = ROOM_H;
  scene.add(ceiling);

  // Left & Right Walls
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, ROOM_H), wallMat);
  leftWall.position.set(-halfW, ROOM_H / 2, 0);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, ROOM_H), wallMat);
  rightWall.position.set(halfW, ROOM_H / 2, 0);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  // North Wall (z = -3.0) with window cutout
  const northLeft = new THREE.Mesh(new THREE.PlaneGeometry(2.05, ROOM_H), wallMat);
  northLeft.position.set(-2.475, ROOM_H / 2, -halfD);
  northLeft.receiveShadow = true;
  scene.add(northLeft);

  const northRight = new THREE.Mesh(new THREE.PlaneGeometry(2.05, ROOM_H), wallMat);
  northRight.position.set(2.475, ROOM_H / 2, -halfD);
  northRight.receiveShadow = true;
  scene.add(northRight);

  const northBottom = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.9), wallMat);
  northBottom.position.set(0, 0.45, -halfD);
  northBottom.receiveShadow = true;
  scene.add(northBottom);

  const northTop = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.45), wallMat);
  northTop.position.set(0, 2.975, -halfD);
  northTop.receiveShadow = true;
  scene.add(northTop);

  // South Wall (z = +3.0) with door opening
  const southMat = new THREE.MeshStandardMaterial({
    color: 0x0f1a33,
    roughness: 0.85,
    metalness: 0.05,
    side: THREE.DoubleSide
  });

  const southLeft = new THREE.Mesh(new THREE.PlaneGeometry(2.95, ROOM_H), southMat);
  southLeft.position.set(-2.025, ROOM_H / 2, halfD);
  southLeft.receiveShadow = true;
  scene.add(southLeft);

  const southRight = new THREE.Mesh(new THREE.PlaneGeometry(2.95, ROOM_H), southMat);
  southRight.position.set(2.025, ROOM_H / 2, halfD);
  southRight.receiveShadow = true;
  scene.add(southRight);

  const southTop = new THREE.Mesh(new THREE.PlaneGeometry(1.1, ROOM_H - 2.25), southMat);
  southTop.position.set(0, 2.25 + (ROOM_H - 2.25) / 2, halfD);
  southTop.receiveShadow = true;
  scene.add(southTop);

  function addTrim(w, h, d, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trimMat);
    m.position.set(x, y, z);
    scene.add(m);
  }
  addTrim(0.06, 0.14, ROOM_D, -halfW + 0.03, 0.07, 0);
  addTrim(0.06, 0.14, ROOM_D, halfW - 0.03, 0.07, 0);
  addTrim(ROOM_W, 0.14, 0.06, 0, 0.07, -halfD + 0.03);
  addTrim(2.95, 0.14, 0.06, -2.025, 0.07, halfD - 0.03);
  addTrim(2.95, 0.14, 0.06, 2.025, 0.07, halfD - 0.03);

  addTrim(0.1, 0.1, ROOM_D, -halfW + 0.05, ROOM_H - 0.05, 0);
  addTrim(0.1, 0.1, ROOM_D, halfW - 0.05, ROOM_H - 0.05, 0);
  addTrim(ROOM_W, 0.1, 0.1, 0, ROOM_H - 0.05, -halfD + 0.05);
  addTrim(ROOM_W, 0.1, 0.1, 0, ROOM_H - 0.05, halfD - 0.05);

  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0x5577ff,
    emissive: 0x5577ff,
    emissiveIntensity: 1.8,
    roughness: 0.2
  });
  const ledN = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W - 0.25, 0.025, 0.03), ledStripMat);
  ledN.position.set(0, ROOM_H - 0.11, -halfD + 0.07);
  scene.add(ledN);

  const ledL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, ROOM_D - 0.25), ledStripMat);
  ledL.position.set(-halfW + 0.07, ROOM_H - 0.11, 0);
  scene.add(ledL);

  const ledR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, ROOM_D - 0.25), ledStripMat);
  ledR.position.set(halfW - 0.07, ROOM_H - 0.11, 0);
  scene.add(ledR);

  setProgress(45);

  // Interactive registry
  const interactiveMeshes = [];
  const objectTargets = {};

  function registerInteractive(mesh, id, focusTarget, lookOffset) {
    mesh.userData.interactiveId = id;
    interactiveMeshes.push(mesh);
    if (focusTarget && !objectTargets[id]) {
      objectTargets[id] = {
        target: focusTarget,
        lookOffset: lookOffset || new THREE.Vector3(0, 0, 0)
      };
    }
  }

  // === SOUTH DOOR (z = +3.0) ===
  const doorFrameGroup = new THREE.Group();
  scene.add(doorFrameGroup);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.28, 0.14), darkWoodMat);
  frameL.position.set(-0.57, 1.14, halfD);
  doorFrameGroup.add(frameL);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.28, 0.14), darkWoodMat);
  frameR.position.set(0.57, 1.14, halfD);
  doorFrameGroup.add(frameR);
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.14), darkWoodMat);
  frameTop.position.set(0, 2.27, halfD);
  doorFrameGroup.add(frameTop);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.53, 0, halfD);
  scene.add(doorPivot);

  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.23, 0.06), lightWoodMat);
  doorLeaf.position.set(0.53, 1.115, 0);
  doorLeaf.castShadow = true;
  doorLeaf.receiveShadow = true;
  doorPivot.add(doorLeaf);

  const plaquePivot = new THREE.Group();
  plaquePivot.position.set(0.53, 1.68, 0.04);
  doorPivot.add(plaquePivot);

  const plaqueCord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.08, 6),
    new THREE.MeshStandardMaterial({ color: 0xd9b382, roughness: 0.6 })
  );
  plaqueCord.position.set(0, -0.04, 0);
  plaquePivot.add(plaqueCord);

  const plaqueMat = new THREE.MeshStandardMaterial({
    map: makePlaqueTexture(),
    roughness: 0.45,
    metalness: 0.1
  });
  const plaqueMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.21, 0.018), plaqueMat);
  plaqueMesh.position.set(0, -0.17, 0);
  plaquePivot.add(plaqueMesh);

  const handlePivot = new THREE.Group();
  handlePivot.position.set(0.93, 1.04, 0.045);
  doorPivot.add(handlePivot);

  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xffd584,
    emissive: 0xffb347,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.85
  });
  const handleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 16), handleMat);
  handleBase.rotation.x = Math.PI / 2;
  handlePivot.add(handleBase);

  const handleLever = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.024), handleMat);
  handleLever.position.set(-0.055, 0, 0.035);
  handlePivot.add(handleLever);

  const handleHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.48, 0.35),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  handleHitbox.position.set(-0.04, 0, 0.05);
  handleHitbox.userData.interactiveId = 'door_handle';
  handlePivot.add(handleHitbox);
  interactiveMeshes.push(handleHitbox);

  const doorCrackMat = new THREE.MeshBasicMaterial({
    color: 0xffb86c,
    transparent: true,
    opacity: 0.85
  });
  const doorCrackBottom = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.018), doorCrackMat);
  doorCrackBottom.position.set(0, 0.012, halfD + 0.04);
  scene.add(doorCrackBottom);

  const doorLeakLight = new THREE.PointLight(0xffad5c, 1.4, 3.2, 2);
  doorLeakLight.position.set(0, 0.25, halfD + 0.35);
  scene.add(doorLeakLight);

  const outsideFillLight = new THREE.PointLight(0x526cb5, 0.85, 5.0, 2);
  outsideFillLight.position.set(0, 2.2, halfD + 1.5);
  scene.add(outsideFillLight);

  // === NORTH WALL: WINDOW, CURTAINS, MOON, STARS ===
  const winFrameT = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.08, 0.14), darkWoodMat);
  winFrameT.position.set(0, 2.75, -halfD);
  scene.add(winFrameT);
  const winFrameB = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.09, 0.18), darkWoodMat);
  winFrameB.position.set(0, 0.9, -halfD);
  scene.add(winFrameB);
  const winFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.88, 0.14), darkWoodMat);
  winFrameL.position.set(-1.47, 1.825, -halfD);
  scene.add(winFrameL);
  const winFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.88, 0.14), darkWoodMat);
  winFrameR.position.set(1.47, 1.825, -halfD);
  scene.add(winFrameR);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9ec5ff,
    transparent: true,
    opacity: 0.12,
    roughness: 0.08,
    metalness: 0.1,
    transmission: 0.6
  });
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.86, 1.78), glassMat);
  winGlass.position.set(0, 1.825, -halfD);
  scene.add(winGlass);

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 3.5, 12),
    new THREE.MeshStandardMaterial({ color: 0xc2a376, metalness: 0.7, roughness: 0.3 })
  );
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 2.84, -halfD + 0.12);
  scene.add(rod);

  const curtainMat = new THREE.MeshStandardMaterial({
    color: 0x253257,
    roughness: 0.85,
    side: THREE.DoubleSide
  });
  const curtainL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.25, 12, 1, true, 0, Math.PI), curtainMat);
  curtainL.position.set(-1.42, 1.7, -halfD + 0.15);
  scene.add(curtainL);

  const curtainR = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.25, 12, 1, true, 0, Math.PI), curtainMat);
  curtainR.position.set(1.42, 1.7, -halfD + 0.15);
  scene.add(curtainR);

  const moonMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffdf99,
    emissiveIntensity: 1.45,
    roughness: 0.7
  });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(1.55, 32, 32), moonMat);
  moonMesh.position.set(0.35, 3.1, -13.5);
  scene.add(moonMesh);

  const moonHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffe4a8,
    transparent: true,
    opacity: 0.16,
    side: THREE.BackSide
  });
  const moonHalo = new THREE.Mesh(new THREE.SphereGeometry(2.15, 24, 24), moonHaloMat);
  moonHalo.position.copy(moonMesh.position);
  scene.add(moonHalo);

  const moonLight = new THREE.DirectionalLight(0xc2d8ff, 0.75);
  moonLight.position.set(0.35, 3.2, -9.0);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.width = 1024;
  moonLight.shadow.mapSize.height = 1024;
  moonLight.shadow.camera.near = 1;
  moonLight.shadow.camera.far = 20;
  moonLight.shadow.camera.left = -4;
  moonLight.shadow.camera.right = 4;
  moonLight.shadow.camera.top = 4;
  moonLight.shadow.camera.bottom = -4;
  scene.add(moonLight);

  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 26;
    starPos[i * 3 + 1] = 0.5 + Math.random() * 11;
    starPos[i * 3 + 2] = -6 - Math.random() * 18;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.09,
    transparent: true,
    opacity: 0.85
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  const windowHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 1.9, 0.5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  windowHitbox.position.set(0, 1.85, -halfD + 0.1);
  scene.add(windowHitbox);
  registerInteractive(windowHitbox, 'janela_lua', new THREE.Vector3(0.1, 2.0, -halfD));

  // === LEFT WALL: DOUBLE BED, NIGHTSTAND + ABAJUR, FOLDED CLOTHES ===
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-2.25, 0, -0.35);
  scene.add(bedGroup);

  const bedBase = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.32, 1.68), darkWoodMat);
  bedBase.position.set(0, 0.18, 0);
  bedBase.castShadow = true;
  bedBase.receiveShadow = true;
  bedGroup.add(bedBase);

  const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 1.76), darkWoodMat);
  headboard.position.set(-1.05, 0.58, 0);
  headboard.castShadow = true;
  bedGroup.add(headboard);

  const headboardLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1.65), ledStripMat);
  headboardLed.position.set(-1.01, 1.12, 0);
  bedGroup.add(headboardLed);

  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.98, 0.24, 1.56),
    new THREE.MeshStandardMaterial({ color: 0xe6e8f2, roughness: 0.88 })
  );
  mattress.position.set(0.04, 0.45, 0);
  mattress.receiveShadow = true;
  bedGroup.add(mattress);

  const blanketMesh = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 1.6), blanketMat);
  blanketMesh.position.set(0.36, 0.54, 0);
  blanketMesh.castShadow = true;
  blanketMesh.receiveShadow = true;
  bedGroup.add(blanketMesh);

  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf4f0ff, roughness: 0.82 });
  const pillow1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.56), pillowMat);
  pillow1.position.set(-0.72, 0.62, -0.36);
  pillow1.rotation.z = -0.14;
  bedGroup.add(pillow1);

  const pillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.56), pillowMat);
  pillow2.position.set(-0.72, 0.62, 0.36);
  pillow2.rotation.z = -0.14;
  bedGroup.add(pillow2);

  registerInteractive(bedBase, 'cama', new THREE.Vector3(-2.1, 0.7, -0.35));
  registerInteractive(blanketMesh, 'cama');
  registerInteractive(mattress, 'cama');

  const nightstand = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.52), lightWoodMat);
  nightstand.position.set(-3.12, 0.28, 0.85);
  nightstand.castShadow = true;
  nightstand.receiveShadow = true;
  scene.add(nightstand);

  const abajurGroup = new THREE.Group();
  abajurGroup.position.set(-3.12, 0.56, 0.85);
  scene.add(abajurGroup);

  const abajurStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.06, 0.24, 14),
    new THREE.MeshStandardMaterial({ color: 0xc9a36a, metalness: 0.75, roughness: 0.3 })
  );
  abajurStem.position.y = 0.12;
  abajurGroup.add(abajurStem);

  const abajurShadeMat = new THREE.MeshStandardMaterial({
    color: 0xfff0d4,
    emissive: 0xffb35c,
    emissiveIntensity: 0.9,
    roughness: 0.55,
    side: THREE.DoubleSide
  });
  const abajurShade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.22, 20, 1, true), abajurShadeMat);
  abajurShade.position.y = 0.31;
  abajurGroup.add(abajurShade);

  const abajurLight = new THREE.PointLight(0xffb86b, 1.55, 6.5, 1.8);
  abajurLight.position.set(-3.0, 0.92, 0.85);
  abajurLight.castShadow = true;
  scene.add(abajurLight);

  const abajurHitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.6, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  abajurHitbox.position.y = 0.26;
  abajurGroup.add(abajurHitbox);
  registerInteractive(abajurHitbox, 'abajur', new THREE.Vector3(-3.12, 0.88, 0.85));

  const clothesGroup = new THREE.Group();
  clothesGroup.position.set(-2.95, 0, 1.95);
  scene.add(clothesGroup);

  const clothesBench = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 0.62), lightWoodMat);
  clothesBench.position.y = 0.21;
  clothesBench.castShadow = true;
  clothesBench.receiveShadow = true;
  clothesGroup.add(clothesBench);

  const clothColors = [0xd88ca8, 0x7b92c9, 0xf2e4d8, 0x9c7bb5];
  clothColors.forEach((col, idx) => {
    const folded = new THREE.Mesh(
      new THREE.BoxGeometry(0.36 - idx * 0.015, 0.07, 0.28 - idx * 0.01),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.88 })
    );
    folded.position.set(-0.14, 0.455 + idx * 0.07, 0);
    folded.rotation.y = (idx - 1.5) * 0.06;
    folded.castShadow = true;
    clothesGroup.add(folded);
  });

  const clothesHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.85, 0.72),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  clothesHitbox.position.y = 0.45;
  clothesGroup.add(clothesHitbox);
  registerInteractive(clothesHitbox, 'roupinhas', new THREE.Vector3(-2.95, 0.58, 1.95));

  setProgress(65);

  // === RIGHT WALL: GAMER DESK, PC TOWER, CONTROLLERS, SPEAKER, NAIL POLISH, MOTO ===
  const deskGroup = new THREE.Group();
  deskGroup.position.set(2.95, 0, -0.35);
  scene.add(deskGroup);

  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.05, 1.85), darkWoodMat);
  deskTop.position.set(0, 0.74, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);

  const legGeo = new THREE.BoxGeometry(0.05, 0.72, 0.05);
  [[-0.35, -0.85], [0.35, -0.85], [-0.35, 0.85], [0.35, 0.85]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, trimMat);
    leg.position.set(lx, 0.36, lz);
    deskGroup.add(leg);
  });

  const chairGroup = new THREE.Group();
  chairGroup.position.set(2.22, 0, -0.35);
  chairGroup.rotation.y = -0.35;
  scene.add(chairGroup);

  const chairMat = new THREE.MeshStandardMaterial({ color: 0x1a1e2e, roughness: 0.75 });
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.46), chairMat);
  chairSeat.position.y = 0.44;
  chairGroup.add(chairSeat);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.44), chairMat);
  chairBack.position.set(-0.2, 0.76, 0);
  chairGroup.add(chairBack);
  const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 10), trimMat);
  chairStem.position.y = 0.22;
  chairGroup.add(chairStem);

  const monStand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.14), trimMat);
  monStand.position.set(0.18, 0.85, -0.05);
  deskGroup.add(monStand);

  const monBody = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.74), new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 0.4 }));
  monBody.position.set(0.15, 1.06, -0.05);
  deskGroup.add(monBody);

  const monScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.37),
    new THREE.MeshStandardMaterial({
      map: makeMonitorTexture(),
      emissive: 0x3b4d8a,
      emissiveIntensity: 0.55,
      roughness: 0.2
    })
  );
  monScreen.rotation.y = -Math.PI / 2;
  monScreen.position.set(0.128, 1.06, -0.05);
  deskGroup.add(monScreen);

  const kbMat = new THREE.MeshStandardMaterial({
    color: 0x151822,
    emissive: 0x3a6cff,
    emissiveIntensity: 0.55,
    roughness: 0.4
  });
  const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.42), kbMat);
  keyboard.position.set(-0.14, 0.775, -0.05);
  deskGroup.add(keyboard);

  const kbGlowRed = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.005, 0.19),
    new THREE.MeshBasicMaterial({ color: 0xff3b5c })
  );
  kbGlowRed.position.set(-0.14, 0.786, -0.15);
  deskGroup.add(kbGlowRed);

  const kbGlowBlue = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.005, 0.19),
    new THREE.MeshBasicMaterial({ color: 0x3b88ff })
  );
  kbGlowBlue.position.set(-0.14, 0.786, 0.06);
  deskGroup.add(kbGlowBlue);

  const mouse = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.026, 0.055),
    new THREE.MeshStandardMaterial({ color: 0x181b26, emissive: 0x5d84ff, emissiveIntensity: 0.4 })
  );
  mouse.position.set(-0.14, 0.78, 0.26);
  deskGroup.add(mouse);

  // PC Tower (pc_gamer)
  const pcGroup = new THREE.Group();
  pcGroup.position.set(0.05, 0.99, -0.68);
  deskGroup.add(pcGroup);

  const pcCase = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.46, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x111521, roughness: 0.35, metalness: 0.5 })
  );
  pcCase.castShadow = true;
  pcGroup.add(pcCase);

  const pcGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.4),
    new THREE.MeshPhysicalMaterial({ color: 0x7799ff, transparent: true, opacity: 0.32, roughness: 0.1 })
  );
  pcGlass.position.set(0, 0, 0.112);
  pcGroup.add(pcGlass);

  const pcInnerStripMat = new THREE.MeshStandardMaterial({
    color: 0xff3b7a,
    emissive: 0xff3b7a,
    emissiveIntensity: 1.4,
    roughness: 0.2
  });
  const pcInnerStripTop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.02), pcInnerStripMat);
  pcInnerStripTop.position.set(0, 0.2, 0.06);
  pcGroup.add(pcInnerStripTop);

  const pcInnerStripBottom = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.02), pcInnerStripMat);
  pcInnerStripBottom.position.set(0, -0.2, 0.06);
  pcGroup.add(pcInnerStripBottom);

  const pcInnerStrips = [pcInnerStripTop, pcInnerStripBottom];

  const pcRgbLight = new THREE.PointLight(0xff3b7a, 0.35, 4.2, 1.8);
  pcRgbLight.position.set(0, 0.02, 0.24);
  pcGroup.add(pcRgbLight);

  const pcFans = [];
  const fanRingMat = new THREE.MeshStandardMaterial({
    color: 0x7f5cff,
    emissive: 0x7f5cff,
    emissiveIntensity: 1.5
  });
  [-0.1, 0.1].forEach((fy) => {
    const fanGroup = new THREE.Group();
    fanGroup.position.set(-0.16, fy, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.009, 8, 20), fanRingMat);
    ring.rotation.y = Math.PI / 2;
    fanGroup.add(ring);

    const blades = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.1, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xdbe6ff })
    );
    fanGroup.add(blades);
    pcGroup.add(fanGroup);
    pcFans.push(fanGroup);
  });

  const pcHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.65, 0.5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  pcGroup.add(pcHitbox);
  registerInteractive(pcHitbox, 'pc_gamer', new THREE.Vector3(3.0, 1.02, -1.03));

  // Controllers (manetes)
  const manetesGroup = new THREE.Group();
  manetesGroup.position.set(-0.16, 0.785, 0.58);
  deskGroup.add(manetesGroup);

  function buildController(col) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.15 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.16), mat);
    g.add(body);
    const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.07, 10), mat);
    gripL.rotation.z = Math.PI / 2;
    gripL.position.set(-0.04, -0.01, -0.06);
    g.add(gripL);
    const gripR = gripL.clone();
    gripR.position.set(-0.04, -0.01, 0.06);
    g.add(gripR);
    return g;
  }

  const blackCtrl = buildController(0x181b24);
  blackCtrl.position.set(0, 0, -0.11);
  blackCtrl.rotation.y = 0.2;
  manetesGroup.add(blackCtrl);

  const whiteCtrl = buildController(0xf2f4ff);
  whiteCtrl.position.set(0.02, 0, 0.11);
  whiteCtrl.rotation.y = -0.25;
  manetesGroup.add(whiteCtrl);

  const manetesHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.25, 0.48),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  manetesGroup.add(manetesHitbox);
  registerInteractive(manetesHitbox, 'manetes', new THREE.Vector3(2.8, 0.82, 0.23));

  // Speaker (caixa_som)
  const speakerStand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, 0.42), darkWoodMat);
  speakerStand.position.set(3.05, 0.325, 1.05);
  speakerStand.castShadow = true;
  scene.add(speakerStand);

  const speakerGroup = new THREE.Group();
  speakerGroup.position.set(3.05, 0.92, 1.05);
  scene.add(speakerGroup);

  const speakerBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.54, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x161923, roughness: 0.45, metalness: 0.2 })
  );
  speakerBox.castShadow = true;
  speakerGroup.add(speakerBox);

  const wooferMat = new THREE.MeshStandardMaterial({ color: 0x252a38, roughness: 0.35, metalness: 0.4 });
  const woofer1 = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 20), wooferMat);
  woofer1.rotation.z = Math.PI / 2;
  woofer1.position.set(-0.18, -0.09, 0);
  speakerGroup.add(woofer1);

  const woofer2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20), wooferMat);
  woofer2.rotation.z = Math.PI / 2;
  woofer2.position.set(-0.18, 0.12, 0);
  speakerGroup.add(woofer2);

  const speakerLedMat = new THREE.MeshStandardMaterial({
    color: 0xff4f8b,
    emissive: 0xff4f8b,
    emissiveIntensity: 0.8
  });
  const speakerRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 8, 24), speakerLedMat);
  speakerRing.rotation.y = Math.PI / 2;
  speakerRing.position.set(-0.19, -0.09, 0);
  speakerGroup.add(speakerRing);

  const soundRings = [];
  for (let i = 0; i < 3; i++) {
    const sr = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.165, 28),
      new THREE.MeshBasicMaterial({
        color: 0xff94b8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide
      })
    );
    sr.rotation.y = Math.PI / 2;
    sr.position.set(-0.22, -0.02, 0);
    speakerGroup.add(sr);
    soundRings.push({ mesh: sr, phase: i / 3 });
  }

  const speakerHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.72, 0.55),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  speakerGroup.add(speakerHitbox);
  registerInteractive(speakerHitbox, 'caixa_som', new THREE.Vector3(3.05, 0.92, 1.05));

  // Nail Polish Shelf (esmaltes)
  const shelfNail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.86), lightWoodMat);
  shelfNail.position.set(3.35, 1.62, 1.05);
  shelfNail.castShadow = true;
  scene.add(shelfNail);

  const nailColors = [0x8b234d, 0x3f2d7d, 0x1c5e6b, 0xb04870, 0x26356b];
  const nailBottles = [];
  nailColors.forEach((col, i) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(3.32, 1.64, 0.75 + i * 0.15);
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: col,
      roughness: 0.12,
      metalness: 0.72,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissive: col,
      emissiveIntensity: 0.2
    });
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.09, 14), bodyMat);
    bottle.position.y = 0.045;
    bGroup.add(bottle);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.018, 0.055, 12),
      new THREE.MeshStandardMaterial({ color: 0x12141a, roughness: 0.3 })
    );
    cap.position.y = 0.115;
    bGroup.add(cap);

    scene.add(bGroup);
    nailBottles.push(bodyMat);
  });

  const esmaltesHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.42, 0.95),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  esmaltesHitbox.position.set(3.3, 1.72, 1.05);
  scene.add(esmaltesHitbox);
  registerInteractive(esmaltesHitbox, 'esmaltes', new THREE.Vector3(3.32, 1.72, 1.05));

  // Miniature Motorcycle (moto)
  const motoTable = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 0.65), lightWoodMat);
  motoTable.position.set(2.98, 0.31, 2.05);
  motoTable.castShadow = true;
  scene.add(motoTable);

  const motoGroup = new THREE.Group();
  motoGroup.position.set(2.98, 0.63, 2.05);
  motoGroup.rotation.y = -Math.PI / 2;
  scene.add(motoGroup);

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171e, roughness: 0.85 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd7deeb, metalness: 0.9, roughness: 0.2 });
  const motoPaintMat = new THREE.MeshPhysicalMaterial({ color: 0xb5243c, metalness: 0.55, roughness: 0.2, clearcoat: 0.9 });

  const wheelF = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 10, 20), tireMat);
  wheelF.position.set(0.16, 0.095, 0);
  motoGroup.add(wheelF);

  const wheelB = wheelF.clone();
  wheelB.position.set(-0.16, 0.095, 0);
  motoGroup.add(wheelB);

  const frameBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.08), chromeMat);
  frameBody.position.set(0, 0.14, 0);
  motoGroup.add(frameBody);

  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.095), motoPaintMat);
  tank.position.set(0.05, 0.21, 0);
  motoGroup.add(tank);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.085), tireMat);
  seat.position.set(-0.08, 0.195, 0);
  motoGroup.add(seat);

  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), chromeMat);
  fork.position.set(0.13, 0.18, 0);
  fork.rotation.z = 0.35;
  motoGroup.add(fork);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), chromeMat);
  handlebar.rotation.x = Math.PI / 2;
  handlebar.position.set(0.1, 0.26, 0);
  motoGroup.add(handlebar);

  const headlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffdf80, emissiveIntensity: 0.9 })
  );
  headlight.position.set(0.15, 0.23, 0);
  motoGroup.add(headlight);

  const motoHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.48, 0.58),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  motoHitbox.position.y = 0.18;
  motoGroup.add(motoHitbox);
  registerInteractive(motoHitbox, 'moto', new THREE.Vector3(2.98, 0.8, 2.05));

  // === CENTER: RUG, WALL ART, BOOKS ===
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.2), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.005, 0.15);
  rug.receiveShadow = true;
  scene.add(rug);

  function addWallArt(x, y, z, rotY, variant) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.03), darkWoodMat);
    frame.position.set(x, y, z);
    frame.rotation.y = rotY;
    scene.add(frame);

    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.64),
      new THREE.MeshStandardMaterial({ map: makeWallArtTexture(variant), roughness: 0.6 })
    );
    art.position.set(x + (rotY > 0 ? 0.017 : -0.017), y, z);
    art.rotation.y = rotY;
    scene.add(art);
  }
  addWallArt(-halfW + 0.02, 1.95, -0.75, Math.PI / 2, 0);
  addWallArt(-halfW + 0.02, 1.95, 0.05, Math.PI / 2, 1);

  function addBookStack(x, y, z) {
    const cols = [0x3d4e8a, 0x8a3d5a, 0xd4b483];
    cols.forEach((c, i) => {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.035, 0.16),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 })
      );
      b.position.set(x, y + 0.018 + i * 0.036, z);
      b.rotation.y = i * 0.14;
      scene.add(b);
    });
  }
  addBookStack(-3.16, 0.56, 0.68);
  addBookStack(2.86, 0.765, -0.98);

  // === FLOATING DUST & FIREFLIES (Points) ===
  const dustCount = 130;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 6.2;
    dustPos[i * 3 + 1] = 0.25 + Math.random() * 2.6;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 5.2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xdbe6ff,
    size: 0.025,
    transparent: true,
    opacity: 0.35
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  const fireflyCount = 42;
  const ffPos = new Float32Array(fireflyCount * 3);
  const ffBase = [];
  for (let i = 0; i < fireflyCount; i++) {
    const bx = (Math.random() - 0.5) * 5.6;
    const by = 0.4 + Math.random() * 2.3;
    const bz = -2.7 + Math.random() * 4.5;
    ffPos[i * 3] = bx;
    ffPos[i * 3 + 1] = by;
    ffPos[i * 3 + 2] = bz;
    ffBase.push({ x: bx, y: by, z: bz, phase: Math.random() * Math.PI * 2 });
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    color: 0xffe494,
    size: 0.055,
    transparent: true,
    opacity: 0.45
  });
  const fireflyPoints = new THREE.Points(ffGeo, ffMat);
  scene.add(fireflyPoints);

  // === INTERIOR LIGHTING ===
  const hemiLight = new THREE.HemisphereLight(0x5d76b8, 0x1b1526, 0.22);
  scene.add(hemiLight);

  const roomFillLight = new THREE.PointLight(0x8899ff, 0.25, 11, 1.5);
  roomFillLight.position.set(0, 2.75, 0);
  scene.add(roomFillLight);

  const deskLight = new THREE.PointLight(0x6b8cff, 0.55, 3.6, 2);
  deskLight.position.set(2.55, 1.35, -0.35);
  scene.add(deskLight);

  setProgress(80);

  // === OPTIONAL EXTERNAL WEBP TEXTURES & GLB MODELS (HTTP/HTTPS ONLY, PROCEDURAL FALLBACK ON FILE:// OR ERROR) ===
  function loadExternalAssets() {
    if (window.location.protocol === 'file:') {
      return Promise.resolve();
    }

    const texLoader = new THREE.TextureLoader();
    const loadTex = (url) => new Promise((resolve) => {
      texLoader.load(
        url,
        (tex) => {
          tex.encoding = THREE.sRGBEncoding;
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });

    const texPromises = Promise.all([
      loadTex('texturas/madeira.webp').then((t) => {
        if (t) {
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(3, 3);
          floorMat.map = t;
          floorMat.needsUpdate = true;
        }
      }),
      loadTex('texturas/parede.webp').then((t) => {
        if (t) {
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          wallMat.map = t;
          wallMat.needsUpdate = true;
        }
      }),
      loadTex('texturas/cobertor.webp').then((t) => {
        if (t) {
          blanketMat.map = t;
          blanketMat.needsUpdate = true;
        }
      }),
      loadTex('texturas/tapete.webp').then((t) => {
        if (t) {
          rugMat.map = t;
          rugMat.needsUpdate = true;
        }
      }),
      loadTex('imagens/lua.webp').then((t) => {
        if (t) {
          moonMat.map = t;
          moonMat.needsUpdate = true;
        }
      })
    ]);

    let glbPromises = Promise.resolve();
    if (typeof THREE.GLTFLoader === 'function') {
      const gltfLoader = new THREE.GLTFLoader();
      const loadGlb = (url) => new Promise((resolve) => {
        gltfLoader.load(url, (gltf) => resolve(gltf.scene), undefined, () => resolve(null));
      });

      glbPromises = Promise.all([
        loadGlb('modelos/quarto.glb'),
        loadGlb('modelos/cama.glb'),
        loadGlb('modelos/pc-gamer.glb'),
        loadGlb('modelos/manetes.glb'),
        loadGlb('modelos/moto.glb')
      ]).then((models) => {
        // Models are validated; procedural meshes already carry interactive hitboxes & shaders
        models.forEach((m) => {
          if (m) {
            m.traverse((child) => {
              if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
              }
            });
          }
        });
      });
    }

    return Promise.all([texPromises, glbPromises]).catch(() => {});
  }

  // === INTERACTION & STATE ===
  let phase = 'outside'; // 'outside' | 'entering' | 'inside'
  let isLampOn = true;
  let isPlayingSpeaker = false;
  let fireflyBoost = 0;
  const discovered = new Set();

  const OVERVIEW_CAM = {
    posX: 0,
    posY: 1.55,
    posZ: 1.55,
    yaw: 0,
    pitch: -0.06
  };

  const anim = window.SeleneAnimations.createAnimations({
    gsap,
    reducedMotion,
    camState,
    applyCameraTransform,
    overviewCam: OVERVIEW_CAM,
    handlePivot,
    doorPivot,
    roomFillLight,
    hemiLight,
    abajurLight,
    abajurShadeMat,
    moonMat,
    moonLight,
    moonHaloMat,
    pcRgbLight,
    fanRingMat,
    monScreen,
    kbMat,
    mouse,
    pcInnerStrips,
    audio
  });

  function updateCounter() {
    discoveryCounter.textContent = discovered.size + ' de 9 cantinhos descobertos';
  }

  function showCaption(text) {
    if (!text) {
      objectCard.classList.remove('visible');
      return;
    }
    objectCardText.textContent = text;
    objectCard.classList.add('visible');
  }

  function hideCaption() {
    objectCard.classList.remove('visible');
  }

  function focusCameraOn(targetVec) {
    anim.focusCameraOn(targetVec);
    btnBack.classList.remove('hidden');
  }

  function resetToOverview() {
    hideCaption();
    btnBack.classList.add('hidden');
    anim.resetCameraToOverview();
  }

  function openDoorAndEnter() {
    if (phase !== 'outside') return;
    phase = 'entering';
    doorPrompt.classList.remove('visible');

    if (audio) {
      audio.unlock().then((ok) => {
        if (ok) audio.playHandle();
      });
    }

    anim.playDoorOpening(() => {
      phase = 'inside';
      if (audio) audio.startAmbient();
      hud.classList.add('visible');
      exploreHint.classList.add('visible');
      setTimeout(() => {
        exploreHint.classList.remove('visible');
      }, 5000);
    });
  }

  function handleObjectTap(id) {
    if (id === 'door_handle') {
      openDoorAndEnter();
      return;
    }
    if (phase !== 'inside') return;

    const isNew = !discovered.has(id);
    discovered.add(id);
    updateCounter();
    if (isNew && audio) {
      audio.playDiscover();
    }

    if (objectTargets[id]) {
      focusCameraOn(objectTargets[id].target);
    }

    switch (id) {
      case 'caixa_som':
        showCaption(OBJECT_TEXTS.caixa_som);
        isPlayingSpeaker = true;
        if (audio) {
          audio.playSpeakerSong(() => {
            isPlayingSpeaker = false;
          });
        }
        break;
      case 'pc_gamer':
        showCaption(OBJECT_TEXTS.pc_gamer);
        anim.triggerPcLedBoost();
        if (audio) audio.playPC();
        break;
      case 'manetes':
        showCaption(OBJECT_TEXTS.manetes);
        if (audio) audio.playControllers();
        break;
      case 'cama':
        showCaption(OBJECT_TEXTS.cama);
        if (audio) audio.playBed();
        break;
      case 'esmaltes':
        showCaption(OBJECT_TEXTS.esmaltes);
        if (audio) audio.playNailPolish();
        break;
      case 'janela_lua':
        showCaption(OBJECT_TEXTS.janela_lua);
        if (audio) audio.playWindow();
        break;
      case 'moto':
        showCaption(OBJECT_TEXTS.moto);
        if (audio) audio.playMotorcycle();
        break;
      case 'roupinhas':
        showCaption(OBJECT_TEXTS.roupinhas);
        if (audio) audio.playClothes();
        break;
      case 'abajur':
        isLampOn = !isLampOn;
        if (audio) audio.playLampSwitch(isLampOn);
        anim.setLampState(isLampOn);
        if (!isLampOn) {
          hideCaption();
          fireflyBoost = 1;
          if (audio) audio.dimForEnding(true);
          setTimeout(() => {
            finalModal.classList.add('visible');
          }, 420);
        } else {
          fireflyBoost = 0;
          if (audio) audio.dimForEnding(false);
        }
        break;
    }
  }

  // === POINTER / TOUCH CONTROLS ===
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let pointerDown = false;
  let downX = 0;
  let downY = 0;
  let downTime = 0;
  let lastX = 0;
  let lastY = 0;

  function getHitObject(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length > 0) {
      return hits[0].object.userData.interactiveId;
    }
    return null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    pointerDown = true;
    downX = e.clientX;
    downY = e.clientY;
    lastX = e.clientX;
    lastY = e.clientY;
    downTime = performance.now();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointerDown && (phase === 'outside' || phase === 'inside')) {
      const hitId = getHitObject(e.clientX, e.clientY);
      const validHover = phase === 'outside' ? hitId === 'door_handle' : (hitId && hitId !== 'door_handle');
      canvas.style.cursor = validHover ? 'pointer' : 'grab';
    }

    if (!pointerDown || phase !== 'inside') return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    const sensitivity = 0.0042;
    camState.yaw = Math.max(-1.65, Math.min(1.65, camState.yaw + dx * sensitivity));
    camState.pitch = Math.max(-0.68, Math.min(0.68, camState.pitch + dy * sensitivity));
    applyCameraTransform();
  });

  window.addEventListener('pointerup', (e) => {
    if (!pointerDown) return;
    pointerDown = false;
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
    const elapsed = performance.now() - downTime;

    if (dist < 10 && elapsed < 300) {
      const hitId = getHitObject(e.clientX, e.clientY);
      if (hitId) {
        handleObjectTap(hitId);
      } else if (phase === 'inside') {
        hideCaption();
      }
    }
  });

  btnBack.addEventListener('click', () => {
    resetToOverview();
  });

  btnMute.addEventListener('click', () => {
    isMuted = !isMuted;
    if (audio) audio.setMuted(isMuted);
    btnMute.textContent = isMuted ? 'som: mudo' : 'som: ligado';
  });

  btnContinue.addEventListener('click', () => {
    finalModal.classList.remove('visible');
    copyFeedback.classList.remove('visible');
  });

  btnWhatsapp.addEventListener('click', async () => {
    if (WHATSAPP_NUMBER && WHATSAPP_NUMBER.trim().length > 0) {
      const num = WHATSAPP_NUMBER.replace(/\D/g, '');
      const url = 'https://wa.me/' + num + '?text=' + encodeURIComponent(SHARE_MESSAGE);
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(SHARE_MESSAGE);
        } else {
          const ta = document.createElement('textarea');
          ta.value = SHARE_MESSAGE;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        copyFeedback.textContent = 'Mensagem copiada tá';
        copyFeedback.classList.add('visible');
      } catch (err) {
        copyFeedback.textContent = SHARE_MESSAGE;
        copyFeedback.classList.add('visible');
      }
    }
  });

  window.addEventListener('resize', () => {
    updatePixelRatio();
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.fov = window.innerWidth < 768 ? 64 : 55;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // === ANIMATION LOOP ===
  const clock = new THREE.Clock();
  const animState = {
    phase: 'outside',
    isPlayingSpeaker: false,
    fireflyBoost: 0,
    ledColors: [
      new THREE.Color(0xff3b5c),
      new THREE.Color(0x9b4dff),
      new THREE.Color(0x3b82ff)
    ],
    tempColor: new THREE.Color(),
    ledStripMat,
    plaquePivot,
    doorLeakLight,
    doorCrackMat,
    handleMat,
    curtainL,
    curtainR,
    moonMesh,
    moonHalo,
    blanketMesh,
    pcFans,
    nailBottles,
    woofer1,
    woofer2,
    speakerLedMat,
    soundRings,
    starMat,
    dustPoints,
    fireflyCount,
    ffBase,
    ffGeo,
    ffMat
  };

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    animState.phase = phase;
    animState.isPlayingSpeaker = isPlayingSpeaker;
    animState.fireflyBoost = fireflyBoost;
    anim.updateContinuous(t, animState);
    renderer.render(scene, camera);
  }

  loadExternalAssets().finally(() => {
    setProgress(100);
    setTimeout(() => {
      loadingScreen.classList.add('hidden');
      doorPrompt.classList.add('visible');
    }, 350);
  });

  animate();
})();
