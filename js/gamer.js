function entertainment(s) {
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

  function night(title, w, h) {
    return texture(w, h, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#181849');
      g.addColorStop(0.56, '#78489e');
      g.addColorStop(1, '#ffa0b1');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 320; i++) {
        c.fillStyle = '#ffffe9';
        const a = Math.random() * 3;
        c.fillRect(Math.random() * w, Math.random() * h, a, a);
      }
      c.fillStyle = '#fff5dc';
      c.shadowColor = '#ffb2d4';
      c.shadowBlur = 42;
      c.beginPath();
      c.arc(w * 0.5, h * 0.285, h * 0.115, 0, 2 * pi);
      c.fill();
      c.shadowBlur = 0;
      c.font = 'italic ' + h * 0.12 + 'px Georgia';
      c.textAlign = 'center';
      c.fillText(title, w / 2, h * 0.63);
      for (let j = 0; j < 3; j++) {
        c.fillStyle = ['#674982', '#41295b', '#211639'][j];
        c.beginPath();
        c.moveTo(0, h);
        for (let x = 0; x <= w; x += 3)
          c.lineTo(
            x,
            h * (0.8 + 0.077 * j + 0.062 * Math.cos(x * 0.012 + j * 9) + 0.025 * Math.sin(x * 0.043 + j)),
          );
        c.lineTo(w, h);
        c.fill();
      }
    });
  }
  const pc = group(scene, 3.38, 0, -3.44);
  box(pc, cream, 0, 0.751, 0, 2.69, 0.077, 0.91, 0.032);
  for (const i of [-1, 1]) {
    box(pc, cream, i * 1.06, 0.359, -0.02, 0.431, 0.718, 0.78, 0.032);
    for (let j = 0; j < 3; j++) {
      box(pc, slate, i * 1.06, 0.162 + j * 0.216, 0.38, 0.39, 0.185, 0.034, 0.016);
      box(pc, gold, i * 1.06, 0.162 + j * 0.216, 0.403, 0.15, 0.014, 0.026);
    }
  }
  shadow(pc, 0, 0, 4.2, 1.7);
  s.rgb = basic(0x83cbff);
  s.neon = light(pc, 0x73bcff, 0.74, 1.52, 0.245, 0.78, 3.5);
  box(pc, s.rgb, 0, 0.718, 0.456, 2.57, 0.015, 0.016);
  box(pc, gold, -0.18, 1.01, -0.26, 0.068, 0.44, 0.05);
  part(pc, 'pc-gamer', 'MonitorMoldura', dark, -0.18, 1.298, -0.227, 1.24, 0.52, 0.05);
  s.screen = panel(pc, print(night('Italo & Selene', 1024, 430)), -0.18, 1.298, -0.198, 1.2, 0.484);
  box(pc, dark, -0.18, 0.799, 0.178, 1.22, 0.012, 0.426, 0.005);
  part(pc, 'pc-gamer', 'Teclado', s.rgb, -0.18, 0.827, 0.12, 0.5, 0.025, 0.17);
  part(pc, 'pc-gamer', 'Mouse', cream, 0.237, 0.828, 0.188, 0.072, 0.04, 0.105);
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 5; j++)
      box(pc, cream, -0.406 + i * 0.035, 0.846, 0.054 + j * 0.033, 0.03, 0.014, 0.028);
  // Painel de hexágonos em relevo acima do monitor.
  for (const [x, y] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [-0.5, 1],
    [0.5, 1],
    [-1.5, 1],
    [1.5, 1],
  ]) {
    const tile = group(pc, x * 0.311 - 0.11, 1.959 + y * 0.27, -0.527);
    mesh(tile, new T.CylinderGeometry(0.176, 0.176, 0.023, 6), s.rgb).rotation.x = half;
    const face = mesh(tile, new T.CylinderGeometry(0.166, 0.166, 0.024, 6), cream, 0, 0, 0.016);
    face.rotation.x = half;
  }
  const tower = group(pc, 0.719, 0.79, -0.04);
  for (const i of [0, 0.7]) box(tower, cream, 0, i, 0, 0.424, 0.035, 0.465);
  box(tower, dark, 0, 0.35, -0.215, 0.412, 0.7, 0.028);
  box(tower, glass, 0, 0.35, 0.224, 0.42, 0.7, 0.016);
  for (const i of [-1, 1]) box(tower, glass, i * 0.204, 0.35, 0, 0.015, 0.69, 0.454);
  part(tower, 'pc-gamer', 'GPU', cream, -0.079, 0.28, 0.02, 0.22, 0.043, 0.15);
  s.fans = [];
  for (let i = 0; i < 3; i++) {
    const fan = group(tower, 0.086, 0.139 + i * 0.206, 0.142);
    ring(fan, s.rgb, 0, 0, 0, 0.094, 0.01);
    for (let j = 0; j < 7; j++) {
      const a = (j * pi * 2) / 7;
      ball(fan, cream, 0.047 * Math.cos(a), 0.047 * Math.sin(a), 0, 0.041, 0.015, 0.008).rotation.z =
        a + 0.324;
    }
    batch(fan);
    s.fans.push(fan);
    box(tower, s.rgb, -0.13 + i * 0.044, 0.476, -0.109, 0.018, 0.266, 0.019);
  }
  s.woofers = [];
  box(pc, dark, 1.157, 1.048, 0.034, 0.319, 0.515, 0.317, 0.034);
  for (const y of [0.938, 1.164]) {
    ring(pc, s.rgb, 1.157, y, 0.201, 0.101, 0.009);
    const woofer = group(pc, 1.157, y, 0.206);
    ball(woofer, mat(0x4b374f), 0, 0, 0, 0.09, 0.09, 0.027);
    ball(woofer, dark, 0, 0, 0.025, 0.045, 0.045, 0.016);
    s.woofers.push(woofer);
  }
  const controls = (s.controls = group(pc, -1, 0.814, 0.207));
  if (models.manetes) controls.add(models.manetes);
  else
    for (const i of [-1, 1])
      box(controls, i > 0 ? dark : cream, 0.132 * i, 0, 0, 0.194, 0.066, 0.13, 0.032);
  ring(pc, slate, -1.028, 1.15, -0.176, 0.158, 0.021, pi);
  for (const i of [-1, 1]) ball(pc, dark, -1.028 + i * 0.155, 1.14, -0.176, 0.045, 0.083, 0.064);
  cylinder(pc, gold, -1.028, 1.034, -0.176, 0.016, 0.499);
  const chair = group(pc, -0.69, 0, 1.09, -0.64);
  cylinder(chair, gold, 0, 0.258, 0, 0.062, 0.443);
  for (let i = 0; i < 5; i++) {
    const foot = group(chair, 0, 0, 0, (i * 2 * pi) / 5);
    box(foot, gold, 0, 0.105, 0.164, 0.05, 0.045, 0.327);
    ball(foot, dark, 0, 0.053, 0.293, 0.058);
  }
  box(chair, slate, 0, 0.521, 0, 0.644, 0.133, 0.61, 0.06);
  box(chair, cream, 0, 0.934, 0.291, 0.612, 0.97, 0.152, 0.074).rotation.x = 0.13;
  box(chair, slate, 0, 1.236, 0.401, 0.414, 0.188, 0.043, 0.02);
  for (const i of [-1, 1]) box(chair, slate, i * 0.34, 0.675, 0, 0.088, 0.269, 0.5, 0.04);
  shadow(chair, 0, 0, 1.9, 1.9);
  batch(pc);
  batch(chair);
  batch(tower);
  const tv = group(scene, 4.91, 0, -0.84, -half);
  for (let j = -19; j <= 19; j++) box(tv, wood, j * 0.075, 1.67, 0, 0.058, 3.32, 0.106);
  box(tv, cream, 0, 0.481, 0.258, 2.72, 0.328, 0.448, 0.05);
  box(tv, gold, 0, 0.32, 0.25, 2.58, 0.02, 0.43);
  for (let j = -1; j <= 1; j++) box(tv, wood, 0.883 * j, 0.481, 0.485, 0.85, 0.24, 0.028, 0.01);
  box(tv, dark, 0, 1.649, 0.155, 1.912, 1.089, 0.063, 0.03);
  ball(tv, textile(0x384156), 0.983, 0.779, 0.281, 0.13, 0.123, 0.13);
  s.alexa = ring(tv, basic(0x55dfff), 0.983, 0.693, 0.281, 0.115, 0.012);
  s.alexa.rotation.x = half;
  s.tv = panel(tv, print(night('Uma noite com vc, Selene ❤️', 1024, 576)), 0, 1.649, 0.197, 1.876, 1.054);
  s.tv.material.color.setScalar(0.048);
  s.tvGlow = glow(tv, 0xff86dd, 0, 1.65, 0.097, 3.65, 0.14, 2.35);
  s.tvStars = group(tv, 0, 1.649, 0.203);
  for (let j = 0; j < 26; j++)
    ball(s.tvStars, warm, Math.random() * 1.8 - 0.9, Math.random() * 0.86 - 0.43, 0, 0.0035);
  s.tvStars.visible = false;
  batch(s.tvStars);
  const shelf = group(scene, 4.72, 0, 2.04, -half);
  for (const y of [0.43, 1.12, 2.09]) {
    box(shelf, wood, 0, y, 0, 1.98, 0.073, 0.515, 0.022);
    box(shelf, warm, 0, y - 0.04, 0.175, 1.84, 0.014, 0.04);
  }
  s.bike = group(shelf, 0, 1.159, 0.034, half);
  if (models.moto) {
    models.moto.scale.setScalar(0.409);
    s.bike.add(models.moto);
  } else for (const x of [-0.24, 0.24]) ring(s.bike, dark, 0, 0.119, x, 0.115, 0.023).rotation.y = half;
  for (let j = 0; j < 11; j++)
    box(
      shelf,
      [slate, cream, wood, gold][j % 4],
      -0.76 + j * 0.093,
      0.67,
      0,
      0.085,
      0.371 + 0.046 * Math.cos(j),
      0.216,
    );
  for (const [p, x, y, z] of [
    [shelf, 0.43, 2.13, 0],
    [tv, -1.076, 0.65, 0.245],
    [scene, -2.49, 0, -2.92],
  ]) {
    const plant = group(p, x, y, z);
    if (p === scene) plant.scale.setScalar(1.63);
    cylinder(plant, cream, 0, 0.123, 0, 0.153, 0.244, 0.114);
    ring(plant, gold, 0, 0.223, 0, 0.151, 0.009).rotation.x = half;
    const leaf = mat(0x4c8869);
    for (let j = 0; j < 14; j++) {
      const a = group(plant, 0, 0.189, 0, j * 2.399);
      ball(a, leaf, 0.106, 0.167, 0, 0.059, 0.214 + 0.06 * Math.cos(j), 0.024).rotation.z =
        -0.26 - j * 0.051;
    }
  }
  batch(tv);
  batch(shelf);
}
