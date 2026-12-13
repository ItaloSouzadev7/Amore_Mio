(async function () {
  if (loading.failed) return;
  const $ = (id) => document.getElementById(id);
  const canvas = $('scene-canvas'),
    modal = $('final-modal'),
    card = $('object-card'),
    back = $('btn-back'),
    hud = $('hud');
  function fail(err) {
    console.error(err);
    if (err.message?.includes('WebGL')) {
      loading.finish();
      $('webgl-fallback').classList.add('visible');
    } else loading.fail();
  }
  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.physicallyCorrectLights = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.outputEncoding = THREE.sRGBEncoding;
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(60, 1, 0.045, 60);
    const models = {},
      maps = {};
    const files = ['quarto', 'cama', 'pc-gamer', 'manetes', 'moto'],
      textures = ['lua', 'madeira', 'parede', 'tapete', 'cobertor'];
    // Uma textura ou modelo lento não deve impedir a versão procedural de abrir.
    async function withDeadline(task) {
      let timer;
      try {
        return await Promise.race([
          task,
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('Tempo de carga excedido')), 5000);
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
    }
    let loaded = 0;
    async function load(key, model) {
      try {
        if (model)
          models[key] = (
            await withDeadline(new THREE.GLTFLoader().loadAsync('modelos/' + key + '.glb'))
          ).scene;
        else {
          const m = await withDeadline(
            new THREE.TextureLoader().loadAsync((key === 'lua' ? 'imagens/' : 'texturas/') + key + '.webp'),
          );
          if (key === 'lua') m.encoding = THREE.sRGBEncoding;
          maps[key] = m;
        }
      } catch {
        console.warn('Usando alternativa local para ' + key);
        if (!model) maps[key] = null;
      }
      loading.progress(
        50 + Math.round((37 * ++loaded) / (files.length + textures.length)),
        'Carregando os detalhes',
      );
    }
    await Promise.all([...files.map((k) => load(k, true)), ...textures.map((k) => load(k, false))]);
    // Dá ao navegador uma oportunidade de pintar a etapa antes de montar a cena.
    const paint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    await paint();
    const s = createStudio(scene, renderer, { models, maps });
    s.camera = camera;
    s.low = (navigator.deviceMemory || 8) <= 3;
    buildSuite(s);
    loading.progress(90, 'Montando o quarto');
    await paint();
    furnish(s);
    entertainment(s);
    // A porta fechada oculta os móveis. Renderize só o corredor até a entrada.
    for (const group of [s.hall, s.door]) group.traverse((o) => o.layers.enable(1));
    scene.traverse((o) => {
      if (o.isLight) o.layers.enable(1);
    });
    camera.layers.set(1);
    loading.progress(96, 'Acendendo as luzes');
    await paint();
    // Sombra da janela. Geometria imóvel permite reutilizar o mapa.
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    s.key.position.set(2, 5, -3);
    s.key.castShadow = true;
    Object.assign(s.key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.1, far: 18 });
    s.key.shadow.camera.updateProjectionMatrix();
    const shadowResolution = s.low ? 768 : innerWidth < 760 ? 1024 : 1536;
    s.key.shadow.mapSize.set(shadowResolution, shadowResolution);
    s.key.shadow.normalBias = 0.018;
    s.key.shadow.bias = -0.00028;
    scene.updateMatrixWorld();
    scene.traverse((o) => {
      if (!o.isMesh || o.isReflector || o.material.transparent) return;
      const box = new THREE.Box3().setFromObject(o);
      o.castShadow = box.max.y < 3.04 && box.min.z > -4 && box.max.z < 4;
      o.receiveShadow = !!o.material.isMeshStandardMaterial;
    });
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = false;
    const audio = new AudioEngine();
    let timer;
    function message(text) {
      clearTimeout(timer);
      $('explore-hint').classList.remove('visible');
      $('object-card-text').textContent = text;
      card.classList.toggle('visible', !!text);
      timer = setTimeout(() => card.classList.remove('visible'), 5600);
    }
    const fx = choreography(s, audio, camera, message),
      spots = destinations(s, audio, fx);
    const seen = new Set(),
      ids = Object.keys(spots),
      history = [];
    let current = '',
      phase = 'outside',
      drag = null,
      celebrated = false;
    function counter() {
      $('discovery-counter').textContent = '✦  ' + seen.size + ' de ' + ids.length + ' cantinhos';
    }
    counter();
    $('final-card-text').textContent = FINAL_MESSAGE;
    const ray = new THREE.Raycaster(),
      ndc = new THREE.Vector2();
    const targets = [],
      markers = [];
    const star = s.texture(128, 128, (c) => {
      c.fillStyle = '#fff7d1';
      c.shadowColor = '#ff9f59';
      c.shadowBlur = 16;
      c.beginPath();
      c.moveTo(64, 6);
      for (let j = 0; j < 4; j++) {
        c.quadraticCurveTo(65, 64, 122, 64);
        c.translate(64, 64);
        c.rotate(Math.PI / 2);
        c.translate(-64, -64);
      }
      c.fill();
    });
    const blockers = [];
    scene.traverse((o) => {
      if (o.isMesh && !o.material.transparent && !o.isReflector) blockers.push(o);
    });
    for (const [id, r] of Object.entries(spots)) {
      const o = s.box(scene, s.basic(0, { visible: false }), ...r.center, ...r.size);
      o.name = id;
      targets.push(o);
      const icon = s.add(
        scene,
        new THREE.Sprite(new THREE.SpriteMaterial({ map: star, transparent: true, depthWrite: false })),
        ...r.center,
      );
      icon.name = id;
      markers.push(icon);
      icon.visible = false;
    }
    function allowed(id) {
      if (current === 'closet' || current === 'roupinhas') return id === 'roupinhas';
      if (id === 'roupinhas') return false;
      if (id === 'closet') return s.open;
      if (id === 'guarda_roupa') return !s.open;
      return true;
    }
    function hit(x, y) {
      ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
      ray.setFromCamera(ndc, camera);
      if (phase === 'outside') {
        const p = ray.ray.intersectPlane(
          new THREE.Plane(new THREE.Vector3(0, 0, 1), -4.1),
          new THREE.Vector3(),
        );
        return p && Math.abs(p.x - 0.37) < 0.25 && Math.abs(p.y - 1.04) < 0.25 ? 'door' : '';
      }
      const hits = ray
        .intersectObjects([...targets, ...markers.filter((m) => m.visible)], false)
        .filter((h) => allowed(h.object.name));
      if (!hits.length) return '';
      const closest = hits[0];
      const wall = ray.intersectObjects(blockers, false)[0];
      if (wall && wall.distance + 0.11 < closest.distance) return '';
      const small = hits.find(
        (h) =>
          ['esmaltes', 'manetes', 'caixa_som'].includes(h.object.name) &&
          h.distance < closest.distance + 0.29,
      );
      return (small || closest).object.name;
    }
    const letter = $('keepsake');
    const paper = $('letter-scroll');
    const question = $('last-question');
    const replay = $('discovery-counter');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let revealTimer;
    for (const line of LOVE_LETTER) {
      const paragraph = document.createElement('p');
      paragraph.textContent = line;
      $('love-letter').append(paragraph);
    }
    // A pausa começa na assinatura, para que ela possa ler no próprio ritmo.
    function readingProgress() {
      if (!letter.open || question.textContent) return;
      const atEnd = paper.scrollHeight - paper.scrollTop - paper.clientHeight <= 12;
      $('reading-hint').textContent = atEnd ? '✦  ·  ✦' : 'Desliza pra ler ↓';
      if (!atEnd) {
        clearTimeout(revealTimer);
        revealTimer = null;
      } else if (!revealTimer) {
        revealTimer = setTimeout(() => {
          if (!letter.open) return;
          question.textContent = LAST_QUESTION;
          $('reading-hint').textContent = '';
          paper.scrollTo({ top: paper.scrollHeight, behavior: reduced ? 'instant' : 'smooth' });
        }, 2600);
      }
    }
    paper.addEventListener('scroll', readingProgress);
    new ResizeObserver(readingProgress).observe(paper);
    function openLetter() {
      phase = 'keepsake';
      message('');
      question.textContent = '';
      letter.showModal();
      paper.scrollTop = 0;
      readingProgress();
    }
    replay.onclick = () => {
      if (celebrated && phase === 'inside') openLetter();
    };
    $('close-keepsake').onclick = $('keep-exploring').onclick = () => letter.close();
    letter.onclose = () => {
      clearTimeout(revealTimer);
      revealTimer = null;
      phase = 'inside';
    };
    function surprise() {
      celebrated = true;
      phase = 'celebrating';
      replay.disabled = false;
      replay.title = 'Reler a carta';
      replay.textContent = '✉  ' + ids.length + ' de ' + ids.length + ' · reler';
      fx.celebrate();
      setTimeout(openLetter, reduced ? 600 : 3200);
    }
    function enter() {
      camera.layers.set(0);
      renderer.shadowMap.needsUpdate = true;
      phase = 'moving';
      $('door-prompt').classList.remove('visible');
      audio.unlock().then((ok) => {
        if (ok) audio.playHandle();
      });
      fx.intro(() => {
        phase = 'inside';
        audio.startAmbient();
        hud.classList.add('visible');
        $('explore-hint').classList.add('visible');
        setTimeout(() => $('explore-hint').classList.remove('visible'), 6400);
      });
    }
    function navigate(id, saved) {
      if (phase !== 'inside') return;
      const spot = spots[id],
        from = current;
      phase = 'moving';
      message('');
      if (!saved) {
        if (from !== id)
          history.push({
            id: from,
            view: { x: fx.view.x, y: fx.view.y, z: fx.view.z, pitch: fx.view.pitch, yaw: fx.view.yaw },
          });
        if (!seen.has(id)) {
          seen.add(id);
          counter();
          audio.playDiscover();
        }
        if (id === 'caixa_som') spot.run();
        if (id === 'guarda_roupa') spot.run();
      }
      if (saved && id === 'guarda_roupa') fx.open();
      if (from === 'guarda_roupa' && id !== 'closet' && id !== 'guarda_roupa') {
        s.open = false;
        s.panels.forEach((p, i) =>
          gsap.to(p.position, { x: i ? 0.49 : -0.49, duration: 0.9, overwrite: true }),
        );
        fx.mood();
      }
      current = id;
      fx.move(from, id, spot, saved, () => {
        phase = 'inside';
        back.classList.toggle('hidden', !history.length);
        if (saved) return;
        if (id !== 'caixa_som' && id !== 'guarda_roupa') spot.run();
        const complete = !celebrated && seen.size === ids.length;
        if (!complete && id === 'abajur' && s.night) {
          phase = 'letter';
          setTimeout(() => {
            modal.classList.add('visible');
            document.querySelector('.final-card')?.scrollTo(0, 0);
          }, 950);
        } else if (id !== 'caixa_som' || audio.songPlaying)
          message(spot.text + (id === 'guarda_roupa' ? ' ✨ Toca pra entrar.' : ''));
        if (complete) surprise();
      });
    }
    canvas.onpointerdown = (e) => {
      if (!e.isPrimary || !['inside', 'outside'].includes(phase)) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, yaw: fx.view.yaw, pitch: fx.view.pitch, moved: false };
    };
    canvas.onpointermove = (e) => {
      if (!e.isPrimary) return;
      if (!drag) {
        if (e.pointerType === 'mouse' && ['inside', 'outside'].includes(phase))
          canvas.style.cursor = hit(e.clientX, e.clientY) ? 'pointer' : 'grab';
        return;
      }
      const x = e.clientX - drag.x,
        y = e.clientY - drag.y;
      if (Math.hypot(x, y) > 7) drag.moved = true;
      if (phase === 'inside' && drag.moved) {
        fx.view.yaw = drag.yaw + x * 0.005;
        fx.view.pitch = THREE.MathUtils.clamp(drag.pitch + y * 0.005, -1.23, 1.23);
      }
    };
    canvas.onpointercancel = () => (drag = null);
    canvas.onpointerup = (e) => {
      if (!drag || !e.isPrimary) return;
      const moved = drag.moved;
      drag = null;
      if (moved) return;
      const id = hit(e.clientX, e.clientY);
      if (id === 'door') enter();
      else if (id) navigate(id);
      else message('');
    };
    back.onclick = () => {
      if (phase !== 'inside' || !history.length) return;
      const prev = history.pop();
      navigate(prev.id, prev.view);
    };
    $('btn-mute').onclick = () => {
      audio.setMuted(!audio.muted);
      $('btn-mute').textContent = audio.muted ? 'som desligado' : 'som ligado';
    };
    $('btn-continue').onclick = () => {
      modal.classList.remove('visible');
      phase = 'inside';
    };
    $('btn-whatsapp').onclick = async () => {
      const num = WHATSAPP_NUMBER.replace(/\D/g, '');
      if (num)
        return window.open(
          'https://wa.me/' + num + '?text=' + encodeURIComponent(SHARE_MESSAGE),
          '_blank',
          'noopener,noreferrer',
        );
      const feedback = $('copy-feedback');
      try {
        await navigator.clipboard.writeText(SHARE_MESSAGE);
        feedback.textContent = 'Mensagem copiada tá';
      } catch {
        feedback.textContent = SHARE_MESSAGE;
        feedback.style.userSelect = 'text';
      }
      feedback.classList.add('visible');
    };
    function resize() {
      camera.aspect = innerWidth / innerHeight;
      camera.fov = camera.aspect < 0.72 ? 79 : camera.aspect < 1 ? 69 : 58;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        Math.min(
          devicePixelRatio,
          s.low ? 0.85 : innerWidth < 800 ? 1.45 : 1.65,
          Math.sqrt(2500000 / (innerWidth * innerHeight)),
        ),
      );
      renderer.setSize(innerWidth, innerHeight);
      const resolution = s.low ? 192 : innerWidth < 760 ? 384 : 768;
      s.mirrors.forEach((m) => {
        m.last = -Infinity;
        m.getRenderTarget().setSize(resolution, resolution);
      });
    }
    addEventListener('resize', resize);
    resize();
    const dir = new THREE.Vector3();
    let last = 0,
      slow = 0;
    function animate(now) {
      fx.update(now / 1000);
      for (const icon of markers) {
        const id = icon.name;
        icon.visible = phase === 'inside' && !seen.has(id) && allowed(id);
        if (!icon.visible) continue;
        const { center, size } = spots[id];
        icon.position.set(...center);
        dir.subVectors(camera.position, icon.position);
        const distance = dir.length();
        const k = Math.max(Math.abs(dir.x) / size[0], Math.abs(dir.y) / size[1], Math.abs(dir.z) / size[2]);
        icon.position.addScaledVector(dir, 0.53 / Math.max(k, 1));
        icon.scale.setScalar(Math.max(0.074, distance * 0.052));
      }
      s.time = now;
      renderer.render(scene, camera);
      if (s.inside && !s.low && last && now - last < 250) {
        slow = Math.max(0, slow + (now - last > 39 ? 1 : -0.5));
        if (slow >= 25) {
          s.low = true;
          resize();
        }
      }
      last = now;
      requestAnimationFrame(animate);
    }
    animate(performance.now());
    loading.progress(100, 'Tudo pronto');
    loading.finish();
    $('door-prompt').classList.add('visible');
  } catch (e) {
    fail(e);
  }
})();
