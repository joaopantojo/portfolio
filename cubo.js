// Cubo espelhado. criarCubo(canvas, tamanho) devolve os controles usados em app.js.
function criarCubo(canvas, tamanho, semMovimento) {
  const STEP = .64;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.setSize(tamanho, tamanho, false);
  r.outputEncoding = THREE.sRGBEncoding;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.5;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 50);
  cam.position.z = 7.4;

  // Estúdio de luz que aparece refletido no metal
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
  [[0, '#ffffff'], [.3, '#d5d9de'], [.47, '#a3aab2'], [.53, '#6b727a'], [.65, '#98a0a8'], [1, '#dfe3e7']].forEach(s => g.addColorStop(...s));
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512); x.filter = 'blur(5px)';
  for (let i = 0; i < 8; i++) {
    x.fillStyle = '#3a4046'; x.fillRect(i * 128 + 8, 120, 26, 290);
    x.fillStyle = '#fff'; x.fillRect(i * 128 + 58, 90 + (i % 2) * 30, i % 2 ? 30 : 52, 300);
  }
  const et = new THREE.CanvasTexture(c);
  et.mapping = THREE.EquirectangularReflectionMapping; et.encoding = THREE.sRGBEncoding;
  scene.environment = new THREE.PMREMGenerator(r).fromEquirectangular(et).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(3, 4, 5); scene.add(key);

  // Peça com cantos arredondados
  const geo = new THREE.BoxGeometry(.62, .62, .62, 8, 8, 8), p = geo.attributes.position, n = geo.attributes.normal;
  const v = new THREE.Vector3(), q = new THREE.Vector3(), raio = .075, h = .31 - raio;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); q.copy(v).clampScalar(-h, h); v.sub(q).normalize();
    n.setXYZ(i, v.x, v.y, v.z); q.addScaledVector(v, raio); p.setXYZ(i, q.x, q.y, q.z);
  }

  const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
  const base = new THREE.Group(), spin = new THREE.Group(), pivot = new THREE.Group(), cubies = [];
  scene.add(base); base.add(spin); spin.add(pivot); spin.rotation.set(.5, .65, 0);
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: lin('#dfe3e8'), metalness: 1, roughness: .06 }));
    m.position.set(a, b, d).multiplyScalar(STEP);
    m.userData = { to: m.material.color.clone(), wait: 0, g: m.position.clone() };
    spin.add(m); cubies.push(m);
  }

  let turn = null, t = 0, corAtual = '#dfe3e8', folga = 0, vFolga = 0;
  const giro = { x: 0, y: 0 };
  return {
    cor(hex) {
      if (hex === corAtual) return;
      corAtual = hex;
      const to = lin(hex), from = cubies[Math.random() * 27 | 0].userData.g;
      cubies.forEach(m => { m.userData.to = to; m.userData.wait = semMovimento ? 0 : m.userData.g.distanceTo(from) * .3; });
    },
    girarCamada() {
      if (turn || semMovimento) return;
      const ax = 'xyz'[Math.random() * 3 | 0], ly = (Math.random() * 3 | 0) - 1;
      const set = cubies.filter(m => Math.round(m.userData.g[ax] / STEP) === ly);
      pivot.rotation.set(0, 0, 0); pivot.updateMatrixWorld(); set.forEach(m => pivot.attach(m));
      turn = { ax, set, t: 0, d: Math.random() < .5 ? -1 : 1 };
      vFolga += .5;
    },
    arrastar(dx, dy) { giro.y += dx * .018; giro.x += dy * .018; },
    quadro(dt, preso) {
      t += dt;
      // O giro tem inércia e perde força aos poucos
      const perda = Math.exp(-dt * 1.1); giro.x *= perda; giro.y *= perda;
      spin.rotation.x += giro.x * dt; spin.rotation.y += (giro.y + (semMovimento ? 0 : .16)) * dt;
      // As peças se afastam de leve e a gravidade as junta de novo
      const alvo = semMovimento ? 0 : preso ? .16 : .02 + Math.sin(t * .9) * .015;
      vFolga += ((alvo - folga) * 14 - vFolga * 4) * dt; folga = Math.max(0, Math.min(.24, folga + vFolga * dt));
      cubies.forEach(m => {
        const u = m.userData;
        m.position.copy(u.g).multiplyScalar(1 + folga);
        if ((u.wait -= dt) <= 0) m.material.color.lerp(u.to, semMovimento ? 1 : 1 - Math.exp(-dt * 3.5));
      });
      if (turn) {
        turn.t = Math.min(1, turn.t + dt / 1.5);
        const e = turn.t * turn.t * turn.t * (turn.t * (turn.t * 6 - 15) + 10);
        pivot.rotation[turn.ax] = turn.d * Math.PI / 2 * e;
        if (turn.t === 1) {
          pivot.updateMatrixWorld();
          turn.set.forEach(m => { spin.attach(m); for (const a of 'xyz') m.userData.g[a] = Math.round(m.position[a] / (STEP * (1 + folga))) * STEP; });
          turn = null;
        }
      }
      r.render(scene, cam);
    }
  };
}