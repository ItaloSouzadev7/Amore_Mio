function furnish(s) {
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

  const bed = group(scene, -3.8, 0, -1.65, half);
  shadow(bed, 0, 0, 3.8, 3.9);
  part(bed, 'cama', 'BaseCama', slate, 0, 0.285, 0, 2.08, 0.34, 2.15);
  part(bed, 'cama', 'Colchao', silk, 0, 0.59, 0, 2, 0.29, 2.1);
  part(bed, 'cama', 'Cabeceira', gold, 0, 1, -1.125, 3.67, 1.55, 0.1);
  box(bed, warm, 0, 0.107, 0, 2, 0.04, 2.08);
  glow(bed, 0xffca88, 0, 0.105, 1.09, 2, 0.49, 0.23);
  for (let i = -6; i <= 6; i++) box(bed, slate, i * 0.277, 1, -1.034, 0.269, 1.49, 0.145, 0.064);
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.13;
    box(bed, gold, x, 2.39, -1.174, 0.9, 0.91, 0.04);
    box(bed, cream, x, 2.39, -1.146, 0.859, 0.87, 0.02);
    ring(bed, gold, x, 2.4, -1.123, 0.276, 0.008);
    ball(bed, i ? slate : gold, x + i * 0.08, 2.39, -1.12, 0.201, 0.201, 0.014);
    if (i) ball(bed, cream, x + i * 0.16, 2.46, -1.1, 0.19, 0.19, 0.014);
  }
  for (const i of [-1, 1]) {
    box(bed, silk, i * 0.48, 0.918, -0.726, 0.93, 0.47, 0.31, 0.153).rotation.x = -0.32;
    box(bed, slate, i * 0.398, 0.936, -0.457, 0.72, 0.366, 0.239, 0.114).rotation.x = -0.28;
    const initial = texture(256, 128, (c, w, h) => {
      c.fillStyle = '#ffe8bd';
      c.font = 'italic 91px Georgia';
      c.textAlign = 'center';
      c.fillText(i < 0 ? 'A' : 'I', 128, 96);
    });
    panel(
      bed,
      basic(0xffffff, { map: initial, transparent: true }),
      i * 0.398,
      0.95,
      -0.323,
      0.444,
      0.222,
    ).rotation.x = -0.28;
    const x = 1.42 * i;
    box(bed, cream, x, 0.36, -0.766, 0.658, 0.53, 0.55, 0.05);
    for (const y of [0.25, 0.48]) {
      box(bed, wood, x, y, -0.485, 0.62, 0.204, 0.022, 0.01);
      box(bed, gold, x, y, -0.456, 0.18, 0.014, 0.032);
    }
    shadow(bed, x, -0.76, 1.3, 1.3);
  }
  const bedding = (s.bedding = group(bed));
  box(bedding, silk, 0, 0.746, 0.42, 2.14, 0.19, 1.43, 0.092);
  box(bedding, silk, 0, 0.85, -0.177, 2.13, 0.107, 0.25, 0.052);
  for (let j = 0; j < 28; j++) {
    const x = j * 0.074 - 1;
    const fringe = group(bedding, x, 0.868, 1.138);
    cylinder(fringe, slate, 0, -0.041, 0.022, 0.005, 0.097);
    ball(fringe, slate, 0, -0.095, 0.022, 0.009, 0.016, 0.009);
  }
  const throwGeo = new T.PlaneGeometry(2.62, 0.732, 68, 18),
    v = throwGeo.attributes.position;
  for (let j = 0; j < v.count; j++) {
    const x = v.getX(j),
      y = v.getY(j);
    v.setXYZ(
      j,
      Math.sign(x) * Math.min(1.095, Math.abs(x)),
      0.884 +
        0.014 * Math.sin(x * 26 + y * 4) +
        0.016 * Math.cos(x * 13 - y * 6) +
        0.005 * Math.cos(x * 64 - y * 7) -
        Math.max(0, Math.abs(x) - 1) * 1.3,
      0.774 - y + 0.008 * Math.sin(x * 8),
    );
  }
  throwGeo.computeVertexNormals();
  mesh(bedding, throwGeo, textile(0x7799ad), 0, 0, 0).material.side = T.DoubleSide;
  const lamp = group(bed, -1.42, 0.63, -0.76);
  cylinder(lamp, gold, 0, 0.035, 0, 0.153, 0.07);
  cylinder(lamp, glass, 0, 0.108, 0, 0.079, 0.08);
  ring(lamp, gold, 0, 0.34, 0, 0.223, 0.026, pi * 1.49).rotation.z = 0.77;
  s.orb = ball(lamp, basic(0xffefbe), 0.023, 0.295, 0, 0.105);
  s.lampGlow = glow(lamp, 0xffb365, 0, 0.3, 0.12, 1.33, 0.76);
  s.lamp = light(lamp, 0xffcb86, 0.03, 0.379, 0.15, 1.8, 2.4);
  for (let i = 0; i < 3; i++)
    box(bed, i % 2 ? gold : slate, 1.42, 0.657 + i * 0.05, -0.76, 0.307, 0.047, 0.239, 0.011).rotation.y =
      i * 0.17;
  batch(bed);
  // Coiffeuse na parede oeste
  const vanity = group(scene, -4.6, 0, 1.02, half);
  for (const i of [-1, 1]) {
    box(vanity, glass, i * 0.706, 0.397, 0, 0.04, 0.794, 0.68);
    for (const j of [-1, 1]) box(vanity, gold, i * 0.706, 0.397, j * 0.33, 0.026, 0.794, 0.026);
  }
  box(vanity, glass, 0, 0.819, 0, 1.54, 0.048, 0.72);
  box(vanity, gold, 0, 0.798, 0.352, 1.54, 0.015, 0.016);
  s.drawer = group(vanity, 0, 0.677, 0);
  box(s.drawer, glass, 0, 0, 0, 1.36, 0.19, 0.638);
  box(s.drawer, slate, 0, -0.09, 0, 1.34, 0.012, 0.61);
  box(s.drawer, gold, 0, 0, 0.35, 0.32, 0.022, 0.055);
  for (let i = 0; i < 6; i++)
    ring(s.drawer, gold, i * 0.15 - 0.395, -0.066, 0.184, 0.045, 0.006).rotation.x = half;
  mirror(vanity, new T.CircleGeometry(0.59, 64), 0, 1.56, -0.32);
  ring(vanity, gold, 0, 1.56, -0.32, 0.64, 0.021);
  s.vanityLed = ring(vanity, basic(0xffc1ae), 0, 1.56, -0.31, 0.608, 0.021);
  s.vanityGlow = glow(vanity, 0xffbecd, 0, 1.56, -0.26, 1.96, 0.08);
  cylinder(vanity, slate, 0, 0.32, 0.826, 0.326, 0.376);
  cylinder(vanity, gold, 0, 0.096, 0.826, 0.294, 0.17);
  shadow(vanity, 0, 0.75, 1.6, 1.4);
  s.polish = group(vanity, -0.42, 0.85, 0.185);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.101;
    box(
      s.polish,
      mat([0xb41843, 0xff86af, 0xd84064, 0xbe76c9, 0x84324f][i], 0.18),
      x,
      0.05,
      0,
      0.076,
      0.095,
      0.074,
      0.016,
    );
    cylinder(s.polish, gold, x, 0.14, 0, 0.023, 0.09);
  }
  for (let i = 0; i < 3; i++) {
    box(vanity, i === 1 ? slate : glass, 0.23 + i * 0.156, 0.95, -0.13, 0.128, 0.19, 0.122, 0.025);
    cylinder(vanity, gold, 0.23 + i * 0.156, 1.08, -0.13, 0.035, 0.074);
  }
  cylinder(vanity, gold, 0.574, 0.945, 0.176, 0.073, 0.2);
  for (let i = -2; i <= 2; i++) {
    cylinder(vanity, dark, 0.574 + i * 0.025, 1.095, 0.176, 0.01, 0.215).rotation.z = -i * 0.108;
    ball(vanity, slate, 0.574 + i * 0.036, 1.205, 0.176, 0.026, 0.045, 0.026);
  }
  batch(vanity);
  // Frente do closet voltada para o centro do quarto
  const closet = group(scene, -2.95, 0, 2, pi);
  s.panels = [];
  for (const i of [-1, 1]) {
    box(closet, wood, i * 1.924, 1.7, -1, 0.12, 3.4, 2);
    box(closet, cream, i * 1.45, 1.7, 0, 0.94, 3.4, 0.1);
    for (let j = 0; j < 10; j++) box(closet, wood, i * (1.01 + j * 0.095), 1.7, 0.068, 0.054, 3.4, 0.056);
    const door = group(closet, i * 0.49, 0, 0.15);
    s.panels.push(door);
    box(door, gold, 0, 1.49, 0, 0.98, 2.98, 0.065);
    mirror(door, new T.PlaneGeometry(0.927, 2.89), 0, 1.49, 0.036);
    box(door, gold, -i * 0.408, 1.31, 0.094, 0.023, 0.712, 0.05);
    for (let j = 0; j < 5; j++) {
      const y = 0.19 + 0.47 * j;
      box(closet, wood, i * 1.38, y, -1.66, 0.938, 0.048, 0.61);
      if (j > 2) {
        box(closet, j === 3 ? slate : cream, i * 1.328, y + 0.154, -1.56, 0.47, 0.27, 0.27, 0.04);
        ring(closet, gold, i * 1.328, y + 0.3, -1.56, 0.12, 0.016, pi);
      } else
        for (let k = 0; k < 2; k++) {
          const shoe = group(closet, i * (1.27 + k * 0.21), y + 0.031, -1.54, 0.18 * i);
          box(shoe, cream, 0, 0.024, 0, 0.159, 0.047, 0.379, 0.023);
          box(shoe, j % 2 ? dark : slate, 0, 0.078, 0, 0.157, 0.095, 0.367, 0.045);
          box(shoe, j % 2 ? dark : slate, 0, 0.132, -0.076, 0.158, 0.108, 0.184, 0.045);
          for (let q = 0; q < 3; q++) box(shoe, cream, 0, 0.134, 0.034 + q * 0.032, 0.084, 0.012, 0.012);
          batch(shoe);
        }
    }
    for (const j of [0, 1]) box(closet, cream, i * (0.887 + j * 0.96), 1.39, -1.65, 0.044, 2.78, 0.62);
  }
  box(closet, cream, 0, 3.19, 0, 2, 0.42, 0.22);
  box(closet, gold, 0, 3, 0.16, 3.85, 0.045, 0.096);
  box(closet, gold, 0, 2.23, -1.7, 1.8, 0.03, 0.03);
  for (let j = -6; j <= 6; j++) {
    const x = j * 0.126;
    ring(closet, gold, x, 2.175, -1.7, 0.059, 0.006, pi);
    box(
      closet,
      [silk, slate, wood, dark][(j + 6) % 4],
      x,
      1.59,
      -1.69,
      0.113,
      1 + 0.125 * Math.sin(j),
      0.455,
      0.054,
    ).rotation.y = 0.19;
  }
  for (const y of [0.17, 0.57, 2.51]) {
    box(closet, cream, 0, y, -1.69, 1.8, 0.064, 0.6);
    if (y !== 0.57)
      for (let j = -1; j <= 1; j++)
        box(closet, slate, j * 0.54, y + 0.156, -1.68, 0.477, 0.234, 0.42, 0.023);
  }
  for (const i of [-1, 1]) {
    const label = texture(512, 128, (c) => {
      c.fillStyle = '#613e40';
      c.font = 'italic 80px Georgia';
      c.textAlign = 'center';
      c.fillText(i > 0 ? 'Alicia' : 'Italo', 256, 91);
    });
    box(closet, gold, 0.46 * i, 2.375, -1.382, 0.628, 0.16, 0.02);
    panel(closet, basic(0xffffff, { map: label, transparent: true }), 0.46 * i, 2.375, -1.367, 0.604, 0.15);
  }
  s.clothes = group(closet, 0, 0.61, -1.54);
  for (let i = 0; i < 4; i++)
    box(s.clothes, i % 2 ? slate : silk, 0, 0.04 + i * 0.08, 0, 0.48, 0.08, 0.302, 0.039);
  s.closetLight = light(closet, 0xffd59f, 0, 2.55, -0.92, 0, 3.4);
  batch(closet);
}
