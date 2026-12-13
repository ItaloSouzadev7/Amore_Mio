function choreography(s, a, camera, message) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { T } = s;
  const view = { x: 0, y: 1.29, z: 6.04, yaw: 0, pitch: 0 };
  const origin = { x: 1.24, y: 1.52, z: 1.39, yaw: camera.aspect < 0.75 ? 1.054 : 0.634, pitch: -0.043 };
  const duration = (t) => (reduced ? t * 0.15 : t);
  const tween = (obj, vars, d = 0.83) =>
    gsap.to(obj, { ...vars, duration: duration(d), overwrite: 'auto', ease: 'sine.inOut' });
  function bounce(o, k, delta) {
    const base = o[k];
    tween(o, { [k]: base + delta, repeat: 1, yoyo: true }, 0.62);
  }
  function mood() {
    const { night, romantic, tvOn } = s;
    s.coves.forEach((m, i) => {
      tween(m, { opacity: night ? 0.29 : romantic ? 0.94 : 0.66 });
      const c = new T.Color(
        romantic ? (i % 2 ? 0xb37cff : 0xff76bd) : night ? 0x958afa : m.userData.normal,
      );
      tween(m.color, { r: c.r, g: c.g, b: c.b });
    });
    s.lights[0].color.set(romantic ? 0xff79bb : 0xffca8a);
    s.lights[1].color.set(romantic ? 0xb596ff : 0x85baff);
    tween(s.fill, { intensity: night ? 0.24 : romantic ? 0.48 : 0.66 });
    tween(s.key, { intensity: night ? 0.11 : romantic ? 0.38 : 0.56 });
    tween(s.lunar, { intensity: night ? 3.2 : 1.47 });
    tween(s.lamp, { intensity: night ? 0 : 2.17 });
    tween(s.lampGlow.material, { opacity: night ? 0 : 0.76 });
    tween(s.orb.material.color, { r: night ? 0.28 : 1, g: night ? 0.17 : 0.87, b: night ? 0.15 : 0.5 });
    s.lights.forEach((l, i) =>
      tween(l, {
        intensity: night ? 0.26 : romantic ? (i === 2 ? 0.35 : 2.65) : 1.51,
        delay: duration(i * 0.17),
      }),
    );
    for (const m of [s.pink, s.lilac]) {
      const c = new T.Color(m === s.pink ? 0xff93d7 : 0xcaacff).multiplyScalar(
        night ? 0.35 : romantic ? 1.6 : 1,
      );
      tween(m.color, { r: c.r, g: c.g, b: c.b });
    }
    tween(s.tvGlow.material, { opacity: tvOn && !night ? 0.68 : 0.05 });
    const level = tvOn ? (night ? 0.18 : 1) : 0.042;
    tween(s.tv.material.color, { r: level, g: level, b: level });
    s.tvStars.visible = tvOn && !night;
    tween(s.alexa.material.color, { r: 0.04, g: romantic ? 1 : 0.38, b: 1 });
    tween(s.closetLight, { intensity: s.open ? (night ? 0.34 : 2.68) : 0 });
  }
  function intro(done) {
    origin.yaw = camera.aspect < 1 ? 1.043 : 0.634;
    const t = gsap.timeline({ onComplete: done, defaults: { ease: 'power2.inOut' } });
    t.to(s.handle.rotation, { z: 0.43, duration: 0.22, repeat: 1, yoyo: true })
      .call(() => {
        a.playDoorOpen();
        s.spark.visible = false;
      })
      .to(s.door.rotation, { y: 1.54, duration: 1.36 })
      .to(s.leak, { intensity: 0, duration: 0.95 }, '<')
      .call(() => {
        s.inside = true;
        mood();
      })
      .to(view, { z: 2.35, y: 1.55, duration: 1.64 })
      .to(view, { x: origin.x, z: origin.z, y: origin.y, yaw: 0.84, pitch: -0.14, duration: 0.81 })
      .to(s.door.rotation, { y: 0, duration: 1.31 }, '<.69')
      .to(view, { yaw: -0.39, duration: 1.44 }, '<')
      .to(view, { yaw: 0.234, pitch: 0.134, duration: 0.87 })
      .to(view, { yaw: origin.yaw, pitch: origin.pitch, duration: 1.2 });
    if (reduced) t.timeScale(6);
  }
  const route = {
    closet: [[-2.95, 0.34]],
    roupinhas: [[-2.95, 0.34]],
    caixa_som: [[4.08, -1.37]],
    pc_gamer: [],
    manetes: [[1.95, -1.32]],
  };
  function move(from, to, spot, saved, done) {
    const end = saved || { x: spot.eye[0], y: spot.eye[1], z: spot.eye[2] };
    if (!saved && to === 'abajur' && !s.night) Object.assign(end, { x: 3.42, y: 1.45, z: 3.34 });
    if (!saved && camera.aspect < 0.75) {
      const mobile = {
        cama: [0.65, -1.55],
        pc_gamer: [3.52, 0.61],
        penteadeira: [-1.81, 1.03],
        guarda_roupa: [-2.64, -0.38],
      };
      if (mobile[to]) [end.x, end.z] = mobile[to];
    }
    const target =
      to === 'pc_gamer'
        ? [3.41, 1.22, -3.36]
        : to === 'abajur' && !s.night
          ? [-0.95, 1.4, -2.71]
          : to === 'closet'
            ? [-2.95, 1.21, 3.64]
            : spot?.center;
    const dx = target ? target[0] - end.x : 0,
      dz = target ? target[2] - end.z : 0;
    const yaw = saved ? saved.yaw : Math.atan2(-dx, -dz);
    const pitch = saved ? saved.pitch : Math.atan2(target[1] - end.y, Math.hypot(dx, dz));
    const turn = Math.atan2(Math.sin(yaw - view.yaw), Math.cos(yaw - view.yaw));
    const local = (from === 'closet' || from === 'roupinhas') && (to === 'closet' || to === 'roupinhas');
    const path =
      from === to || local
        ? []
        : [...(route[from] || []).slice().reverse(), [0, 0.32], ...(route[to] || [])];
    path.push([end.x, end.z]);
    let x = view.x,
      z = view.z,
      time = 0;
    const tl = gsap.timeline({ onComplete: done });
    for (const [px, pz] of path) {
      const d = Math.hypot(px - x, pz - z);
      if (d > 0.01) {
        const dt = Math.max(0.23, d * 0.255);
        tl.to(view, { x: px, z: pz, duration: dt, ease: 'sine.inOut' }, time);
        time += dt;
      }
      x = px;
      z = pz;
    }
    tl.to(
      view,
      { yaw: view.yaw + turn, pitch, y: end.y, duration: Math.max(0.55, time), ease: 'sine.inOut' },
      0,
    );
    if (reduced) tl.timeScale(9);
  }
  const dustGeo = new T.BufferGeometry();
  const points = new Float32Array(540);
  for (let i = 0; i < points.length; i += 3) {
    points[i] = Math.random() * 9 - 4.5;
    points[i + 1] = Math.random() * 3.2;
    points[i + 2] = Math.random() * 6 - 3;
  }
  dustGeo.setAttribute('position', new T.BufferAttribute(points, 3));
  const dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({
      color: 0xffdf9a,
      size: 0.016,
      map: s.halo,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  );
  s.scene.add(dust);
  function update(t) {
    camera.position.set(view.x, view.y, view.z);
    camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ');
    if (reduced) t = 0;
    s.plaque.rotation.z = 0.038 * Math.sin(t * 1.9);
    s.spark.material.opacity = 0.69 + 0.24 * Math.sin(t * 3);
    if (!s.inside) return;
    s.curtains.forEach((c, i) => (c.rotation.y = 0.078 * Math.sin(t + i)));
    const beat = reduced ? 0 : a.getBeatPulse();
    s.woofers.forEach((o) => (o.scale.z = 1 + beat * 3));
    const power = (s.night ? 0.23 : 1) * (s.boost ? 1.53 : 1);
    s.rgb.color
      .setHSL(0.672 + 0.169 * Math.sin(t * (s.boost ? 1.84 : 0.55)), 0.96, 0.67)
      .multiplyScalar(power + beat);
    s.neon.color.copy(s.rgb.color).multiplyScalar(0.67);
    s.neon.intensity = power * (s.boost ? 1.92 : 0.81) + beat;
    s.screen.material.color.setScalar(power);
    s.fans.forEach((o) => (o.rotation.z = t * (s.boost ? 19 : 7)));
    s.tvStars.position.y = 1.65 + Math.sin(t) * 0.044;
    dust.position.y = 0.11 * Math.sin(0.65 * t);
    dust.rotation.y = t * 0.018;
    dust.material.size = s.party ? 0.142 : s.night ? 0.087 : 0.024;
  }
  function open() {
    s.open = true;
    s.panels.forEach((o, i) => tween(o.position, { x: i ? 1.45 : -1.45 }, 1.06));
    mood();
  }
  function vanity() {
    s.drawerOpen = !s.drawerOpen;
    tween(s.drawer.position, { z: s.drawerOpen ? 0.335 : 0 });
    tween(s.vanityGlow.material, { opacity: s.drawerOpen ? 0.47 : 0.06 });
    tween(s.vanityLed.material.color, { g: s.drawerOpen ? 1 : 0.53, b: s.drawerOpen ? 0.95 : 0.43 });
  }
  function celebrate() {
    if (reduced) return;
    s.party = true;
    s.lights.forEach((l, i) => tween(l, { intensity: 2.86, delay: i * 0.37, yoyo: true, repeat: 1 }, 0.67));
    setTimeout(() => {
      s.party = false;
      mood();
    }, 5300);
  }
  return { view, intro, move, update, open, vanity, celebrate, message, mood, bounce };
}
