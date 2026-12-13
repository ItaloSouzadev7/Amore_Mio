// Ferramentas compartilhadas pelos módulos da suíte. Medidas em metros.
function createStudio(scene, renderer, resources) {
  const T = THREE,
    pi = Math.PI,
    half = pi / 2;
  const { models, maps } = resources;
  function add(parent, obj, x = 0, y = 0, z = 0, angle = 0) {
    obj.position.set(x, y, z);
    obj.rotation.y = angle;
    parent.add(obj);
    return obj;
  }
  const group = (p, ...args) => add(p, new T.Group(), ...args);
  const mesh = (p, g, m, ...args) => add(p, new T.Mesh(g, m), ...args);
  const box = (p, m, x, y, z, w, h, d, r = 0) =>
    mesh(p, r ? new T.RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m, x, y, z);
  const panel = (p, m, x, y, z, w, h) => mesh(p, new T.PlaneGeometry(w, h), m, x, y, z);
  const ball = (p, m, x, y, z, w, h = w, d = w) => {
    const b = mesh(p, new T.SphereGeometry(1, 22, 14), m, x, y, z);
    b.scale.set(w, h, d);
    return b;
  };
  const cylinder = (p, m, x, y, z, r, h, base = r) =>
    mesh(p, new T.CylinderGeometry(r, base, h, 32), m, x, y, z);
  const ring = (p, m, x, y, z, r, t, arc = 2 * pi) =>
    mesh(p, new T.TorusGeometry(r, t, 8, 48, arc), m, x, y, z);
  const light = (p, c, x, y, z, i, d) => add(p, new T.PointLight(c, i, d, 1.6), x, y, z);
  function part(p, file, name, m, x, y, z, w, h, d) {
    const src = models[file]?.getObjectByName(name);
    if (!src) return box(p, m, x, y, z, w, h, d, 0.015);
    const g = src.geometry.clone();
    g.center();
    if (!g.attributes.normal) g.computeVertexNormals();
    g.computeBoundingBox();
    const size = g.boundingBox.getSize(new T.Vector3());
    g.scale(w / size.x, h / size.y, d / size.z);
    return mesh(p, g, m, x, y, z);
  }
  function texture(w, h, paint) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'), w, h);
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return map;
  }
  const basic = (color, props = {}) => new T.MeshBasicMaterial({ color, ...props });
  const mat = (color, roughness = 0.65, metalness = 0, props = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...props });
  const print = (map) => basic(0xffffff, { map });
  const weave = texture(512, 512, (c, w, h) => {
    const pixels = c.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const tone = 182 + Math.random() * 65 - 20 * (i % 3 === 0);
      pixels.data.set([tone, tone, tone, 255], 4 * i);
    }
    c.putImageData(pixels, 0, 0);
  });
  weave.wrapS = weave.wrapT = T.RepeatWrapping;
  weave.repeat.set(3, 3);
  const textile = (color, map = maps.cobertor) =>
    mat(color, 0.95, 0, {
      bumpMap: map || weave,
      bumpScale: 0.009,
      roughnessMap: weave,
      map: map === maps.tapete ? weave : null,
    });
  const gold = mat(0xffce86, 0.25, 0.38, { emissive: 0x532907, emissiveIntensity: 0.42 }),
    cream = mat(0xffefe3),
    wall = mat(0xeeeae0, 0.83, 0, { bumpMap: maps.parede, bumpScale: 0.006 }),
    slate = textile(0x43637a),
    silk = textile(0xfff2e7),
    dark = mat(0x281f32),
    wood = mat(0x996947, 0.52, 0, { bumpMap: maps.madeira, bumpScale: 0.012 });
  const glass = mat(0xb6eeff, 0.09, 0.18, {
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const warm = basic(0xffebbe),
    pink = basic(0xff93d7),
    lilac = basic(0xcaacff);
  const halo = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 1, 64, 64, 64);
    ['#fff', '#ffffff50', '#ffffff12', '#ffffff00'].forEach((v, i) =>
      g.addColorStop([0, 0.22, 0.54, 1][i], v),
    );
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  function glow(p, color, x, y, z, w, opacity = 0.48, h = w) {
    const o = add(
      p,
      new T.Sprite(
        new T.SpriteMaterial({
          map: halo,
          color,
          opacity,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
      x,
      y,
      z,
    );
    o.scale.set(w, h, 1);
    return o;
  }
  const shadowMat = basic(0x38203b, { map: halo, transparent: true, opacity: 0.8, depthWrite: false });
  function shadow(p, x, z, w, d, y = 0.012) {
    const s = panel(p, shadowMat, x, y, z, w, d);
    s.rotation.x = -half;
    return s;
  }
  const mirrors = [];
  function mirror(p, g, x, y, z, opacity = 1) {
    const size = innerWidth < 760 ? 384 : 768;
    const obj = add(
      p,
      new T.Reflector(g, {
        textureWidth: size,
        textureHeight: size,
        color: 0x90909c,
        clipBias: 0.002,
        multisample: 0,
      }),
      x,
      y,
      z,
    );
    if (!renderer.extensions.has('EXT_color_buffer_float'))
      obj.getRenderTarget().texture.type = T.UnsignedByteType;
    if (opacity < 1) {
      obj.material.transparent = true;
      obj.material.depthWrite = false;
      obj.material.fragmentShader = obj.material.fragmentShader.replace(
        'color ), 1.0',
        'color ), ' + opacity,
      );
    }
    const draw = obj.onBeforeRender;
    const previousView = new T.Matrix4();
    const previousMirror = new T.Matrix4();
    obj.onBeforeRender = function (r, s, c) {
      if (c !== studio.camera || !studio.inside) return;
      // Com a câmera parada só é preciso refletir as animações do ambiente.
      const moving = !previousView.equals(c.matrixWorld) || !previousMirror.equals(obj.matrixWorld);
      const interval = studio.low ? (moving ? 48 : 110) : moving ? 0 : 44;
      if (studio.time - obj.last < interval) return;
      previousView.copy(c.matrixWorld);
      previousMirror.copy(obj.matrixWorld);
      obj.last = studio.time;
      const visible = mirrors.filter((m) => m.visible);
      visible.forEach((m) => (m.visible = false));
      draw.call(obj, r, s, c);
      visible.forEach((m) => (m.visible = true));
    };
    mirrors.push(obj);
    return obj;
  }
  function batch(p) {
    const groups = new Map();
    for (const o of p.children) {
      if (!o.isMesh || o.isReflector || o.material.transparent || o.userData.dynamic || o.children.length)
        continue;
      const key = o.material;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(o);
    }
    for (const [material, items] of groups) {
      if (items.length < 3) continue;
      const list = items.map((o) => {
        o.updateMatrix();
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        if (!g.attributes.normal) g.computeVertexNormals();
        if (!g.attributes.uv)
          g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        return g.applyMatrix4(o.matrix);
      });
      const merged = T.BufferGeometryUtils.mergeBufferGeometries(list);
      if (merged) {
        p.remove(...items);
        mesh(p, merged, material);
      }
    }
  }
  const studio = {
    halo,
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
    mirrors,
    batch,
    frame: 0,
  };
  return studio;
}
