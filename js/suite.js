function buildSuite(s) {
  const {
    T,
    pi,
    half,
    scene,
    models,
    maps,
    add,
    group,
    mesh,
    box,
    panel,
    ball,
    cylinder,
    ring,
    light,
    part,
    texture,
    basic,
    mat,
    print,
    textile,
    gold,
    cream,
    wall,
    slate,
    silk,
    dark,
    wood,
    glass,
    warm,
    pink,
    lilac,
    glow,
    shadow,
    mirror,
    batch,
  } = s;

  const room = group(scene);
  const wash = texture(8, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.25, '#ffffff40');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  s.coves = [];
  for (const [x, z, a, width, color] of [
    [-4.99, 0, half, 8, 0xffc882],
    [4.99, 0, -half, 8, 0x79c2f9],
    [0, -3.98, 0, 10, 0x9daaff],
    [0, 3.98, pi, 10, 0xffc985],
  ]) {
    const p = group(room, x, 3.12, z, a);
    const m = basic(color, {
      map: wash,
      transparent: true,
      opacity: 0.67,
      toneMapped: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    panel(p, m, 0, -0.37, 0, width, 0.76);
    const ceiling = panel(p, m, 0, 0.266, 0.56, width - 1.08, 1.13);
    ceiling.rotation.set(-half, 0, 0);
    ceiling.material.side = T.DoubleSide;
    box(p, basic(color), 0, 0.17, 0.103, width, 0.033, 0.052);
    m.userData.normal = color;
    s.coves.push(m);
  }

  const marble = texture(1200, 960, (c, w, h) => {
    c.fillStyle = '#f6f2ee';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      c.beginPath();
      let x = Math.random() * 2100 - 900,
        y = Math.random() * 1000 - 350;
      c.moveTo(x, y);
      for (let j = 0; j < 100; j++) {
        x += Math.random() * 15;
        y += Math.random() * 16 - 3;
        c.lineTo(x, y);
      }
      c.lineWidth = Math.random() * 1.6;
      c.strokeStyle = '#88694824';
      c.stroke();
    }
    c.strokeStyle = '#ac8786';
    c.lineWidth = 1.4;
    for (let x = 24; x < w; x += 144) for (let y = 48; y < h; y += 144) c.strokeRect(x, y, 144, 144);
  });
  const floor = panel(
    room,
    mat(0xffffff, 0.27, 0.05, { map: marble, roughnessMap: marble }),
    0,
    0,
    0,
    10,
    8,
  );
  floor.rotation.x = -half;
  s.floor = mirror(room, new T.PlaneGeometry(10, 8), 0, 0.003, 0, 0.22);
  s.floor.rotation.x = -half;
  part(room, 'quarto', 'Teto', cream, 0, 3.45, 0, 10, 0.1, 8);
  for (const i of [-1, 1]) {
    part(
      room,
      'quarto',
      i < 0 ? 'ParedeEsquerda' : 'ParedeDireita',
      i < 0 ? mat(0x8398a5) : wall,
      i * 5.07,
      1.7,
      0,
      0.14,
      3.4,
      8,
    );
    box(room, wall, i * 3.52, 1.7, -4.07, 3.04, 3.4, 0.14);
    box(room, wall, i * 2.83, 1.7, 4.07, 4.46, 3.4, 0.14);
    for (const [y, h, m] of [
      [0.08, 0.16, cream],
      [3.21, 0.16, cream],
      [3.31, 0.032, i < 0 ? pink : lilac],
    ]) {
      box(room, m, 4.92 * i, y, 0, 0.16, h, 8);
      if (i === 1) box(room, m, 0, y, -3.92, 0.16 + 9.84, h, 0.16);
      if (i === 1 && y > 1) box(room, m, 0, y, 3.92, 10, h, 0.16);
    }
    for (let j = 0; j < 5; j++) cylinder(room, warm, 3.8 * i, 3.39, -3 + j * 1.5, 0.065, 0.02);
  }
  box(room, wall, 0, 2.9, 4.07, 1.2, 1, 0.14);
  box(room, wall, 0, 0.29, -4.07, 4, 0.58, 0.14);
  box(room, wall, 0, 3.17, -4.07, 4, 0.46, 0.14);
  for (const y of [0.58, 2.94]) box(room, gold, 0, y, -3.97, 4, 0.07, 0.15);
  for (const x of [-1.96, -1.04, 1.04, 1.96]) box(room, gold, x, 1.77, -3.99, 0.045, 2.4, 0.1);
  for (const i of [-1, 1]) {
    for (let j = 0; j < 13; j++) box(room, wood, i * (2.06 + 0.06 * j), 1.6, -3.91, 0.034, 3.2, 0.065);
    box(room, warm, i * 2.87, 1.6, -3.89, 0.017, 3.15, 0.042);
  }
  // Camadas externas em distâncias distintas para dar paralaxe.
  scene.background = new T.Color(0x231d51);
  const skyline = texture(1536, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a102d');
    g.addColorStop(0.6, '#50448e');
    g.addColorStop(1, '#fb99bb');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 800; j++) {
      c.fillStyle = '#fff9';
      c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    }
    for (let x = 0; x < w; x += 24) {
      const y = 304 + Math.random() * 116;
      c.fillStyle = '#25224c';
      c.fillRect(x, y, 25, h - y);
      for (let a = x + 3; a < x + 21; a += 6)
        for (let b = y + 5; b < h; b += 7)
          if (Math.random() < 0.35) {
            c.fillStyle = '#ffd798';
            c.fillRect(a, b, 2, 3);
          }
    }
  });
  panel(room, print(skyline), 0, 2, -12, 34, 8);
  if (maps.lua) {
    maps.lua.repeat.set(0.385, 0.385);
    maps.lua.offset.set(0.3075, 0.3075);
  }
  mesh(room, new T.CircleGeometry(0.588, 64), basic(0xfff4dd, { map: maps.lua }), -1.05, 2.9, -8);
  const curtains = [];
  for (const i of [-1, 1]) {
    const g = new T.PlaneGeometry(0.94, 3.15, 48, 8),
      a = g.attributes.position;
    for (let j = 0; j < a.count; j++) {
      const x = a.getX(j),
        y = a.getY(j);
      a.setZ(j, 0.085 * Math.sin(x * 35 + y * 0.29));
      a.setX(j, x + i * 0.16 * Math.cos(y * 1.5));
    }
    g.computeVertexNormals();
    curtains.push(
      mesh(
        room,
        g,
        mat(0xfff6df, 0.84, 0, { side: T.DoubleSide, transparent: true, opacity: 0.72 }),
        i * 1.8,
        1.63,
        -3.65,
      ),
    );
    box(room, gold, i * 1.89, 1.17, -3.52, 0.82, 0.05, 0.05);
  }
  s.curtains = curtains;
  s.moonGlow = glow(room, 0xffe4ff, -1.05, 2.9, -7.44, 3, 0.47);
  // Corredor e placa suspensa
  box(room, wood, 0, -0.05, 5.7, 5, 0.1, 3.4);
  for (const i of [-1, 1]) {
    box(room, wood, i * 1.71, 1.65, 4.16, 2.1, 3.3, 0.09);
    box(room, gold, i * 0.634, 1.23, 4.19, 0.07, 2.46, 0.4);
    for (let j = 0; j < 22; j++) box(room, cream, i * (0.74 + 0.075 * j), 1.66, 4.25, 0.044, 3.32, 0.08);
  }
  box(room, gold, 0, 2.44, 4.2, 1.34, 0.08, 0.4);
  const door = (s.door = group(scene, -0.6, 0, 4));
  part(
    door,
    'quarto',
    'FolhaPorta',
    mat(0x244357, 0.62, 0, { bumpMap: maps.madeira, bumpScale: 0.014 }),
    0.6,
    1.21,
    0,
    1.18,
    2.39,
    0.07,
  );
  for (const x of [0.095, 1.105]) box(door, gold, x, 1.2, 0.04, 0.012, 2.2, 0.015);
  for (const y of [0.1, 0.88, 2.3]) box(door, gold, 0.6, y, 0.04, 1.02, 0.012, 0.015);
  const plaque = (s.plaque = group(door, 0.6, 1.87, 0.06));
  for (const i of [-1, 1]) box(plaque, gold, 0.09 * i, -0.1, 0, 0.006, 0.27, 0.006).rotation.z = 0.74 * i;
  ball(plaque, gold, 0, 0, 0, 0.016);
  box(plaque, gold, 0, -0.31, 0, 0.64, 0.25, 0.04, 0.02);
  panel(
    plaque,
    print(
      texture(768, 280, (c, w, h) => {
        c.fillStyle = '#17283a';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#ffdfa0';
        c.font = 'italic 144px Georgia';
        c.textAlign = 'center';
        c.fillText('Selene ☾', w / 2, 184);
      }),
    ),
    0,
    -0.31,
    0.022,
    0.625,
    0.23,
  );
  s.handle = group(door, 1.04, 1.04, 0.06);
  cylinder(s.handle, gold, 0, 0, 0, 0.056, 0.06).rotation.x = half;
  box(s.handle, gold, -0.08, 0, 0.06, 0.21, 0.04, 0.04, 0.017);
  s.spark = glow(s.handle, 0xffbd69, -0.06, 0, 0.095, 0.39);
  s.leak = light(scene, 0xff9251, 0, 0.13, 4.49, 2, 2.3);
  box(room, warm, 0, 0.008, 4.04, 1.2, 0.016, 0.01);
  s.fill = add(scene, new T.HemisphereLight(0xfff9ee, 0x9797af, 0.77));
  s.key = add(scene, new T.DirectionalLight(0xffecd7, 0.64), 2, 5, 3);
  s.lights = [
    light(scene, 0xffbc81, -3.4, 2.87, -1.6, 0, 5),
    light(scene, 0x85baff, 3.1, 2.8, -1.86, 0, 5),
    light(scene, 0xffc4a3, 0, 2.96, 1, 0, 5.5),
  ];
  s.lunar = light(scene, 0x849aff, 0, 2.3, -3.45, 1, 6);
  const rug = box(room, textile(0xd3c4ad, maps.tapete), -0.47, 0.026, -0.92, 4.6, 0.033, 3.46, 0.016);
  for (const i of [0, 0.085])
    for (const j of [-1, 1]) {
      box(room, cream, -0.47, 0.044, -0.92 + j * (1.57 - i), 4.3 - i * 2, 0.002, 0.018);
      box(room, cream, -0.47 + j * (2.15 - i), 0.044, -0.92, 0.018, 0.002, 3.14 - i * 2);
    }
  // Pendente orbital com gotas de cristal
  const pendant = group(room, 0, 3.4, -0.93);
  cylinder(pendant, gold, 0, -0.03, 0, 0.223, 0.06);
  for (let i = 0; i < 3; i++) {
    const y = -0.36 - i * 0.136,
      r = 0.623 - i * 0.159;
    const arc = group(pendant, 0, y, 0);
    arc.rotation.z = 0.145 * Math.cos(3 * i);
    ring(arc, gold, 0, 0, 0, r, 0.027).rotation.x = half;
    ring(arc, warm, 0, -0.022, 0, r, 0.014).rotation.x = half;
    for (let j = 0; j < 3; j++) {
      const angle = (2 * pi * j) / 3 + i;
      cylinder(pendant, gold, Math.sin(angle) * r, -0.02 + y / 2, Math.cos(angle) * r, 0.004, -y);
    }
  }
  for (let j = -2; j <= 2; j++) {
    const y = -1 + 0.076 * Math.abs(j);
    cylinder(pendant, gold, j * 0.096, y / 2, 0, 0.003, -y);
    ball(pendant, warm, j * 0.096, y, 0, 0.035, 0.083, 0.035);
  }
  batch(pendant);
  batch(room);
  batch(door);
}
